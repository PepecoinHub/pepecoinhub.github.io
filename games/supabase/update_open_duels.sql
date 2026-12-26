-- Pond Bulletin: every open challenge in one place (owner, 2026-12-22). Safe to run again. Adds one read-only function,
-- no tables and no changes to existing data.
-- PEP Boy and Pond Golf challenges live in the LAN Party chat ([pep:cart:score], [golf:round id]) for 24 hours. The board
-- shows them from there, so deleting the message in the chat also takes the challenge off the board.
-- update_pepbros_shadows.sql (26 Dec 2026) has the newer version of this function: after running this file run that one too.
begin;
create or replace function public.gry_open_duels() returns jsonb
language sql stable security definer set search_path = '' as $$
  with msg as (
    select c.id, c.user_id, c.nick, c.verified, c.created_at,
           regexp_match(c.body, '\[pep:([0-9]{1,5}):([0-9]{1,6})\]') as p,
           (regexp_match(c.body, '\[golf:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]', 'i'))[1] as g
      from games.lobby_chat c
     where c.hidden_at is null and c.created_at > now() - interval '24 hours' and (c.body like '%[pep:%' or c.body ilike '%[golf:%')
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
  )
  select jsonb_build_object(
    'pep', coalesce((select jsonb_agg(jsonb_build_object('cart', q.cart, 'score', q.score, 'nick', q.nick, 'verified', q.verified, 'n', q.n,
             'mine', coalesce(q.user_id = auth.uid(), false), 'at', q.created_at) order by q.created_at desc)
             from (select * from pep order by created_at desc limit 12) q), '[]'::jsonb),
    'golf', coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'strokes', q.strokes, 'nick', q.nick, 'verified', q.verified,
             'mine', coalesce(q.user_id = auth.uid(), false), 'at', q.created_at) order by q.strokes, q.created_at)
             from (select * from golf order by strokes, created_at limit 12) q), '[]'::jsonb))
$$;
revoke all on function public.gry_open_duels() from public;
grant execute on function public.gry_open_duels() to anon, authenticated;
commit;
