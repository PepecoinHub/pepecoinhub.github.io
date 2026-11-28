-- PepeGochi FROG POST and the MORNING NOTE (owner, 2026-11-28).
-- Run in Supabase → SQL Editor (New query → paste everything → Run). One transaction, safe to run again, keeps all data.
-- Needs update_haze_tips.sql, update_haze_groups.sql, update_lilies.sql, update_wheres_pepe.sql, update_pep_spotted.sql,
-- update_gazette_newsroom.sql and schema.sql (games.tables) run first. Part of the PepeGochi launch package.
--
--  1. FROG POST: a Haze tip for a fren, not tied to a chat message. Until now a tip always belonged to one LAN Party
--     line (gry_haze_tip_begin), so a fren who had not written in the chat could not be tipped. gry_haze_tip_to()
--     makes the same intent for a chosen account: the same checks, limits and moderation as a chat tip, the
--     recipient's address from their verified link only. The payment is checked and confirmed by the unchanged
--     haze-wallet Edge Function (haze_tip_context / haze_tip_confirm do not look at the message), so nothing about
--     how money is verified changes. The row simply has message_id = null.
--  2. PARCELS: every confirmed tip or drop a fren receives (chat tips, Frog Post, Haze drops) is "delivered" by their
--     PepeGochi as a parcel on the taskbar until opened. Only payments confirmed after the frog first checked the
--     post count (no flood of old tips on launch day). The parcel shows the sender's nickname, amount, reaction and
--     note (already moderated when the tip was made), never an address.
--  3. MORNING NOTE: once a UTC day the frog says the one or two things worth knowing right now: a chess/checkers
--     move waiting, a Three Lilies rematch, today's Pepe Guesser not played yet (only for frens who played in the
--     last 14 days), a new Pond Gazette, new PEP Spotted finds. Read-only over existing tables; the browser decides
--     the wording and shows at most two items.
--
-- Cost on the free plan: gry_pepegochi_post is read at most once in 15 minutes while PondOS is open with a hatched
-- frog; gry_pepegochi_post_seen is one small write when a parcel is opened or the morning note is shown.

begin;

create table if not exists games.pepegochi_post (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  opened_at  timestamptz not null default clock_timestamp(),   -- parcels confirmed after this are unopened
  brief_day  date,                                             -- the UTC day the morning note was last shown
  brief_at   timestamptz                                       -- when it was shown (the Gazette "new since")
);
alter table games.pepegochi_post enable row level security;
revoke all on games.pepegochi_post from public, anon, authenticated;

