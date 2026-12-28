-- Pepmas Drops: a 24-hour PEP Drop every day, 2 to 31 December 2026, 1 000 000 PEP in total (owner, 2026-12-01).
-- Builds on update_guest_drops.sql (run that first; it is already live).
--
-- What changes
--  * Daily drops can run all day: 00:00 to 24:00 (Warsaw time). When one closes, the next opens by itself.
--  * A schedule table gives each day its own pool and title. After the last day (until_day) no new drop opens.
--  * Up to 10 000 people per drop (never more than 1 per whole PEP of the pool, so every share is at least 1 PEP).
--  * Big drops are paid in batches of 200 addresses (one Haze group payout each, approved in Haze one by one).
--    The first "Pay" fixes everyone's share, so removals must happen before it. A drop is "paid" when every batch is confirmed.
--    Paid some other way (e.g. Pepecoin Core sendmany from the CSV)? "Mark paid" with the transaction id.
--  * One network: guests keep 1 entry per network. Discord frens may share a network (mobile networks put many people
--    on one IP), up to 3 per network, and the host list flags it. Pool split equally, so fraud only shrinks shares.
--  * The host list shows flags for the after-the-fact check: guest, same network, new account, earlier drops, shared address.
--
-- Run once in the Supabase SQL editor. Safe to run again. The last block sets up the December event.
begin;

-- ----- limits -----
alter table games.gdrop_settings drop constraint if exists gdrop_settings_minutes_check;
alter table games.gdrop_settings add constraint gdrop_settings_minutes_check check (minutes between 5 and 1440);
alter table games.gdrop_settings drop constraint if exists gdrop_settings_max_entries_check;
alter table games.gdrop_settings add constraint gdrop_settings_max_entries_check check (max_entries between 1 and 10000);
alter table games.gdrop_settings add column if not exists until_day date;     -- no daily drop opens after this day (null = forever)
alter table games.gdrops drop constraint if exists gdrops_max_entries_check;
alter table games.gdrops add constraint gdrops_max_entries_check check (max_entries between 1 and 10000);
alter table games.gdrops add column if not exists locked_at timestamptz;      -- shares fixed (first batch prepared)

alter table games.gdrop_entries drop constraint if exists gdrop_entries_drop_id_ip_hash_key;
create index if not exists gdrop_entries_drop_ip on games.gdrop_entries(drop_id, ip_hash);
create index if not exists gdrop_entries_user on games.gdrop_entries(user_id);
alter table games.gdrop_entries add column if not exists share_atomic numeric(20, 0);
alter table games.gdrop_entries add column if not exists batch int;

create table if not exists games.gdrop_schedule(
  slot date primary key,
  pool_pep numeric(14, 2) not null check (pool_pep between 1 and 100000),
  title text not null default 'PEP Drop'
);
create table if not exists games.gdrop_batches(
  drop_id bigint not null references games.gdrops(id) on delete cascade,
  batch int not null,
  group_id uuid references games.haze_groups(id) on delete set null,
  txid text,
  confirmed_at timestamptz,
  primary key (drop_id, batch)
);
create index if not exists gdrop_batches_group on games.gdrop_batches(group_id);
alter table games.gdrop_schedule enable row level security;
alter table games.gdrop_batches enable row level security;
revoke all on games.gdrop_schedule, games.gdrop_batches from public, anon, authenticated;

-- ----- opening -----
create or replace function games.gdrop_ensure() returns void
language plpgsql security definer set search_path = '' as $$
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
end $$;

create or replace function games.gdrop_view(g games.gdrops, u uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', g.id, 'title', g.title, 'pool', g.pool_pep, 'max', g.max_entries,
    'opens_at', g.opens_at, 'closes_at', g.closes_at, 'phase', games.gdrop_phase(g), 'txid', g.txid,
    'entries', (select count(*) from games.gdrop_entries e where e.drop_id = g.id),
    'batches', case when g.locked_at is null then null else (select max(e.batch) from games.gdrop_entries e where e.drop_id = g.id) end,
    'batches_done', (select count(*) from games.gdrop_batches b where b.drop_id = g.id and b.confirmed_at is not null),
    'mine', (select jsonb_build_object('address', e.address, 'at', e.created_at) from games.gdrop_entries e where e.drop_id = g.id and e.user_id = u))
