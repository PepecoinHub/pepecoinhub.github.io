-- New Year's Eve drop: 36 hours and 171,600 PEP (owner, 2026-12-30).
--
-- The last Pepmas drop (slot 31 December) opens as always at 23:00 UTC on 30 December and stays open until 11:00 UTC on
-- 1 January: midnight in American Samoa, the last inhabited place to reach the new year. Everybody can join before their own midnight.
-- The Pond Vote reached its goal of 200 frens, so 100,000 PEP go on top of the 71,600.
--
--  * games.gdrop_schedule.minutes: how long the drop of that day stays open (null = games.gdrop_settings.minutes, 24 hours).
--  * One Haze payment carries at most 100,000 PEP (check on games.haze_groups). A bigger pool is now cut into batches that fit,
--    by itself: the shares stay exactly the same, there are only more payments to approve.
-- Safe to run again. Run it before the drop opens (30 December, 23:00 UTC).
begin;

alter table games.gdrop_schedule add column if not exists shown_pool numeric(14, 2);   -- live since 21 December
alter table games.gdrop_schedule add column if not exists minutes int check (minutes between 5 and 2880);

create or replace function games.gdrop_ensure() returns void
language plpgsql security definer set search_path to '' as $$
declare s games.gdrop_settings; d date; t0 timestamptz; t1 timestamptz; sc games.gdrop_schedule; pool numeric;
begin
  select * into s from games.gdrop_settings where id;
  if not found or not s.enabled or not s.daily then return; end if;
  d := (now() at time zone s.tz)::date;
  if s.until_day is not null and d > s.until_day then return; end if;
  select * into sc from games.gdrop_schedule where slot = d;
  t0 := (d + s.daily_at) at time zone s.tz;
  t1 := t0 + make_interval(mins => coalesce(sc.minutes, s.minutes));
  if now() < t0 or now() >= t1 then return; end if;
  pool := coalesce(sc.pool_pep, s.pool_pep);
  insert into games.gdrops(slot, title, pool_pep, max_entries, opens_at, closes_at)
  values (d, coalesce(nullif(sc.title, ''), 'PEP Drop') || ' · ' || to_char(d, 'DD Mon'), pool,
          greatest(1, least(s.max_entries, floor(pool)::int)), t0, t1)
  on conflict (slot) do nothing;
  if found then   -- only the one call that opened today's drop
    begin perform games.gazette_push_due(); exception when others then raise warning 'gazette push: %', sqlerrm; end;
  end if;
end $$;
revoke all on function games.gdrop_ensure() from public, anon, authenticated;

-- Same payout function as live, only the batch size changes: as many frens as fit in 1420 addresses and 100,000 PEP.
do $$
declare src text := pg_get_functiondef('public.gry_gdrop_host_payout(bigint)'::regprocedure);
  old text := '((r.rn - 1) / 1420)::int + 1';
  new text := '((r.rn - 1) / greatest(1, least(1420, floor(10000000000000 / (q + 1)))::int))::int + 1';
begin
  if position(old in src) > 0 then execute replace(src, old, new);
  elsif position(new in src) = 0 then raise exception 'gry_gdrop_host_payout looks different than expected; nothing changed.';
  end if;
end $$;

-- The Pepmas numbers (gry_pepmas_stats): the last day stays "today" until its drop closes, also after midnight in Warsaw.
do $$
declare src text := pg_get_functiondef('games.pepmas_stats_compute()'::regprocedure);
  old text := E'begin\n  with sc as (';
  new text := E'begin\n  if today > last_day and exists (select 1 from games.gdrops g where g.slot = last_day and g.state = ''live'' and now() < g.closes_at) then today := last_day; end if;\n  with sc as (';
begin
  if position('then today := last_day' in src) > 0 then return; end if;
  if position(old in src) = 0 then raise exception 'pepmas_stats_compute looks different than expected; nothing changed.'; end if;
  execute replace(src, old, new);
end $$;

update games.gdrop_schedule set minutes = 2160, pool_pep = 171600, shown_pool = 171600 where slot = date '2026-12-31';

commit;

-- Check:  select * from games.gdrop_schedule where slot = '2026-12-31';
