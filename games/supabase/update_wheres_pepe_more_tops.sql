-- Pepe Guesser: two more rankings next to Today and This week.
--   'last7' = the last 7 days (today and the 6 days before it, UTC), rolling
--   'all'   = all time (every puzzle ever played)
-- 'day' and 'week' (Monday 00:00 UTC) work exactly as before. Top 10 only, so each call stays tiny.
-- Run once in the Supabase SQL editor. Safe to run again. Grants stay as they are.
create or replace function public.gry_wp_top(p_scope text default 'day') returns jsonb
language sql stable security definer set search_path = '' as $$
with d as (select (now() at time zone 'utc')::date as today),
rows as (
select x.user_id, max(x.nick) nick, bool_or(x.verified) ver, max(x.ip_hash) ip, sum(x.points) pts, count(*) n, min(x.guessed_at - x.started_at) best_time
from games.wp_plays x join games.wp_puzzles q on q.id = x.puzzle_id, d
where x.guessed_at is not null
and (case p_scope
       when 'week'  then q.day between games.wp_monday(d.today) and d.today
       when 'last7' then q.day between d.today - 6 and d.today
       when 'all'   then true
       else q.day = d.today end)
group by x.user_id),
seen as (
select r.*, games.is_host_user(r.user_id) host from rows r),
one as (
select *, row_number() over (partition by case when ver then user_id::text else coalesce(ip, user_id::text) end order by pts desc, best_time) k
from seen
where not host or user_id = auth.uid())
select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('nick', nick, 'points', pts, 'played', n, 'verified', ver, 'hidden', host,
             'id', case when ver then games.lead_id(user_id) end)) order by pts desc, best_time), '[]'::jsonb)
from (select * from one where k = 1 order by pts desc, best_time limit 10) t
$$;
