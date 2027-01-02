// Community Arcade and the game contest (update_community_arcade.sql) on a disposable PostgreSQL.
// Runs with HAZE_SQL_DOCKER=<container> like chat-moderators-sql.test.mjs; skipped otherwise. Never point it at Supabase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const container = process.env.HAZE_SQL_DOCKER || '';
const q = x => "'" + String(x).replaceAll("'", "''") + "'", uid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const file = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
// a Discord id carries its own birthday: milliseconds since 2015 in the top bits
const snow = iso => ((BigInt(Date.parse(iso)) - 1420070400000n) << 22n).toString();

test('community arcade: submit, review, vote, jury, results and who may do what', { skip: !container }, () => {
  assert.match(container, /^haze-ph-qa-[a-z0-9-]+$/);
  const db = 'community_arcade_' + Date.now();
  const sql = (text, database = db) => { try { return execFileSync('docker', ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', database, '-XAtq', '-v', 'ON_ERROR_STOP=1'], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim(); } catch (e) { throw new Error(String(e.stderr || e.message)); } };
  const as = (n, text, role = 'authenticated') => sql(`begin;set local role ${role};${n ? `set local request.jwt.claim.sub=${q(uid(n))};` : ''}${text};commit;`).split('\n').at(-1);
  const list = n => JSON.parse(as(n, 'select public.gry_ca_list()', n ? 'authenticated' : 'anon'));
  const phase = p => { const d = { soon: [1, 2, 3, 4], open: [-1, 1, 2, 3], check: [-2, -1, 1, 2], vote: [-3, -2, -1, 1], count: [-4, -3, -2, -1] }[p];
    sql(`update games.ca_config set submit_from=now()+interval '${d[0]} day',submit_to=now()+interval '${d[1]} day',vote_from=now()+interval '${d[2]} day',vote_to=now()+interval '${d[3]} day'`); };
  const send = (n, more = {}) => JSON.parse(as(n, `select public.gry_ca_submit(${q(JSON.stringify({ title: 'Lily Jump ' + n, url: `https://fren${n}.github.io/game/`, pitch: 'Jump from lily to lily.', rules: true, ...more }))}::jsonb)`));
  sql('create database ' + db, 'postgres');
  try {
    sql(file('scripts/haze-preview/bootstrap.sql').replace(/create role (\w+) nologin;/g, (_, r) => `do $$begin create role ${r} nologin;exception when duplicate_object or unique_violation then null;end$$;`));
    // 1 owner, 2 moderator, 3-6 frens, 7 guest, 8 a brand new Discord account, 9 juror, 10-11 guests from the drops (one network)
    sql(`alter table auth.identities add column provider_id text, add column created_at timestamptz default '2026-12-01';
      create function games.valid_nick(u uuid,t text) returns jsonb language plpgsql as $$begin if coalesce(trim(t),'')='' then raise exception 'Enter a nickname';end if;if exists(select 1 from games.profiles where lower(nick)=lower(t) and user_id<>u) then raise exception 'That nickname is reserved';end if;return jsonb_build_object('nick',trim(t));end$$;
      create table games.owners(discord_id text primary key);create table games.chat_mods(user_id uuid primary key);
      create table games.mod_log(id bigint generated always as identity,mod_id uuid,mod_nick text,action text,target_id uuid,target_nick text,body text);
      create or replace function games.discord_identity(u uuid) returns jsonb language sql stable as $$select jsonb_build_object('id',i.provider_id,'name','dc') from auth.identities i where i.user_id=u and i.provider='discord'$$;
      create function games.is_owner(u uuid) returns boolean language sql stable as $$select exists(select 1 from auth.identities i join games.owners o on o.discord_id=i.provider_id where i.user_id=u)$$;
      create function games.is_chat_mod(u uuid) returns boolean language sql stable as $$select games.is_owner(u) or exists(select 1 from games.chat_mods m where m.user_id=u)$$;
      create function games.client_ip_hash() returns text language sql stable as $$select coalesce(nullif(current_setting('test.net',true),''),'net1')$$;
      create table games.gdrops(id bigint primary key);create table games.gdrop_entries(drop_id bigint,user_id uuid,address text,verified boolean,ip_hash text,created_at timestamptz default '2026-12-10');
      create table games.gazette_issues(num int,title text,edition text,published_at timestamptz);create table games.gazette_ads(id text,title text,ch text,look text,kitsch boolean,icon text,scenes jsonb,published_at timestamptz);
      create table games.haze_links(user_id uuid primary key,address text);create table games.haze_tips(id uuid default gen_random_uuid(),sender uuid,recipient uuid,message_id bigint,sender_address text,recipient_address text,sender_nick text,recipient_nick text,amount_atomic numeric,reaction text,note text,created_at timestamptz default clock_timestamp(),expires_at timestamptz);
      create function games.haze_require_user() returns uuid language plpgsql stable as $$begin if games.discord_identity(auth.uid()) is null then raise exception 'Sign in with Discord to use Haze tips.';end if;return auth.uid();end$$;
      create table games.push_test(kind text,to_id uuid,title text);
      create function games.push_enqueue(text,uuid,uuid,text,text,text,text) returns boolean language sql as $$insert into games.push_test values($1,$2,$4);select true$$;`);
    for (let n = 1; n <= 11; n++) sql(`insert into auth.users values(${q(uid(n))});insert into games.profiles values(${q(uid(n))},${q('Fren' + n)});` +
      (n === 7 || n > 9 ? '' : `insert into auth.identities(user_id,provider,provider_id) values(${q(uid(n))},'discord',${q(snow(n === 8 ? '2027-01-05T00:00:00Z' : '2021-05-0' + n + 'T00:00:00Z'))})`));
    sql(`insert into games.owners select provider_id from auth.identities where user_id=${q(uid(1))};insert into games.chat_mods values(${q(uid(2))})`);
    sql(`insert into games.gdrop_entries select d,('00000000-0000-4000-8000-0000000000'||n)::uuid,'P'||n,false,'home' from generate_series(1,5) d,generate_series(10,11) n`);
    const refs = file('games/supabase/update_referendums.sql'), install = file('games/supabase/update_community_arcade.sql'); sql(refs); sql(install); sql(refs); sql(install);   // safe to run again, in either order after the first time

    // the dates: closed before the start, open after it
    assert.equal(sql('select submit_from at time zone \'utc\' from games.ca_config'), '2026-12-30 00:00:00');
    assert.equal(sql("select (vote_to-vote_from)||' '||(vote_from at time zone 'utc')||' '||(submit_to=vote_from) from games.ca_config"), '3 days 2027-01-27 00:00:00 true', 'three voting days, right after the submissions');
    const ballots = () => JSON.parse(as(0, 'select public.gry_gazette_list()', 'anon')).ballots; assert.deepEqual(ballots(), []);
    phase('soon'); assert.equal(list(0).phase, 'soon'); assert.throws(() => send(3), /Submissions are closed/);
    phase('open'); assert.equal(list(3).phase, 'open');

    // who and what may come in
    assert.throws(() => as(0, `select public.gry_ca_submit('{}'::jsonb)`, 'anon'), /permission denied/);
    assert.throws(() => send(3, { rules: false }), /accept the rules/);
    for (const url of ['http://a.github.io/', 'https://evil.com/game', 'https://github.io.evil.com/', 'https://user:pw@a.github.io/', 'https://a.github.io:8080/', 'javascript:alert(1)', 'https://pepecoinhub.github.io/x', 'https://a.github.io/"onload="x', 'https://a.b.pages.dev/', 'https://a.workers.dev/', 'https://a.b.c.workers.dev/', 'https://a.b.workers.dev.evil.com/'])
      assert.throws(() => send(3, { url }), /link to the game|has to live on/, url);
    for (const url of ['https://stephan1993.itch.io/pep-army', 'https://itch.io/embed/5666396', 'https://html-classic.itch.zone/html/1/index.html']) assert.throws(() => send(3, { url }), /Distribute, then Embed game/, url);
    for (const url of ['https://froppergames.com.evil.com/', 'https://x.froppergames.com/', 'http://froppergames.com/']) assert.throws(() => send(3, { url }), /link to the game|has to live on/, url);
    assert.throws(() => send(3, { title: 'x' }), /3 to 40/); assert.throws(() => send(3, { pitch: 'see https://evil.com now' }), /no links/);
    assert.throws(() => send(3, { address: '0xabc' }), /PEP address/); assert.throws(() => send(3, { shape: 'javascript' }), /from the list/);
    assert.throws(() => send(3, { title: 'badword game' }), /filter/);
    assert.equal(send(6, { url: 'https://falling-cherry-4a79.6hdtk7jbfy.workers.dev/' }).status, 'pending', 'Cloudflare Workers, the address the dashboard gives today (owner, 2 Jan 2027)');
    assert.equal(send(6, { url: 'https://froppergames.com/fropper-rapids/?guest=1' }).status, 'pending', 'a domain added by name'); sql("truncate games.ca_games restart identity cascade; delete from games.push_test");
    const a = send(3, { url: 'https://itch.io/embed-upload/123456?color=333333', address: 'P' + 'a'.repeat(33), ai: true, shape: 'disc', pic: '/9j/AAAA', pic_path: 'evil.jpg', size: 'big' });
    assert.deepEqual([a.shape, a.pic, a.pic_path, a.size], ['disc', undefined, undefined, undefined], 'words and a link only, anything else is ignored');
    assert.equal(a.status, 'pending'); assert.equal(a.contest, true);
    // two per person, the third one has to wait
    const a2 = send(3, { url: 'https://other.github.io/' }); assert.throws(() => send(3, { url: 'https://third.github.io/' }), /Two games per person/); as(3, `select public.gry_ca_withdraw(${a2.id})`); sql("delete from games.push_test where ctid not in (select min(ctid) from games.push_test)");
    assert.throws(() => send(4, { url: 'https://itch.io/embed-upload/123456?color=333333' }), /already sent/);
    assert.equal(sql('select count(*) from games.push_test'), '1', 'the owner hears about it');

    // a waiting game is seen by its creator and the reviewers only
    assert.equal(list(0).items.length, 0); assert.equal(list(4).queue.length, 0); assert.equal(list(3).mine.length, 1); assert.equal(list(3).mine[0].guest, false);
    assert.equal(list(1).queue.length, 1); assert.equal(list(2).queue.length, 1);
    // sent back with a note, fixed, approved. Moderators cannot approve.
    assert.throws(() => as(2, `select public.gry_ca_host('approve',${a.id},'arcade-12-abcd.jpg')`), /Only the host/);
    as(1, `select public.gry_ca_host('changes',${a.id},'Please add instructions')`); assert.equal(list(3).mine[0].note, 'Please add instructions');
    assert.throws(() => send(4, { id: a.id, url: 'https://x.github.io/' }), /cannot be changed/, 'nobody edits another fren\'s game');
    assert.equal(send(3, { id: a.id, url: 'https://itch.io/embed-upload/123456?color=333333', title: 'Lily Jump II' }).status, 'pending');
    as(1, `select public.gry_ca_host('approve',${a.id})`);
    assert.equal(list(3).mine[0].status, 'live'); assert.equal(list(0).items[0].title, 'Lily Jump II');
    assert.equal(sql('select count(*) from games.lobby_chat'), sql("select case when now()>='2027-01-01' then 1 else 0 end"), 'the chat hears about games from 1 January on');
    assert.throws(() => send(3, { id: a.id }), /cannot be changed/, 'a live game cannot swap its link');
    const b = send(4); as(1, `select public.gry_ca_host('approve',${b.id})`);
    // the host may show a game outside the contest
    const h = send(1, { title: 'Host pick' }); assert.equal(h.contest, false); as(1, `select public.gry_ca_host('approve',${h.id})`);
    assert.throws(() => as(1, `select public.gry_ca_host('contest',${h.id})`), /cannot enter/);

    // likes: any day, seen by all, after opening the game, one per Discord fren and one per network of guests
    const like = (n, on = true, net = '') => JSON.parse(as(n, `${net ? `set local test.net='${net}';` : ''}select public.gry_ca_like(${a.id},${on})`));
    assert.throws(() => as(0, `select public.gry_ca_like(${a.id})`, 'anon'), /permission denied/); assert.throws(() => like(5), /Play it first/); assert.throws(() => like(3), /own game/); assert.throws(() => like(7), /after 5 PEP Drops/);
    for (const n of [4, 5, 10, 11]) as(n, `select public.gry_ca_open(${a.id})`); assert.equal(like(5).likes, 1); assert.equal(like(5).likes, 1); assert.equal(like(4).liked, true); assert.equal(like(10).likes, 3); assert.throws(() => like(11), /from your network/); assert.equal(like(11, true, 'net9').likes, 4);
    assert.equal(like(4, false).likes, 3); assert.equal(list(0).items.find(x => x.id === a.id).likes, 3); sql('delete from games.ca_plays;update games.ca_games set opens=0');

    // tips: to the address from the form, or to the creator's linked Haze wallet, which nobody sees. Read on the server only.
    const addr = c => 'P' + c.repeat(33), tip = (n, id, amount = '500000000') => JSON.parse(as(n, `select public.gry_haze_tip_game(${id},${q(amount)},'heart','nice one')`)), one = id => list(0).items.find(x => x.id === id);
    sql(`update games.ca_games set address=${q(addr('a'))} where id=${a.id}`);
    assert.deepEqual([one(a.id).haze, one(b.id).haze, one(b.id).address], [true, false, null]); assert.throws(() => tip(7, a.id), /Sign in with Discord/); assert.throws(() => tip(5, a.id), /Link your Haze/); sql(`insert into games.haze_links values(${q(uid(5))},${q(addr('5'))})`);
    assert.throws(() => tip(5, b.id), /not left an address/); assert.throws(() => tip(5, 999), /gone already/); assert.throws(() => tip(5, a.id, '1')); assert.throws(() => tip(3, a.id), /your own game/);
    const paid = tip(5, a.id); assert.deepEqual([paid.address, paid.recipient, paid.sender, paid.amount_atomic], [addr('a'), 'Fren3', addr('5'), '500000000']); assert.equal(sql('select ca_game_id from games.haze_tips'), String(a.id)); assert.throws(() => tip(5, a.id), /Wait 10 seconds/);
    sql(`insert into games.haze_links values(${q(uid(4))},${q(addr('4'))});update games.haze_tips set created_at=now()-interval '1 minute'`); assert.equal(one(b.id).haze, true); assert.equal(JSON.stringify(list(5)).includes(addr('4')), false, 'a linked wallet stays private'); assert.equal(tip(5, b.id).address, addr('4'));

    // guests: a free name, a check like everybody, two per network, and the game follows them to Discord
    { const from = (n, net, more) => JSON.parse(as(n, `set local test.net='${net}';select public.gry_ca_submit(${q(JSON.stringify({ title: 'Guest game', url: `https://guest${n}.github.io/`, pitch: 'Made by a guest fren.', rules: true, nick: 'Visitor', ...more }))}::jsonb)`));
      assert.throws(() => from(7, 'g1', { nick: '' }), /nickname/); assert.throws(() => from(7, 'g1', { nick: 'fren4' }), /reserved/);
      const g1 = from(7, 'g1'); assert.deepEqual([g1.status, g1.nick, g1.contest, g1.guest, g1.claim.length], ['pending', 'Visitor', true, true, 64]);
      assert.equal(list(0).items.some(x => x.id === g1.id), false, 'nobody sees it before the check'); assert.equal(list(1).queue.find(x => x.id === g1.id).guest, true); assert.equal(JSON.stringify([list(1), list(7)]).includes(g1.claim), false, 'the code goes out once');
      assert.match(sql('select title from games.push_test order by ctid desc limit 1'), /./); from(7, 'g1', { url: 'https://guest7b.github.io/' }); assert.throws(() => from(7, 'g1', { url: 'https://guest7c.github.io/' }), /Two games per person/);
      assert.throws(() => from(10, 'g1'), /from your network/); const g2 = from(10, 'g2'); assert.equal(from(10, 'g2', { id: g2.id, title: 'Guest game II', nick: undefined }).nick, 'Visitor');
      as(1, `select public.gry_ca_host('approve',${g1.id})`); assert.equal(list(0).items.find(x => x.id === g1.id).guest, undefined, 'only the host and the creator see that');
      assert.throws(() => as(1, `select public.gry_ca_host('award',${g1.id},'jury')`), /did not log on with Discord/);
      // the guest connects Discord: the same player, nothing to move
      sql(`begin;insert into auth.identities(user_id,provider,provider_id) values(${q(uid(7))},'discord','77')`.replace('begin;', '')); assert.equal(list(7).mine.find(x => x.id === g1.id).guest, false); as(1, `select public.gry_ca_host('award',${g1.id},'jury')`); as(1, `select public.gry_ca_host('award',${g1.id},'')`);
      sql(`update auth.identities set created_at=now()+interval '99 days' where provider_id='77'`); assert.throws(() => as(1, `select public.gry_ca_host('award',${g1.id},'jury')`), /in time/); sql(`delete from auth.identities where provider_id='77'`);
      // the guest had a Discord player already: the code moves the game, a wrong one does nothing, a second try finds nothing
      const claim = (n, ...c) => JSON.parse(as(n, `select public.gry_ca_claim(array[${c.map(q)}]::text[])`));
      assert.throws(() => claim(11, g2.claim), /Discord first/); assert.throws(() => as(0, `select public.gry_ca_claim(array['x'])`, 'anon'), /permission denied/); assert.equal(claim(5, 'x', '0'.repeat(64)).moved, 0);
      assert.deepEqual(claim(5, g2.claim), { moved: 1, full: false }); assert.deepEqual([list(5).mine[0].id, list(5).mine[0].nick, list(5).mine[0].guest], [g2.id, 'Fren5', false]); assert.equal(list(10).mine.length, 0); assert.equal(claim(6, g2.claim).moved, 0);
      const g3 = from(10, 'g3', { url: 'https://three.github.io/' }); from(11, 'g4'); send(5, { url: 'https://five.github.io/' }); assert.deepEqual(claim(5, g3.claim), { moved: 0, full: true });
      for (const x of ['7', '10', '11', '5']) sql(`delete from games.ca_games where user_id=${q(uid(x))}`); }

    // the jury: owner adds by nick, no entrants, scores are secret
    assert.throws(() => as(1, `select public.gry_ca_host('juror_add',null,'nobody')`), /Found 0/); assert.throws(() => as(1, `select public.gry_ca_host('juror_add',null,'Fren3')`), /has a game/);
    as(1, `select public.gry_ca_host('juror_add',null,'fren9')`); assert.deepEqual(list(1).jury, ['Fren9']); assert.deepEqual(list(2).jury, []);
    assert.throws(() => send(9), /in the jury/); assert.throws(() => as(5, `select public.gry_ca_score(${a.id},9)`), /Only the jury/);
    as(9, `select public.gry_ca_score(${a.id},7)`); as(9, `select public.gry_ca_score(${a.id},8)`); assert.throws(() => as(9, `select public.gry_ca_score(${a.id},11)`), /1 to 10/);
    assert.equal(list(1).items[0].jury_avg, 8); assert.equal(list(5).items[0].jury_avg, undefined); assert.equal(list(9).items[0].my_score, 8);

    // voting: only in its three days, after a minute of playing, once, not for yourself, not with a brand new account
    const vote = (n, id = a.id, on = true) => JSON.parse(as(n, `select public.gry_ca_vote(${id},${on})`));
    assert.throws(() => vote(5), /not open/);
    phase('check'); assert.throws(() => vote(5), /not open/); assert.throws(() => send(5), /closed/);
    phase('vote'); assert.throws(() => vote(5), /for a minute/); assert.throws(() => like(5), /Likes rest/); assert.equal(list(0).items[0].likes, undefined, 'nobody sees who is ahead'); assert.equal(list(1).items[0].likes, 3);
    assert.equal(ballots()[0].id, 'arcade', 'the ballot is in the mailbox');
    const rang = () => sql("select count(*) from games.push_test where title ~ 'Vote for the best|results are in'"); for (let i = 0; i < 3; i++) as(0, 'select public.gry_referendums()', 'anon'); assert.equal(rang(), '1', 'one notification for the whole vote');
    for (const n of [1, 3, 4, 5, 6, 7, 8, 9, 10, 11]) as(n, `select public.gry_ca_open(${a.id})`); as(0, `select public.gry_ca_open(${a.id})`, 'anon');
    assert.throws(() => vote(5), /for a minute/); sql(`update games.ca_plays set first_at=now()-interval '2 minutes'`);
    assert.throws(() => vote(7), /Guests can vote after 5/); assert.throws(() => vote(8), /too new/); assert.throws(() => vote(3), /own game/);
    assert.throws(() => vote(9), /jury do not vote/); assert.throws(() => vote(1), /jury do not vote/); assert.throws(() => vote(5, h.id), /not in the vote/);
    assert.equal(vote(5).voted, true); vote(5); vote(6); vote(4); assert.equal(vote(4, a.id, false).voted, false);
    assert.equal(list(5).items[0].votes, undefined, 'the count is secret'); assert.equal(list(0).items[0].votes, undefined);
    // a guest from the drops: counted apart, one per household, whatever network the second one comes from
    assert.equal(list(10).can, 'guest'); assert.equal(list(7).can, 'guest_new'); assert.equal(list(5).can, 'discord'); assert.equal(list(8).can, 'new'); assert.equal(list(1).can, 'host'); assert.equal(list(0).can, 'logon');
    assert.equal(vote(10).voted, true); vote(10); assert.throws(() => JSON.parse(as(11, `set local test.net='vpn';select public.gry_ca_vote(${a.id},true)`)), /already voted/);
    const mine = list(1).items[0]; assert.equal(mine.votes, 2, 'guests do not count here'); assert.equal(mine.guest_votes, 1); assert.equal(mine.same_net, 1, 'the owner sees the shared network'); assert.equal(mine.opens, 11);

    // reports and the off switch
    as(7, `select public.gry_ca_report(${a.id},'asks for a seed phrase')`); assert.deepEqual(list(1).items[0].reports, ['asks for a seed phrase']); assert.equal(list(5).items[0].reports, undefined);
    assert.throws(() => as(5, `select public.gry_ca_host('off',${a.id})`), /Only the host/); as(2, `select public.gry_ca_host('off',${a.id},'broken')`);
    assert.equal(list(0).items.some(x => x.id === a.id), false); assert.equal(sql('select action from games.mod_log'), 'arcade game off');
    assert.throws(() => as(2, `select public.gry_ca_host('on',${a.id})`), /Only the host/); as(1, `select public.gry_ca_host('on',${a.id})`); assert.deepEqual(list(1).items[0].reports, []);
    // five different Discord frens: off until the host looks. Guests cannot do that.
    for (const n of [7, 10, 11, 4, 5, 6, 8]) as(n, `select public.gry_ca_report(${a.id},'wants my wallet')`); assert.equal(list(0).items.some(x => x.id === a.id), true);
    as(2, `select public.gry_ca_report(${a.id},'wants my wallet')`); assert.equal(list(0).items.some(x => x.id === a.id), false); as(1, `select public.gry_ca_host('on',${a.id})`);

    // results: only after the vote, then everybody sees votes and awards, and the network marks are gone
    assert.throws(() => as(1, `select public.gry_ca_host('results')`), /after the voting ends/);
    phase('count'); assert.deepEqual(ballots(), []); assert.throws(() => vote(6), /not open/); as(1, `select public.gry_ca_host('award',${a.id},'both')`); assert.equal(list(5).items[0].award, undefined);
    as(1, `select public.gry_ca_host('results')`); const out = list(0); assert.equal(out.phase, 'done'); assert.equal(out.items[0].votes, 2); assert.equal(out.items[0].guest_votes, 1); assert.equal(ballots()[0].id, 'arcade', 'the results come to the mailbox too'); as(0, 'select public.gry_referendums()', 'anon'); as(5, 'select public.gry_referendums()'); assert.equal(rang(), '2'); assert.equal(out.items[0].award, 'both');
    assert.equal(sql('select count(*) from games.ca_votes where ip_hash is not null'), '0');
    assert.throws(() => as(9, `select public.gry_ca_score(${a.id},1)`), /results are out/);
    as(4, `select public.gry_ca_withdraw(${b.id})`); assert.throws(() => as(5, `select public.gry_ca_withdraw(${a.id})`), /not your game/);

    // nobody reads or writes the tables directly
    for (const t of ['ca_config', 'ca_games', 'ca_plays', 'ca_likes', 'ca_votes', 'ca_jury', 'ca_scores', 'ca_reports']) assert.throws(() => as(5, `select * from games.${t}`), /permission denied/, t);
    for (const f of ["games.ca_is_juror(null)", "games.discord_born(null)", "games.vote_right(null,now(),5)", "games.ca_phase()"]) assert.throws(() => as(5, `select ${f}`), /permission denied/, f);
  } finally { sql('drop database ' + db + ' with (force)', 'postgres'); }
});
