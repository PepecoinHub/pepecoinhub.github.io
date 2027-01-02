-- COMMUNITY ARCADE + the January 2027 game contest (owner, 22 Dec 2026).
-- Frens' own browser games, played in a PondOS window. The Hub hosts NO game: a game stays on its creator's
-- server, PondOS only shows it in a sandboxed frame. Kept here: the title, a few words, the link.
-- Run ONCE in Supabase → SQL Editor (New query → paste everything → Run), AFTER update_push.sql,
-- update_chat_moderators.sql, update_gazette_newsroom.sql and update_referendums.sql (who may vote, the letter in Frog Mail).
-- Safe to run again, keeps all data.
--
--  • SEND A GAME: up to two games per person, while submissions are open. They always wait for review. Guests may send too (owner,
--    30 Dec 2026): they sign with a name and there are limits per network. A guest who connects Discord stays the same player, so the
--    game is theirs already; one who already has a Discord player here takes it over with the code their browser kept (gry_ca_claim).
--    No Discord by the end of the voting: no prize.
--  • REVIEW: the owner approves, sends back with a note, or rejects. Chat moderators and jurors can play what waits,
--    and moderators can switch a live game OFF at once (a broken or a bad game). Every switch goes to games.mod_log.
--  • VOTE: one 👍 per game and Discord account, only in the three voting days, never for your own game, only after the
--    game was open for a minute. The Discord account must be older than ca_config.discord_before (its number says
--    when it was made, so fresh accounts made for the contest do not count).
--    Guests who were in 5 PEP Drops before that date can vote too, once per network, but PEP is at stake here: their 👍
--    are counted apart and shown as an opinion next to the result. Everybody finds the ballot in Frog Mail.
--    Votes stay secret until the owner publishes the results. Votes that share a network are only FLAGGED to the owner.
--  • JURY: added by the owner by nick; each juror gives every game 1 to 10. Only the owner sees the scores before the results.
--  • The dates live in games.ca_config, one row; the page follows them by itself.
begin;

create table if not exists games.ca_config (
  id int primary key default 1 check (id = 1),
  submit_from timestamptz not null default '2026-12-30 00:00:00+00',
  submit_to   timestamptz not null default '2027-01-27 00:00:00+00',   -- the whole of 26 January, UTC
  vote_from   timestamptz not null default '2027-01-27 00:00:00+00',
  vote_to     timestamptz not null default '2027-01-30 00:00:00+00',   -- 27, 28 and 29 January, UTC
  discord_before timestamptz not null default '2027-01-01 00:00:00+00',
  results_public boolean not null default false,
  check (submit_from < submit_to and submit_to <= vote_from and vote_from < vote_to)
);
insert into games.ca_config (id) values (1) on conflict do nothing;

create table if not exists games.ca_games (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  nick        text not null,
  title       text not null check (char_length(title) between 3 and 40),
  url         text not null check (char_length(url) <= 300),
  pitch       text not null check (char_length(pitch) between 10 and 140),
  mobile      boolean not null default false,
  ai          boolean not null default false,
  address     text check (address is null or address ~ '^P[1-9A-HJ-NP-Za-km-z]{25,34}$'),
  status      text not null default 'pending' check (status in ('pending', 'changes', 'live', 'off', 'rejected', 'withdrawn')),
  contest     boolean not null default true,                              -- false: shown in the arcade, outside the contest
  note        text not null default '',                                   -- the owner's note to the creator
  award       text check (award in ('jury', 'community', 'both')),
  opens       int not null default 0,
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz
);
-- PEPSTATION (owner, 26 Dec 2026): creators send words and a link, never a file, and nobody asks them for sizes. The robot
-- (scripts/pepstation_robot.mjs) takes the picture of an approved game and measures it; both live on the site, not here.
-- The shape is how the game looks on the shelf, from a fixed list.
alter table games.ca_games add column if not exists shape text not null default 'case';
alter table games.ca_games drop constraint if exists ca_games_look;
alter table games.ca_games add constraint ca_games_look check (shape in ('case', 'disc', 'cart', 'tv', 'cab', 'block'));
alter table games.ca_games add column if not exists ip_hash text, add column if not exists claim_hash text;   -- guests only: their network, and the code that proves the game is theirs
alter table games.ca_games drop column if exists pic, drop column if exists pic_path, drop column if exists how_to, drop column if exists size;   -- from earlier drafts
drop function if exists public.gry_ca_pic(bigint);
-- tips for the creators through Haze (owner, 27 Dec 2026), next to the chat tips and the PEP Spotted ones: update_haze_tips.sql first
alter table games.haze_tips add column if not exists ca_game_id bigint references games.ca_games(id) on delete set null;
create index if not exists ca_games_status on games.ca_games (status, id);
create unique index if not exists ca_games_url on games.ca_games (lower(url)) where status in ('pending', 'changes', 'live', 'off');

