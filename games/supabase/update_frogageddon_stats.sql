-- FROGAGEDDON online: every player's record (wins, losses, draws) and the stats of every online match.
-- Needs update_frogageddon_online.sql first. Run once in the Supabase SQL editor. Safe to run again.
--
-- Each finished game in a room is one row in games.fg_results, keyed by the room code and the match id the host
-- picks when the match starts (setup.mid). Both browsers report the end; the first report counts and the second one
-- only reads it back. The players' records in games.fg_players grow in the same transaction.
-- The peer is trusted for its own turns (see update_frogageddon_online.sql), so the record is for bragging only:
-- nothing here gives prizes, stamps or PEP.

create table if not exists games.fg_results (
  code text not null,
  mid text not null check (mid ~ '^[a-z0-9]{6,16}$'),
  host_id uuid not null,
  guest_id uuid not null,
  host_nick text not null,
  guest_nick text not null,
  winner smallint check (winner in (0, 1)),          -- 0 host, 1 guest, null draw
  reason text not null check (reason in ('win','draw','forfeit','left')),
  reporter uuid not null,
  stats jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (code, mid)
);
create index if not exists fg_results_host_idx on games.fg_results(host_id, created_at desc);
create index if not exists fg_results_guest_idx on games.fg_results(guest_id, created_at desc);
alter table games.fg_results enable row level security;          -- no policies: only the functions below
revoke all on games.fg_results from public, anon, authenticated;

