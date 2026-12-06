-- Nickname lock for Discord players (owner, 2026-12-06).
--
-- The problem: games.valid_nick() and gry_join() saved whatever nickname the browser sent onto the Discord
-- player's profile. A browser that still remembered an old guest name (Test12) renamed the profile.
--
-- The rule from now on:
--   1. The first time a Discord player needs a name, the profile takes the nickname this browser used as a guest
--      (Jurek stays Jurek, now with the check mark). If that name is missing, not allowed or already belongs to
--      another Discord player, the profile takes the Discord name (Fren if that does not work either).
--   2. After that the profile name never changes by accident: every game uses it and ignores the name the browser
--      sends. The only way to change it is public.gry_set_my_nick(), the "Change" button on the games page.
--   Guests are not affected at all.
--
-- Run once in the Supabase SQL editor. Safe to run again.

-- 1) The one place where a Discord profile is created ---------------------------------------------------------
create or replace function games.ensure_profile(u uuid, d jsonb, p_nick text) returns games.profiles
language plpgsql security definer set search_path = '' as $$
declare prof games.profiles; cand text; base text; try text; k text; n int := 0;
begin
  select * into prof from games.profiles where user_id = u;
  if prof.user_id is not null then
    if d is not null and prof.discord_name is distinct from (d->>'name') then
      update games.profiles set discord_name = d->>'name' where user_id = u returning * into prof;
    end if;
    return prof;
  end if;
  if d is null then return prof; end if;

  -- first choice: the nickname this browser used as a guest (not an automatic FrogNNNN)
  cand := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g'));
  if cand ~ '^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]{2,20}$' and cand !~ '^Frog\d{4}$'
     and not games.is_profane(cand) and not games.is_blocked(cand) then
    k := games.nick_key(cand);
    if char_length(k) >= 2 and not exists (select 1 from games.profiles where nick_key = k) then
      begin
        insert into games.profiles(user_id, nick, nick_key, discord_id, discord_name) values (u, cand, k, d->>'id', d->>'name')
        on conflict (user_id) do nothing;
      exception when unique_violation then null;   -- someone took that name a moment ago: fall back below
      end;
      select * into prof from games.profiles where user_id = u;
      if prof.user_id is not null then return prof; end if;
    end if;
  end if;

  -- otherwise: the Discord display name, cleaned the same way as before; Fren if nothing usable is left
  base := btrim(left(btrim(regexp_replace(regexp_replace(coalesce(d->>'name', ''),
            '[^A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż ._-]', '', 'g'), '[[:space:]]+', ' ', 'g')), 20));
  if base !~ '^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż ._-]{2,20}$' or games.is_profane(base) then base := 'Fren'; end if;
  loop
    try := case when n = 0 then base else btrim(left(base, greatest(1, 20 - char_length(n::text) - 1))) || '-' || n::text end;
    if try !~ '^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż ._-]{2,20}$' then try := 'Fren-' || n::text; end if;
    k := games.nick_key(try);
    if char_length(k) >= 2 and not exists (select 1 from games.profiles p where p.nick_key = k) then
      begin
        insert into games.profiles(user_id, nick, nick_key, discord_id, discord_name) values (u, try, k, d->>'id', d->>'name')
        on conflict (user_id) do nothing;
      exception when unique_violation then null;
      end;
      select * into prof from games.profiles where user_id = u;
      if prof.user_id is not null then return prof; end if;
    end if;
    n := n + 1;
    if n > 99 then raise exception 'Could not reserve a nickname'; end if;
  end loop;
end $$;
revoke all on function games.ensure_profile(uuid, jsonb, text) from public, anon, authenticated;

