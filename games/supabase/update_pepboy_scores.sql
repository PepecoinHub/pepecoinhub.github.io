-- PEP Boy 98 · ALL TIME (owner, 2026-12-23): a top 10 of all time for each of the nine real games, with names.
-- Only the original cartridges count: #0001-0006 (the six PEPmas / Classic games) and 10000-10002 (the three New Year
-- ones). The other numbers are remixes of the same six and have no table.
-- One row per player and game: the best run. Its own table, so a busy evening on PEP Boy never uses up the hourly limit of
-- LEADERS (games.arcade_scores) and never touches Passport stamps.
-- The run is played in the browser, so the server can only refuse what cannot be true (the most points a stage can give, the
-- least time a stage takes) and slow down floods. For fun and glory: never tie PEP or a stamp to this table.
-- Safe to run more than once. To take a score off the board: delete from games.pepboy_scores where cart = 1 and nick = '...';
begin;

create table if not exists games.pepboy_scores (
  cart     integer not null check (cart between 1 and 6 or cart between 10000 and 10002),
  player   text not null,                         -- the Discord account id, or 'n:' and the guest's nickname
  nick     text not null,
  score    integer not null check (score between 1 and 999999),
  ms       integer not null,
  stage    integer not null,
  verified boolean not null,
  user_id  uuid references auth.users(id) on delete cascade,
  ip_hash  text,
  at       timestamptz not null default now(),
  primary key (cart, player)
);
create index if not exists pepboy_scores_top on games.pepboy_scores (cart, score desc, at);
create index if not exists pepboy_scores_ip on games.pepboy_scores (ip_hash, at);
create index if not exists pepboy_scores_uid on games.pepboy_scores (user_id);
-- Browser roles never touch the table, only the two functions below.
alter table games.pepboy_scores enable row level security;
revoke all on games.pepboy_scores from public, anon, authenticated;

-- The most points a run that ended in stage s can have: every stage up to s cleared with everything in it, plus two more
-- tries of the last one (time up starts a stage again). Numbers from the rules in docs/pepboy/index.html.
create or replace function games.pepboy_cap(p_cart integer, s integer) returns bigint
language sql immutable set search_path = '' as $$
  select case p_cart
    when 4     then 11000                                          -- Pond Rush: one race
    when 10002 then 11000                                          -- The Morning After: six stages, one clock
    when 6     then 1350::bigint * s + 400::bigint * s * (s + 1) / 2                    -- Duck Duty
    when 10000 then 9000::bigint * s                                                    -- Brick Party
    when 10001 then 9000::bigint * s + 320::bigint * s * (s + 1) / 2                    -- Firework Fren
    else a::bigint * (s + 2) + 250::bigint * s * (s + 1) / 2 + 500::bigint * s end
  from (select case p_cart when 1 then 10600 when 2 then 5300 when 3 then 7600 else 4300 end as a) t
$$;
revoke all on function games.pepboy_cap(integer, integer) from public, anon, authenticated;