create table if not exists games.fg_players (
  user_id uuid primary key,
  nick text not null,
  played int not null default 0,
  wins int not null default 0,
  losses int not null default 0,
  draws int not null default 0,
  damage bigint not null default 0,      -- damage dealt by this player's frogs to the other team
  kos int not null default 0,            -- enemy frogs this player's frogs knocked out
  best_hit int not null default 0,       -- the biggest single shot
  streak int not null default 0,         -- wins in a row now
  best_streak int not null default 0,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
alter table games.fg_players enable row level security;
revoke all on games.fg_players from public, anon, authenticated;

-- results are kept for 90 days (the records stay)
create or replace function games.fg_results_cleanup() returns void
language sql security definer set search_path = '' as $$
  delete from games.fg_results where created_at < now() - interval '90 days';
$$;
revoke all on function games.fg_results_cleanup() from public, anon, authenticated;

-- What a browser sent, rebuilt from scratch: only known keys, numbers clamped, names cut. Anything else is dropped.
create or replace function games.fg_clean_stats(s jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  o jsonb := '{}'::jsonb; t jsonb; f jsonb; teams jsonb := '[]'::jsonb; frogs jsonb := '[]'::jsonb;
begin
  if s is null or jsonb_typeof(s) <> 'object' then return o; end if;
  if jsonb_typeof(s->'teams') = 'array' then
    for t in select value from jsonb_array_elements(s->'teams') limit 2 loop
      teams := teams || jsonb_build_array(jsonb_build_object(
        'dmg',   least(greatest(coalesce(case when jsonb_typeof(t->'dmg') = 'number' then (t->>'dmg')::numeric end, 0), 0), 5000)::int,
        'kos',   least(greatest(coalesce(case when jsonb_typeof(t->'kos') = 'number' then (t->>'kos')::numeric end, 0), 0), 8)::int,
        'shots', least(greatest(coalesce(case when jsonb_typeof(t->'shots') = 'number' then (t->>'shots')::numeric end, 0), 0), 500)::int));
    end loop;
  end if;
  while jsonb_array_length(teams) < 2 loop teams := teams || jsonb_build_array(jsonb_build_object('dmg', 0, 'kos', 0, 'shots', 0)); end loop;
  o := o || jsonb_build_object('teams', teams);
  o := o || jsonb_build_object(
    'turns', least(greatest(coalesce(case when jsonb_typeof(s->'turns') = 'number' then (s->>'turns')::numeric end, 0), 0), 2000)::int,
    'secs',  least(greatest(coalesce(case when jsonb_typeof(s->'secs') = 'number' then (s->>'secs')::numeric end, 0), 0), 36000)::int,
    'map',   left(regexp_replace(coalesce(case when jsonb_typeof(s->'map') = 'string' then s->>'map' end, ''), '[^a-z0-9_-]', '', 'g'), 16),
    'per',   least(greatest(coalesce(case when jsonb_typeof(s->'per') = 'number' then (s->>'per')::numeric end, 0), 0), 6)::int);
  if jsonb_typeof(s->'best') = 'object' then
    o := o || jsonb_build_object('best', jsonb_build_object(
      'dmg', least(greatest(coalesce(case when jsonb_typeof(s->'best'->'dmg') = 'number' then (s->'best'->>'dmg')::numeric end, 0), 0), 1000)::int,
      'name', left(coalesce(case when jsonb_typeof(s->'best'->'name') = 'string' then s->'best'->>'name' end, ''), 18),
      'team', case when s->'best'->>'team' in ('0','1') then (s->'best'->>'team')::int end,
      'weapon', left(regexp_replace(coalesce(case when jsonb_typeof(s->'best'->'weapon') = 'string' then s->'best'->>'weapon' end, ''), '[^A-Za-z0-9 _.''-]', '', 'g'), 24)));
  end if;
  if jsonb_typeof(s->'frogs') = 'array' then
    for f in select value from jsonb_array_elements(s->'frogs') limit 12 loop
      if jsonb_typeof(f) <> 'object' then continue; end if;
      frogs := frogs || jsonb_build_array(jsonb_build_object(
        'n', left(coalesce(case when jsonb_typeof(f->'n') = 'string' then f->>'n' end, ''), 18),
        't', case when f->>'t' = '1' then 1 else 0 end,
        'd', least(greatest(coalesce(case when jsonb_typeof(f->'d') = 'number' then (f->>'d')::numeric end, 0), 0), 2000)::int,
        'o', least(greatest(coalesce(case when jsonb_typeof(f->'o') = 'number' then (f->>'o')::numeric end, 0), 0), 2000)::int,
        'k', least(greatest(coalesce(case when jsonb_typeof(f->'k') = 'number' then (f->>'k')::numeric end, 0), 0), 8)::int,
        'a', case when jsonb_typeof(f->'a') = 'boolean' then f->'a' else 'false'::jsonb end));
    end loop;
    o := o || jsonb_build_object('frogs', frogs);
  end if;
  return o;
end $$;
revoke all on function games.fg_clean_stats(jsonb) from public, anon, authenticated;

create or replace function games.fg_record(u uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('nick', p.nick, 'played', p.played, 'wins', p.wins, 'losses', p.losses, 'draws', p.draws,
      'damage', p.damage, 'kos', p.kos, 'best_hit', p.best_hit, 'streak', p.streak, 'best_streak', p.best_streak)
    from games.fg_players p where p.user_id = u),
    jsonb_build_object('played', 0, 'wins', 0, 'losses', 0, 'draws', 0, 'damage', 0, 'kos', 0, 'best_hit', 0, 'streak', 0, 'best_streak', 0));
$$;
revoke all on function games.fg_record(uuid) from public, anon, authenticated;

-- the answer to both players: this game, both records and the score of the room (all games played in it)
create or replace function games.fg_result_view(r games.fg_results, recorded boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('recorded', recorded, 'code', r.code, 'mid', r.mid, 'winner', r.winner, 'reason', r.reason,
    'stats', r.stats, 'created_at', r.created_at,
    'players', jsonb_build_array(games.fg_record(r.host_id) || jsonb_build_object('nick', r.host_nick, 'team', 0),
                                 games.fg_record(r.guest_id) || jsonb_build_object('nick', r.guest_nick, 'team', 1)),
    'room', (select jsonb_build_object('games', count(*), 'host', count(*) filter (where x.winner = 0),
                                       'guest', count(*) filter (where x.winner = 1), 'draws', count(*) filter (where x.winner is null))
               from games.fg_results x where x.code = r.code));
$$;
revoke all on function games.fg_result_view(games.fg_results, boolean) from public, anon, authenticated;

-- A player reports how a game in their room ended.
-- p_mid: the match id from the setup (the host picks it when the match starts; the guest got it with the setup).
-- p_reason: 'win' (p_winner 0 host / 1 guest), 'draw', 'left' (the caller gave up: the other player wins),
-- 'forfeit' (the other player was gone and the caller claimed the win). p_stats: the battle report (cleaned here).
create or replace function public.gry_fg_result(p_code text, p_mid text, p_winner int, p_reason text default 'win', p_stats jsonb default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid(); m games.fg_matches; r games.fg_results; my int; w int := p_winner; why text := coalesce(p_reason, 'win');
  st jsonb; v_mid text := lower(trim(coalesce(p_mid, ''))); t int; v_uid uuid; nk text; won boolean; lost boolean; hit int;
begin
  if u is null then raise exception 'Log on first (Discord or guest)'; end if;
  if v_mid !~ '^[a-z0-9]{6,16}$' then raise exception 'Unknown match'; end if;
  if why not in ('win','draw','forfeit','left') then raise exception 'Unknown result'; end if;
  select * into m from games.fg_matches where code = upper(trim(coalesce(p_code, ''))) for update;
  if not found then raise exception 'No room with that code'; end if;
  my := case when u = m.host_id then 0 when u = m.guest_id then 1 else null end;
  if my is null then raise exception 'You are not playing in this room'; end if;
  -- the same game reported again (the other browser, or a retry): read it back
  select * into r from games.fg_results where code = m.code and mid = v_mid;
  if found then return games.fg_result_view(r, false); end if;
  if m.guest_id is null or m.status not in ('playing', 'finished') or m.started_at is null then raise exception 'This room has no match to report'; end if;
  if m.status = 'finished' and m.finished_at < now() - interval '10 minutes' then raise exception 'This room is closed'; end if;
  -- a real game takes a while; a flood of results from one room is not one
  if exists (select 1 from games.fg_results x where x.code = m.code and x.created_at > now() - interval '20 seconds') then
    raise exception 'Slow down: one result at a time'; end if;
  if (select count(*) from games.fg_results x where x.code = m.code) >= 60 then raise exception 'This room has played enough. Open a new one!'; end if;
  if why = 'left' then w := 1 - my; elsif why = 'forfeit' then w := my; elsif why = 'draw' then w := null; end if;
  if why = 'win' and (w is null or w not in (0, 1)) then raise exception 'Unknown winner'; end if;
  st := games.fg_clean_stats(p_stats);
  perform games.fg_results_cleanup();
  insert into games.fg_results(code, mid, host_id, guest_id, host_nick, guest_nick, winner, reason, reporter, stats)
  values (m.code, v_mid, m.host_id, m.guest_id, m.host_nick, m.guest_nick, w, why, u, st) returning * into r;
  -- both records
  for t in 0..1 loop
    v_uid := case when t = 0 then m.host_id else m.guest_id end;
    nk := case when t = 0 then m.host_nick else m.guest_nick end;
    won := w is not null and w = t; lost := w is not null and w <> t;
    hit := case when (st->'best'->>'team')::int = t then coalesce((st->'best'->>'dmg')::int, 0) else 0 end;
    insert into games.fg_players as p (user_id, nick, played, wins, losses, draws, damage, kos, best_hit, streak, best_streak)
    values (v_uid, nk, 1, won::int, lost::int, (w is null)::int, coalesce((st->'teams'->t->>'dmg')::int, 0), coalesce((st->'teams'->t->>'kos')::int, 0),
            hit, won::int, won::int)
    on conflict (user_id) do update set
      nick = excluded.nick, played = p.played + 1, wins = p.wins + excluded.wins, losses = p.losses + excluded.losses,
      draws = p.draws + excluded.draws, damage = p.damage + excluded.damage, kos = p.kos + excluded.kos,
      best_hit = greatest(p.best_hit, excluded.best_hit),
      streak = case when won then p.streak + 1 else 0 end,
      best_streak = greatest(p.best_streak, case when won then p.streak + 1 else 0 end),
      last_at = now();
  end loop;
  return games.fg_result_view(r, true);
end $$;

-- my record (and my last 10 online games), for the game menu
create or replace function public.gry_fg_me() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then return null; end if;
  return games.fg_record(u) || jsonb_build_object('recent', coalesce((
    select jsonb_agg(jsonb_build_object('vs', case when x.host_id = u then x.guest_nick else x.host_nick end,
             'won', x.winner is not null and x.winner = case when x.host_id = u then 0 else 1 end,
             'draw', x.winner is null, 'reason', x.reason, 'at', x.created_at) order by x.created_at desc)
    from (select * from games.fg_results where host_id = u or guest_id = u order by created_at desc limit 10) x), '[]'::jsonb));
end $$;

-- the best online frogs: most wins (at least 3 games), for the menu and the Gazette
create or replace function public.gry_fg_top(p_limit int default 10) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nick', nick, 'played', played, 'wins', wins, 'losses', losses, 'draws', draws, 'kos', kos)
                            order by wins desc, losses asc, played desc), '[]'::jsonb)
  from (select * from games.fg_players where played >= 3 order by wins desc, losses asc, played desc
        limit least(greatest(coalesce(p_limit, 10), 1), 25)) q;
$$;

revoke all on function public.gry_fg_result(text, text, int, text, jsonb) from public, anon;
revoke all on function public.gry_fg_me() from public, anon;
revoke all on function public.gry_fg_top(int) from public;
grant execute on function public.gry_fg_result(text, text, int, text, jsonb) to authenticated;
grant execute on function public.gry_fg_me() to authenticated;
grant execute on function public.gry_fg_top(int) to anon, authenticated;