-- 2) valid_nick: a Discord player always gets the name on the profile (no more renaming) ----------------------
create or replace function games.valid_nick(u uuid, p_nick text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d jsonb := games.discord_identity(u); prof games.profiles; nick text := trim(coalesce(p_nick, '')); k text;
begin
  if d is not null then
    prof := games.ensure_profile(u, d, nick);
    return jsonb_build_object('nick', prof.nick, 'key', prof.nick_key, 'verified', true);
  end if;
  -- guests: exactly as before
  if nick = '' then raise exception 'Enter a nickname'; end if;
  if nick !~ '^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]{2,20}$' then
    raise exception 'Nickname: 2–20 characters, letters, digits, space, _ . -'; end if;
  if games.is_profane(nick) then raise exception 'That nickname did not pass the filter. Pick another one.'; end if;
  k := games.nick_key(nick);
  if char_length(k) < 2 then raise exception 'Nickname is too short'; end if;
  if exists (select 1 from games.profiles where nick_key = k and user_id <> u) then
    raise exception 'That nickname is reserved by a verified (Discord) player'; end if;
  return jsonb_build_object('nick', nick, 'key', k, 'verified', false);
end $$;

-- 3) gry_join (PEPaint and the other rooms): the same rule ----------------------------------------------------
create or replace function public.gry_join(p_code text, p_nick text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); r games.rooms; me games.players; d jsonb; prof games.profiles;
        nick text := trim(coalesce(p_nick, '')); k text; is_ver boolean; v_sys boolean; v_ping boolean;
begin
  if u is null then raise exception 'Join as a guest or log in with Discord first'; end if;
  select * into r from games.rooms where code = upper(p_code) for update;
  if not found or r.status <> 'open' then raise exception 'This room does not exist or is closed'; end if;
  select * into me from games.players where room_code = r.code and user_id = u;
  if me.kicked then raise exception 'The host removed you from this room'; end if;

  d := games.discord_identity(u);
  is_ver := d is not null;
  if is_ver then
    prof := games.ensure_profile(u, d, nick);
    nick := prof.nick;
    k := prof.nick_key;
  else
    if nick = '' then raise exception 'Enter a nickname'; end if;
    if nick !~ '^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]{2,20}$' then
      raise exception 'Nickname: 2–20 characters, letters, digits, space, _ . -'; end if;
    if games.is_profane(nick) then raise exception 'That nickname did not pass the filter. Pick another one.'; end if;
    k := games.nick_key(nick);
    if char_length(k) < 2 then raise exception 'Nickname is too short'; end if;
    if exists (select 1 from games.profiles where nick_key = k and user_id <> u) then
      raise exception 'That nickname is reserved by a verified (Discord) player'; end if;
  end if;
  if exists (select 1 from games.players p where p.room_code = r.code and p.nick_key = k and p.user_id <> u
             and not p.kicked and p.left_at is null) then
    raise exception 'Someone in this room already uses that nickname'; end if;
  if me.user_id is null and (select count(*) from games.players p where p.room_code = r.code and games.active(p))
       >= (select case when r.mode = 'kalambury' then casual_max_players else max_players end from games.config where id = 1) then
    raise exception 'This room is full'; end if;

  v_sys := (me.user_id is null or me.left_at is not null) and (me.sys_at is null or me.sys_at < now() - interval '60 seconds');
  v_ping := me.join_at is null or me.join_at < now() - interval '5 seconds';
  insert into games.players(room_code, user_id, nick, nick_key, verified, is_host, sys_at, join_at)
  values (r.code, u, nick, k, is_ver, u = r.host_id, case when v_sys then now() end, case when v_ping then now() end)
  on conflict (room_code, user_id) do update
    set nick = excluded.nick, nick_key = excluded.nick_key, verified = excluded.verified,
        left_at = null, last_seen = now(),
        sys_at = coalesce(excluded.sys_at, games.players.sys_at), join_at = coalesce(excluded.join_at, games.players.join_at);
  if v_sys then
    perform games.sys(r.code, nick || ' joined');
  end if;
  if v_ping then
    perform games.notify(r.code, 'joined', jsonb_build_object('user_id', u));
  end if;
  return public.gry_state(r.code);
end $$;

-- 4) LAN Party chat: a Discord player writes under the profile name (created from the guest name the first time)
create or replace function public.gry_lobby_say(p_text text, p_nick text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); ip text := games.client_ip_hash();
        txt text := trim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
        nick text := trim(coalesce(p_nick, '')); d jsonb; prof games.profiles; is_ver boolean := false; k text;
        last_at timestamptz; n5 int; mu timestamptz; m games.lobby_chat;
