-- FROGAGEDDON online (2 players, one device each). Run once in the Supabase SQL editor. Safe to run again.
--
-- What the server does: rooms, who may play in a room, the list of open rooms, and the result.
-- What it does not do: the game itself. The two browsers play the match and talk over the private Realtime
-- channel "fg:CODE" (inputs, a snapshot at every turn change, pings). Only the two players can read or write it.
-- The peer is trusted for its own turns, so nothing here gives prizes, stamps or ranks.

create table if not exists games.fg_matches (
  code text primary key check (code ~ '^[A-Z2-9]{6,8}$'),
  private boolean not null default false,
  status text not null default 'waiting' check (status in ('waiting','playing','finished','closed')),
  host_id uuid not null,
  host_nick text not null,
  guest_id uuid,
  guest_nick text,
  host_ip text,
  winner smallint check (winner in (0, 1)),
  reason text check (reason in ('win','draw','forfeit','left')),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
alter table games.fg_matches add column if not exists seen_at timestamptz;   -- last sign of life from either player
create index if not exists fg_matches_open_idx on games.fg_matches(status, created_at) where status = 'waiting';
create index if not exists fg_matches_host_idx on games.fg_matches(host_id, created_at);
alter table games.fg_matches enable row level security;          -- no policies: only the functions below
revoke all on games.fg_matches from public, anon, authenticated;

-- waiting rooms nobody joined close after 2 hours, matches stop after 6 hours, rows go after 7 days
create or replace function games.fg_cleanup() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update games.fg_matches set status = 'closed', finished_at = now()
   where status = 'waiting' and created_at < now() - interval '2 hours';
  update games.fg_matches set status = 'closed', finished_at = now()
   where status = 'playing' and (coalesce(started_at, created_at) < now() - interval '6 hours'
                                 or coalesce(seen_at, started_at, created_at) < now() - interval '5 minutes');
  delete from games.fg_matches where created_at < now() - interval '7 days';
end $$;
revoke all on function games.fg_cleanup() from public, anon, authenticated;

create or replace function games.fg_view(m games.fg_matches, u uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('code', m.code, 'status', m.status, 'private', m.private,
    'host', m.host_nick, 'guest', m.guest_nick, 'winner', m.winner, 'reason', m.reason,
    'team', case when u = m.host_id then 0 when u = m.guest_id then 1 else null end,
    'created_at', m.created_at);
$$;
revoke all on function games.fg_view(games.fg_matches, uuid) from public, anon, authenticated;

-- Host: a new room. A host has one room at a time: an older waiting room of theirs closes.
create or replace function public.gry_fg_create(p_nick text, p_private boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); nk jsonb; ip text; c text; i int; len int; m games.fg_matches;
        alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if u is null then raise exception 'Log on first (Discord or guest)'; end if;
  nk := games.valid_nick(u, p_nick);
  perform games.fg_cleanup();
  if (select count(*) from games.fg_matches where host_id = u and created_at > now() - interval '1 hour') >= 12 then
    raise exception 'You opened too many rooms. Try again in a while.'; end if;
  ip := games.client_ip_hash();
  if ip is not null and (select count(*) from games.fg_matches where host_ip = ip and status in ('waiting','playing')) >= 6 then
    raise exception 'Too many open rooms from your network. Join one of them instead.'; end if;
  if (select count(*) from games.fg_matches where status in ('waiting','playing')) >= 200 then
    raise exception 'The pond is full right now. Join an open room!'; end if;
  update games.fg_matches set status = 'closed', finished_at = now() where host_id = u and status = 'waiting';
  len := case when coalesce(p_private, false) then 8 else 6 end;
  loop
    c := '';
    for i in 1..len loop c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); end loop;
    exit when not exists (select 1 from games.fg_matches where code = c);
  end loop;
  insert into games.fg_matches(code, private, host_id, host_nick, host_ip)
  values (c, coalesce(p_private, false), u, nk->>'nick', ip) returning * into m;
  return games.fg_view(m, u);
end $$;

-- Guest: take the free seat. Host or guest coming back: their seat again (after a reload or a lost connection).
create or replace function public.gry_fg_join(p_code text, p_nick text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); m games.fg_matches; nk jsonb;
begin
  if u is null then raise exception 'Log on first (Discord or guest)'; end if;
  perform games.fg_cleanup();
  select * into m from games.fg_matches where code = upper(trim(coalesce(p_code, ''))) for update;
  if not found then raise exception 'No room with that code'; end if;
  if u = m.host_id or u = m.guest_id then return games.fg_view(m, u); end if;
  if m.status <> 'waiting' or m.guest_id is not null then raise exception 'This room is already playing or closed'; end if;
  -- online matches share the Realtime message limit (Pro: 500/s) with LAN Party and PEPaint: at most 10 at once
  if (select count(*) from games.fg_matches where status = 'playing') >= 10 then
    raise exception 'The pond is full: 10 matches are on right now. Try again in a few minutes!'; end if;
  nk := games.valid_nick(u, p_nick);
  if games.nick_key(nk->>'nick') = games.nick_key(m.host_nick) then raise exception 'Pick a name different from the host''s'; end if;
  update games.fg_matches set guest_id = u, guest_nick = nk->>'nick', status = 'playing', started_at = now(), seen_at = now()
   where code = m.code returning * into m;
  return games.fg_view(m, u);
end $$;

-- Each open game page says "still here" once a minute. A match nobody has touched for 5 minutes closes
-- (both players left without ending it) and frees its place.
create or replace function public.gry_fg_beat(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); m games.fg_matches;
begin
  update games.fg_matches set seen_at = now()
   where code = upper(trim(coalesce(p_code, ''))) and status = 'playing' and (host_id = u or guest_id = u)
     and (seen_at is null or seen_at < now() - interval '20 seconds');
  select * into m from games.fg_matches where code = upper(trim(coalesce(p_code, '')));
  if not found or (u is distinct from m.host_id and u is distinct from m.guest_id) then raise exception 'No room with that code'; end if;
  return games.fg_view(m, u);
end $$;

create or replace function public.gry_fg_state(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); m games.fg_matches;
begin
  select * into m from games.fg_matches where code = upper(trim(coalesce(p_code, '')));
  if not found then raise exception 'No room with that code'; end if;
  if m.private and u is distinct from m.host_id and u is distinct from m.guest_id and m.status <> 'waiting' then
    raise exception 'No room with that code'; end if;
  return games.fg_view(m, u);
end $$;

-- Open public rooms, newest first (anyone may read: no ids, no network hashes).
create or replace function public.gry_fg_open() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'host', host_nick, 'created_at', created_at) order by created_at desc), '[]'::jsonb)
  from (select code, host_nick, created_at from games.fg_matches
         where status = 'waiting' and not private and created_at > now() - interval '2 hours'
         order by created_at desc limit 20) q;
