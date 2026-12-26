-- Pepe Bros (PEP Boy 98) · shadow races (owner, 2026-12-26): a finished stage becomes a link, and a fren who opens it runs
-- against the shadow of that run. Run update_pepbros_scores.sql and update_open_duels.sql before this one.
-- A shadow is the way the frog went: 15 spots a second (x, y and pose in one number), written by the player's own console,
-- so it is for fun and never for PEP. The name, the time and the points pass the same checks as the TOP 10
-- (gry_pepbros_submit), and the run goes into the TOP 10 on the way.
-- Kept for 60 days. Nobody lists them: a shadow is found by its number, from the link or from LAN Party.
-- Safe to run more than once. To take one down: delete from games.pepbros_shadows where id = '...';
begin;

create table if not exists games.pepbros_shadows (
  id       text primary key default left(replace(gen_random_uuid()::text, '-', ''), 12),
  stage    integer not null check (stage between 1 and 15),
  player   text not null,                         -- the Discord account id, or 'n:' and the guest's nickname
  nick     text not null,
  verified boolean not null,
  user_id  uuid references auth.users(id) on delete cascade,
  ip_hash  text,
  score    integer not null,
  ms       integer not null,
  bros     integer not null check (bros between 0 and 3),
  path     integer[] not null,
  at       timestamptz not null default now()
);
create unique index if not exists pepbros_shadows_run on games.pepbros_shadows (player, stage, ms, score, bros);
create index if not exists pepbros_shadows_at on games.pepbros_shadows (at);
create index if not exists pepbros_shadows_ip on games.pepbros_shadows (ip_hash, at);
create index if not exists pepbros_shadows_uid on games.pepbros_shadows (user_id);
-- Browser roles never touch the table, only the functions below.
alter table games.pepbros_shadows enable row level security;
revoke all on games.pepbros_shadows from public, anon, authenticated;

create or replace function public.gry_pepbros_shadow_save(p_stage integer, p_nick text, p_score integer, p_ms integer, p_bros integer, p_path integer[])
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  u uuid := auth.uid(); ip text := games.client_ip_hash();
  r jsonb; who text; v_id text; n integer; c integer := coalesce(cardinality(p_path), 0);
begin
  if p_bros is null or p_bros < 0 or p_bros > 3 or p_ms is null or p_ms > 600000 or array_ndims(p_path) is distinct from 1
     or abs(c - p_ms * 15 / 1000) > 3
     or exists (select 1 from unnest(p_path) x where x is null or x < 0 or x >= 9000000) then
    raise exception 'That shadow does not add up'; end if;
  r := public.gry_pepbros_submit(p_stage, p_nick, p_score, p_ms);   -- the name, the time and the points; refuses like the TOP 10
  who := case when (r->>'verified')::boolean then u::text else 'n:' || lower(r->>'nick') end;
  -- the same run shared twice is the same shadow
  select s.id into v_id from games.pepbros_shadows s where s.player = who and s.stage = p_stage and s.ms = p_ms and s.score = p_score and s.bros = p_bros;
  if v_id is null then
    select count(*) into n from games.pepbros_shadows s where s.at > now() - interval '1 day' and (s.user_id = u or s.ip_hash is not distinct from ip);
    if n >= (case when ip is null then 300 else 60 end) then raise exception 'That is a lot of shadows for one day, fren'; end if;
    delete from games.pepbros_shadows s where s.at < now() - interval '60 days';
    insert into games.pepbros_shadows (stage, player, nick, verified, user_id, ip_hash, score, ms, bros, path)
    values (p_stage, who, r->>'nick', (r->>'verified')::boolean, case when (r->>'verified')::boolean then u end, ip, p_score, p_ms, p_bros, p_path)
    on conflict (player, stage, ms, score, bros) do update set at = excluded.at
    returning id into v_id;
  end if;
  return jsonb_build_object('id', v_id, 'stage', p_stage, 'nick', r->>'nick', 'ms', p_ms, 'bros', p_bros);