create or replace function public.gry_pepboy_submit(p_cart integer, p_nick text, p_score integer, p_ms integer, p_stage integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  d jsonb := case when u is null then null else games.discord_identity(u) end;
  ip text := games.client_ip_hash();
  v_nick text := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g'));
  who text; best integer; place integer; n integer;
  least_ms integer := case p_cart when 1 then 5000 when 2 then 2500 when 3 then 3500 when 5 then 3000 when 6 then 2000
                                  when 10000 then 3000 when 10001 then 4000 when 10002 then 8000 else 0 end;
begin
  if p_cart is null or not (p_cart between 1 and 6 or p_cart between 10000 and 10002) then raise exception 'No table for this cartridge'; end if;
  if p_score is null or p_score < 1 or p_score > 999999 then raise exception 'Nothing to save'; end if;
  if p_ms is null or p_ms < 1000 or p_ms > 6 * 3600 * 1000 then raise exception 'That run was too short or too long'; end if;
  if p_stage is null or p_stage < 1 or p_stage > 2000 or (p_cart = 4 and p_stage > 1) or (p_cart = 10002 and p_stage > 6)
     or p_ms < (p_stage - 1) * least_ms or p_score > games.pepboy_cap(p_cart, p_stage) then
    raise exception 'That score does not add up'; end if;

  if d is not null then
    v_nick := left(coalesce(nullif(btrim(d->>'name'), ''), 'Discord fren'), 32); who := u::text;
  else
    if char_length(v_nick) < 2 or char_length(v_nick) > 20 or v_nick !~ '^[A-Za-z0-9 _.\-]+$' then
      raise exception 'Nickname: 2 to 20 letters, digits, spaces, _ . -'; end if;
    if games.is_profane(v_nick) then raise exception 'Pick a different nickname'; end if;
    if exists (select 1 from games.pepboy_scores s where s.verified and lower(s.nick) = lower(v_nick))
       or exists (select 1 from games.arcade_scores s where s.verified and lower(s.nick) = lower(v_nick)) then
      raise exception 'That nickname belongs to a Discord player. Pick another'; end if;
    who := 'n:' || lower(v_nick);
  end if;

  select s.score into best from games.pepboy_scores s where s.cart = p_cart and s.player = who;
  if best is null or p_score > best then
    -- at most 20 saved bests in 10 minutes from one network or account (nine games, a family at one table)
    select count(*) into n from games.pepboy_scores s
     where s.at > now() - interval '10 minutes' and (s.user_id = u or s.ip_hash is not distinct from ip);
    if n >= (case when ip is null then 60 else 20 end) then raise exception 'Slow down a little, fren'; end if;
    insert into games.pepboy_scores as t (cart, player, nick, score, ms, stage, verified, user_id, ip_hash)
    values (p_cart, who, v_nick, p_score, p_ms, p_stage, d is not null, case when d is not null then u end, ip)
    on conflict (cart, player) do update
      set nick = excluded.nick, score = excluded.score, ms = excluded.ms, stage = excluded.stage, ip_hash = excluded.ip_hash, at = now()
      where excluded.score > t.score;
    best := p_score;
    -- guests can invent names without end: only the best 1000 of a game are kept
    delete from games.pepboy_scores s where s.cart = p_cart and s.player in (
      select x.player from games.pepboy_scores x where x.cart = p_cart order by x.score desc, x.at offset 1000);
  end if;
  select 1 + count(*) into place from games.pepboy_scores s where s.cart = p_cart and s.score > best;
  return jsonb_build_object('cart', p_cart, 'nick', v_nick, 'verified', d is not null, 'best', best, 'place', place);
end $$;
revoke all on function public.gry_pepboy_submit(integer, text, integer, integer, integer) from public;
grant execute on function public.gry_pepboy_submit(integer, text, integer, integer, integer) to anon, authenticated;

-- All tables in one answer: {"top": {"1": [{nick, score, verified, mine}, ...], ...}, "me": {"1": {"score", "place"}, ...}}.
-- me is only for the Discord player who asks. No ids, no networks.
create or replace function public.gry_pepboy_top() returns jsonb
language sql stable security definer set search_path = '' as $$
  with ranked as (
    select s.cart, s.nick, s.score, s.verified, s.at, coalesce(s.user_id = auth.uid(), false) as mine,
           row_number() over (partition by s.cart order by s.score desc, s.at) as r,
           rank() over (partition by s.cart order by s.score desc) as place
      from games.pepboy_scores s
  )
  select jsonb_build_object(
    'top', coalesce((select jsonb_object_agg(c.cart, c.rows) from (
        select t.cart, jsonb_agg(jsonb_build_object('nick', t.nick, 'score', t.score, 'verified', t.verified, 'mine', t.mine) order by t.r) as rows
          from ranked t where t.r <= 10 group by t.cart) c), '{}'::jsonb),
    'me', coalesce((select jsonb_object_agg(m.cart, jsonb_build_object('score', m.score, 'place', m.place)) from ranked m where m.mine), '{}'::jsonb))
$$;
revoke all on function public.gry_pepboy_top() from public;
grant execute on function public.gry_pepboy_top() to anon, authenticated;
commit;