$$;

-- A player reports the end. The first report counts. p_winner: 0 host, 1 guest, null draw.
-- 'forfeit' is a win claimed after the other player was gone; 'left' is a player giving up.
create or replace function public.gry_fg_finish(p_code text, p_winner int, p_reason text default 'win') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); m games.fg_matches; my int; w int := p_winner; r text := coalesce(p_reason, 'win');
begin
  select * into m from games.fg_matches where code = upper(trim(coalesce(p_code, ''))) for update;
  if not found then raise exception 'No room with that code'; end if;
  my := case when u = m.host_id then 0 when u = m.guest_id then 1 else null end;
  if my is null then raise exception 'You are not playing in this room'; end if;
  if r not in ('win','draw','forfeit','left') then raise exception 'Unknown result'; end if;
  if m.status = 'waiting' then   -- the host leaves before anyone came
    update games.fg_matches set status = 'closed', finished_at = now() where code = m.code returning * into m;
    return games.fg_view(m, u);
  end if;
  if m.status <> 'playing' then return games.fg_view(m, u); end if;
  if r = 'left' then w := 1 - my; end if;
  if r = 'forfeit' then w := my; end if;
  if r = 'draw' then w := null; end if;
  if w is not null and w not in (0, 1) then raise exception 'Unknown winner'; end if;
  update games.fg_matches set status = 'finished', winner = w, reason = r, finished_at = now()
   where code = m.code returning * into m;
  return games.fg_view(m, u);
end $$;

revoke all on function public.gry_fg_create(text, boolean) from public, anon;
revoke all on function public.gry_fg_join(text, text) from public, anon;
revoke all on function public.gry_fg_finish(text, int, text) from public, anon;
revoke all on function public.gry_fg_state(text) from public;
revoke all on function public.gry_fg_beat(text) from public, anon;
grant execute on function public.gry_fg_beat(text) to authenticated;
revoke all on function public.gry_fg_open() from public;
grant execute on function public.gry_fg_create(text, boolean) to authenticated;
grant execute on function public.gry_fg_join(text, text) to authenticated;
grant execute on function public.gry_fg_finish(text, int, text) to authenticated;
grant execute on function public.gry_fg_state(text) to anon, authenticated;
grant execute on function public.gry_fg_open() to anon, authenticated;

-- Realtime: fg:CODE is read and written only by the two players of a room that is waiting or playing
-- (and for 10 minutes after the end, so the last messages and the rematch talk still get through).
create or replace function public.gry_can_access(p_topic text, p_write boolean) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); parts text[] := string_to_array(p_topic, ':'); r games.rooms;
begin
  if u is null or array_length(parts, 1) < 2 then return false; end if;
  -- table:KOD — stoły (gracze i widzowie czytają; nikt nie pisze bezpośrednio, ruchy idą przez RPC)
  if parts[1] = 'table' then
    return not p_write and exists (select 1 from games.table_members m join games.tables t on t.code = m.table_code
                                   where m.table_code = parts[2] and m.user_id = u and m.left_at is null and t.status <> 'closed');
  end if;
  -- tycoon:KOD — Frog Tycoon (supabase/tycoon.sql): read only, for players + spectators at the table
  if parts[1] = 'tycoon' then
    return not p_write and games.tycoon_can_read(parts[2], u);
  end if;
  -- fg:KOD — FROGAGEDDON online (update_frogageddon_online.sql): the two players read and write
  if parts[1] = 'fg' then
    return array_length(parts, 1) = 2 and exists (select 1 from games.fg_matches f where f.code = parts[2]
      and (f.host_id = u or f.guest_id = u)
      and (f.status in ('waiting','playing') or (f.status = 'finished' and f.finished_at > now() - interval '10 minutes')));
  end if;
  select * into r from games.rooms where code = parts[2];
  if not found then return false; end if;
  if not exists (select 1 from games.players p where p.room_code = r.code and p.user_id = u and not p.kicked) then
    return false; end if;
  if not p_write then return parts[1] in ('room','draw','img'); end if;
  if parts[1] = 'draw' then
    return r.mode = 'kalambury' and r.phase = 'turn' and r.drawer_id = u and r.turn_id::text = parts[3];
  elsif parts[1] = 'img' then
    return r.mode = 'obrazek' and r.host_id = u and r.turn_id::text = parts[3];
  end if;
  return false;
end $$;