end $$;
revoke all on function public.gry_pepbros_shadow_save(integer, text, integer, integer, integer, integer[]) from public;
grant execute on function public.gry_pepbros_shadow_save(integer, text, integer, integer, integer, integer[]) to anon, authenticated;

-- One shadow by its number, or null when it is gone. No ids of people, no networks.
create or replace function public.gry_pepbros_shadow(p_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'stage', s.stage, 'nick', s.nick, 'verified', s.verified, 'score', s.score, 'ms', s.ms, 'bros', s.bros,
                            'path', to_jsonb(s.path), 'mine', coalesce(s.user_id = auth.uid(), false))
    from games.pepbros_shadows s where s.id = p_id
$$;
revoke all on function public.gry_pepbros_shadow(text) from public;
grant execute on function public.gry_pepbros_shadow(text) to anon, authenticated;

-- Pond Bulletin: the function of update_open_duels.sql with the shadow races added ([bros:shadow id] in the chat).
create or replace function public.gry_open_duels() returns jsonb
language sql stable security definer set search_path = '' as $$
  with msg as (
    select c.id, c.user_id, c.nick, c.verified, c.created_at,
           regexp_match(c.body, '\[pep:([0-9]{1,5}):([0-9]{1,6})\]') as p,
           (regexp_match(c.body, '\[golf:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]', 'i'))[1] as g,
           (regexp_match(c.body, '\[bros:([0-9a-f]{12})\]'))[1] as b
      from games.lobby_chat c
     where c.hidden_at is null and c.created_at > now() - interval '24 hours' and (c.body like '%[pep:%' or c.body ilike '%[golf:%' or c.body like '%[bros:%')
  ), pep as (   -- one note per cartridge: the score to beat right now
    select distinct on ((p[1])::int) (p[1])::int as cart, (p[2])::int as score, nick, verified, user_id, created_at,
           count(*) over (partition by (p[1])::int) as n
      from msg where p is not null and (p[2])::int > 0
     order by (p[1])::int, (p[2])::int desc, created_at
  ), golf as (  -- one note per player: their best round of today's course
    select distinct on (r.user_id) r.id, r.nick, r.verified, r.user_id, r.strokes, m.created_at
      from msg m join games.golf_rounds r on r.id = m.g::uuid and r.user_id = m.user_id
     where m.g is not null and r.day = games.pond_day()
     order by r.user_id, r.strokes, m.created_at desc
  ), bros as (  -- one note per stage of Pepe Bros: the fastest shadow posted today
    select distinct on (s.stage) s.id, s.stage, s.ms, s.bros, s.nick, s.verified, s.user_id, m.created_at
      from msg m join games.pepbros_shadows s on s.id = m.b
     where m.b is not null
     order by s.stage, s.bros desc, s.ms, m.created_at
  )
  select jsonb_build_object(
    'pep', coalesce((select jsonb_agg(jsonb_build_object('cart', q.cart, 'score', q.score, 'nick', q.nick, 'verified', q.verified, 'n', q.n,
             'mine', coalesce(q.user_id = auth.uid(), false), 'at', q.created_at) order by q.created_at desc)
             from (select * from pep order by created_at desc limit 12) q), '[]'::jsonb),
    'golf', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'strokes', q.strokes, 'nick', q.nick, 'verified', q.verified,
             'mine', coalesce(q.user_id = auth.uid(), false), 'at', q.created_at) order by q.strokes, q.created_at)
             from (select * from golf order by strokes, created_at limit 12) q), '[]'::jsonb),
    'bros', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'stage', q.stage, 'ms', q.ms, 'bros', q.bros, 'nick', q.nick, 'verified', q.verified,
             'mine', coalesce(q.user_id = auth.uid(), false), 'at', q.created_at) order by q.created_at desc)
             from (select * from bros order by created_at desc limit 15) q), '[]'::jsonb))
$$;
revoke all on function public.gry_open_duels() from public;
grant execute on function public.gry_open_duels() to anon, authenticated;
commit;
