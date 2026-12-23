-- Pepecoin Hub: visit statistics for every page (docs/count.js). Safe to run again.
-- Needs update_page_stats.sql first. Nothing here identifies a person: only daily totals are stored.
--   from = site the visitor came from, device, lang, country (two letters Cloudflare adds to the request; the IP
--   address is not read or stored), back = how long since the last visit, entry = first page of the day.
--   Each of these is counted once per person per day. hour = page views per hour (UTC), bot = views by crawlers.

create table if not exists games.visit_daily (
  day date not null,
  kind text not null,
  name text not null,
  n int not null default 0,
  primary key (day, kind, name)
);
alter table games.visit_daily enable row level security;   -- no policies: only the functions below touch it
revoke all on games.visit_daily from public, anon, authenticated;

create or replace function games.visit_add(d date, k text, v text) returns void
language plpgsql security definer set search_path = '' as $$
declare s text := lower(left(trim(coalesce(v, '')), 100));
begin
  if s = '' then return; end if;
  if s !~ '^[a-z0-9/._:-]+$' then s := 'other'; end if;
  update games.visit_daily set n = n + 1 where day = d and kind = k and name = s;
  if found then return; end if;
  -- junk names cannot fill the table: at most 300 different ones per day and kind
  if (select count(*) from games.visit_daily where day = d and kind = k) >= 300 then s := 'other'; end if;
  insert into games.visit_daily(day, kind, name, n) values (d, k, s, 1)
  on conflict (day, kind, name) do update set n = games.visit_daily.n + 1;
end $$;

create or replace function public.gry_visit(p_path text, p_visitor text, p_info jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'Europe/Warsaw')::date;
        p text := regexp_replace(lower(left(trim(coalesce(p_path, '')), 100)), '(index\.html)?$', '');
        v text := left(trim(coalesce(p_visitor, '')), 40);
        i jsonb := case when jsonb_typeof(p_info) = 'object' then p_info else '{}'::jsonb end;
        hd jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
        first_today boolean; cc text;
begin
  if p !~ '^/[a-z0-9/._-]*$' or v !~ '^[A-Za-z0-9-]{8,40}$' then return; end if;
  if i ->> 'bot' = 'true' or coalesce(hd ->> 'user-agent', '') ~* 'bot|crawl|spider|slurp|headless|lighthouse|preview' then
    perform games.visit_add(d, 'bot', p); return;
  end if;
  first_today := not exists (select 1 from games.page_seen where day = d and visitor = v and path = '*');
  perform public.gry_pv(p_path, v);
  perform games.visit_add(d, 'hour', to_char(now() at time zone 'UTC', 'HH24'));
  if not first_today then return; end if;
  perform games.visit_add(d, 'entry', p);
  perform games.visit_add(d, 'from', coalesce(nullif(i ->> 'from', ''), 'direct'));
  perform games.visit_add(d, 'device', case when i ->> 'device' in ('phone', 'tablet', 'computer') then i ->> 'device' else 'other' end);
  perform games.visit_add(d, 'lang', case when i ->> 'lang' ~ '^[a-zA-Z]{2}$' then i ->> 'lang' else 'other' end);
  perform games.visit_add(d, 'back', case when i ->> 'back' in ('new', 'yesterday', 'week', 'longer') then i ->> 'back' else 'unknown' end);
  cc := hd ->> 'cf-ipcountry';
  perform games.visit_add(d, 'country', case when cc ~ '^[A-Za-z]{2}$' and upper(cc) <> 'XX' then cc else 'unknown' end);
end $$;

-- For the owner's statistics page.
create or replace function public.gry_visits(p_days int default 30) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'Europe/Warsaw')::date; n_days int := least(greatest(coalesce(p_days, 30), 1), 400);
begin
  if not games.is_owner(auth.uid()) then raise exception 'Only the site owner can see the statistics'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('kind', q.kind, 'name', q.name, 'today', q.t, 'w', q.w, 'm', q.m) order by q.kind, q.m desc, q.name)
    from (select kind, name, coalesce(sum(n) filter (where day = d), 0) t, coalesce(sum(n) filter (where day > d - 7), 0) w, sum(n) m
          from games.visit_daily where day > d - n_days group by kind, name) q), '[]'::jsonb);
end $$;

revoke all on function games.visit_add(date, text, text) from public, anon, authenticated;
revoke all on function public.gry_visit(text, text, jsonb), public.gry_visits(int) from public, anon, authenticated;
grant execute on function public.gry_visit(text, text, jsonb) to anon, authenticated;
grant execute on function public.gry_visits(int) to authenticated;