-- ---------- 1. Frog Post: tip a chosen fren ----------
create or replace function public.gry_haze_tip_to(p_to uuid, p_amount text, p_reaction text, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := games.haze_require_user(); s games.haze_links; r games.haze_links; t games.haze_tips;
        n text := trim(coalesce(p_note, '')); nick text;
begin
  perform 1 from auth.users where id = u for no key update;
  if p_amount !~ '^[1-9][0-9]{0,13}$' or p_amount::numeric not between 100000000 and 10000000000000 then raise exception 'Choose between 1 and 100000 native PEP.'; end if;
  if p_reaction not in ('heart', 'applause', 'rocket') or length(n) > 160 or n ~ '[[:cntrl:]]' or n ~* '(https?://|www\.|discord\.gg)' then raise exception 'Choose a reaction and a short plain-text note.'; end if;
  if games.is_profane(n) or games.is_blocked(n) then raise exception 'Please choose a different note.'; end if;
  if exists (select 1 from games.lobby_mutes where user_id = u and until > clock_timestamp()) then raise exception 'Tipping is unavailable while muted.'; end if;
  if (select count(*) from games.haze_tips where sender = u and created_at > clock_timestamp() - interval '1 hour') >= 20 then raise exception 'Tip limit reached. Try again later.'; end if;
  if exists (select 1 from games.haze_tips where sender = u and created_at > clock_timestamp() - interval '10 seconds') then raise exception 'Wait 10 seconds before starting another tip.'; end if;
  if p_to is null or p_to = u or games.discord_identity(p_to) is null then raise exception 'Choose another Discord fren.'; end if;
  select * into s from games.haze_links where user_id = u;
  select * into r from games.haze_links where user_id = p_to;
  if s.address is null then raise exception 'Link your Haze wallet first.'; end if;
  if r.address is null then raise exception 'This fren has not linked a receiving wallet yet.'; end if;
  nick := coalesce((select pr.nick from games.profiles pr where pr.user_id = p_to), 'Fren');
  insert into games.haze_tips (sender, recipient, message_id, sender_address, recipient_address, sender_nick, recipient_nick, amount_atomic, reaction, note)
    values (u, p_to, null, s.address, r.address, coalesce((select pr.nick from games.profiles pr where pr.user_id = u), 'Fren'), nick, p_amount::numeric, p_reaction, n)
    returning * into t;
  return jsonb_build_object('id', t.id, 'sender', t.sender_address, 'address', t.recipient_address, 'recipient', t.recipient_nick,
    'amount_atomic', t.amount_atomic::text, 'reaction', t.reaction, 'note', t.note, 'created_at', t.created_at, 'expires_at', t.expires_at);
end $$;
revoke all on function public.gry_haze_tip_to(uuid, text, text, text) from public, anon;
grant execute on function public.gry_haze_tip_to(uuid, text, text, text) to authenticated;

-- ---------- 2 + 3. the frog's post: parcels, recent post, the morning note ----------
create or replace function games.pepegochi_received(u uuid) returns table (id text, kind text, sender text, amount_atomic numeric,
  reaction text, note text, txid text, at timestamptz, direct boolean)
language sql stable security definer set search_path = '' as $$
  select t.id::text, 'tip', t.sender_nick, t.amount_atomic, t.reaction, t.note, t.txid, t.confirmed_at, t.message_id is null
    from games.haze_tips t
   where t.recipient = u and t.confirmed_at is not null and t.confirmed_at > clock_timestamp() - interval '30 days'
  union all
  select g.id::text || ':' || r.ordinal, 'drop', g.creator, r.amount_atomic, null, coalesce(g.title, ''), g.txid, g.confirmed_at, false
    from games.haze_group_recipients r join games.haze_groups g on g.id = r.group_id
   where r.user_id = u and g.state = 'confirmed' and g.confirmed_at is not null and g.confirmed_at > clock_timestamp() - interval '30 days'
$$;
revoke all on function games.pepegochi_received(uuid) from public, anon, authenticated;

create or replace function games.pepegochi_brief(u uuid, since timestamptz) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare b jsonb := '{}'::jsonb; d date := (clock_timestamp() at time zone 'utc')::date; x record; n integer;
begin
  -- a board game waiting for this fren's move (a live table, touched in the last 2 days)
  select t.code, t.game into x from games.tables t
   where t.status = 'playing' and ((t.p1 = u and t.turn = 1) or (t.p2 = u and t.turn = 2))
     and coalesce(t.move_at, t.updated_at) > clock_timestamp() - interval '2 days'
   order by coalesce(t.move_at, t.updated_at) desc limit 1;
  if found then b := b || jsonb_build_object('move', jsonb_build_object('code', x.code, 'game', x.game)); end if;
  -- a Three Lilies rematch only this fren may accept
  select c.creator_nick into x from games.lily_challenges c
   where c.invitee = u and c.status = 'open' and c.expires_at > clock_timestamp() order by c.created_at desc limit 1;
  if found then b := b || jsonb_build_object('lilies', jsonb_build_object('from', x.creator_nick)); end if;
  -- today's Pepe Guesser, only for a fren who guessed in the last 14 days and has not guessed today
  select q.num into x from games.wp_puzzles q where q.day = d;
  if found and exists (select 1 from games.wp_plays p join games.wp_puzzles q on q.id = p.puzzle_id
                        where p.user_id = u and p.guessed_at is not null and q.day between d - 14 and d - 1)
           and not exists (select 1 from games.wp_plays p join games.wp_puzzles q on q.id = p.puzzle_id
                            where p.user_id = u and p.guessed_at is not null and q.day = d) then
    b := b || jsonb_build_object('guesser', jsonb_build_object('num', x.num));
  end if;
  -- a Pond Gazette issue published since the last morning note (at most 3 days back)
  select g.num, g.title into x from games.gazette_issues g
   where g.published_at is not null and g.published_at <= clock_timestamp()
     and g.published_at > greatest(coalesce(since, '-infinity'::timestamptz), clock_timestamp() - interval '3 days')
   order by g.num desc limit 1;
  if found then b := b || jsonb_build_object('gazette', jsonb_build_object('num', x.num, 'title', x.title)); end if;
  -- PEP Spotted finds by other frens in the last 24 hours
  select count(*) into n from games.pep_spotted s
   where s.hidden_at is null and s.user_id <> u and s.created_at > clock_timestamp() - interval '24 hours';
  if n > 0 then b := b || jsonb_build_object('spotted', jsonb_build_object('count', n)); end if;
  return case when b = '{}'::jsonb then null else b end;
end $$;
revoke all on function games.pepegochi_brief(uuid, timestamptz) from public, anon, authenticated;

create or replace function public.gry_pepegochi_post() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); p games.pepegochi_post; d date := (clock_timestamp() at time zone 'utc')::date;
        parcels jsonb; recent jsonb; total integer;
