-- PEP Drops: catching one person with many logins (owner, 2026-12-19).
-- Two layers, both only help the host decide; nothing here pays or removes anyone by itself.
--  1. Devices. The page keeps a random browser id (localStorage) and a hash of the device's look (screen, time zone,
--     language, a canvas test). gry_gdrop_join keeps both, salted again here, next to the network hash it already keeps.
--     A guest cannot join a drop twice from the same browser (like one guest per network). Everything else is a flag in
--     the host list: the same browser, or the same device on the same network, under another login in the last 30 days.
--  2. The chain. The edge function chain-watch (host only) asks a PEP explorer which drop addresses spent their PEP
--     and reports those spends (gry_chain_report). Addresses of different players that are spent together in one
--     transaction, that send to each other, or that send to the same address are linked (games.chain_links) and shown
--     as a flag on every later drop. It works after a payout, so it protects the next drops, not the one already paid.
-- Run once in the Supabase SQL editor, after update_pepmas_drops.sql and update_gdrop_human.sql. Safe to run again.
begin;

alter table games.gdrop_entries add column if not exists device_hash text;
alter table games.gdrop_entries add column if not exists fp_hash text;
create index if not exists gdrop_entries_ip_time on games.gdrop_entries(ip_hash, created_at);
create index if not exists gdrop_entries_device on games.gdrop_entries(device_hash) where device_hash is not null;
create index if not exists gdrop_entries_fp on games.gdrop_entries(fp_hash) where fp_hash is not null;

-- what the page sends is checked and salted again, so the table never holds the raw browser id
create or replace function games.gdrop_dev_hash(p_kind text, p_value text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v text := btrim(coalesce(p_value, '')); salt text := '';
begin
  if p_kind = 'dev' and v !~ '^[A-Za-z0-9_-]{16,64}$' then return null; end if;
  if p_kind = 'fp' and v !~ '^[0-9a-f]{64}$' then return null; end if;
  begin salt := coalesce((select c.host_code_salt from games.config c where c.id = 1), ''); exception when others then salt := ''; end;
  return encode(sha256(convert_to(salt || '|' || p_kind || '|' || v, 'UTF8')), 'hex');
end $$;
revoke all on function games.gdrop_dev_hash(text, text) from public, anon, authenticated;

-- ----- the chain -----
create table if not exists games.chain_spends(
  txid text primary key check (txid ~ '^[0-9a-f]{64}$'),
  ins text[] not null,
  outs text[] not null,
  seen_at timestamptz not null default now());
create table if not exists games.chain_watch(
  address text primary key,
  total_sent text not null default '0',
  checked_at timestamptz not null default now());
create table if not exists games.chain_links(
  addr_a text not null,
  addr_b text not null,
  kind text not null check (kind in ('together', 'sent_to', 'same_dest')),
  txid text not null,
  found_at timestamptz not null default now(),
  primary key (addr_a, addr_b, kind),
  check (addr_a < addr_b));
create index if not exists chain_links_b on games.chain_links(addr_b);
create table if not exists games.chain_runs(
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  addresses int not null default 0,
  spends int not null default 0,
  links int not null default 0);
alter table games.chain_spends enable row level security;
alter table games.chain_watch enable row level security;
alter table games.chain_links enable row level security;
alter table games.chain_runs enable row level security;

-- the addresses of everyone a drop paid in the last 30 days (not the host), and what was already checked
create or replace function public.gry_chain_targets() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); host text[];
begin
  if not games.is_host_user(u) then raise exception 'Only the host can do this'; end if;
  select coalesce(array_agg(h.address), '{}') into host from games.haze_links h where games.is_host_user(h.user_id);
  return jsonb_build_object(
    'addresses', coalesce((select jsonb_agg(jsonb_build_object('a', x.address, 'sent', coalesce(w.total_sent, '0'), 'at', w.checked_at) order by w.checked_at nulls first)
       from (select distinct e.address from games.gdrop_entries e join games.gdrops g on g.id = e.drop_id
              where g.state = 'paid' and g.paid_at > now() - interval '30 days' and e.address <> all(host)) x
       left join games.chain_watch w on w.address = x.address), '[]'::jsonb),
    'payouts', coalesce((select jsonb_agg(distinct t) from (
         select g.txid t from games.gdrops g where g.txid is not null and g.paid_at > now() - interval '45 days'
         union select b.txid from games.gdrop_batches b join games.gdrops g on g.id = b.drop_id where b.txid is not null and g.paid_at > now() - interval '45 days') s
       where t ~ '^[0-9a-f]{64}$'), '[]'::jsonb),
    'known', coalesce((select jsonb_agg(s.txid) from games.chain_spends s where s.seen_at > now() - interval '60 days'), '[]'::jsonb),
    'host', to_jsonb(host),
    'last_run', (select max(r.at) from games.chain_runs r));
