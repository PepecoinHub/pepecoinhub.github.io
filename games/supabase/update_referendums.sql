-- POND VOTE ("referendums" in the code): a letter with a ballot in everybody's Frog Mail (owner, 22 Dec 2026).
-- For the big questions; quick ones stay in the chat polls. One letter for the whole pond (guests see it too), open for
-- about 3 days, the split is secret until the end, then everybody sees it.
-- Run in Supabase → SQL Editor (New query → paste everything → Run), AFTER update_push.sql, update_pepmas_drops.sql
-- and update_gazette_newsroom.sql. Safe to run again, keeps all data. If update_community_arcade.sql is used too,
-- run that one AFTER this file.
--
-- The letter is shown to anybody as often as they like. What is checked is the VOTE:
--  • DISCORD: one vote per account. The account must be older than the letter (its number says when it was made).
--  • GUESTS: only a guest login that was in at least 3 PEP Drops BEFORE the letter was written, so a VPN and a fresh
--    guest get nothing. One vote per network, and guests who ever shared a network or an address in the drops count as
--    one. An address that a Discord account also used votes through that account. Guest votes are counted apart.
--  • "PEP is at stake" (only_discord): the Discord result decides, the guest result is shown as an opinion.
--  • The host says how many answers a fren may pick (picks, 1 to 5). One fren is one vote, however many answers it holds.
--  • A vote can be changed until the end. Before the end only the host sees the split ("peek", owner, 27 Dec 2026), as numbers,
--    never who picked what; the letter says so. How many voted is public.
--  • A letter may carry a GOAL (owner, 26 and 27 Dec 2026): "if 200 frens vote, we add 100,000 PEP to the New Year's Eve
--    pool". Counted in people: one fren is one, however many answers. Discord frens and guests both count, everybody sees the
--    bar. It is a promise only: the host changes the drop by hand, no PEP moves here.
--  • Discord votes that share a network are never blocked, only counted for the host. Network marks go 7 days after the end.
begin;