begin
  if u is null or games.discord_identity(u) is null then raise exception 'Discord sign-in required.'; end if;
  insert into games.pepegochi_post (user_id) values (u) on conflict (user_id) do nothing;
  select * into p from games.pepegochi_post where user_id = u;
  select count(*), coalesce(jsonb_agg(v order by at desc) filter (where rn <= 5), '[]'::jsonb) into total, parcels
    from (select r.at, row_number() over (order by r.at desc) rn,
                 jsonb_build_object('id', r.id, 'kind', r.kind, 'from', r.sender, 'amount_atomic', r.amount_atomic::text, 'reaction', r.reaction,
                   'note', r.note, 'txid', r.txid, 'at', r.at, 'direct', r.direct) v
            from games.pepegochi_received(u) r where r.at > p.opened_at) z;
  select coalesce(jsonb_agg(v order by at desc), '[]'::jsonb) into recent
    from (select r.at, jsonb_build_object('id', r.id, 'kind', r.kind, 'from', r.sender, 'amount_atomic', r.amount_atomic::text, 'reaction', r.reaction,
                   'note', r.note, 'txid', r.txid, 'at', r.at, 'direct', r.direct) v
            from games.pepegochi_received(u) r order by r.at desc limit 8) z;
  return jsonb_build_object('day', d, 'unopened', total, 'parcels', parcels, 'recent', recent,
    'brief', case when p.brief_day is distinct from d then games.pepegochi_brief(u, p.brief_at) end);
end $$;
revoke all on function public.gry_pepegochi_post() from public, anon;
grant execute on function public.gry_pepegochi_post() to authenticated;

-- the parcels were opened (everything confirmed up to now) and/or today's morning note was shown
create or replace function public.gry_pepegochi_post_seen(p_parcels boolean default false, p_brief boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null or games.discord_identity(u) is null then raise exception 'Discord sign-in required.'; end if;
  insert into games.pepegochi_post (user_id) values (u) on conflict (user_id) do nothing;
  update games.pepegochi_post set
    opened_at = case when coalesce(p_parcels, false) then clock_timestamp() else opened_at end,
    brief_day = case when coalesce(p_brief, false) then (clock_timestamp() at time zone 'utc')::date else brief_day end,
    brief_at  = case when coalesce(p_brief, false) then clock_timestamp() else brief_at end
   where user_id = u;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.gry_pepegochi_post_seen(boolean, boolean) from public, anon;
grant execute on function public.gry_pepegochi_post_seen(boolean, boolean) to authenticated;

commit;

-- Check (all true):
-- select to_regprocedure('public.gry_haze_tip_to(uuid,text,text,text)') is not null as tip_to,
--        to_regprocedure('public.gry_pepegochi_post()') is not null as post,
--        to_regprocedure('public.gry_pepegochi_post_seen(boolean,boolean)') is not null as post_seen,
--        to_regclass('games.pepegochi_post') is not null as post_table;
