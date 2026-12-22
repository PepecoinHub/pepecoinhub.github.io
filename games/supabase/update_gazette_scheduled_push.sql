-- A Gazette issue (or Pepmas leaflet) can be scheduled: give it a published_at in the future and the site shows it from that
-- moment on. Until now such an issue came out without a notification, because push_on_gazette only rings when an issue is
-- published "now". (owner, 2026-12-22: the Pepmas Eve leaflet comes out by itself at midnight.)
--
-- There is no cron in this project. The daily PEP Drop is opened by the first visitor after midnight (games.gdrop_ensure),
-- and exactly one call creates its row. That same call now also rings for the issues that came due in the last 3 hours.
-- A problem with the notification can never stop the drop from opening. Safe to run again.

create or replace function games.gazette_push_due() returns void
language plpgsql security definer set search_path to '' as $$
declare r games.gazette_issues; shown int; top int;
begin
  for r in select * from games.gazette_issues g
            where g.published_at <= now() and g.published_at > now() - interval '3 hours'
              and not exists (select 1 from games.push_outbox o where o.kind = 'gazette' and o.url = '/meme/#gazette=' || g.num)
            order by g.num
  loop
    -- the site shows the highest number as the newest: an issue scheduled days ago moves above those published meanwhile
    if exists (select 1 from games.gazette_issues g where g.num > r.num and g.published_at <= now()) then
      select max(g.num) + 1 into top from games.gazette_issues g;
      update games.gazette_issues g set num = top where g.num = r.num;
      r.num := top;
    end if;
    if coalesce(r.edition, '') ~* 'pepmas leaflet' then
      perform games.push_enqueue('gazette', null, null, '🎄 Pepmas leaflet · ' || coalesce(nullif(btrim(split_part(r.edition, '·', 2)), ''), 'news'),
                                 coalesce(nullif(btrim(r.title), ''), 'Fresh Pepmas news from the pond'), '/meme/#gazette=' || r.num, 'gazette');
    else
      select r.num - count(*) into shown from games.gazette_issues g where g.num < r.num and coalesce(g.edition, '') ~* 'pepmas leaflet';
      perform games.push_enqueue('gazette', null, null, 'The Pond Gazette No. ' || shown || ' is out',
                                 coalesce(nullif(btrim(r.title), ''), 'Fresh news from the pond'), '/meme/#gazette=' || r.num, 'gazette');
    end if;
  end loop;
end $$;
revoke all on function games.gazette_push_due() from public, anon, authenticated;

create or replace function games.gdrop_ensure() returns void
language plpgsql security definer set search_path to '' as $$
declare s games.gdrop_settings; d date; t0 timestamptz; sc games.gdrop_schedule; pool numeric;
begin
  select * into s from games.gdrop_settings where id;
  if not found or not s.enabled or not s.daily then return; end if;
  d := (now() at time zone s.tz)::date;
  if s.until_day is not null and d > s.until_day then return; end if;
  t0 := (d + s.daily_at) at time zone s.tz;
  if now() < t0 or now() >= t0 + make_interval(mins => s.minutes) then return; end if;
  select * into sc from games.gdrop_schedule where slot = d;
  pool := coalesce(sc.pool_pep, s.pool_pep);
  insert into games.gdrops(slot, title, pool_pep, max_entries, opens_at, closes_at)
  values (d, coalesce(nullif(sc.title, ''), 'PEP Drop') || ' · ' || to_char(d, 'DD Mon'), pool,
          greatest(1, least(s.max_entries, floor(pool)::int)), t0, t0 + make_interval(mins => s.minutes))
  on conflict (slot) do nothing;
  if found then   -- only the one call that opened today's drop
    begin perform games.gazette_push_due(); exception when others then raise warning 'gazette push: %', sqlerrm; end;
  end if;
end $$;
revoke all on function games.gdrop_ensure() from public, anon, authenticated;
