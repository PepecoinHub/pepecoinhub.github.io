-- Midnight in the Pond, statuses next to names, and Pond Golf (owner, 2026-12-07).
--
-- A "pond day" runs from midnight to midnight, Warsaw time (until 2026-12-08 it ran 22:00 to 22:00). At midnight the pond day that just ended gets one results card:
-- who won the most Curling, the Pond King of the day, the best Pepe Guesser, the best Pond Golf round, the Pepe
-- Guesser champion of the week, the Pepmas Drop, and how many new frogs came. Winners wear a status next to their
-- name for 24 hours (the weekly champion all week). Nothing runs on a timer: the first request after midnight makes
-- the card, exactly once.
--
-- Pond Golf: 3 new holes every pond day, made from the date by docs/games/js/golf-engine.js. The Edge Function
-- golf-round replays the shots with the same engine and only then calls public.gry_golf_record (service role only).
--
-- Run once in the Supabase SQL editor (safe to run again). Then deploy the Edge Function golf-round
-- (games/supabase/functions/golf-round, "Verify JWT" OFF, like human-pass).

-- ---------------------------------------------------------------------------------------------------------------
-- the pond day
create or replace function games.pond_day(ts timestamptz default now()) returns date
language sql stable set search_path = '' as $$ select (ts at time zone 'Europe/Warsaw')::date $$;
-- when a pond day starts (midnight Warsaw)
create or replace function games.pond_day_start(d date) returns timestamptz
language sql stable set search_path = '' as $$ select (d + time '00:00') at time zone 'Europe/Warsaw' $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Pond Golf
create table if not exists games.golf_rounds (
  id uuid primary key default gen_random_uuid(),
  day date not null,                       -- the pond day whose course was played
  user_id uuid not null,
  nick text not null,
  verified boolean not null default false,
  strokes int not null check (strokes between 3 and 30),
  holes int[] not null,
  shots jsonb not null,                    -- [[ [vx,vy], ... ], [..], [..]]: enough to replay the round (the ghost)
  ranked boolean not null default false,   -- the first round of the pond day counts on the leaderboard
  vs uuid references games.golf_rounds(id) on delete set null,   -- a challenge that was taken
  ip_hash text,
  created_at timestamptz not null default now()
);
create unique index if not exists golf_rounds_one_ranked on games.golf_rounds (day, user_id) where ranked;
create index if not exists golf_rounds_day on games.golf_rounds (day, strokes) where ranked;
create index if not exists golf_rounds_user on games.golf_rounds (user_id, created_at desc);
alter table games.golf_rounds enable row level security;   -- read and write only through the functions below

