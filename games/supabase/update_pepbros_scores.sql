-- Pepe Bros (PEP Boy 98) · TOP 10 (owner, 2026-12-26): a table for each of the 15 stages and one for the whole adventure.
-- Points and time together: the points hold a time bonus, and with the same points the faster run is higher. One row per
-- player and stage, the best run. The overall table adds up a player's stages. Boss Training has no table.
-- Its own table and functions: ALL TIME (games.pepboy_scores) is not touched.
-- The run is played in the browser, so the server can only refuse a run nobody can make and slow down floods.
-- For fun and glory: never tie PEP or a stamp to this table. Safe to run more than once.
-- To take a run off the board: delete from games.pepbros_scores where stage = 1 and nick = '...';
begin;

create table if not exists games.pepbros_scores (
  stage    integer not null check (stage between 1 and 15),
  player   text not null,                         -- the Discord account id, or 'n:' and the guest's nickname
  nick     text not null,
  score    integer not null check (score > 0),
  ms       integer not null check (ms > 0),
  verified boolean not null,
  user_id  uuid references auth.users(id) on delete cascade,
  ip_hash  text,
  at       timestamptz not null default now(),
  primary key (stage, player)
);
create index if not exists pepbros_scores_top on games.pepbros_scores (stage, score desc, ms, at);
create index if not exists pepbros_scores_player on games.pepbros_scores (player);
create index if not exists pepbros_scores_ip on games.pepbros_scores (ip_hash, at);
create index if not exists pepbros_scores_uid on games.pepbros_scores (user_id);
-- Browser roles never touch the table, only the two functions below.
alter table games.pepbros_scores enable row level security;
revoke all on games.pepbros_scores from public, anon, authenticated;

