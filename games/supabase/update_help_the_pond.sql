-- HELP THE POND (owner, 9 Dec 2026): PEP Spotted becomes "Help the Pond today": the raids as before, plus
-- DAILY VOTES (Blockspot, CoinMarketCap, CoinGecko, Capitoday) and a one-time STARTER PACK (kept in the browser).
-- Run ONCE in Supabase → SQL Editor (New query → paste everything → Run), AFTER update_pep_spotted_raids.sql.
-- Safe to run again, keeps all data.
--
--  • "I voted": a signed-in fren (Discord or guest) ticks a vote site once per UTC day. Nobody can check a vote on
--    another website, so this is a tick, not proof. It earns nothing: no PEP, no points, no drop share.
--  • STREAK: days in a row with at least one vote or one raid (UTC days), shown next to the progress bar.
--  • POND TODAY: how many votes and raids the pond ticked today (public, numbers only).
--  The page works without this file too: it then keeps the ticks in the browser only and hides the pond numbers.
begin;

create table if not exists games.help_votes (
  user_id    uuid not null references auth.users(id) on delete cascade,
  target     text not null check (target in ('blockspot', 'cmc', 'coingecko', 'capitoday')),
  day        date not null default ((now() at time zone 'utc')::date),
  created_at timestamptz not null default now(),
  primary key (user_id, target, day)
);
create index if not exists help_votes_day on games.help_votes (day);
alter table games.help_votes enable row level security;   -- no policies: only through the functions below
revoke all on games.help_votes from public, anon, authenticated;

-- what the window shows: my ticks today and my streak (signed in only), the pond's numbers for today (everyone)
create or replace function public.gry_help_state() returns jsonb
language sql stable security definer set search_path = '' as $$
  with me as (select auth.uid() as id, (now() at time zone 'utc')::date as today),
  days as (
    select v.day from games.help_votes v, me where v.user_id = me.id
    union
    select (r.created_at at time zone 'utc')::date from games.pep_spotted_raids r, me where r.user_id = me.id
  ),
  runs as (select day, day + (row_number() over (order by day desc))::int as grp from days),
  top as (select day, grp from runs order by day desc limit 1)
  select jsonb_build_object(
    'day', (select today from me),
    'mine', coalesce((select jsonb_agg(v.target order by v.target) from games.help_votes v, me
                      where v.user_id = me.id and v.day = me.today), '[]'::jsonb),
    'streak', coalesce((select count(*) from runs, top, me
                        where runs.grp = top.grp and top.day >= me.today - 1), 0),
    'pond', jsonb_build_object(
      'votes', (select count(*) from games.help_votes v, me where v.day = me.today),
      'raids', (select count(*) from games.pep_spotted_raids r, me where (r.created_at at time zone 'utc')::date = me.today)))
$$;

-- "I voted": one tick per site per UTC day
create or replace function public.gry_help_vote(p_target text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Log on first, fren (Discord or guest).'; end if;
  if p_target not in ('blockspot', 'cmc', 'coingecko', 'capitoday') then raise exception 'Unknown vote site.'; end if;
  insert into games.help_votes (user_id, target) values (me, p_target) on conflict do nothing;
  return public.gry_help_state();
end $$;

revoke all on function public.gry_help_state(), public.gry_help_vote(text) from public;
grant execute on function public.gry_help_state() to anon, authenticated;
grant execute on function public.gry_help_vote(text) to authenticated;

commit;