-- called by the Edge Function after it replayed the shots (service role only)
create or replace function public.gry_golf_record(p_user uuid, p_day date, p_nick text, p_holes int[], p_shots jsonb, p_vs uuid, p_ip text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare d jsonb := games.discord_identity(p_user); prof games.profiles; nick text := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g'));
        total int; has_ranked boolean; v games.golf_rounds; rid uuid; rk int; n_today int;
begin
  if p_user is null then raise exception 'Log on first'; end if;
  if p_day < games.pond_day() - 2 or p_day > games.pond_day() then raise exception 'That course is closed'; end if;
  if array_length(p_holes, 1) <> 3 then raise exception 'A round is 3 holes'; end if;
  total := p_holes[1] + p_holes[2] + p_holes[3];
  if d is not null then prof := games.ensure_profile(p_user, d, nick); nick := prof.nick;
  else
    if nick !~ '^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]{2,20}$' or games.is_profane(nick) then nick := 'Frog'; end if;
    if exists (select 1 from games.profiles where nick_key = games.nick_key(nick)) then nick := 'Frog'; end if;
  end if;
  select count(*) into n_today from games.golf_rounds where user_id = p_user and created_at > now() - interval '1 day';
  if n_today >= 30 then raise exception 'That is a lot of golf for one day. Come back tomorrow, fren.'; end if;
  if p_vs is not null then
    select * into v from games.golf_rounds where id = p_vs;
    if v.id is null then raise exception 'That challenge is gone'; end if;
    if v.day <> p_day then raise exception 'That challenge is on another course'; end if;
  end if;
  -- the first round of this pond day is the ranked one (a challenge taken first counts too)
  has_ranked := exists (select 1 from games.golf_rounds where day = p_day and user_id = p_user and ranked);
  insert into games.golf_rounds (day, user_id, nick, verified, strokes, holes, shots, ranked, vs, ip_hash)
  values (p_day, p_user, nick, d is not null, total, p_holes, p_shots, not has_ranked and p_day = games.pond_day(), p_vs, p_ip)
  returning id into rid;
  select count(*) + 1 into rk from games.golf_rounds where day = p_day and ranked and strokes < total;
  return jsonb_build_object('id', rid, 'strokes', total, 'holes', p_holes, 'ranked', not has_ranked and p_day = games.pond_day(),
    'rank', rk, 'nick', nick, 'vs', case when v.id is not null then jsonb_build_object('nick', v.nick, 'strokes', v.strokes, 'user_id', v.user_id) end);
end $$;
revoke all on function public.gry_golf_record(uuid, date, text, int[], jsonb, uuid, text) from public, anon, authenticated;
grant execute on function public.gry_golf_record(uuid, date, text, int[], jsonb, uuid, text) to service_role;

-- today's leaderboard (best ranked rounds) and my own ranked round
create or replace function public.gry_golf_board(p_day date default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  with d as (select coalesce(p_day, games.pond_day()) as day)
  select jsonb_build_object(
    'day', d.day, 'today', games.pond_day(),
    'players', (select count(*) from games.golf_rounds r where r.day = d.day and r.ranked),
    'top', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nick', t.nick, 'verified', t.verified, 'strokes', t.strokes, 'me', t.user_id = auth.uid()) order by t.strokes, t.created_at)
             from (select * from games.golf_rounds r where r.day = d.day and r.ranked order by r.strokes, r.created_at limit 10) t), '[]'::jsonb),
    'mine', (select jsonb_build_object('id', r.id, 'strokes', r.strokes, 'holes', r.holes,
               'rank', (select count(*) + 1 from games.golf_rounds x where x.day = d.day and x.ranked and x.strokes < r.strokes))
             from games.golf_rounds r where r.day = d.day and r.ranked and r.user_id = auth.uid()))
  from d $$;
grant execute on function public.gry_golf_board(date) to anon, authenticated;

-- one round, to play the same holes against its ghost (shots included)
create or replace function public.gry_golf_round(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'day', r.day, 'nick', r.nick, 'verified', r.verified, 'strokes', r.strokes, 'holes', r.holes,
    'shots', r.shots, 'mine', r.user_id = auth.uid(), 'open', r.day >= games.pond_day() - 2, 'at', r.created_at)
  from games.golf_rounds r where r.id = p_id $$;