$$;

create or replace function public.gry_gdrop_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); s games.gdrop_settings; cur games.gdrops; prev games.gdrops; nxt timestamptz; d date; nd date; npool numeric;
begin
  perform games.gdrop_ensure();
  select * into s from games.gdrop_settings where id;
  select * into cur from games.gdrops where state = 'live' and now() >= opens_at and now() < closes_at order by closes_at limit 1;
  -- the last finished drop stays on the card for a day (waiting for the payout, or paid)
  select * into prev from games.gdrops where closes_at <= now() and closes_at > now() - interval '24 hours' and state <> 'cancelled'
   order by closes_at desc limit 1;
  if s.enabled and s.daily then
    d := (now() at time zone s.tz)::date;
    nxt := (d + s.daily_at) at time zone s.tz;
    if nxt <= now() then nxt := (d + 1 + s.daily_at) at time zone s.tz; end if;
    nd := (nxt at time zone s.tz)::date;
    if s.until_day is not null and nd > s.until_day then nxt := null; end if;
    npool := coalesce((select pool_pep from games.gdrop_schedule where slot = nd), s.pool_pep);
  end if;
  return jsonb_build_object(
    'enabled', coalesce(s.enabled, false), 'pool', coalesce(npool, s.pool_pep), 'minutes', s.minutes, 'next_at', nxt,
    'max', least(s.max_entries, floor(coalesce(npool, s.pool_pep))::int),
    'signed_in', u is not null, 'is_host', games.is_host_user(u),
    'drop', case when cur.id is null then null else games.gdrop_view(cur, u) end,
    'last', case when prev.id is null then null else games.gdrop_view(prev, u) end);
end $$;

-- ----- joining -----
-- OLD VERSION of the join rules: the live one is in update_gdrop_human.sql. If you run this file again, run that one right after it.
create or replace function public.gry_gdrop_join(p_address text, p_nick text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); a text := btrim(coalesce(p_address, '')); g games.gdrops; ip text := games.client_ip_hash();
  nk text; ver boolean; n int; same int;
begin
  if u is null then raise exception 'Sign in first (as a guest or with Discord).'; end if;
  if games.is_host_user(u) then raise exception 'You are the host: you pay this drop, you do not join it.'; end if;
  perform games.gdrop_ensure();
  select * into g from games.gdrops where state = 'live' and now() >= opens_at and now() < closes_at order by closes_at limit 1 for update;
  if g.id is null then raise exception 'No PEP Drop is open right now.'; end if;
  if a !~ '^P[1-9A-HJ-NP-Za-km-z]{33}$' then raise exception 'That is not a PEP address (it starts with P and has 34 characters).'; end if;
  if exists (select 1 from games.gdrop_entries e where e.drop_id = g.id and e.user_id = u) then
    raise exception 'You are already in this drop.'; end if;
  if ip is null then raise exception 'Joining needs a normal connection. Try again, or log on with Discord.'; end if;
  ver := games.discord_identity(u) is not null;
  select count(*) into same from games.gdrop_entries e where e.drop_id = g.id and e.ip_hash = ip;
  if same > 0 and not ver then
    raise exception 'Someone on this network already joined this drop. One guest entry per network: log on with Discord to join from a shared network.'; end if;
  if same >= 3 then raise exception 'This network already has 3 entries in this drop.'; end if;
  if exists (select 1 from games.gdrop_entries e where e.drop_id = g.id and e.address = a) then
    raise exception 'That address is already in this drop.'; end if;
  if exists (select 1 from games.gdrop_entries e where e.address = a and e.user_id <> u and e.created_at > now() - interval '30 days') then
    raise exception 'That address joined earlier with another player. Use your own address.'; end if;
  if exists (select 1 from games.haze_links h where h.address = a and games.is_host_user(h.user_id)) then
    raise exception 'That is the host''s address.'; end if;
  select count(*) into n from games.gdrop_entries e where e.drop_id = g.id;
  if n >= g.max_entries then raise exception 'This drop is full (% frens). Come back to the next one!', g.max_entries; end if;
  nk := left(btrim(regexp_replace(coalesce(nullif((select p.nick from games.profiles p where p.user_id = u), ''), p_nick, ''), '[\r\n\t<>]', '', 'g')), 20);
  if nk = '' then nk := 'Guest'; end if;
  insert into games.gdrop_entries(drop_id, user_id, nick, address, verified, ip_hash) values (g.id, u, nk, a, ver, ip);
  return jsonb_build_object('joined', true, 'entries', n + 1, 'closes_at', g.closes_at);