end $$;

-- rebuild the links from every spend seen so far
create or replace function games.chain_relink() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  -- addresses a drop paid, with their player; the host's own addresses never count
  create temp table if not exists _pay(address text primary key, user_id uuid) on commit drop;
  truncate _pay;
  insert into _pay select distinct on (e.address) e.address, e.user_id from games.gdrop_entries e
   where e.address not in (select h.address from games.haze_links h where games.is_host_user(h.user_id))
   order by e.address, e.created_at desc;
  delete from games.chain_links where true;   -- "where true": PostgREST refuses a bare delete
  -- 1. spent together in one transaction (inputs of one wallet)
  insert into games.chain_links(addr_a, addr_b, kind, txid)
  select distinct on (least(a.address, b.address), greatest(a.address, b.address))
         least(a.address, b.address), greatest(a.address, b.address), 'together', s.txid
    from games.chain_spends s join _pay a on a.address = any(s.ins) join _pay b on b.address = any(s.ins)
   where a.address < b.address and a.user_id <> b.user_id
  on conflict do nothing;
  -- 2. one drop address sends to another player's drop address
  insert into games.chain_links(addr_a, addr_b, kind, txid)
  select distinct on (least(a.address, b.address), greatest(a.address, b.address))
         least(a.address, b.address), greatest(a.address, b.address), 'sent_to', s.txid
    from games.chain_spends s join _pay a on a.address = any(s.ins) join _pay b on b.address = any(s.outs)
   where not (b.address = any(s.ins)) and a.user_id <> b.user_id
  on conflict do nothing;
  -- 3. two players send to the same outside address (change back to an input does not count). An address that
  --    collects from more than 5 players is a service (an exchange hot wallet, a shop), not one person.
  insert into games.chain_links(addr_a, addr_b, kind, txid)
  with d as (
    select distinct o.dest, a.address, a.user_id, s.txid
      from games.chain_spends s cross join lateral unnest(s.outs) o(dest) join _pay a on a.address = any(s.ins)
     where not (o.dest = any(s.ins)) and not exists (select 1 from _pay p where p.address = o.dest)),
  ok as (select dest from d group by dest having count(distinct user_id) between 2 and 5)
  select distinct on (least(x.address, y.address), greatest(x.address, y.address))
         least(x.address, y.address), greatest(x.address, y.address), 'same_dest', x.txid
    from d x join d y on x.dest = y.dest and x.address < y.address and x.user_id <> y.user_id
   where x.dest in (select dest from ok)
  on conflict do nothing;
  select count(*) into n from games.chain_links;
  return n;
end $$;
revoke all on function games.chain_relink() from public, anon, authenticated;