create table if not exists games.referendums (
  id bigint generated always as identity primary key,
  question text not null check (char_length(question) between 5 and 140),
  body     text not null default '' check (char_length(body) <= 900),
  options  jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 6),   -- [{"id":"a","label":"…"}]
  picks    int not null default 1 check (picks between 1 and 5),   -- up to this many answers in one vote
  only_discord boolean not null default false,
  opens_at  timestamptz not null default now(),
  closes_at timestamptz not null,
  known_before timestamptz not null default now(),   -- Discord accounts and drop joins count only from before this moment
  guest_drops int not null default 3 check (guest_drops between 1 and 60),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  rang_open boolean not null default false, rang_end boolean not null default false,   -- the two notifications, once each
  check (closes_at > opens_at and closes_at <= opens_at + interval '14 days')
);
alter table games.referendums add column if not exists goal int check (goal between 5 and 5000);   -- frens needed, null: no goal
alter table games.referendums add column if not exists goal_text text not null default '' check (char_length(goal_text) <= 140);   -- what happens then
create table if not exists games.referendum_votes (
  ref_id  bigint not null references games.referendums(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  choice  text[] not null check (cardinality(choice) between 1 and 5 and choice <@ array['a','b','c','d','e','f']),   -- sorted, no answer twice
  verified boolean not null,       -- Discord at the time of the vote
  ip_hash text,                    -- salted hash, wiped 7 days after the end
  at timestamptz not null default now(),
  primary key (ref_id, user_id)
);
create table if not exists games.ballot_rang (id text primary key, at timestamptz not null default now());   -- the contest ballot: notified once per id
alter table games.ballot_rang enable row level security;
revoke all on games.ballot_rang from public, anon, authenticated;
alter table games.referendums enable row level security;
alter table games.referendum_votes enable row level security;
revoke all on games.referendums, games.referendum_votes from public, anon, authenticated;

-- when a Discord account was made: the first 42 bits of its id are milliseconds since 2015
create or replace function games.discord_born(u uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select case when d.id ~ '^[0-9]{15,20}$' then to_timestamp((floor(d.id::numeric / 4194304) + 1420070400000) / 1000) end
  from (select games.discord_identity(u)->>'id' as id) d
$$;

-- What may this login do in a vote? 'discord' or 'guest' = may vote. Otherwise why not:
-- 'logon' nobody is logged on, 'new' the Discord account is too new, 'guest_new' a guest with too few drops,
-- 'linked' a guest whose address belongs to a Discord fren.
create or replace function games.vote_right(u uuid, before timestamptz, drops int) returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  if u is null then return 'logon'; end if;
  if games.discord_identity(u) is not null then
    return case when coalesce(games.discord_born(u) < before, false) then 'discord' else 'new' end; end if;
  if (select count(distinct e.drop_id) from games.gdrop_entries e where e.user_id = u and e.created_at < before) < drops then return 'guest_new'; end if;
  if exists (select 1 from games.gdrop_entries m join games.gdrop_entries o on o.address = m.address and o.verified and o.user_id <> u where m.user_id = u) then
    return 'linked'; end if;
  return 'guest';
end $$;

-- did one of these guests ever share a network or an address with this one in the drops?
create or replace function games.guest_twin(u uuid, others uuid[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from games.gdrop_entries m join games.gdrop_entries o on (o.ip_hash = m.ip_hash or o.address = m.address)
                 where m.user_id = u and o.user_id <> u and o.user_id = any(others))
$$;

create or replace function games.referendum_row(r games.referendums, me uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with s as (select now() >= r.closes_at as over)
  select jsonb_build_object('id', r.id, 'question', r.question, 'body', r.body, 'picks', r.picks, 'only_discord', r.only_discord,
      'opens_at', r.opens_at, 'closes_at', r.closes_at, 'open', now() >= r.opens_at and not s.over, 'over', s.over,
      'known_before', r.known_before, 'guest_drops', r.guest_drops, 'goal', r.goal, 'goal_text', r.goal_text,
      'discord_n', (select count(*) from games.referendum_votes v where v.ref_id = r.id and v.verified),
      'guest_n', (select count(*) from games.referendum_votes v where v.ref_id = r.id and not v.verified),
      'mine', (select to_jsonb(v.choice) from games.referendum_votes v where v.ref_id = r.id and v.user_id = me),
      'can', case when s.over then 'over' when r.only_discord and me is not null and games.is_owner(me) then 'host'
                  else games.vote_right(me, r.known_before, r.guest_drops) end,
      'options', (select jsonb_agg(o || case when s.over then jsonb_build_object(
                     'discord', (select count(*) from games.referendum_votes v where v.ref_id = r.id and o->>'id' = any(v.choice) and v.verified),
                     'guests', (select count(*) from games.referendum_votes v where v.ref_id = r.id and o->>'id' = any(v.choice) and not v.verified)) else '{}'::jsonb end order by n)
                  from jsonb_array_elements(r.options) with ordinality as x(o, n)))
    || case when me is not null and games.is_owner(me) then jsonb_build_object('shared_net',
         (select count(*) - count(distinct v.ip_hash) from games.referendum_votes v where v.ref_id = r.id and v.verified and v.ip_hash is not null))
         || case when now() >= r.opens_at and not s.over then jsonb_build_object('peek', (select jsonb_object_agg(o->>'id', jsonb_build_object(
              'discord', (select count(*) from games.referendum_votes v where v.ref_id = r.id and o->>'id' = any(v.choice) and v.verified),
              'guests', (select count(*) from games.referendum_votes v where v.ref_id = r.id and o->>'id' = any(v.choice) and not v.verified)))
            from jsonb_array_elements(r.options) o)) else '{}'::jsonb end else '{}'::jsonb end
  from s
$$;

-- Notifications and tidying. There is no clock on the server, so the first visit after the hour does it (once).
create or replace function games.referendum_tick() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare r games.referendums; b jsonb; t text;
begin
  for b in select x from jsonb_array_elements(games.arcade_ballot()) x where (x->>'from')::timestamptz <= now() loop
    t := (b->>'id') || case when (b->>'to')::timestamptz <= now() then '-end' else '' end;
    insert into games.ballot_rang (id) values (t) on conflict do nothing;
    if found then perform games.push_enqueue('gazette', null, null, case when t like '%-end' then '🏆 The contest results are in' else '🕹️ Vote for the best fren-made game' end,
      case when t like '%-end' then 'See who won the Community Arcade contest.' else 'Three days, one ballot in your Frog Mail. Play them and like the best.' end, '/meme/#pondvote=arcade', 'referendum'); end if;
  end loop;
  for r in update games.referendums set rang_open = true where not rang_open and opens_at <= now() returning * loop
    if r.closes_at > now() then
      perform games.push_enqueue('gazette', null, null, '🗳️ Pond Vote: the pond needs you', r.question, '/meme/#pondvote=' || r.id, 'referendum'); end if;
  end loop;
  for r in update games.referendums set rang_end = true where not rang_end and closes_at <= now() returning * loop
    if r.closes_at > now() - interval '2 days' then
      perform games.push_enqueue('gazette', null, null, '🗳️ The pond has spoken', r.question || ' See the result.', '/meme/#pondvote=' || r.id, 'referendum'); end if;
  end loop;
  update games.referendum_votes v set ip_hash = null from games.referendums x
    where x.id = v.ref_id and v.ip_hash is not null and x.closes_at < now() - interval '7 days';
end $$;

create or replace function public.gry_referendums() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); own boolean := me is not null and games.is_owner(me);
begin
  perform games.referendum_tick();
  return jsonb_build_object('now', now(), 'owner', own, 'items', coalesce((select jsonb_agg(games.referendum_row(x, me) order by x.opens_at desc, x.id desc)
    from (select r.* from games.referendums r where own or r.opens_at <= now() order by r.opens_at desc, r.id desc limit 12) x), '[]'::jsonb));
end $$;

create or replace function public.gry_referendum_vote(p_id bigint, p_choice text[]) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare u uuid := auth.uid(); r games.referendums; can text; ip text := games.client_ip_hash(); pick text[];
begin
  select * into r from games.referendums where id = p_id and opens_at <= now();
  if r.id is null then raise exception 'That Pond Vote is not here.'; end if;
  if now() >= r.closes_at then raise exception 'This Pond Vote is closed.'; end if;
  if coalesce(cardinality(p_choice), 0) not between 1 and 6 then raise exception 'Pick one of the answers.'; end if;
  pick := array(select distinct c from unnest(p_choice) c order by 1);
  if exists (select 1 from unnest(pick) c where not exists (select 1 from jsonb_array_elements(r.options) o where o->>'id' = c)) or array_position(pick, null) is not null then
    raise exception 'Pick one of the answers.'; end if;
  if cardinality(pick) > r.picks then raise exception 'Pick up to %.', r.picks; end if;
  can := games.referendum_row(r, u)->>'can';
  if can = 'logon' then raise exception 'Log on first to vote.'; end if;
  if can = 'host' then raise exception 'The host does not vote when PEP is at stake.'; end if;
  if can = 'new' then raise exception 'Your Discord account is newer than this letter, so it cannot vote here.'; end if;
  if can = 'guest_new' then raise exception 'Guests can vote after % PEP Drops from before this letter. Log on with Discord to vote.', r.guest_drops; end if;
  if can = 'linked' then raise exception 'Your PEP address belongs to a Discord fren. Log on with Discord to vote.'; end if;
  if can = 'guest' then
    if ip is null then raise exception 'Log on with Discord to vote.'; end if;
    perform pg_advisory_xact_lock(hashtext('referendum:' || r.id));   -- guests one after another: two tabs cannot both slip through
    if exists (select 1 from games.referendum_votes v where v.ref_id = r.id and v.user_id <> u and not v.verified and v.ip_hash = ip)
       or games.guest_twin(u, array(select v.user_id from games.referendum_votes v where v.ref_id = r.id and not v.verified)) then
      raise exception 'A guest from your network has already voted. Log on with Discord to vote too.'; end if;
  end if;
  insert into games.referendum_votes (ref_id, user_id, choice, verified, ip_hash) values (r.id, u, pick, can = 'discord', ip)
    on conflict (ref_id, user_id) do update set choice = excluded.choice, verified = excluded.verified, ip_hash = excluded.ip_hash, at = now();
  return games.referendum_row(r, u);
end $$;

-- The host's desk. create: {question, body, options:[…], picks, days, opens_at, only_discord, goal, goal_text}. delete: only while nobody has voted.
create or replace function public.gry_referendum_host(p_action text, p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid(); r games.referendums; q text; b text; o text; opts jsonb := '[]'::jsonb; i int := 0; d int; k int; f timestamptz; g int; gt text;
begin
  if me is null or not games.is_owner(me) then raise exception 'Only the host can do that.'; end if;
  if p_action = 'delete' then
    delete from games.referendums x where x.id = (p->>'id')::bigint and not exists (select 1 from games.referendum_votes v where v.ref_id = x.id);
    if not found then raise exception 'Somebody has voted already, so this one stays.'; end if;
    return '{}'::jsonb;
  elsif p_action is distinct from 'create' then raise exception 'Unknown action.'; end if;
  q := trim(regexp_replace(coalesce(p->>'question', ''), '\s+', ' ', 'g'));
  b := trim(regexp_replace(coalesce(p->>'body', ''), '\n{3,}', E'\n\n', 'g'));
  if char_length(q) not between 5 and 140 then raise exception 'The question needs 5 to 140 characters.'; end if;
  if char_length(b) > 900 then raise exception 'The letter can have up to 900 characters.'; end if;
  for o in select trim(regexp_replace(x, '\s+', ' ', 'g')) from jsonb_array_elements_text(coalesce(p->'options', '[]'::jsonb)) x loop
    continue when o = '';
    if char_length(o) > 60 then raise exception 'Answers can have up to 60 characters.'; end if;
    if exists (select 1 from jsonb_array_elements(opts) y where lower(y->>'label') = lower(o)) then raise exception 'Two answers are the same.'; end if;
    i := i + 1; if i > 6 then raise exception 'Up to 6 answers.'; end if;
    opts := opts || jsonb_build_object('id', chr(96 + i), 'label', o);
  end loop;
  if i < 2 then raise exception 'Give at least 2 answers.'; end if;
  k := coalesce((p->>'picks')::int, 1);
  if k < 1 or k >= i then raise exception 'With % answers a fren can pick 1 to %.', i, i - 1; end if;
  d := coalesce((p->>'days')::int, 3);
  if d not between 1 and 14 then raise exception 'A Pond Vote is open for 1 to 14 days.'; end if;
  f := greatest(coalesce((p->>'opens_at')::timestamptz, now()), now());
  if f > now() + interval '90 days' then raise exception 'That start is too far away.'; end if;
  g := nullif(trim(coalesce(p->>'goal', '')), '')::int; gt := trim(regexp_replace(coalesce(p->>'goal_text', ''), '\s+', ' ', 'g'));
  if g is not null and g not between 5 and 5000 then raise exception 'A goal is 5 to 5000 frens.'; end if;
  if (g is null) <> (gt = '') then raise exception 'A goal needs both: how many frens and what happens then.'; end if;
  if char_length(gt) > 140 then raise exception 'The goal text can have up to 140 characters.'; end if;
  insert into games.referendums (question, body, options, picks, only_discord, opens_at, closes_at, created_by, goal, goal_text)
    values (q, b, opts, k, coalesce((p->>'only_discord')::boolean, false), f, f + make_interval(days => d), me, g, gt) returning * into r;
  perform games.referendum_tick();
  return games.referendum_row(r, me);
end $$;

-- The mailbox asks one light question on every visit (gry_gazette_list, kept by the browser for 10 minutes). It now also
-- says which ballots are out, so nobody pays for this while there is no vote. update_community_arcade.sql fills arcade_ballot().
do $$ begin
  if to_regprocedure('games.arcade_ballot()') is null then
    execute 'create function games.arcade_ballot() returns jsonb language sql stable security definer set search_path = '''' as ''select ''''[]''''::jsonb''';
  end if;
end $$;
create or replace function games.ballots_out() returns jsonb
language sql stable security definer set search_path = '' as $$
  select games.arcade_ballot() || coalesce((select jsonb_agg(jsonb_build_object('id', 'r' || r.id, 'q', r.question, 'from', r.opens_at, 'to', r.closes_at) order by r.opens_at desc)
    from games.referendums r where r.opens_at <= now() + interval '1 hour' and r.closes_at > now() - interval '7 days'), '[]'::jsonb)
$$;
create or replace function public.gry_gazette_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'issues', coalesce((select jsonb_agg(jsonb_build_object('num', num, 'title', title, 'at', published_at, 'edition', edition) order by num desc)
                        from games.gazette_issues where published_at is not null and published_at <= now()), '[]'::jsonb),
    'ads', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'ch', ch, 'look', look, 'kitsch', kitsch,
                                                         'icon', icon, 'scenes', scenes, 'at', published_at) order by published_at)
                     from games.gazette_ads where published_at is not null and published_at <= now()), '[]'::jsonb),
    'ballots', games.ballots_out())
$$;

revoke all on function games.discord_born(uuid), games.vote_right(uuid, timestamptz, int), games.guest_twin(uuid, uuid[]), games.arcade_ballot(), games.ballots_out(),
  games.referendum_row(games.referendums, uuid), games.referendum_tick() from public, anon, authenticated;
revoke all on function public.gry_referendums(), public.gry_referendum_vote(bigint, text[]), public.gry_referendum_host(text, jsonb), public.gry_gazette_list() from public, anon, authenticated;
grant execute on function public.gry_referendums(), public.gry_gazette_list() to anon, authenticated;
grant execute on function public.gry_referendum_vote(bigint, text[]), public.gry_referendum_host(text, jsonb) to authenticated;

commit;