end $$;

-- ----- host tools -----
-- The full "who joined" list (with flags) comes only for the 3 newest drops, so the panel stays light with big drops.
create or replace function public.gry_gdrop_host() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if not games.is_host_user(u) then raise exception 'Only the host can do this'; end if;
  perform games.gdrop_ensure();
  return jsonb_build_object(
    'settings', (select jsonb_build_object('enabled', enabled, 'daily', daily, 'daily_at', to_char(daily_at, 'HH24:MI'), 'tz', tz,
                  'pool', pool_pep, 'minutes', minutes, 'max_entries', max_entries, 'until_day', until_day) from games.gdrop_settings where id),
    'schedule', (select jsonb_build_object('days', count(*), 'total', coalesce(sum(pool_pep), 0), 'first', min(slot), 'last', max(slot))
                 from games.gdrop_schedule where slot >= (now() at time zone 'Europe/Warsaw')::date - 31),
    'haze_linked', exists (select 1 from games.haze_links where user_id = u),
    'drops', coalesce((select jsonb_agg(x order by (x->>'id')::bigint desc) from (
       select games.gdrop_view(g, u) || jsonb_build_object('locked', g.locked_at is not null,
         'list', case when r.rk > 3 then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('user_id', e.user_id, 'nick', e.nick, 'address', e.address, 'verified', e.verified,
                   'share', e.share_atomic::text, 'batch', e.batch,
                   'same_network', (select count(*) from games.gdrop_entries e3 where e3.drop_id = g.id and e3.ip_hash = e.ip_hash and e3.user_id <> e.user_id),
                   'account_days', (select floor(extract(epoch from now() - a.created_at) / 86400)::int from auth.users a where a.id = e.user_id),
                   'other_drops', (select count(distinct e2.drop_id) from games.gdrop_entries e2 where e2.user_id = e.user_id and e2.drop_id <> g.id),
                   'wp_other_players', (select count(distinct k.user_id) from games.wp_claims k where k.address = e.address and k.user_id <> e.user_id))
                 order by e.created_at, e.address) from games.gdrop_entries e where e.drop_id = g.id), '[]'::jsonb) end) x
       from games.gdrops g join (select g0.id, row_number() over (order by g0.id desc) rk from games.gdrops g0 order by g0.id desc limit 7) r on r.id = g.id) t), '[]'::jsonb));
end $$;