create or replace function public.gry_pepbros_submit(p_stage integer, p_nick text, p_score integer, p_ms integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  d jsonb := case when u is null then null else games.discord_identity(u) end;
  ip text := games.client_ip_hash();
  v_nick text := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g'));
  who text; best integer; best_ms integer; place integer; n integer;
  -- a little under the way to the bell at full speed with every dragonfly, belt and boss opening (tests/pepebros-4/floor.cjs)
  least_ms constant integer[] := array[11800, 9500, 16300, 11200, 9800, 16800, 26100, 26100, 37000, 33700, 33000, 44300, 39000, 38800, 54100];
  -- everything a stage holds: flies, bros, bubbles, every enemy in one combo, checkpoints and the boss (floor.cjs too)
  most constant integer[] := array[3300, 2500, 3960, 2660, 2320, 3860, 4680, 4560, 5900, 5220, 4960, 6540, 5700, 5200, 7060];
  target constant integer[] := array[23, 22, 36, 24, 22, 39, 44, 43, 69, 55, 54, 80, 62, 61, 95];   -- seconds, for the time bonus
begin
  if p_stage is null or p_stage < 1 or p_stage > 15 then raise exception 'No table for this stage'; end if;
  if p_ms is null or p_ms < least_ms[p_stage] or p_ms > 3600 * 1000 then raise exception 'That time does not add up'; end if;
  -- the bell 500, no retry 300, the time bonus: 1000 at the target, 20 a second
  if p_score is null or p_score < 1 or p_score > most[p_stage] + 800 + greatest(0, 1001 + (target[p_stage] * 1000 - p_ms) / 50) then
    raise exception 'That score does not add up'; end if;

  if d is not null then
    v_nick := left(coalesce(nullif(btrim(d->>'name'), ''), 'Discord fren'), 32); who := u::text;
  else
    if char_length(v_nick) < 2 or char_length(v_nick) > 20 or v_nick !~ '^[A-Za-z0-9 _.\-]+$' then
      raise exception 'Nickname: 2 to 20 letters, digits, spaces, _ . -'; end if;
    if games.is_profane(v_nick) then raise exception 'Pick a different nickname'; end if;
    if exists (select 1 from games.pepbros_scores s where s.verified and lower(s.nick) = lower(v_nick))
       or exists (select 1 from games.pepboy_scores s where s.verified and lower(s.nick) = lower(v_nick))
       or exists (select 1 from games.arcade_scores s where s.verified and lower(s.nick) = lower(v_nick)) then
      raise exception 'That nickname belongs to a Discord player. Pick another'; end if;
    who := 'n:' || lower(v_nick);
  end if;

  select s.score, s.ms into best, best_ms from games.pepbros_scores s where s.stage = p_stage and s.player = who;
  if best is null or p_score > best or (p_score = best and p_ms < best_ms) then
    -- at most 40 saved bests in 10 minutes from one network or account (fifteen stages, a family at one table)
    select count(*) into n from games.pepbros_scores s
     where s.at > now() - interval '10 minutes' and (s.user_id = u or s.ip_hash is not distinct from ip);
    if n >= (case when ip is null then 120 else 40 end) then raise exception 'Slow down a little, fren'; end if;
    insert into games.pepbros_scores as t (stage, player, nick, score, ms, verified, user_id, ip_hash)
    values (p_stage, who, v_nick, p_score, p_ms, d is not null, case when d is not null then u end, ip)
    on conflict (stage, player) do update
      set nick = excluded.nick, score = excluded.score, ms = excluded.ms, ip_hash = excluded.ip_hash, at = now()
      where excluded.score > t.score or (excluded.score = t.score and excluded.ms < t.ms);
    best := p_score; best_ms := p_ms;
    -- guests can invent names without end: only the best 1000 of a stage are kept
    delete from games.pepbros_scores s where s.stage = p_stage and s.player in (
      select x.player from games.pepbros_scores x where x.stage = p_stage order by x.score desc, x.ms, x.at offset 1000);
  end if;
  select 1 + count(*) into place from games.pepbros_scores s where s.stage = p_stage and (s.score > best or (s.score = best and s.ms < best_ms));
  return jsonb_build_object('stage', p_stage, 'nick', v_nick, 'verified', d is not null, 'score', best, 'ms', best_ms, 'place', place);
end $$;
revoke all on function public.gry_pepbros_submit(integer, text, integer, integer) from public;
grant execute on function public.gry_pepbros_submit(integer, text, integer, integer) to anon, authenticated;

-- All tables in one answer: {"stages": {"1": [{nick, score, ms, verified, mine}, ...], ...}, "all": [{nick, stages, score, ms, verified, mine}, ...],
-- "me": {"stages": {"1": {score, ms, place}, ...}, "all": {stages, score, ms, place}}}. me is only for the Discord player who asks. No ids, no networks.
create or replace function public.gry_pepbros_top() returns jsonb
language sql stable security definer set search_path = '' as $$
  with ranked as (
    select s.stage, s.nick, s.score, s.ms, s.verified, coalesce(s.user_id = auth.uid(), false) as mine,
           row_number() over (partition by s.stage order by s.score desc, s.ms, s.at) as r,
           rank() over (partition by s.stage order by s.score desc, s.ms) as place
      from games.pepbros_scores s
  ), sums as (
    select s.player, (array_agg(s.nick order by s.at desc))[1] as nick, bool_or(s.verified) as verified,
           bool_or(coalesce(s.user_id = auth.uid(), false)) as mine, count(*) as stages, sum(s.score) as score, sum(s.ms) as ms, max(s.at) as at
      from games.pepbros_scores s group by s.player
  ), overall as (
    select x.*, row_number() over (order by x.score desc, x.ms, x.at) as r, rank() over (order by x.score desc, x.ms) as place from sums x
  )
  select jsonb_build_object(
    'stages', coalesce((select jsonb_object_agg(c.stage, c.rows) from (
        select t.stage, jsonb_agg(jsonb_build_object('nick', t.nick, 'score', t.score, 'ms', t.ms, 'verified', t.verified, 'mine', t.mine) order by t.r) as rows
          from ranked t where t.r <= 10 group by t.stage) c), '{}'::jsonb),
    'all', coalesce((select jsonb_agg(jsonb_build_object('nick', o.nick, 'stages', o.stages, 'score', o.score, 'ms', o.ms, 'verified', o.verified, 'mine', o.mine) order by o.r)
          from overall o where o.r <= 10), '[]'::jsonb),
    'me', jsonb_build_object(
      'stages', coalesce((select jsonb_object_agg(m.stage, jsonb_build_object('score', m.score, 'ms', m.ms, 'place', m.place)) from ranked m where m.mine), '{}'::jsonb),
      'all', (select jsonb_build_object('stages', o.stages, 'score', o.score, 'ms', o.ms, 'place', o.place) from overall o where o.mine)))
$$;
revoke all on function public.gry_pepbros_top() from public;
grant execute on function public.gry_pepbros_top() to anon, authenticated;
commit;
