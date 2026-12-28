-- PEP Drop human check (owner, 2026-12-04): a fresh Cloudflare Turnstile pass before joining a drop.
-- The guest sign-in already has a Turnstile check (Supabase Auth captcha), but only once per account. This one asks
-- again for every drop: someone with a pile of guest accounts has to pass one check per account per day.
--  * games.gdrop_human: one switch. 'off' (nobody), 'guests' (players without Discord), 'all'.
--  * games.human_passes: a pass per player, 30 minutes, written only by the edge function human-pass after Cloudflare
--    says yes (gry_human_pass_grant is for the service role only).
--  * gry_gdrop_join refuses a player who needs a pass and has none ("HUMAN_CHECK: …"); gry_gdrop_state tells the page
--    ("human": true) so it runs the check before Join.
-- Run once in the Supabase SQL editor (after update_pepmas_drops.sql). Safe to run again. Starts 'off'.
begin;

create table if not exists games.gdrop_human (
  id boolean primary key default true check (id),
  mode text not null default 'off' check (mode in ('off', 'guests', 'all')),
  updated_at timestamptz not null default now());
insert into games.gdrop_human (id) values (true) on conflict do nothing;
alter table games.gdrop_human enable row level security;

create table if not exists games.human_passes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  checks int not null default 1,
  created_at timestamptz not null default now());
alter table games.human_passes enable row level security;

create or replace function games.gdrop_human_needed(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case (select mode from games.gdrop_human where id)
    when 'all' then true
    when 'guests' then games.discord_identity(u) is null
    else false end
$$;

create or replace function public.gry_human_pass_grant(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null then raise exception 'No player'; end if;
  insert into games.human_passes as h (user_id, expires_at) values (p_user, now() + interval '30 minutes')
  on conflict (user_id) do update set expires_at = now() + interval '30 minutes', checks = h.checks + 1;
  return jsonb_build_object('ok', true, 'until', now() + interval '30 minutes');
end $$;
revoke all on function public.gry_human_pass_grant(uuid) from public, anon, authenticated;
grant execute on function public.gry_human_pass_grant(uuid) to service_role;

-- the owner flips the switch from the SQL editor:  select public.gry_gdrop_human_set('guests');
create or replace function public.gry_gdrop_human_set(p_mode text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not games.is_owner(auth.uid()) then raise exception 'Only the site owner can do that'; end if;
  update games.gdrop_human set mode = p_mode, updated_at = now() where id;
  return p_mode;
end $$;
revoke all on function public.gry_gdrop_human_set(text) from public, anon;
grant execute on function public.gry_gdrop_human_set(text) to authenticated;

-- One address = one player for 30 days, but older GUEST entries on the address do not block (copy of the live function, 2026-12-22):
--  * a player logged on with Discord, from any network (2026-12-13);
--  * a guest on the same network, or a guest whose own login already joined with this address, so a new IP after a
--    router restart does not lock them out (2026-12-22). Addresses used by a Discord player stay protected.
create or replace function public.gry_gdrop_join(p_address text, p_nick text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); a text := btrim(coalesce(p_address, '')); g games.gdrops; ip text := games.client_ip_hash();
  nk text; ver boolean; n int; same int; prev_ver boolean;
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
  if exists (select 1 from games.gdrop_entries e where e.drop_id = g.id and e.address = a) then
    raise exception 'That address is already in this drop.'; end if;
  select bool_or(e.verified) into prev_ver from games.gdrop_entries e left join auth.users x on x.id = e.user_id
      where e.address = a and e.user_id <> u and e.created_at > now() - interval '30 days'
        and not (coalesce(x.is_anonymous, false) and (e.ip_hash = ip or ver or exists (select 1 from games.gdrop_entries o where o.address = a and o.user_id = u and o.created_at > now() - interval '30 days')));
  if prev_ver then
    raise exception 'This address is linked to a Discord account. Log in with Discord (the same account as before) to join.'; end if;
  if prev_ver is not null then
    raise exception 'This address joined an earlier drop from another guest login (different browser, device or network). Log on with Discord to use it here, or join from the same browser you used before.'; end if;
  if exists (select 1 from games.haze_links h where h.address = a and games.is_host_user(h.user_id)) then
    raise exception 'That is the host''s address.'; end if;
  select count(*) into n from games.gdrop_entries e where e.drop_id = g.id;
  if n >= g.max_entries then raise exception 'This drop is full (% frens). Come back to the next one!', g.max_entries; end if;
  nk := left(btrim(regexp_replace(coalesce(nullif((select p.nick from games.profiles p where p.user_id = u), ''), p_nick, ''), '[\r\n\t<>]', '', 'g')), 20);
  if nk = '' then nk := 'Guest'; end if;
  insert into games.gdrop_entries(drop_id, user_id, nick, address, verified, ip_hash) values (g.id, u, nk, a, ver, ip);
  delete from games.human_passes where user_id = u;
  return jsonb_build_object('joined', true, 'entries', n + 1, 'closes_at', g.closes_at);
end $$;

create or replace function public.gry_gdrop_state() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); s games.gdrop_settings; cur games.gdrops; prev games.gdrops; nxt timestamptz; d date; nd date; npool numeric;
begin
  perform games.gdrop_ensure();
  select * into s from games.gdrop_settings where id;
  select * into cur from games.gdrops where state = 'live' and now() >= opens_at and now() < closes_at order by closes_at limit 1;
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
    -- a guest sees the check before Join (a player not signed in yet becomes a guest first, so ask the guest rule)
    'human', case when u is null then (select mode from games.gdrop_human where id) <> 'off' else games.gdrop_human_needed(u) end,
    'drop', case when cur.id is null then null else games.gdrop_view(cur, u) end,
    'last', case when prev.id is null then null else games.gdrop_view(prev, u) end);
end $$;

commit;
