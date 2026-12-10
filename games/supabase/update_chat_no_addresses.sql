-- LAN Party chat: no PEP addresses (owner 2026-12-10).
-- Same gry_lobby_say as update_nick_lock.sql, plus one check after the seed-phrase filter.
-- The refusal hint depends on whether a drop (games.gdrops) is open right now. Safe to run again.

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
  -- PEP addresses (owner 2026-12-10): nobody needs one in the chat (tips go through Haze, drops have their own
  -- window); it stops begging and "send here" scams. The hint follows the drops: while one is open it points
  -- to the drop window, otherwise to Haze, so it never talks about a drop that does not exist. The host may post.
  if txt ~ '\mP[1-9A-HJ-NP-Za-km-z]{33}\M' and not games.is_host_user(u) then
    if exists (select 1 from games.gdrops g where g.state = 'live' and now() >= g.opens_at and now() < g.closes_at) then
      raise exception 'No need to post your address here. To join today''s drop, use the drop window 🎁';
    end if;
    raise exception 'PEP addresses are not allowed in the chat. To tip a fren, use Haze.';
  end if;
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