-- p: { "checked": [{"a": address, "sent": totalSent}], "spends": [{"txid": …, "ins": [...], "outs": [...]}] }
create or replace function public.gry_chain_report(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); x jsonb; ns int := 0; nc int := 0; nl int;
begin
  if not games.is_host_user(u) then raise exception 'Only the host can do this'; end if;
  if jsonb_array_length(coalesce(p->'spends', '[]')) > 2000 or jsonb_array_length(coalesce(p->'checked', '[]')) > 5000 then
    raise exception 'Too much at once.'; end if;
  for x in select * from jsonb_array_elements(coalesce(p->'spends', '[]')) loop
    continue when coalesce(x->>'txid', '') !~ '^[0-9a-f]{64}$';
    insert into games.chain_spends(txid, ins, outs)
    values (x->>'txid',
            array(select left(v, 64) from jsonb_array_elements_text(coalesce(x->'ins', '[]')) v limit 500),
            array(select left(v, 64) from jsonb_array_elements_text(coalesce(x->'outs', '[]')) v limit 500))
    on conflict (txid) do nothing;
    if found then ns := ns + 1; end if;
  end loop;
  for x in select * from jsonb_array_elements(coalesce(p->'checked', '[]')) loop
    continue when coalesce(x->>'a', '') !~ '^P[1-9A-HJ-NP-Za-km-z]{33}$';
    insert into games.chain_watch(address, total_sent, checked_at) values (x->>'a', left(coalesce(x->>'sent', '0'), 30), now())
    on conflict (address) do update set total_sent = excluded.total_sent, checked_at = now();
    nc := nc + 1;
  end loop;
  delete from games.chain_spends where seen_at < now() - interval '120 days';
  nl := games.chain_relink();
  if coalesce((p->>'done')::boolean, false) or ns > 0 then
    insert into games.chain_runs(addresses, spends, links) values (nc, ns, nl);
    delete from games.chain_runs where at < now() - interval '60 days';
  end if;
  return jsonb_build_object('spends', ns, 'checked', nc, 'links', nl);
end $$;