create table if not exists games.ca_plays (   -- who opened a game first and when: a vote needs a minute of playing
  game_id bigint not null references games.ca_games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  first_at timestamptz not null default now(),
  primary key (game_id, user_id)
);
create table if not exists games.ca_likes (   -- everyday likes, any time, seen by all. For fun and for sorting: they are not contest votes
  game_id bigint not null references games.ca_games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  ip_hash text,                                -- guests only: one like per network and game
  at timestamptz not null default now(),
  primary key (game_id, user_id)
);
create table if not exists games.ca_votes (
  game_id bigint not null references games.ca_games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  verified boolean not null default true,      -- Discord. false: a guest, counted apart
  ip_hash text,                                -- salted hash, wiped when the results are published
  at timestamptz not null default now(),
  primary key (game_id, user_id)
);
create table if not exists games.ca_jury (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
create table if not exists games.ca_scores (
  game_id bigint not null references games.ca_games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  score int not null check (score between 1 and 10),
  at timestamptz not null default now(),
  primary key (game_id, user_id)
);
create table if not exists games.ca_reports (
  game_id bigint not null references games.ca_games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null,
  at timestamptz not null default now(),
  primary key (game_id, user_id)
);
do $$ declare t text; begin
  foreach t in array array['ca_config', 'ca_games', 'ca_plays', 'ca_likes', 'ca_votes', 'ca_jury', 'ca_scores', 'ca_reports'] loop
    execute format('alter table games.%I enable row level security', t);   -- no policies: only the functions below
    execute format('revoke all on games.%I from public, anon, authenticated', t);
  end loop;
end $$;

create or replace function games.ca_phase() returns text
language sql stable security definer set search_path = '' as $$
  select case when c.results_public then 'done' when now() < c.submit_from then 'soon' when now() < c.submit_to then 'open'
    when now() < c.vote_from then 'check' when now() < c.vote_to then 'vote' else 'count' end from games.ca_config c where c.id = 1
$$;

-- until 1 January 2027 PEPSTATION is open only in the early version of PondOS: notes point there
create or replace function games.ca_door() returns text
language sql stable set search_path = '' as $$ select case when now() < '2027-01-01 12:00:00+00' then '/meme/2027/' else '/meme/' end $$;

create or replace function games.ca_is_juror(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select u is not null and exists (select 1 from games.ca_jury j where j.user_id = u)
$$;

-- one game as the page sees it. Votes and scores: the owner always, everybody once the results are out.
create or replace function games.ca_row(g games.ca_games, me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with a as (select games.is_owner(me) as own, (select results_public from games.ca_config where id = 1) as pub)
  select jsonb_build_object('id', g.id, 'title', g.title, 'nick', g.nick, 'url', g.url, 'pitch', g.pitch, 'shape', g.shape,
      'mobile', g.mobile, 'ai', g.ai, 'address', g.address, 'status', g.status, 'contest', g.contest,
      'mine', g.user_id = me, 'played', me is not null and exists (select 1 from games.ca_plays p where p.game_id = g.id and p.user_id = me),
      'voted', me is not null and exists (select 1 from games.ca_votes v where v.game_id = g.id and v.user_id = me))
    -- can Haze pay this creator? To the address from the form, or to the wallet the creator linked in PondOS (that one is never shown)
    || jsonb_build_object('haze', coalesce(coalesce(g.address, (select h.address from games.haze_links h where h.user_id = g.user_id)) ~ '^P[1-9A-HJ-NP-Za-km-z]{33}$', false))
    || jsonb_build_object('liked', me is not null and exists (select 1 from games.ca_likes l where l.game_id = g.id and l.user_id = me))
    -- while the contest is voted and counted nobody sees who is ahead, not even in likes
    || case when a.own or games.ca_phase() not in ('vote', 'count') then jsonb_build_object('likes', (select count(*) from games.ca_likes l where l.game_id = g.id)) else '{}'::jsonb end
    || case when g.user_id = me or a.own then jsonb_build_object('note', g.note, 'guest', games.discord_identity(g.user_id) is null) else '{}'::jsonb end
    || case when a.pub or a.own then jsonb_build_object('award', g.award) else '{}'::jsonb end
    || case when a.pub or a.own then jsonb_build_object('votes', (select count(*) from games.ca_votes v where v.game_id = g.id and v.verified),
         'guest_votes', (select count(*) from games.ca_votes v where v.game_id = g.id and not v.verified)) else '{}'::jsonb end
    || case when a.own then jsonb_build_object('opens', g.opens,
         'same_net', (select count(*) - count(distinct v.ip_hash) from games.ca_votes v where v.game_id = g.id and v.verified and v.ip_hash is not null),
         'reports', coalesce((select jsonb_agg(r.reason order by r.at) from games.ca_reports r where r.game_id = g.id), '[]'::jsonb),
         'jury_n', (select count(*) from games.ca_scores s where s.game_id = g.id),
         'jury_avg', (select round(avg(s.score), 1) from games.ca_scores s where s.game_id = g.id)) else '{}'::jsonb end
    || case when games.ca_is_juror(me) then jsonb_build_object('my_score', (select s.score from games.ca_scores s where s.game_id = g.id and s.user_id = me)) else '{}'::jsonb end
  from a
$$;

create or replace function public.gry_ca_list() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); own boolean := me is not null and games.is_owner(me);
  mod boolean := me is not null and games.is_chat_mod(me); jur boolean := games.ca_is_juror(me); c games.ca_config;
begin
  select * into c from games.ca_config where id = 1;
  return jsonb_build_object('now', now(), 'phase', games.ca_phase(), 'submit_from', c.submit_from, 'submit_to', c.submit_to,
    'vote_from', c.vote_from, 'vote_to', c.vote_to, 'max', 2, 'guests', true, 'discord_before', c.discord_before,
    'discord', me is not null and games.discord_identity(me) is not null,
    'can', case when own or jur then 'host' else games.vote_right(me, c.discord_before, 5) end,
    'owner', own, 'mod', mod, 'juror', jur,
    'items', coalesce((select jsonb_agg(games.ca_row(g, me) order by g.id) from games.ca_games g where g.status = 'live'), '[]'::jsonb),
    'mine', coalesce((select jsonb_agg(games.ca_row(g, me) order by g.id desc) from games.ca_games g
                      where me is not null and g.user_id = me and g.status in ('pending', 'changes', 'live', 'off', 'rejected')), '[]'::jsonb),
    'queue', case when own or mod or jur then coalesce((select jsonb_agg(games.ca_row(g, me) order by g.id) from games.ca_games g
                      where g.status = 'pending' or (own and g.status in ('changes', 'off'))), '[]'::jsonb) else '[]'::jsonb end,
    'jury', case when own then coalesce((select jsonb_agg(coalesce(p.nick, 'fren') order by j.added_at) from games.ca_jury j
                      left join games.profiles p on p.user_id = j.user_id), '[]'::jsonb) else '[]'::jsonb end);
end $$;

-- Send a game, or fix one that waits or came back. p: title, url, pitch, shape, mobile, ai, address, rules (true = rules accepted).
-- No files and no pictures: anything else in p is ignored.
create or replace function public.gry_ca_submit(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := auth.uid(); own boolean; g games.ca_games; v_nick text; raw text := trim(coalesce(p->>'url', '')); h text; o uuid;
  tidy text[]; t text; s text; a text := nullif(trim(coalesce(p->>'address', '')), '');
  f text := coalesce(p->>'shape', 'case'); disc boolean := games.discord_identity(auth.uid()) is not null; ip text; code text;
begin
  if u is null then raise exception 'Log on with Discord or send it as a guest.'; end if;
  own := games.is_owner(u);
  if exists (select 1 from games.lobby_mutes where user_id = u and until > now()) then raise exception 'You are muted in the pond for now.'; end if;
  if games.ca_is_juror(u) then raise exception 'You are in the jury, so you cannot enter a game.'; end if;
  if not own and games.ca_phase() <> 'open' then raise exception 'Submissions are closed right now.'; end if;
  if (p->>'rules') is distinct from 'true' then raise exception 'Please read and accept the rules first.'; end if;

  foreach t in array array['title', 'pitch'] loop
    s := trim(regexp_replace(coalesce(p->>t, ''), '\s+', ' ', 'g'));
    if s ~ '[[:cntrl:]]' or s ~* '(https?://|www\.|discord\.gg)' then raise exception 'Plain text only, no links in the title or the texts.'; end if;
    if games.is_profane(s) or games.is_blocked(s) then raise exception 'That text did not pass the filter.'; end if;
    tidy := tidy || s;
  end loop;
  if char_length(tidy[1]) not between 3 and 40 then raise exception 'The title needs 3 to 40 characters.'; end if;
  if char_length(tidy[2]) not between 10 and 140 then raise exception 'The one-line description needs 10 to 140 characters.'; end if;
  if f not in ('case', 'disc', 'cart', 'tv', 'cab', 'block') then raise exception 'Pick a shape from the list.'; end if;

  -- where a game may live: hosts that are free, https and watch over what they serve (the same list is in scripts/add_csp.py)
  if char_length(raw) > 300 or raw !~ '^https://[a-z0-9.-]+(/[^\s<>"''`\\]*)?$' then raise exception 'Paste the full https:// link to the game.'; end if;
  h := substring(raw from '^https://([^/]+)');
  if h = 'itch.io' or h like '%.itch.io' or h like '%.itch.zone' then
    if raw !~ '^https://itch\.io/embed-upload/[0-9]+(\?[a-z0-9=&]*)?$' then
      raise exception 'For itch.io paste the link from your game: Edit game, then Distribute, then Embed game. It starts with https://itch.io/embed-upload/'; end if;
  elsif h <> 'froppergames.com' and (h !~ '^[a-z0-9-]+\.(github\.io|netlify\.app|pages\.dev|[a-z0-9-]+\.workers\.dev|vercel\.app)$' or h = 'pepecoinhub.github.io') then   -- own domains one by one, by name (owner, 28 Dec 2026)
    raise exception 'The game has to live on itch.io, GitHub Pages, Netlify, Cloudflare or Vercel. Your own domain? Write me a letter first.';
  end if;
  if games.is_blocked(raw) then raise exception 'That link did not pass the filter.'; end if;
  if a is not null and a !~ '^P[1-9A-HJ-NP-Za-km-z]{25,34}$' then raise exception 'That does not look like a PEP address (it starts with P).'; end if;

  perform pg_advisory_xact_lock(hashtext('ca:' || u::text));
  if exists (select 1 from games.ca_games x where lower(x.url) = lower(raw) and x.user_id <> u and x.status in ('pending', 'changes', 'live', 'off')) then
    raise exception 'Somebody already sent this game.'; end if;
  if (p->>'id') is not null then
    select * into g from games.ca_games x where x.id = (p->>'id')::bigint and x.user_id = u and x.status in ('pending', 'changes') for update;
    if not found then raise exception 'That game cannot be changed here any more. Write to the host.'; end if;
  elsif not own and (select count(*) from games.ca_games x where x.user_id = u and x.status in ('pending', 'changes', 'live', 'off')) >= 2 then
    raise exception 'Two games per person: yours are already in.';
  elsif not own and (select count(*) from games.ca_games x where x.user_id = u and x.created_at > now() - interval '24 hours') >= 5 then
    raise exception 'That is 5 tries today. Come back tomorrow.';
  end if;

  if disc then
    select nick into v_nick from games.profiles where user_id = u;
    v_nick := coalesce(nullif(v_nick, ''), games.discord_identity(u)->>'name', 'Fren');
  else   -- a guest signs with a free name (the same rules as in the chat)
    v_nick := games.valid_nick(u, coalesce(p->>'nick', g.nick))->>'nick';
    if g.id is null then
      ip := games.client_ip_hash(); if ip is null then raise exception 'Log on with Discord to send a game.'; end if;
      perform pg_advisory_xact_lock(hashtext('ca-guest-games'));
      if (select count(*) from games.ca_games x where x.ip_hash = ip and x.created_at > now() - interval '24 hours') >= 5
         or (select count(*) from games.ca_games x where x.ip_hash = ip and x.status in ('pending', 'changes', 'live', 'off')) >= 2 then
        raise exception 'Two guest games came from your network already. Log on with Discord to send yours.'; end if;
      if (select count(*) from games.ca_games x where x.ip_hash is not null and x.status = 'pending') >= 40 then
        raise exception 'Many guest games are waiting right now. Log on with Discord to send yours, or come back later.'; end if;
      code := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    end if;
  end if;
  if g.id is null then
    insert into games.ca_games (user_id, nick, title, url, pitch, shape, mobile, ai, address, contest, ip_hash, claim_hash)
      values (u, v_nick, tidy[1], raw, tidy[2], f, coalesce((p->>'mobile')::boolean, false), coalesce((p->>'ai')::boolean, false), a, not own,
        ip, encode(sha256(convert_to(code, 'UTF8')), 'hex'))
      returning * into g;
  else
    update games.ca_games set nick = v_nick, title = tidy[1], url = raw, pitch = tidy[2], shape = f, mobile = coalesce((p->>'mobile')::boolean, false),
      ai = coalesce((p->>'ai')::boolean, false), address = a, status = 'pending' where id = g.id returning * into g;
  end if;
  if not own then
    for o in select distinct i.user_id from auth.identities i join games.owners w on w.discord_id = i.provider_id where i.provider = 'discord' loop
      perform games.push_enqueue('mention', o, u, 'PEPSTATION: a game to review', v_nick || case when disc then '' else ' (guest)' end || ' · ' || g.title, games.ca_door() || '#pepstation=desk', 'ca-review');
    end loop;
  end if;
  -- the code goes out once, to the browser that sent the game
  return games.ca_row(g, u) || case when code is null then '{}'::jsonb else jsonb_build_object('claim', code) end;
end $$;

-- A guest who already had a Discord player here comes back as that player: the browser shows the codes it kept, the games move over.
create or replace function public.gry_ca_claim(p_codes text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); g games.ca_games; v_nick text; done int := 0; full_ boolean := false;
begin
  if u is null or games.discord_identity(u) is null then raise exception 'Log on with Discord first.'; end if;
  if games.ca_is_juror(u) then raise exception 'You are in the jury, so you cannot enter a game.'; end if;
  if now() >= (select vote_to from games.ca_config where id = 1) then raise exception 'The contest is over.'; end if;
  perform pg_advisory_xact_lock(hashtext('ca:' || u::text));
  select nick into v_nick from games.profiles where user_id = u;
  v_nick := coalesce(nullif(v_nick, ''), games.discord_identity(u)->>'name', 'Fren');
  for g in select x.* from games.ca_games x where x.claim_hash = any (select encode(sha256(convert_to(c, 'UTF8')), 'hex') from unnest(p_codes[1:10]) c where char_length(c) = 64)
      and x.status in ('pending', 'changes', 'live', 'off') and x.user_id <> u and games.discord_identity(x.user_id) is null order by x.id for update loop
    if not games.is_owner(u) and (select count(*) from games.ca_games x where x.user_id = u and x.status in ('pending', 'changes', 'live', 'off')) >= 2 then full_ := true; exit; end if;
    update games.ca_games set user_id = u, nick = v_nick, claim_hash = null, ip_hash = null, contest = contest and not games.is_owner(u) where id = g.id;
    delete from games.ca_votes where game_id = g.id and user_id = u; delete from games.ca_likes where game_id = g.id and user_id = u;   -- nobody votes for their own
    done := done + 1;
  end loop;
  return jsonb_build_object('moved', done, 'full', full_);
end $$;

create or replace function public.gry_ca_withdraw(p_id bigint) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  update games.ca_games set status = 'withdrawn' where id = p_id and user_id = auth.uid() and status in ('pending', 'changes', 'live', 'off');
  if not found then raise exception 'That is not your game, or it is gone already.'; end if;
end $$;

-- a game window opened: one more open; the first open of a logged-on fren or guest is remembered, because a vote needs it
create or replace function public.gry_ca_open(p_id bigint) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  update games.ca_games set opens = opens + 1 where id = p_id and status = 'live';
  if found and u is not null then
    insert into games.ca_plays (game_id, user_id) values (p_id, u) on conflict do nothing;
  end if;
end $$;

-- A tip for the creator of a live game, with the rules of every other Haze tip (update_pep_spotted_guest_tips.sql). The address
-- is read here, never from the page: the one from the form, else the creator's linked Haze wallet. The payment is checked and
-- confirmed by the unchanged haze-wallet Edge Function. No PEP ever passes through Pepecoin Hub.
create or replace function public.gry_haze_tip_game(p_game bigint, p_amount text, p_reaction text, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := games.haze_require_user(); s games.haze_links; g games.ca_games; t games.haze_tips; n text := trim(coalesce(p_note, '')); a text;
begin
  perform 1 from auth.users where id = u for no key update;
  if p_amount !~ '^[1-9][0-9]{0,13}$' or p_amount::numeric not between 100000000 and 10000000000000 then raise exception 'Choose between 1 and 100000 native PEP.'; end if;
  if p_reaction not in ('heart', 'applause', 'rocket') or length(n) > 160 or n ~ '[[:cntrl:]]' or n ~* '(https?://|www\.|discord\.gg)' then raise exception 'Choose a reaction and a short plain-text note.'; end if;
  if games.is_profane(n) or games.is_blocked(n) then raise exception 'Please choose a different note.'; end if;
  if exists (select 1 from games.lobby_mutes where user_id = u and until > clock_timestamp()) then raise exception 'Tipping is unavailable while muted.'; end if;
  if (select count(*) from games.haze_tips where sender = u and created_at > clock_timestamp() - interval '1 hour') >= 20 then raise exception 'Tip limit reached. Try again later.'; end if;
  if exists (select 1 from games.haze_tips where sender = u and created_at > clock_timestamp() - interval '10 seconds') then raise exception 'Wait 10 seconds before starting another tip.'; end if;
  select * into g from games.ca_games where id = p_game and status = 'live'; if not found then raise exception 'That game is gone already.'; end if;
  if g.user_id = u then raise exception 'You cannot tip your own game.'; end if;
  a := coalesce(g.address, (select h.address from games.haze_links h where h.user_id = g.user_id));
  if a is null then raise exception 'This creator has not left an address yet.'; end if;
  if a !~ '^P[1-9A-HJ-NP-Za-km-z]{33}$' then raise exception 'Haze cannot send to this address. Copy it and use any wallet.'; end if;
  select * into s from games.haze_links where user_id = u; if s.address is null then raise exception 'Link your Haze wallet first.'; end if;
  if s.address = a then raise exception 'You cannot tip yourself.'; end if;
  insert into games.haze_tips (sender, recipient, message_id, ca_game_id, sender_address, recipient_address, sender_nick, recipient_nick, amount_atomic, reaction, note)
    values (u, g.user_id, null, g.id, s.address, a, coalesce((select pr.nick from games.profiles pr where pr.user_id = u), 'Fren'), g.nick, p_amount::numeric, p_reaction, n) returning * into t;
  return jsonb_build_object('id', t.id, 'sender', t.sender_address, 'address', t.recipient_address, 'recipient', t.recipient_nick,
    'amount_atomic', t.amount_atomic::text, 'reaction', t.reaction, 'note', t.note, 'created_at', t.created_at, 'expires_at', t.expires_at);
end $$;

-- a like: any day but the voting ones, after opening the game once. Discord, or a guest known from the PEP Drops (one per network).
create or replace function public.gry_ca_like(p_id bigint, p_on boolean default true) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := auth.uid(); g games.ca_games; can text; ip text;
begin
  if u is null then raise exception 'Log on with Discord to like a game.'; end if;
  if games.ca_phase() in ('vote', 'count') then raise exception 'Likes rest during the contest vote.'; end if;
  if exists (select 1 from games.lobby_mutes where user_id = u and until > now()) then raise exception 'You are muted in the pond for now.'; end if;
  select * into g from games.ca_games where id = p_id and status = 'live'; if not found then raise exception 'That game is gone already.'; end if;
  if g.user_id = u then raise exception 'That is your own game. Of course you like it.'; end if;
  if not coalesce(p_on, true) then delete from games.ca_likes where game_id = p_id and user_id = u; return games.ca_row(g, u); end if;
  can := games.vote_right(u, now(), 5);
  if can = 'guest_new' then raise exception 'Guests can like games after 5 PEP Drops. Log on with Discord to do it now.'; end if;
  if can = 'linked' then raise exception 'Your PEP address belongs to a Discord fren. Log on with Discord.'; end if;
  if not exists (select 1 from games.ca_plays x where x.game_id = p_id and x.user_id = u) then raise exception 'Play it first, then like it.'; end if;
  if can = 'guest' then
    ip := games.client_ip_hash(); if ip is null then raise exception 'Log on with Discord to like a game.'; end if;
    perform pg_advisory_xact_lock(hashtext('ca-guest-likes'));
    if exists (select 1 from games.ca_likes l where l.game_id = p_id and l.user_id <> u and l.ip_hash = ip) then raise exception 'A guest from your network likes it already. Log on with Discord to add yours.'; end if;
  end if;
  insert into games.ca_likes (game_id, user_id, ip_hash) values (p_id, u, ip) on conflict do nothing;
  return games.ca_row(g, u);
end $$;

create or replace function public.gry_ca_vote(p_id bigint, p_on boolean default true) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := auth.uid(); g games.ca_games; c games.ca_config; can text; ip text := games.client_ip_hash();
begin
  select * into c from games.ca_config where id = 1;
  if u is null then raise exception 'Log on with Discord to vote.'; end if;
  if games.ca_phase() <> 'vote' then raise exception 'Voting is not open right now.'; end if;
  if exists (select 1 from games.lobby_mutes where user_id = u and until > now()) then raise exception 'You are muted in the pond for now.'; end if;
  if games.is_owner(u) or games.ca_is_juror(u) then raise exception 'The host and the jury do not vote here.'; end if;
  can := games.vote_right(u, c.discord_before, 5);
  if can = 'new' then raise exception 'Your Discord account is too new to vote in this contest.'; end if;
  if can = 'guest_new' then raise exception 'Guests can vote after 5 PEP Drops from before the contest. Log on with Discord to vote.'; end if;
  if can = 'linked' then raise exception 'Your PEP address belongs to a Discord fren. Log on with Discord to vote.'; end if;
  select * into g from games.ca_games where id = p_id and status = 'live' and contest;
  if not found then raise exception 'That game is not in the vote.'; end if;
  if g.user_id = u then raise exception 'That is your own game. Let the frens decide!'; end if;
  if not coalesce(p_on, true) then
    delete from games.ca_votes where game_id = p_id and user_id = u;
  else
    if not exists (select 1 from games.ca_plays x where x.game_id = p_id and x.user_id = u and x.first_at <= now() - interval '1 minute') then
      raise exception 'Play it for a minute first, then vote.'; end if;
    if can = 'guest' then
      if ip is null then raise exception 'Log on with Discord to vote.'; end if;
      perform pg_advisory_xact_lock(hashtext('ca-guest-votes'));   -- guests one after another: two tabs cannot both slip through
      if exists (select 1 from games.ca_votes v where v.user_id <> u and not v.verified and v.ip_hash = ip)
         or games.guest_twin(u, array(select distinct v.user_id from games.ca_votes v where not v.verified)) then
        raise exception 'A guest from your network has already voted. Log on with Discord to vote too.'; end if;
    end if;
    insert into games.ca_votes (game_id, user_id, verified, ip_hash) values (p_id, u, can = 'discord', ip)
      on conflict (game_id, user_id) do update set verified = excluded.verified;
  end if;
  return games.ca_row(g, u);
end $$;

create or replace function public.gry_ca_report(p_id bigint, p_reason text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := auth.uid(); r text := left(trim(regexp_replace(coalesce(p_reason, ''), '\s+', ' ', 'g')), 200); g games.ca_games; o uuid;
begin
  if u is null then raise exception 'Log on first (Discord or guest) to report a game.'; end if;
  if char_length(r) < 3 then raise exception 'Write in a few words what is wrong.'; end if;
  if (select count(*) from games.ca_reports where user_id = u and at > now() - interval '24 hours') >= 5 then raise exception 'That is enough reports for today, thank you.'; end if;
  select * into g from games.ca_games where id = p_id and status = 'live';
  if not found then raise exception 'That game is gone already.'; end if;
  insert into games.ca_reports (game_id, user_id, reason) values (p_id, u, r) on conflict do nothing;
  if found then
    -- five different Discord frens: off until the host looks (he may be asleep). Switching it on again clears the reports.
    if (select count(*) from games.ca_reports x where x.game_id = p_id and games.discord_identity(x.user_id) is not null) >= 5 then
      update games.ca_games set status = 'off', note = 'Switched off after 5 reports, waiting for the host.' where id = p_id;
      r := 'SWITCHED OFF after 5 reports. ' || r;
    end if;
    for o in select distinct i.user_id from auth.identities i join games.owners w on w.discord_id = i.provider_id where i.provider = 'discord' loop
      perform games.push_enqueue('mention', o, u, 'PEPSTATION: a game was reported', g.title || ' · ' || left(r, 100), games.ca_door() || '#pepstation=desk', 'ca-report');
    end loop;
  end if;
end $$;

create or replace function public.gry_ca_score(p_id bigint, p_score int) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not games.ca_is_juror(auth.uid()) then raise exception 'Only the jury can score games.'; end if;
  if games.ca_phase() = 'done' then raise exception 'The results are out already.'; end if;
  if p_score is null or p_score not between 1 and 10 then raise exception 'A score is 1 to 10.'; end if;
  if not exists (select 1 from games.ca_games where id = p_id and status = 'live' and contest) then raise exception 'That game is not in the contest.'; end if;
  insert into games.ca_scores (game_id, user_id, score) values (p_id, auth.uid(), p_score)
    on conflict (game_id, user_id) do update set score = excluded.score, at = now();
end $$;

-- the host's buttons. Owner: everything. Chat moderators: only 'off'.
create or replace function public.gry_ca_host(p_action text, p_id bigint default null, p_text text default null) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); own boolean := games.is_owner(auth.uid()); g games.ca_games; n int; j uuid; t text := trim(coalesce(p_text, ''));
begin
  if me is null or not (own or (p_action = 'off' and games.is_chat_mod(me))) then raise exception 'Only the host can do that.'; end if;
  if p_action in ('approve', 'changes', 'reject', 'off', 'on', 'contest', 'award') then
    select * into g from games.ca_games where id = p_id for update;
    if not found then raise exception 'That game is gone.'; end if;
  end if;
  case p_action
    when 'approve' then
      if g.status <> 'pending' then raise exception 'That game is not waiting any more.'; end if;
      update games.ca_games set status = 'live', note = '', reviewed_at = now() where id = p_id;
      if g.contest and now() >= '2027-01-01 00:00:00+00' then   -- the chat hears about it once everybody has the console
        insert into games.lobby_chat (user_id, nick, verified, body)
          values (g.user_id, g.nick, games.discord_identity(g.user_id) is not null, '🕹️ has a new game on PEPSTATION: ' || g.title || '. Go play it, frens!');
      end if;
      perform games.push_enqueue('mention', g.user_id, me, 'Your game is live!', g.title || ' is on PEPSTATION.', games.ca_door() || '#pepstation=' || g.id, 'ca-mine');
    when 'changes', 'reject' then
      if g.status not in ('pending', 'changes') then raise exception 'That game is not waiting any more.'; end if;
      if char_length(t) not between 3 and 300 then raise exception 'Write the creator a short note (3 to 300 characters).'; end if;
      update games.ca_games set status = case p_action when 'reject' then 'rejected' else 'changes' end, note = t, reviewed_at = now() where id = p_id;
      perform games.push_enqueue('mention', g.user_id, me, 'About your game ' || g.title, left(t, 120), games.ca_door() || '#pepstation=send', 'ca-mine');
    when 'off' then
      if g.status <> 'live' then raise exception 'That game is not live.'; end if;
      update games.ca_games set status = 'off', note = left(t, 300) where id = p_id;
      if not own then
        insert into games.mod_log (mod_id, mod_nick, action, target_id, target_nick, body)
          values (me, (select nick from games.profiles where user_id = me), 'arcade game off', g.user_id, g.nick, g.title);
      end if;
    when 'on' then
      if g.status <> 'off' then raise exception 'That game is not switched off.'; end if;
      update games.ca_games set status = 'live', note = '' where id = p_id;
      delete from games.ca_reports where game_id = p_id;
    when 'contest' then
      if g.user_id = me then raise exception 'The host cannot enter the contest.'; end if;
      update games.ca_games set contest = not contest where id = p_id;
    when 'award' then
      if t not in ('', 'jury', 'community', 'both') then raise exception 'Unknown award.'; end if;
      if t <> '' and not exists (select 1 from auth.identities i where i.user_id = g.user_id and i.provider = 'discord' and i.created_at < (select vote_to from games.ca_config where id = 1)) then
        raise exception 'This creator did not log on with Discord in time, so no prize.'; end if;
      update games.ca_games set award = nullif(t, '') where id = p_id and contest;
    when 'juror_add', 'juror_del' then
      select count(*), min(p.user_id::text)::uuid into n, j from games.profiles p
        where lower(p.nick) = lower(t) and games.discord_identity(p.user_id) is not null;
      if n <> 1 then raise exception 'Found % Discord frens called "%". Check the nick.', n, t; end if;
      if p_action = 'juror_add' then
        if exists (select 1 from games.ca_games where user_id = j and contest and status in ('pending', 'changes', 'live', 'off')) then
          raise exception 'This fren has a game in the contest.'; end if;
        insert into games.ca_jury (user_id) values (j) on conflict do nothing;
        delete from games.ca_votes where user_id = j;   -- the jury scores, it does not vote
      else
        delete from games.ca_scores where user_id = j; delete from games.ca_jury where user_id = j;
      end if;
    when 'results' then
      if games.ca_phase() <> 'count' then raise exception 'Results can go out after the voting ends.'; end if;
      update games.ca_config set results_public = true where id = 1;
      update games.ca_votes set ip_hash = null where ip_hash is not null;
      update games.ca_games set ip_hash = null where ip_hash is not null;
    else raise exception 'Unknown action.';
  end case;
end $$;

-- the contest ballot in Frog Mail (games.ballots_out in update_referendums.sql): while the vote is on, and the results for two weeks
create or replace function games.arcade_ballot() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when c.results_public and now() < c.vote_to + interval '14 days' or now() >= c.vote_from - interval '1 hour' and now() < c.vote_to
      then case when exists (select 1 from games.ca_games g where g.status = 'live' and g.contest)
        then jsonb_build_array(jsonb_build_object('id', 'arcade', 'q', 'Which game is the best?', 'from', c.vote_from, 'to', c.vote_to)) else '[]'::jsonb end
      else '[]'::jsonb end from games.ca_config c where c.id = 1
$$;

revoke all on function games.arcade_ballot(), games.ca_door(), games.ca_phase(), games.ca_is_juror(uuid), games.ca_row(games.ca_games, uuid) from public, anon, authenticated;
revoke all on function public.gry_ca_list(), public.gry_ca_claim(text[]), public.gry_ca_submit(jsonb), public.gry_ca_withdraw(bigint), public.gry_ca_open(bigint),
  public.gry_ca_like(bigint, boolean), public.gry_haze_tip_game(bigint, text, text, text), public.gry_ca_vote(bigint, boolean), public.gry_ca_report(bigint, text), public.gry_ca_score(bigint, int), public.gry_ca_host(text, bigint, text) from public, anon, authenticated;
grant execute on function public.gry_ca_list(), public.gry_ca_open(bigint) to anon, authenticated;
grant execute on function public.gry_ca_submit(jsonb), public.gry_ca_claim(text[]), public.gry_ca_withdraw(bigint), public.gry_ca_like(bigint, boolean), public.gry_haze_tip_game(bigint, text, text, text), public.gry_ca_vote(bigint, boolean),
  public.gry_ca_report(bigint, text), public.gry_ca_score(bigint, int), public.gry_ca_host(text, bigint, text) to authenticated;

commit;
