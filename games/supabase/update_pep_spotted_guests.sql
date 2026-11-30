-- PEP SPOTTED, stage 2 (owner, 30 Nov 2026): guests can pin finds too, with an optional PEP address for tips.
-- Run ONCE in Supabase → SQL Editor (New query → paste everything → Run), AFTER update_pep_spotted.sql and
-- update_pep_spotted_raids.sql. Safe to run again, keeps all data.
--
--  • Discord frens: nothing changes. Their find goes live at once (24 hours of raid, Haze tips on its LAN Party line).
--  • Guests (Log On as guest): their find waits in a queue. They may add their own PEP address for tips.
--    3 finds a day per guest and 3 a day per internet connection, 2 minutes apart.
--  • The owner gets a push note "new link to review" (a "mention" note, so the owner's device needs Mentions on)
--    and sees the queue at the top of PEP Spotted: Approve starts the 24-hour raid from that moment
--    (and writes the LAN Party line), Reject takes it away.
--  • A guest's live find shows their tip address with a Copy button (any wallet can send to it). It is never
--    shown while the find waits.
begin;

alter table games.pep_spotted add column if not exists status text not null default 'live';
alter table games.pep_spotted add column if not exists tip_address text;
alter table games.pep_spotted add column if not exists submitted_at timestamptz;
alter table games.pep_spotted add column if not exists ip_hash text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pep_spotted_status_ck') then
    alter table games.pep_spotted add constraint pep_spotted_status_ck check (status in ('pending', 'live', 'rejected'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'pep_spotted_tip_address_ck') then
    alter table games.pep_spotted add constraint pep_spotted_tip_address_ck
      check (tip_address is null or tip_address ~ '^P[1-9A-HJ-NP-Za-km-z]{25,34}$');
  end if;
end $$;
create index if not exists pep_spotted_queue on games.pep_spotted (created_at) where status = 'pending' and hidden_at is null;
create index if not exists pep_spotted_ip on games.pep_spotted (ip_hash, created_at desc) where ip_hash is not null;

-- one find as the page sees it (no ip, no url_key)
create or replace function games.spotted_row(s games.pep_spotted, me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'user_id', s.user_id, 'nick', s.nick, 'url', s.url, 'host', s.host, 'kind', s.kind,
    'note', s.note, 'at', s.created_at, 'featured', s.featured_at is not null, 'mine', s.user_id = me,
    'chat_id', s.chat_id,
    'tip_until', (select c.created_at + interval '24 hours' from games.lobby_chat c
                  where c.id = s.chat_id and c.hidden_at is null and c.created_at > now() - interval '24 hours'),
    'tips', (select count(*) from games.haze_tips t where t.message_id = s.chat_id and t.confirmed_at is not null),
    'raid_until', case when s.status = 'live' and s.created_at > now() - interval '24 hours' then s.created_at + interval '24 hours' end,
    'raids', (select count(*) from games.pep_spotted_raids r where r.spot_id = s.id),
    'raided', me is not null and exists (select 1 from games.pep_spotted_raids r where r.spot_id = s.id and r.user_id = me),
    'status', s.status,
    'guest', games.discord_identity(s.user_id) is null,
    'tip_address', case when s.status = 'live' or s.user_id = me or games.is_owner(me) then s.tip_address end)
$$;

create or replace function public.gry_spotted_list(p_limit int default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); mod boolean := me is not null and games.is_owner(me);
begin
  return jsonb_build_object(
    'items', coalesce((select jsonb_agg(games.spotted_row(s, me) order by s.created_at desc)
      from games.pep_spotted s where s.id in (select x.id from games.pep_spotted x where x.hidden_at is null and x.status = 'live'
        order by x.created_at desc limit least(greatest(coalesce(p_limit, 30), 1), 60))), '[]'::jsonb),
    -- my own finds that wait for the editor
    'waiting', coalesce((select jsonb_agg(games.spotted_row(s, me) order by s.created_at desc)
      from games.pep_spotted s where me is not null and s.user_id = me and s.status = 'pending' and s.hidden_at is null), '[]'::jsonb),
    -- the editor's queue
    'queue', case when mod then coalesce((select jsonb_agg(games.spotted_row(s, me) order by s.created_at)
      from games.pep_spotted s where s.status = 'pending' and s.hidden_at is null), '[]'::jsonb) else '[]'::jsonb end,
    'week', (select count(*) from games.pep_spotted where hidden_at is null and status = 'live' and created_at > now() - interval '7 days'),
    'total', (select count(*) from games.pep_spotted where hidden_at is null and status = 'live'),
    'can_pin', me is not null,
    'needs_review', me is not null and games.discord_identity(me) is null,
    'mod', mod);
end $$;

-- the old two-argument pin goes away (the new one has an optional address; two of them would confuse the API)
drop function if exists public.gry_spotted_pin(text, text);
create or replace function public.gry_spotted_pin(p_url text, p_note text default '', p_address text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); raw text := trim(coalesce(p_url, '')); n text := trim(regexp_replace(coalesce(p_note, ''), '\s+', ' ', 'g'));
  a text := nullif(trim(coalesce(p_address, '')), ''); ip text := games.client_ip_hash(); guest boolean;
  h text; k text; kd text; v_nick text; prev games.pep_spotted; s games.pep_spotted; c games.lobby_chat; place text; o uuid;
begin
  if u is null then raise exception 'Log on first (Discord or guest) to pin a find.'; end if;
  guest := games.discord_identity(u) is null;
  if exists (select 1 from games.lobby_mutes where user_id = u and until > now()) then raise exception 'You are muted in the pond for now.'; end if;
  -- a full https link, no spaces, no user:password@, a real host name
  if raw !~ '^https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}(:[0-9]{2,5})?(/[^\s<>"]*)?$' or char_length(raw) > 400 then
    raise exception 'Paste a full link that starts with https://'; end if;
  h := lower(substring(raw from '^https://([^/:]+)'));
  h := regexp_replace(h, '^(www\.|m\.|mobile\.|old\.)', '');
  if h ~ '^[0-9.]+$' or h in ('localhost') then raise exception 'Paste a link to a real website.'; end if;
  if h in ('bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'rb.gy', 'ow.ly', 'buff.ly', 'shorturl.at', 'tiny.cc') then
    raise exception 'Paste the full link, not a short one.'; end if;
  kd := case when h in ('x.com', 'twitter.com') then 'x' when h in ('reddit.com', 'redd.it') then 'reddit'
    when h in ('youtube.com', 'youtu.be') then 'youtube' when h = 'tiktok.com' then 'tiktok' when h = 't.me' then 'telegram' else 'article' end;
  -- posts on X carry tracking (?s=20&t=...): keep the clean address
  if kd = 'x' then raw := regexp_replace(raw, '[?#].*$', ''); end if;
  k := regexp_replace(lower(regexp_replace(raw, '^https://(www\.|m\.|mobile\.|old\.)?', 'https://')), '/+$', '');
  if kd = 'x' then k := replace(k, 'https://twitter.com/', 'https://x.com/'); end if;
  if char_length(n) > 140 then raise exception 'The note can be up to 140 characters.'; end if;
  if n ~* '(https?://|www\.|discord\.gg)' or n ~ '[[:cntrl:]]' then raise exception 'The note is plain text, no links.'; end if;
  if games.is_profane(n) or games.is_blocked(n) or games.is_blocked(raw) then raise exception 'That find did not pass the filter.'; end if;
  -- the tip address: guests only (Discord frens get Haze tips); a Pepecoin address starts with P
  if not guest then a := null; end if;
  if a is not null and a !~ '^P[1-9A-HJ-NP-Za-km-z]{25,34}$' then raise exception 'That does not look like a PEP address (it starts with P).'; end if;

  perform pg_advisory_xact_lock(hashtext('pepspotted:' || u::text));
  select * into prev from games.pep_spotted where url_key = k and hidden_at is null;
  if found then raise exception '%', case when prev.status = 'pending' then 'Somebody already sent this one. It waits for the editor.'
    else 'Already pinned by ' || prev.nick || '. Tip them instead! 💚' end; end if;
  if exists (select 1 from games.pep_spotted where user_id = u and coalesce(submitted_at, created_at) > now() - interval '2 minutes') then
    raise exception 'One find at a time: wait 2 minutes.'; end if;
  if (select count(*) from games.pep_spotted where user_id = u and coalesce(submitted_at, created_at) > now() - interval '24 hours') >= 3 then
    raise exception 'That is 3 finds today. Come back tomorrow with more PEP sightings.'; end if;
  if guest and ip is not null and (select count(*) from games.pep_spotted where ip_hash = ip and coalesce(submitted_at, created_at) > now() - interval '24 hours') >= 3 then
    raise exception 'That is 3 finds today from this connection. Come back tomorrow.'; end if;

  select p.nick into v_nick from games.profiles p where p.user_id = u;
  v_nick := coalesce(nullif(v_nick, ''), case when guest then 'Guest fren' else 'Fren' end);

  if guest then
    insert into games.pep_spotted(user_id, nick, url, url_key, host, kind, note, status, tip_address, submitted_at, ip_hash)
      values (u, v_nick, raw, k, h, kd, games.clean_text(n), 'pending', a, now(), ip) returning * into s;
    -- ring the editor (every owner account; a "mention" note, so it uses the device's Mentions switch)
    for o in select distinct i.user_id from auth.identities i join games.owners w on w.discord_id = i.provider_id where i.provider = 'discord' loop
      perform games.push_enqueue('mention', o, u, 'PEP Spotted: a new link to review',
        v_nick || ' · ' || h || case when n <> '' then ' · ' || left(n, 80) else '' end, '/meme/#spotted', 'spotted-review');
    end loop;
    return games.spotted_row(s, u);
  end if;

  place := case kd when 'x' then 'on X' when 'reddit' then 'on Reddit' when 'youtube' then 'on YouTube' when 'tiktok' then 'on TikTok'
    when 'telegram' then 'on Telegram' else 'in an article' end;
  insert into games.lobby_chat(user_id, nick, verified, body)
    values (u, v_nick, true, '📰 spotted PEP ' || place || '! Read it in PEP Spotted on the desktop' || case when n <> '' then ': “' || left(games.clean_text(n), 90) || '”' else '' end)
    returning * into c;
  insert into games.pep_spotted(user_id, nick, url, url_key, host, kind, note, chat_id, submitted_at, ip_hash)
    values (u, v_nick, raw, k, h, kd, games.clean_text(n), c.id, now(), ip) returning * into s;
  return games.spotted_row(s, u);
end $$;

-- the editor approves (the 24-hour raid starts now, LAN Party hears about it) or rejects a guest's find
create or replace function public.gry_spotted_review(p_id bigint, p_ok boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); s games.pep_spotted; c games.lobby_chat; place text;
begin
  if me is null or not games.is_owner(me) then raise exception 'Only the editor can do that.'; end if;
  select * into s from games.pep_spotted where id = p_id and status = 'pending' and hidden_at is null for update;
  if not found then raise exception 'That find is not waiting any more.'; end if;
  if not coalesce(p_ok, false) then
    update games.pep_spotted set status = 'rejected', hidden_at = now() where id = p_id returning * into s;
    return games.spotted_row(s, me);
  end if;
  place := case s.kind when 'x' then 'on X' when 'reddit' then 'on Reddit' when 'youtube' then 'on YouTube' when 'tiktok' then 'on TikTok'
    when 'telegram' then 'on Telegram' else 'in an article' end;
  insert into games.lobby_chat(user_id, nick, verified, body)
    values (s.user_id, s.nick, false, '📰 spotted PEP ' || place || '! Read it in PEP Spotted on the desktop' || case when s.note <> '' then ': “' || left(s.note, 90) || '”' else '' end)
    returning * into c;
  update games.pep_spotted set status = 'live', created_at = now(), chat_id = c.id where id = p_id returning * into s;
  return games.spotted_row(s, me);
end $$;

-- raids and the RAID badge only count live finds
create or replace function public.gry_spotted_raid(p_id bigint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); s games.pep_spotted;
begin
  if me is null then raise exception 'Log on first, fren (Discord or guest).'; end if;
  select * into s from games.pep_spotted where id = p_id and hidden_at is null and status = 'live';
  if not found then raise exception 'That find is gone.'; end if;
  if s.user_id = me then raise exception 'That is your own find. Your frens do the raiding. 😉'; end if;
  if s.created_at <= now() - interval '24 hours' then raise exception 'This raid is over (24 hours). Catch the next one!'; end if;
  insert into games.pep_spotted_raids (spot_id, user_id) values (p_id, me) on conflict do nothing;
  return jsonb_build_object('raids', (select count(*) from games.pep_spotted_raids where spot_id = p_id), 'raided', true);
end $$;

create or replace function public.gry_spotted_latest() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('id', s.id, 'nick', s.nick, 'kind', s.kind, 'at', s.created_at,
      'live', (select count(*) from games.pep_spotted x where x.hidden_at is null and x.status = 'live' and x.created_at > now() - interval '24 hours'))
    from games.pep_spotted s where s.hidden_at is null and s.status = 'live' and s.created_at > now() - interval '24 hours'
    order by s.created_at desc limit 1), '{}'::jsonb)
$$;

revoke all on function games.spotted_row(games.pep_spotted, uuid) from public, anon, authenticated;
revoke all on function public.gry_spotted_list(int), public.gry_spotted_pin(text, text, text), public.gry_spotted_review(bigint, boolean),
  public.gry_spotted_raid(bigint), public.gry_spotted_latest() from public;
grant execute on function public.gry_spotted_list(int), public.gry_spotted_latest() to anon, authenticated;
grant execute on function public.gry_spotted_pin(text, text, text), public.gry_spotted_review(bigint, boolean), public.gry_spotted_raid(bigint) to authenticated;

commit;