grant execute on function public.gry_golf_round(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Midnight in the Pond
create table if not exists games.pond_nights (
  day date primary key,          -- the pond day that ended at midnight
  made_at timestamptz not null default now(),
  card jsonb not null
);
create table if not exists games.pond_status (
  day date not null,
  user_id uuid not null,
  nick text not null,
  badge text not null,           -- 🥌 👑 🔎 ⛳ 🏆
  label text not null,
  until timestamptz not null,
  primary key (day, user_id, badge)
);
alter table games.pond_nights enable row level security;
alter table games.pond_status enable row level security;

-- makes the card of the pond day that just ended, once (the first request after midnight does it)
create or replace function games.pond_night_make() returns void
language plpgsql security definer set search_path = '' as $$
declare dd date := games.pond_day() - 1; w0 timestamptz; w1 timestamptz; till timestamptz; c jsonb := '{}'::jsonb; x record; wk record;
begin
  if exists (select 1 from games.pond_nights where day = dd) then return; end if;
  perform pg_advisory_xact_lock(hashtext('pond-night'));
  if exists (select 1 from games.pond_nights where day = dd) then return; end if;
  w0 := games.pond_day_start(dd); w1 := games.pond_day_start(dd + 1); till := games.pond_day_start(dd + 2);

  -- 🥌 Curling: wins between two Discord players all count; a win that involves a guest counts once per opponent;
  -- a guest beating a guest does not count (guests are easy to make)
  create temp table _w on commit drop as
    select m.winner u, case when m.winner = m.creator then m.creator_nick else m.opponent_nick end nick,
           case when m.winner = m.creator then m.opponent else m.creator end loser
    from games.curl_matches m where m.completed_at >= w0 and m.completed_at < w1 and m.winner is not null and not coalesce(m.walkover, false);
  create temp table _cw on commit drop as
    select u, max(nick) nick, count(*) filter (where wd and ld) + count(distinct loser) filter (where not (wd and ld) and (wd or ld)) n
    from (select _w.*, exists (select 1 from games.profiles p where p.user_id = _w.u) wd, exists (select 1 from games.profiles p where p.user_id = _w.loser) ld from _w) t
    group by u;
  c := c || jsonb_build_object('curl_games', (select count(*) from games.curl_matches m where m.completed_at >= w0 and m.completed_at < w1));
  for x in select * from _cw where n > 0 and n = (select max(n) from _cw) loop
    insert into games.pond_status values (dd, x.u, coalesce((select nick from games.profiles where user_id = x.u), x.nick), '🥌', 'Curling Champ of the day · ' || x.n || ' wins', till) on conflict do nothing;
  end loop;
  c := c || jsonb_build_object('curl', (select coalesce(jsonb_agg(jsonb_build_object('nick', coalesce((select nick from games.profiles where user_id = u), nick), 'n', n)), '[]') from _cw where n > 0 and n = (select max(n) from _cw)));

  -- 👑 Pond King: most duels won against the king (players with a login only)
  create temp table _pk on commit drop as
    select d.user_id u, max(d.nick) nick, count(*) n from games.pk_duels d
    where d.created_at >= w0 and d.created_at < w1 and d.won and d.user_id is not null group by d.user_id;
  c := c || jsonb_build_object('pk_games', (select count(*) from games.pk_duels d where d.created_at >= w0 and d.created_at < w1));
  for x in select * from _pk where n = (select max(n) from _pk) loop
    insert into games.pond_status values (dd, x.u, coalesce((select nick from games.profiles where user_id = x.u), x.nick), '👑', 'Pond King of the day · ' || x.n || ' wins', till) on conflict do nothing;
  end loop;
  c := c || jsonb_build_object('pk', (select coalesce(jsonb_agg(jsonb_build_object('nick', coalesce((select nick from games.profiles where user_id = u), nick), 'n', n)), '[]') from _pk where n = (select max(n) from _pk)));

  -- 🔎 Pepe Guesser: best points on the puzzle of the day (the host does not compete, as on the leaderboard)
  create temp table _wp on commit drop as
    select pl.user_id u, max(pl.nick) nick, sum(pl.points) n from games.wp_plays pl join games.wp_puzzles q on q.id = pl.puzzle_id
    where q.day = (w1 at time zone 'utc')::date and pl.guessed_at is not null and pl.user_id is not null and not games.is_host_user(pl.user_id)
    group by pl.user_id;
  c := c || jsonb_build_object('wp_games', (select count(*) from _wp));
  for x in select * from _wp where n > 0 and n = (select max(n) from _wp) loop
    insert into games.pond_status values (dd, x.u, coalesce((select nick from games.profiles where user_id = x.u), x.nick), '🔎', 'Best Pepe Guesser of the day · ' || to_char(x.n, 'FM999,999') || ' pts', till) on conflict do nothing;
  end loop;
  c := c || jsonb_build_object('wp', (select coalesce(jsonb_agg(jsonb_build_object('nick', coalesce((select nick from games.profiles where user_id = u), nick), 'n', n)), '[]') from _wp where n > 0 and n = (select max(n) from _wp)));

  -- ⛳ Pond Golf: lowest ranked round on the course of this pond day
  create temp table _g on commit drop as select user_id u, nick, strokes n from games.golf_rounds where day = dd and ranked;
  c := c || jsonb_build_object('golf_games', (select count(*) from games.golf_rounds where created_at >= w0 and created_at < w1));
  for x in select * from _g where n = (select min(n) from _g) loop
    insert into games.pond_status values (dd, x.u, x.nick, '⛳', 'Pond Golf: best round of the day · ' || x.n || ' strokes', till) on conflict do nothing;
  end loop;
  c := c || jsonb_build_object('golf', (select coalesce(jsonb_agg(jsonb_build_object('nick', nick, 'n', n)), '[]') from _g where n = (select min(n) from _g)));

  -- 🏆 the Pepe Guesser champion of the last finished week wears it every day of the week after
  select * into wk from games.wp_weeks where winner_id is not null and week_start >= (w1 at time zone 'utc')::date - 13 order by week_start desc limit 1;
  if wk.winner_id is not null then
    insert into games.pond_status values (dd, wk.winner_id, coalesce((select nick from games.profiles where user_id = wk.winner_id), wk.winner_nick, 'Fren'), '🏆', 'Pepe Guesser of the week', till) on conflict do nothing;
    c := c || jsonb_build_object('week', jsonb_build_object('nick', coalesce((select nick from games.profiles where user_id = wk.winner_id), wk.winner_nick)));
  end if;

  -- 🎁 the last PEP Drop that closed in this pond day (Pepmas drops close exactly at midnight, so the end counts)
  select g.pool_pep, (select count(*) from games.gdrop_entries e where e.drop_id = g.id) n, g.title into x
    from games.gdrops g where g.closes_at > w0 and g.closes_at <= w1 order by g.closes_at desc limit 1;
  if found then c := c || jsonb_build_object('drop', jsonb_build_object('pep', x.pool_pep, 'frens', x.n, 'title', x.title)); end if;

  -- 🐸 the pond today (counts only; writing in the chat wins no status)
  c := c || jsonb_build_object(
    'new_frogs', (select count(*) from auth.users u where u.created_at >= w0 and u.created_at < w1),
    'new_discord', (select count(*) from games.profiles p where p.created_at >= w0 and p.created_at < w1),
    'chatters', (select count(distinct coalesce(l.user_id::text, l.ip_hash)) from games.lobby_chat l where l.created_at >= w0 and l.created_at < w1 and l.hidden_at is null),
    'messages', (select count(*) from games.lobby_chat l where l.created_at >= w0 and l.created_at < w1 and l.hidden_at is null));
  insert into games.pond_nights (day, card) values (dd, c || jsonb_build_object('day', dd)) on conflict do nothing;
  delete from games.pond_status where until < now() - interval '3 days';
end $$;
revoke all on function games.pond_night_make() from public, anon, authenticated;

-- the card of the last pond day and everyone's statuses that are still on (the chat calls this every few minutes)
create or replace function public.gry_pond_night() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n games.pond_nights;
begin
  begin perform games.pond_night_make(); exception when others then raise warning 'pond night: %', sqlerrm; end;
  select * into n from games.pond_nights order by day desc limit 1;
  return jsonb_build_object(
    'day', n.day, 'card', n.card, 'next', games.pond_day_start(games.pond_day() + 1),
    'status', coalesce((select jsonb_object_agg(s.user_id, s.b) from (
      select user_id, jsonb_agg(jsonb_build_object('b', badge, 'l', label) order by badge) b
      from (select distinct on (user_id, badge) * from games.pond_status where until > now() order by user_id, badge, day desc) z group by user_id) s), '{}'::jsonb));
end $$;
grant execute on function public.gry_pond_night() to anon, authenticated;

notify pgrst, 'reload schema';