create or replace function public.gry_gdrop_host_settings(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if not games.is_host_user(u) then raise exception 'Only the host can do this'; end if;
  if (p->>'pool')::numeric not between 1 and 100000 or (p->>'minutes')::int not between 5 and 1440
     or (p->>'max_entries')::int not between 1 and 10000 or coalesce(p->>'daily_at', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'Pool 1 to 100000 PEP, 5 to 1440 minutes, 1 to 10000 people, time as HH:MM.'; end if;
  update games.gdrop_settings set enabled = coalesce((p->>'enabled')::boolean, enabled), daily = coalesce((p->>'daily')::boolean, daily),
    daily_at = (p->>'daily_at')::time, pool_pep = (p->>'pool')::numeric, minutes = (p->>'minutes')::int, max_entries = (p->>'max_entries')::int
   where id;
  return jsonb_build_object('saved', true);
end $$;

create or replace function public.gry_gdrop_host_start(p_pool numeric, p_minutes int, p_title text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); s games.gdrop_settings; t text := left(btrim(coalesce(p_title, '')), 60); nid bigint;
begin
  if not games.is_host_user(u) then raise exception 'Only the host can do this'; end if;
  if p_pool is null or p_pool not between 1 and 100000 or p_minutes is null or p_minutes not between 5 and 1440 then
    raise exception 'Pool 1 to 100000 PEP, 5 to 1440 minutes.'; end if;
  if exists (select 1 from games.gdrops where state = 'live' and now() < closes_at) then
    raise exception 'A drop is already open. Wait for it to end, or cancel it.'; end if;
  select * into s from games.gdrop_settings where id;
  insert into games.gdrops(title, pool_pep, max_entries, opens_at, closes_at, created_by)
  values (case when t = '' then 'PEP Drop · ' || to_char(now() at time zone s.tz, 'DD Mon HH24:MI') else t end,
          p_pool, greatest(1, least(s.max_entries, floor(p_pool)::int)), now(), now() + make_interval(mins => p_minutes), u)
  returning gdrops.id into nid;
  return jsonb_build_object('id', nid);
end $$;

-- A batch counts as sent once Haze reports a transaction id or a confirmation.
create or replace function games.gdrop_sent(p_id bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from games.haze_groups h where (h.id = (select group_id from games.gdrops where id = p_id)
                   or h.id in (select b.group_id from games.gdrop_batches b where b.drop_id = p_id))
                 and (h.submitted_txid is not null or h.state = 'confirmed'))
    or exists (select 1 from games.gdrop_batches b where b.drop_id = p_id and b.confirmed_at is not null)
$$;

create or replace function public.gry_gdrop_host_cancel(p_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if not games.is_host_user(u) then raise exception 'Only the host can do this'; end if;
  if games.gdrop_sent(p_id) then raise exception 'This drop cannot be cancelled: a payment was already sent.'; end if;
  update games.gdrops set state = 'cancelled' where id = p_id and state = 'live';
  if not found then raise exception 'This drop cannot be cancelled (already paid or closed).'; end if;
  update games.haze_groups set state = 'cancelled' where state = 'ready' and submitted_txid is null
     and (id = (select group_id from games.gdrops where id = p_id) or id in (select group_id from games.gdrop_batches where drop_id = p_id));
  return jsonb_build_object('cancelled', true);
end $$;

-- Remove one entry (a rule breaker) before the shares are fixed by the first payout batch.
create or replace function public.gry_gdrop_host_remove(p_id bigint, p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); g games.gdrops;
begin
  if not games.is_host_user(u) then raise exception 'Only the host can do this'; end if;
  select * into g from games.gdrops where id = p_id for update;
  if g.id is null or g.locked_at is not null or games.gdrop_phase(g) not in ('open', 'waiting') then
    raise exception 'Entries can be removed only before the payout is prepared (shares are fixed by the first batch).'; end if;
  delete from games.gdrop_entries where drop_id = p_id and user_id = p_user;
  return jsonb_build_object('removed', found);
end $$;

-- Pay the next batch (up to 200 addresses) of a finished drop as one Haze group payout.
-- The first call fixes the shares: the pool split equally, the remainder (in 0.00000001 PEP) to the first joiners.
create or replace function public.gry_gdrop_host_payout(p_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); sa text; g games.gdrops; n int; total numeric; q numeric; rem numeric; gid uuid; b int; nb int; cnt int; amt numeric;
begin
  if not games.is_host_user(u) then raise exception 'Only the host can do this'; end if;
  if not (games.haze_open(u) and coalesce((select groups_enabled from games.haze_settings where id), false)) then
    raise exception 'Haze group payouts are not available right now.'; end if;
  select address into sa from games.haze_links where user_id = u;
  if sa is null then raise exception 'Link your Haze wallet first (LAN Party chat → Haze → Link).'; end if;
  select * into g from games.gdrops where id = p_id for update;
  if g.id is null then raise exception 'Drop not found.'; end if;
  case games.gdrop_phase(g)
    when 'open' then raise exception 'This drop is still open. Pay it after the timer ends.';
    when 'paying' then raise exception 'A Haze payout for this drop is already waiting in the LAN Party chat (Community drops → Review payout). Approve or cancel it first.';
    when 'waiting' then null;
    else raise exception 'This drop has nothing to pay.';
  end case;
  if g.locked_at is null then
    delete from games.gdrop_entries e where e.drop_id = g.id and (e.address = sa or not exists (select 1 from auth.users a where a.id = e.user_id));
    select count(*) into n from games.gdrop_entries where drop_id = g.id;
    if n = 0 then update games.gdrops set state = 'empty' where id = g.id; raise exception 'Nobody is left in this drop.'; end if;
    total := (g.pool_pep * 100000000)::numeric(20, 0);
    q := trunc(total / n); rem := mod(total, n);
    if q < 100000000 then raise exception 'Each share would be under 1 PEP. Remove some entries, or make the pool bigger next time.'; end if;
    update games.gdrop_entries e set share_atomic = q + case when r.rn <= rem then 1 else 0 end, batch = ((r.rn - 1) / 200)::int + 1
      from (select x.user_id, row_number() over (order by x.created_at, x.address) rn from games.gdrop_entries x where x.drop_id = g.id) r
     where e.drop_id = g.id and e.user_id = r.user_id;
    update games.gdrops set locked_at = now() where id = g.id;
  end if;
  select max(batch) into nb from games.gdrop_entries where drop_id = g.id;
  -- the lowest batch that is not confirmed and has no payment sent
  select min(e.batch) into b from games.gdrop_entries e where e.drop_id = g.id and not exists (
    select 1 from games.gdrop_batches x left join games.haze_groups h on h.id = x.group_id
     where x.drop_id = g.id and x.batch = e.batch and (x.confirmed_at is not null or h.submitted_txid is not null or h.state = 'confirmed'));
  if b is null then raise exception 'Every batch of this drop is already sent. Wait for the confirmations.'; end if;
  select count(*), sum(share_atomic) into cnt, amt from games.gdrop_entries where drop_id = g.id and batch = b;
  insert into games.haze_groups(owner, sender_address, creator, mode, audience, title, note, total_atomic, max_winners, closes_at, state, expires_at)
  values (u, sa, coalesce((select nick from games.profiles where user_id = u), 'Host'), 'selected', 'all',
          left(g.title || case when nb > 1 then ' (' || b || '/' || nb || ')' else '' end, 80), '',
          amt, cnt, clock_timestamp(), 'ready', clock_timestamp() + interval '12 hours')
  returning id into gid;
  insert into games.haze_group_recipients(group_id, user_id, nick, address, amount_atomic, ordinal)
  select gid, e.user_id, e.nick, e.address, e.share_atomic, (row_number() over (order by e.created_at, e.address))::int
    from games.gdrop_entries e where e.drop_id = g.id and e.batch = b;
  insert into games.gdrop_batches(drop_id, batch, group_id) values (g.id, b, gid)
  on conflict (drop_id, batch) do update set group_id = excluded.group_id, txid = null, confirmed_at = null;
  update games.gdrops set group_id = gid where id = g.id;
  return jsonb_build_object('id', gid, 'batch', b, 'batches', nb, 'addresses', cnt, 'pep', round(amt / 100000000, 8),
    'each', round((select min(share_atomic) from games.gdrop_entries where drop_id = g.id) / 100000000, 8));
end $$;

-- Paid outside Haze (e.g. Pepecoin Core sendmany from the CSV): the host marks it paid with one transaction id.
create or replace function public.gry_gdrop_host_mark_paid(p_id bigint, p_txid text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); t text := lower(btrim(coalesce(p_txid, '')));
begin
  if not games.is_host_user(u) then raise exception 'Only the host can do this'; end if;
  if t !~ '^[a-f0-9]{64}$' then raise exception 'Paste a transaction id (64 characters, 0-9 and a-f).'; end if;
  update games.gdrops set state = 'paid', txid = t, paid_at = now() where id = p_id and state = 'live' and now() >= closes_at;
  if not found then raise exception 'Only a finished drop that is not paid yet can be marked paid.'; end if;
  update games.haze_groups set state = 'cancelled' where state = 'ready' and submitted_txid is null
     and (id = (select group_id from games.gdrops where id = p_id) or id in (select group_id from games.gdrop_batches where drop_id = p_id));
  return jsonb_build_object('paid', true);
end $$;

-- A confirmed Haze payout marks its batch; the drop is paid when every batch is (one-batch drops from before: as before).
create or replace function games.gdrop_haze_paid() returns trigger
language plpgsql security definer set search_path = '' as $$
declare d bigint;
begin
  if new.state = 'confirmed' and old.state is distinct from 'confirmed' then
    update games.gdrop_batches set txid = new.txid, confirmed_at = now() where group_id = new.id returning drop_id into d;
    if d is null then
      update games.gdrops set state = 'paid', txid = new.txid, paid_at = now() where group_id = new.id and state = 'live' and locked_at is null;
    elsif not exists (select 1 from games.gdrop_entries e where e.drop_id = d and not exists (
             select 1 from games.gdrop_batches b where b.drop_id = d and b.batch = e.batch and b.confirmed_at is not null)) then
      update games.gdrops set state = 'paid', txid = new.txid, paid_at = now() where id = d and state = 'live';
    end if;
  end if;
  return new;
end $$;

revoke all on function games.gdrop_ensure(), games.gdrop_view(games.gdrops, uuid), games.gdrop_haze_paid(), games.gdrop_sent(bigint) from public, anon, authenticated;
revoke all on function public.gry_gdrop_host_mark_paid(bigint, text) from public;
grant execute on function public.gry_gdrop_state(), public.gry_gdrop_join(text, text) to anon, authenticated;
grant execute on function public.gry_gdrop_host(), public.gry_gdrop_host_settings(jsonb), public.gry_gdrop_host_start(numeric, int, text),
  public.gry_gdrop_host_cancel(bigint), public.gry_gdrop_host_remove(bigint, uuid), public.gry_gdrop_host_payout(bigint),
  public.gry_gdrop_host_mark_paid(bigint, text) to authenticated;

-- ----- the December event: 30 drops, 2 to 31 December, 00:00 to 24:00 Warsaw time -----
-- Day k gets k × 2150 PEP: 2 150 PEP on 2 December up to 64 500 PEP on 31 December, 999 750 PEP in total.
insert into games.gdrop_schedule(slot, pool_pep, title)
select date '2026-12-01' + k, k * 2150, 'Pepmas Drop' from generate_series(1, 30) k
on conflict (slot) do update set pool_pep = excluded.pool_pep, title = excluded.title;
update games.gdrop_settings set enabled = true, daily = true, daily_at = '00:00', minutes = 1440, max_entries = 10000, until_day = date '2026-12-31' where id;

commit;

-- Check:   select slot, pool_pep from games.gdrop_schedule order by slot;   select sum(pool_pep) from games.gdrop_schedule where slot between '2026-12-02' and '2026-12-31';
-- After the event, back to the evening drop:  update games.gdrop_settings set daily_at = '20:00', minutes = 180, max_entries = 200, pool_pep = 500, until_day = null where id;
-- Emergency stop: update games.gdrop_settings set enabled = false; update games.gdrops set state = 'cancelled' where state = 'live' and now() < closes_at;
