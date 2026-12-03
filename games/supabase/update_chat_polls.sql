-- LAN Party polls: a verified fren starts a quick poll right in the #pond chat (owner, 2026-12-03).
-- Builds on update_polls.sql (the Gazette polls, already live): a chat poll is one more row in games.polls,
-- so voting, the one-vote rules (one per account, guests one per network) and the results view are the same.
--
--  * gry_chat_poll_create(question, options, minutes): Discord frens only, not muted, 2 to 4 answers,
--    open for 15 min, 1 h, 6 h or 24 h, up to 3 polls a day (the host 10). No links, no seed-phrase talk,
--    blocked words refused, swear words starred like in the chat. It writes the chat line "📊 Poll: <question>"
--    itself, so the poll shows up for everyone the usual way (also in the Haze app, as plain text).
--  * gry_chat_polls(message ids): the polls behind those chat lines, for the page to draw the ballot.
--    How many voted is always shown; the split only after you vote or once the poll has closed.
--  * Voting: the existing gry_poll_vote(poll id, answer id).
--
-- Run once in the Supabase SQL editor (after update_polls.sql). Safe to run again.
begin;

alter table games.polls add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table games.polls add column if not exists chat_id bigint;
create unique index if not exists polls_chat_id on games.polls (chat_id) where chat_id is not null;
create index if not exists polls_created_by on games.polls (created_by, created_at) where created_by is not null;

create or replace function public.gry_chat_poll_create(p_question text, p_options text[], p_minutes integer default 60)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); ip text := games.client_ip_hash(); prof games.profiles; mu timestamptz;
  q text := trim(regexp_replace(coalesce(p_question, ''), '\s+', ' ', 'g')); opts jsonb := '[]'::jsonb; o text; i int := 0;
  seen text[] := '{}'; pid text; n_today int; lim int; m games.lobby_chat; bad text;
begin
  if u is null or games.discord_identity(u) is null then
    raise exception 'Log on with Discord to start a poll' using errcode = '42501'; end if;
  select * into prof from games.profiles where user_id = u;
  if prof.user_id is null then raise exception 'Say gm in the chat once first, then start your poll' using errcode = 'P0001'; end if;
  select until into mu from games.lobby_mutes where user_id = u and until > now();
  if mu is null then select until into mu from games.lobby_ip_mutes where ip is not null and ip_hash = ip and until > now(); end if;
  if mu is not null then raise exception 'You are muted in the lobby chat for now' using errcode = 'P0001'; end if;

  if char_length(q) < 3 or char_length(q) > 120 then raise exception 'The question: 3 to 120 characters' using errcode = '22023'; end if;
  if p_minutes is null or p_minutes not in (15, 60, 360, 1440) then raise exception 'Pick how long the poll stays open' using errcode = '22023'; end if;
  foreach o in array coalesce(p_options, '{}') loop
    o := trim(regexp_replace(coalesce(o, ''), '\s+', ' ', 'g'));
    continue when o = '';
    if char_length(o) > 40 then raise exception 'Answers: up to 40 characters each' using errcode = '22023'; end if;
    if lower(o) = any(seen) then raise exception 'Two answers are the same' using errcode = '22023'; end if;
    i := i + 1;
    if i > 4 then raise exception 'Up to 4 answers' using errcode = '22023'; end if;
    seen := seen || lower(o);
    opts := opts || jsonb_build_object('id', chr(96 + i), 'label', games.clean_text(o));
  end loop;
  if i < 2 then raise exception 'Give at least 2 answers' using errcode = '22023'; end if;

  -- the same rules as a chat message, checked on the question and every answer together
  bad := q || ' ' || array_to_string(seen, ' ');
  if bad ~* '(https?://|www\.|discord\.gg|t\.me/|\m[a-z0-9-]+\.(com|net|org|io|xyz|gg|me|ly|co|ru|app|link|site|top|info|biz|online|live|fun|finance|exchange|money|pro|vip|cc|to)\M)' then
    raise exception 'Links are not allowed in the lobby chat' using errcode = 'P0001'; end if;
  if games.norm(bad) ~ '(seedphrase|seedwords|recoveryphrase|secretphrase|privatekey|mnemonic|walletpassword|frazaseed|kluczprywatny|haslodoportfela)' then
    raise exception 'For your safety, polls about seed phrases, private keys or wallet passwords are blocked.' using errcode = 'P0001'; end if;
  if games.is_blocked(bad) then raise exception 'That poll is not allowed here' using errcode = 'P0001'; end if;

  perform pg_advisory_xact_lock(hashtext('chatpoll:' || u::text));
  lim := case when games.is_host_user(u) then 10 else 3 end;
  select count(*) into n_today from games.polls where created_by = u and created_at > now() - interval '24 hours';
  if n_today >= lim then raise exception 'Up to % polls a day. Try again tomorrow', lim using errcode = 'P0001'; end if;
  if exists (select 1 from games.polls where created_by = u and created_at > now() - interval '2 minutes') then
    raise exception 'One poll at a time, wait a couple of minutes' using errcode = 'P0001'; end if;

  pid := 'cp_' || substr(md5(u::text || clock_timestamp()::text || random()::text), 1, 12);
  insert into games.lobby_chat(user_id, nick, verified, body, ip_hash)
    values (u, prof.nick, true, '📊 Poll: ' || games.clean_text(q), ip) returning * into m;
  insert into games.polls (id, question, options, opens_at, closes_at, created_by, chat_id)
    values (pid, games.clean_text(q), opts, now(), now() + make_interval(mins => p_minutes), u, m.id);
  return jsonb_build_object('id', pid, 'chat_id', m.id);
end $$;

-- The ballots behind chat lines (up to 100 message ids at a time).
create or replace function public.gry_chat_polls(p_ids bigint[])
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if p_ids is null or cardinality(p_ids) = 0 then return '[]'::jsonb; end if;
  if cardinality(p_ids) > 100 then raise exception 'Too many at once' using errcode = '22023'; end if;
  return coalesce((select jsonb_agg(games.poll_view(p, u) || jsonb_build_object('chat_id', p.chat_id,
      'voters', (select count(*) from games.poll_votes v where v.poll_id = p.id),
      'by', (select pr.nick from games.profiles pr where pr.user_id = p.created_by)))
    from games.polls p where p.chat_id = any(p_ids)), '[]'::jsonb);
end $$;

revoke all on function public.gry_chat_poll_create(text, text[], integer) from public, anon;
grant execute on function public.gry_chat_poll_create(text, text[], integer) to authenticated;
revoke all on function public.gry_chat_polls(bigint[]) from public;
grant execute on function public.gry_chat_polls(bigint[]) to anon, authenticated;

commit;

-- Check:  select public.gry_chat_polls(array(select chat_id from games.polls where chat_id is not null));