-- other players linked on the chain to this address
create or replace function games.chain_linked_users(p_address text, p_user uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(distinct e.user_id)::int from games.chain_links c
    join games.gdrop_entries e on e.address = case when c.addr_a = p_address then c.addr_b else c.addr_a end
   where (c.addr_a = p_address or c.addr_b = p_address) and e.user_id <> p_user
$$;
revoke all on function games.chain_linked_users(text, uuid) from public, anon, authenticated;

-- ----- joining: the live rules, plus the browser -----
drop function if exists public.gry_gdrop_join(text, text);
create or replace function public.gry_gdrop_join(p_address text, p_nick text default '', p_device text default '', p_fp text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); a text := btrim(coalesce(p_address, '')); g games.gdrops; ip text := games.client_ip_hash();
  nk text; ver boolean; n int; same int; prev_ver boolean;
  dv text := games.gdrop_dev_hash('dev', p_device); fp text := games.gdrop_dev_hash('fp', p_fp);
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
  if games.gdrop_human_needed(u) and not exists (select 1 from games.human_passes h where h.user_id = u and h.expires_at > now()) then
    raise exception 'HUMAN_CHECK: one quick human check first, then you are in.'; end if;
  select count(*) into same from games.gdrop_entries e where e.drop_id = g.id and e.ip_hash = ip;
  if same > 0 and not ver then
    raise exception 'Someone on this network already joined this drop. One guest entry per network: log on with Discord to join from a shared network.'; end if;
  if same >= 3 then raise exception 'This network already has 3 entries in this drop.'; end if;
  if dv is not null and not ver and exists (select 1 from games.gdrop_entries e where e.drop_id = g.id and e.device_hash = dv) then
    raise exception 'This browser already joined this drop with another login. One entry per person: log on with Discord if you share this device.'; end if;
  if exists (select 1 from games.gdrop_entries e where e.drop_id = g.id and e.address = a) then
    raise exception 'That address is already in this drop.'; end if;
  select bool_or(e.verified) into prev_ver from games.gdrop_entries e left join auth.users x on x.id = e.user_id
      where e.address = a and e.user_id <> u and e.created_at > now() - interval '30 days'
        and not (coalesce(x.is_anonymous, false) and (e.ip_hash = ip or ver));
  if prev_ver then
    raise exception 'This address is linked to a Discord account. Log in with Discord (the same account as before) to join.'; end if;
  if prev_ver is not null then
    raise exception 'This address joined an earlier drop from another guest login (different browser, device or network). Join from the same browser you used before, or ask in the LAN chat.'; end if;
  if exists (select 1 from games.haze_links h where h.address = a and games.is_host_user(h.user_id)) then
    raise exception 'That is the host''s address.'; end if;
  select count(*) into n from games.gdrop_entries e where e.drop_id = g.id;
  if n >= g.max_entries then raise exception 'This drop is full (% frens). Come back to the next one!', g.max_entries; end if;
  nk := left(btrim(regexp_replace(coalesce(nullif((select p.nick from games.profiles p where p.user_id = u), ''), p_nick, ''), '[\r\n\t<>]', '', 'g')), 20);
  if nk = '' then nk := 'Guest'; end if;
  insert into games.gdrop_entries(drop_id, user_id, nick, address, verified, ip_hash, device_hash, fp_hash) values (g.id, u, nk, a, ver, ip, dv, fp);
  delete from games.human_passes where user_id = u;
  return jsonb_build_object('joined', true, 'entries', n + 1, 'closes_at', g.closes_at);
end $$;
revoke all on function public.gry_gdrop_join(text, text, text, text) from public;
grant execute on function public.gry_gdrop_join(text, text, text, text) to anon, authenticated;

-- ----- the host list: the live one, plus the new flags -----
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
    'chain', jsonb_build_object('last_run', (select max(r.at) from games.chain_runs r), 'links', (select count(*) from games.chain_links)),
    'drops', coalesce((select jsonb_agg(x order by (x->>'id')::bigint desc) from (
       select games.gdrop_view(g, u) || jsonb_build_object('locked', g.locked_at is not null,
         'list', case when r.rk > 3 then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('user_id', e.user_id, 'nick', e.nick, 'address', e.address, 'verified', e.verified,
                   'share', e.share_atomic::text, 'batch', e.batch,
                   'same_network', (select count(*) from games.gdrop_entries e3 where e3.drop_id = g.id and e3.ip_hash = e.ip_hash and e3.user_id <> e.user_id),
                   'account_days', (select floor(extract(epoch from now() - a.created_at) / 86400)::int from auth.users a where a.id = e.user_id),
                   'other_drops', (select count(distinct e2.drop_id) from games.gdrop_entries e2 where e2.user_id = e.user_id and e2.drop_id <> g.id),
                   'wp_other_players', (select count(distinct k.user_id) from games.wp_claims k where k.address = e.address and k.user_id <> e.user_id),
                   -- earlier drops (30 days): the same network, the same browser, the same device on the same network, under other logins
                   'net_other_players', (select count(distinct e5.user_id) from games.gdrop_entries e5 where e5.ip_hash = e.ip_hash and e5.user_id <> e.user_id
                                          and e5.drop_id <> g.id and e5.created_at > now() - interval '30 days'),
                   'same_browser', case when e.device_hash is null then 0 else (select count(distinct e6.user_id) from games.gdrop_entries e6
                                          where e6.device_hash = e.device_hash and e6.user_id <> e.user_id and e6.created_at > now() - interval '30 days') end,
                   'same_device_net', case when e.fp_hash is null then 0 else (select count(distinct e7.user_id) from games.gdrop_entries e7
                                          where e7.fp_hash = e.fp_hash and e7.ip_hash = e.ip_hash and e7.user_id <> e.user_id and e7.created_at > now() - interval '30 days') end,
                   'no_browser_id', e.device_hash is null,
                   'chain_linked', games.chain_linked_users(e.address, e.user_id))
                 order by e.created_at, e.address) from games.gdrop_entries e where e.drop_id = g.id), '[]'::jsonb) end) x
       from games.gdrops g join (select g0.id, row_number() over (order by g0.id desc) rk from games.gdrops g0 order by g0.id desc limit 7) r on r.id = g.id) t), '[]'::jsonb));
end $$;

revoke all on function public.gry_chain_targets(), public.gry_chain_report(jsonb) from public, anon;
grant execute on function public.gry_chain_targets(), public.gry_chain_report(jsonb) to authenticated;

commit;
