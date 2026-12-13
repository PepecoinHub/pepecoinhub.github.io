-- PEP Drop join: clearer message when an address was used before by another login (13 XII 2026)
-- A Discord login may reuse an address that only guests used before (13 XII 2026).
-- Discord-linked address -> tell them to log in with Discord; guest address -> explain the guest/browser case.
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
  insert into games.gdrop_entries(drop_id, user_id, nick, address, verified, ip_hash) values (g.id, u, nk, a, ver, ip);
  delete from games.human_passes where user_id = u;
  return jsonb_build_object('joined', true, 'entries', n + 1, 'closes_at', g.closes_at);
end $$;