begin
  if u is null and ip is null then raise exception 'Pick a nickname or log in with Discord to chat'; end if;
  select until into mu from games.lobby_mutes where u is not null and user_id = u and until > now();
  if mu is null then select until into mu from games.lobby_ip_mutes where ip is not null and ip_hash = ip and until > now(); end if;
  if mu is not null then raise exception 'You are muted in the lobby chat for now'; end if;
  if txt = '' then return null; end if;
  if char_length(txt) > 200 then raise exception 'Messages can be up to 200 characters'; end if;

  if u is not null then
    d := games.discord_identity(u);
    is_ver := d is not null;
    if is_ver then
      -- the name on the profile always wins; the first message of a new Discord player creates it
      prof := games.ensure_profile(u, d, nick);
      nick := prof.nick;
    end if;
  end if;
  if nick = '' then raise exception 'Pick a nickname first'; end if;
  if nick !~ '^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]{2,20}$' then
    raise exception 'Nickname: 2–20 characters, letters, digits, space, _ . -'; end if;
  if games.is_profane(nick) or games.is_blocked(nick) then raise exception 'That nickname did not pass the filter. Pick another one.'; end if;
  k := games.nick_key(nick);
  if char_length(k) < 2 then raise exception 'Nickname is too short'; end if;
  if exists (select 1 from games.profiles where nick_key = k and (u is null or user_id <> u)) then
    raise exception 'That nickname is reserved by a verified (Discord) player'; end if;

  -- parallel sends from one player (or one network, without an account) are counted one after another
  perform pg_advisory_xact_lock(hashtext('lobbychat:' || coalesce(u::text, 'ip:' || ip)));
  if u is not null then
    select max(created_at), count(*) into last_at, n5 from games.lobby_chat where user_id = u and created_at > now() - interval '5 minutes';
  else
    select max(created_at), count(*) into last_at, n5 from games.lobby_chat where user_id is null and ip_hash = ip and created_at > now() - interval '5 minutes';
    if (select count(*) from games.lobby_chat where user_id is null and created_at > now() - interval '10 minutes') >= 120 then
      raise exception 'The chat is very busy right now. Log on (guest or Discord) to keep writing'; end if;
  end if;
  if last_at is not null and last_at > now() - interval '3 seconds' then
    raise exception 'Slow down — wait %s', greatest(1, ceil(extract(epoch from last_at + interval '3 seconds' - now()))::int); end if;
  if n5 >= 20 then raise exception 'Slow down: up to 20 messages in 5 minutes'; end if;

  if txt ~* '(https?://|www\.|discord\.gg|t\.me/|\m[a-z0-9-]+\.(com|net|org|io|xyz|gg|me|ly|co|ru|app|link|site|top|info|biz|online|live|fun|finance|exchange|money|pro|vip|cc|to)\M)' then
    raise exception 'Links are not allowed in the lobby chat'; end if;
  if games.norm(txt) ~ '(seedphrase|seedwords|recoveryphrase|secretphrase|privatekey|mnemonic|walletpassword|frazaseed|kluczprywatny|haslodoportfela)' then
    raise exception 'For your safety, messages about seed phrases, private keys or wallet passwords are blocked. Never share them with anyone.'; end if;
  if games.is_blocked(txt) then
    if u is not null then
      insert into games.lobby_mutes(user_id, until, reason) values (u, now() + interval '24 hours', 'blocked words')
      on conflict (user_id) do update set until = excluded.until, reason = excluded.reason;
    end if;
    if ip is not null then
      insert into games.lobby_ip_mutes(ip_hash, until, reason) values (ip, now() + interval '24 hours', 'blocked words')
      on conflict (ip_hash) do update set until = excluded.until, reason = excluded.reason;
    end if;
    -- no exception here: it would undo the mute. The page shows "error" like any other refusal.
    return jsonb_build_object('error', 'That message is not allowed here. You are muted in the lobby chat for 24 hours.');
  end if;

  insert into games.lobby_chat(user_id, nick, verified, body, ip_hash) values (u, nick, is_ver, games.clean_text(txt), ip) returning * into m;
  return jsonb_build_object('id', m.id, 'user_id', m.user_id, 'nick', m.nick, 'verified', m.verified, 'body', m.body, 'at', m.created_at);
end $$;

-- 5) Connecting Discord to a guest: the profile takes the guest's name (sent by the browser, or the last name this
--    guest used in the chat), then old Pepe Guesser rows move to it, as before.
drop function if exists public.gry_adopt_guest_rows();
drop function if exists games.adopt_my_guest_rows();
create or replace function games.adopt_my_guest_rows(p_nick text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); d jsonb; prof games.profiles; had boolean; guess text; n_plays int := 0; n_claims int := 0;
begin
  if u is null then raise exception 'Log on with Discord first'; end if;
  -- auth.users is the source of truth: after a successful link, is_anonymous is false.
  if coalesce((select au.is_anonymous from auth.users au where au.id = u), true) then
    raise exception 'Connect Discord on this guest before keeping its scores';
  end if;
  d := games.discord_identity(u);
  if d is null then raise exception 'Discord is not linked to this account'; end if;

  had := exists (select 1 from games.profiles where user_id = u);
  guess := nullif(btrim(coalesce(p_nick, '')), '');
  if guess is null then
    select c.nick into guess from games.lobby_chat c where c.user_id = u order by c.id desc limit 1;
  end if;
  prof := games.ensure_profile(u, d, guess);

  -- Own rows only. Claims keep address, status, pep, txid and paid_at.
  update games.wp_plays w set nick = prof.nick, verified = true where w.user_id = u;
  get diagnostics n_plays = row_count;
  update games.wp_claims c set nick = prof.nick, verified = true where c.user_id = u;
  get diagnostics n_claims = row_count;

  return jsonb_build_object('nick', prof.nick, 'plays', n_plays, 'claims', n_claims,
                            'profile', case when had then 'kept' else 'created' end);
end $$;
revoke all on function games.adopt_my_guest_rows(text) from public, anon, authenticated;

create or replace function public.gry_adopt_guest_rows(p_nick text default null) returns jsonb
language sql security definer set search_path = '' as $$ select games.adopt_my_guest_rows(p_nick) $$;
revoke all on function public.gry_adopt_guest_rows(text) from public, anon;
grant execute on function public.gry_adopt_guest_rows(text) to authenticated;

-- 6) The deliberate way to change the name: the "Change" button next to the nickname on the games page --------
create or replace function public.gry_set_my_nick(p_nick text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); d jsonb; prof games.profiles; v_nick text := btrim(regexp_replace(coalesce(p_nick, ''), '\s+', ' ', 'g')); k text;
begin
  if u is null then raise exception 'Log on with Discord first'; end if;
  d := games.discord_identity(u);
  if d is null then raise exception 'Only Discord players have a reserved nickname'; end if;
  if v_nick !~ '^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]{2,20}$' then
    raise exception 'Nickname: 2–20 characters, letters, digits, space, _ . -'; end if;
  if games.is_profane(v_nick) or games.is_blocked(v_nick) then raise exception 'That nickname did not pass the filter. Pick another one.'; end if;
  k := games.nick_key(v_nick);
  if char_length(k) < 2 then raise exception 'Nickname is too short'; end if;
  if exists (select 1 from games.profiles where nick_key = k and user_id <> u) then
    raise exception 'That nickname is reserved by a verified (Discord) player'; end if;
  prof := games.ensure_profile(u, d, v_nick);
  if prof.nick_key <> k or prof.nick <> v_nick then
    begin
      update games.profiles set nick = v_nick, nick_key = k where user_id = u returning * into prof;
    exception when unique_violation then raise exception 'That nickname is reserved by a verified (Discord) player';
    end;
  end if;
  return jsonb_build_object('nick', prof.nick);
end $$;
revoke all on function public.gry_set_my_nick(text) from public, anon;
grant execute on function public.gry_set_my_nick(text) to authenticated;

notify pgrst, 'reload schema';
