// Referendums in Frog Mail (update_referendums.sql) on a disposable PostgreSQL.
// Runs with HAZE_SQL_DOCKER=<container> like community-arcade-sql.test.mjs; skipped otherwise. Never point it at Supabase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const container = process.env.HAZE_SQL_DOCKER || '';
const q = x => "'" + String(x).replaceAll("'", "''") + "'", uid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const file = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const snow = t => ((BigInt(t) - 1420070400000n) << 22n).toString();

test('referendums: who may vote, one vote each, secret until the end', { skip: !container }, () => {
  assert.match(container, /^haze-ph-qa-[a-z0-9-]+$/);
  const db = 'referendums_' + Date.now();
  const sql = (text, database = db) => { try { return execFileSync('docker', ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', database, '-XAtq', '-v', 'ON_ERROR_STOP=1'], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim(); } catch (e) { throw new Error(String(e.stderr || e.message)); } };
  const as = (n, text, net = 'net' + n) => sql(`begin;set local role ${n ? 'authenticated' : 'anon'};set local test.net=${q(net)};${n ? `set local request.jwt.claim.sub=${q(uid(n))};` : ''}${text};commit;`).split('\n').at(-1);
  const list = n => JSON.parse(as(n, 'select public.gry_referendums()')), top = n => list(n).items[0];
  const vote = (n, c, net, id = R) => JSON.parse(as(n, `select public.gry_referendum_vote(${id},array[${[...c].map(q)}]::text[])`, net));   // 'ac' = the answers a and c
  const host = (n, action, p) => JSON.parse(as(n, `select public.gry_referendum_host(${q(action)},${q(JSON.stringify(p))}::jsonb)`));
  let R = 0;
  sql('create database ' + db, 'postgres');
  try {
    sql(file('scripts/haze-preview/bootstrap.sql').replace(/create role (\w+) nologin;/g, (_, r) => `do $$begin create role ${r} nologin;exception when duplicate_object or unique_violation then null;end$$;`));
    sql(`alter table auth.identities add column provider_id text;create table games.owners(discord_id text primary key);
      create or replace function games.discord_identity(u uuid) returns jsonb language sql stable as $$select jsonb_build_object('id',i.provider_id,'name','dc') from auth.identities i where i.user_id=u and i.provider='discord'$$;
      create function games.is_owner(u uuid) returns boolean language sql stable as $$select exists(select 1 from auth.identities i join games.owners o on o.discord_id=i.provider_id where i.user_id=u)$$;
      create function games.client_ip_hash() returns text language sql stable as $$select nullif(current_setting('test.net',true),'')$$;
      create table games.push_test(kind text,title text,url text);
      create function games.push_enqueue(text,uuid,uuid,text,text,text,text) returns boolean language sql as $$insert into games.push_test values($1,$4,$6);select true$$;
      create table games.gdrop_entries(drop_id bigint,user_id uuid,address text,verified boolean,ip_hash text,created_at timestamptz default now()-interval '3 days');
      create table games.gazette_issues(num int,title text,edition text,published_at timestamptz);create table games.gazette_ads(id text,title text,ch text,look text,kitsch boolean,icon text,scenes jsonb,published_at timestamptz);
      insert into games.gazette_issues values(1,'Old news','Weekly',now()-interval '1 day'),(2,'Draft','Weekly',null);`);
    // 1 owner, 2-4 Discord frens, 5 a Discord account made after the letter
    // guests: 6 regular, 7 regular on 6's old network, 8 only 4 drops, 9 regular with a Discord fren's address, 10 regular alone, 11 no drops, 12 five drops, the last one after the letter
    for (let n = 1; n <= 12; n++) sql(`insert into auth.users values(${q(uid(n))});` + (n > 5 ? '' : `insert into auth.identities(user_id,provider,provider_id) values(${q(uid(n))},'discord',${q(snow(n === 5 ? Date.now() + 864e5 : Date.parse('2021-05-01') + n))})`));
    sql(`insert into games.owners select provider_id from auth.identities where user_id=${q(uid(1))}`);
    const drops = (n, k, net, addr, ver = false, from = 1) => sql(`insert into games.gdrop_entries(drop_id,user_id,address,verified,ip_hash) select d,${q(uid(n))},${q(addr)},${ver},${q(net)} from generate_series(${from},${from + k - 1}) d`);
    drops(6, 6, 'home', 'P6'); drops(7, 6, 'mobile', 'P7'); drops(7, 1, 'home', 'P7', false, 20); drops(8, 2, 'n8', 'P8'); drops(9, 6, 'n9', 'P2'); drops(2, 3, 'n2', 'P2', true); drops(10, 3, 'n10', 'P10'); drops(12, 2, 'n12', 'P12');
    const install = file('games/supabase/update_referendums.sql'); sql(install); sql(install);

    // only the host writes a letter
    const L = { question: 'What do we play every day from January?', body: 'Pepmas ends.\n\nPick one.', options: ['Price Call', 'Last Frog', 'Drawing of the day'] };
    assert.throws(() => host(2, 'create', L), /Only the host/); assert.throws(() => as(0, `select public.gry_referendum_host('create','{}'::jsonb)`), /permission denied/);
    assert.throws(() => host(1, 'create', { ...L, options: ['One'] }), /at least 2/); assert.throws(() => host(1, 'create', { ...L, options: ['A', 'a '] }), /the same/); assert.throws(() => host(1, 'create', { ...L, options: 'abcdefg'.split('') }), /Up to 6/);
    assert.throws(() => host(1, 'create', { ...L, question: 'Hm' }), /5 to 140/); assert.throws(() => host(1, 'create', { ...L, days: 30 }), /1 to 14/);
    const r = host(1, 'create', L); R = r.id; assert.equal(Date.parse(r.closes_at) - Date.parse(r.opens_at), 3 * 864e5, 'three days unless told otherwise');
    assert.deepEqual(sql('select kind,url from games.push_test'), 'gazette|/meme/#pondvote=' + R); drops(12, 1, 'n12', 'P12', false, 5); sql(`update games.gdrop_entries set created_at=now() where user_id=${q(uid(12))} and drop_id=5`);

    // everybody sees the letter, and everybody is told what they may do
    const can = n => top(n).can; assert.equal(top(0).question, L.question);
    assert.deepEqual([0, 1, 2, 5, 6, 8, 9, 11, 12].map(can), ['logon', 'discord', 'discord', 'new', 'guest', 'guest_new', 'linked', 'guest_new', 'guest_new']);
    assert.throws(() => vote(0, 'a'), /permission denied/); assert.throws(() => vote(5, 'a'), /newer than/); assert.throws(() => vote(8, 'a'), /after 3 PEP Drops/); assert.throws(() => vote(11, 'a'), /after 3 PEP Drops/); assert.throws(() => vote(12, 'a'), /after 3 PEP Drops/); assert.throws(() => vote(9, 'a'), /belongs to a Discord fren/);
    assert.throws(() => vote(2, 'z'), /Pick one/); assert.throws(() => vote(2, 'd'), /Pick one/);

    // one vote each, it can be changed, nobody sees the split
    assert.deepEqual(vote(2, 'a').mine, ['a']); assert.deepEqual(vote(2, 'b').mine, ['b']); assert.throws(() => vote(2, 'ab'), /Pick up to 1/); assert.throws(() => vote(2, ''), /Pick one/); assert.throws(() => as(2, `select public.gry_referendum_vote(${R},array['a',null])`), /Pick one/); vote(3, 'b'); vote(4, 'a', 'net3'); const g = vote(6, 'c', 'home');
    assert.equal(g.discord_n, 3); assert.equal(g.guest_n, 1);
    for (const n of [0, 1, 2, 6]) assert.ok(top(n).options.every(o => o.discord === undefined && o.guests === undefined), 'secret for ' + n);
    for (const n of [0, 2, 6]) assert.equal(top(n).peek, undefined, 'no peek for ' + n); assert.equal(vote(2, 'b').peek, undefined, 'voting shows nothing either');
    assert.deepEqual(top(1).peek, { a: { discord: 1, guests: 0 }, b: { discord: 2, guests: 0 }, c: { discord: 0, guests: 1 } }, 'only the host sees the split');
    assert.equal(top(1).shared_net, 1, 'the host hears that two Discord votes share a network'); assert.equal(top(2).shared_net, undefined);
    // 50 visits through a VPN: the same household and the same network stay one vote; another guest is fine
    assert.throws(() => vote(7, 'a', 'vpn-1'), /already voted/); assert.throws(() => vote(10, 'a', 'home'), /already voted/); assert.throws(() => vote(10, 'a', ''), /Log on with Discord/);
    assert.equal(vote(10, 'a', 'vpn-2').guest_n, 2); assert.equal(vote(6, 'a', 'vpn-3').guest_n, 2, 'changing a vote is still one vote');

    // the mailbox hears about it, and keeps the paper
    const gz = JSON.parse(as(0, 'select public.gry_gazette_list()')); assert.equal(gz.issues.length, 1); assert.deepEqual(gz.ballots.map(b => [b.id, b.q]), [['r' + R, L.question]]);

    // PEP at stake: the host stays out. A letter for later is the host's secret and can be torn up.
    const later = host(1, 'create', { ...L, question: 'A later one, fren?', only_discord: true, opens_at: new Date(Date.now() + 5 * 864e5).toISOString() });
    assert.equal(later.can, 'host'); assert.equal(list(2).items.length, 1); assert.equal(list(1).items.length, 2); assert.throws(() => vote(2, 'a', 'x', later.id), /not here/); assert.equal(sql('select count(*) from games.push_test'), '1');
    assert.throws(() => host(1, 'delete', { id: R }), /voted already/); host(1, 'delete', { id: later.id }); assert.equal(list(1).items.length, 1);

    // up to three answers in one vote: still one fren, one vote; the order and doubles do not matter
    assert.equal(r.picks, 1); for (const k of [0, 3, 9]) assert.throws(() => host(1, 'create', { ...L, picks: k }), /can pick 1 to 2/);
    const M = host(1, 'create', { question: 'What keeps you away?', options: 'pqrstu'.split(''), picks: 3 }); assert.equal(M.picks, 3);
    assert.deepEqual(vote(2, 'cac', undefined, M.id).mine, ['a', 'c']); assert.throws(() => vote(2, 'abcd', undefined, M.id), /Pick up to 3/); assert.throws(() => vote(2, 'aaaaaaa', undefined, M.id), /Pick one/);
    vote(3, 'abf', undefined, M.id); assert.equal(vote(6, 'f', 'home', M.id).discord_n, 2); assert.throws(() => vote(7, 'abc', 'vpn-9', M.id), /already voted/);
    sql(`update games.referendums set opens_at=now()-interval '3 days',closes_at=now()-interval '1 minute' where id=${M.id}`);
    assert.deepEqual(list(0).items.find(x => x.id === M.id).options.map(o => [o.discord, o.guests]), [[2, 0], [1, 0], [1, 0], [0, 0], [0, 0], [1, 1]]);
    sql(`delete from games.referendums where id=${M.id};delete from games.push_test where url like '%=${M.id}'`);

    // a goal: both numbers or neither, Discord and guest votes both move it, and it never touches a drop
    for (const bad of [{ goal: 200 }, { goal_text: 'More PEP' }]) assert.throws(() => host(1, 'create', { ...L, ...bad }), /needs both/);
    assert.throws(() => host(1, 'create', { ...L, goal: 2, goal_text: 'x' }), /5 to 5000/); assert.throws(() => host(1, 'create', { ...L, goal: 9, goal_text: 'x'.repeat(141) }), /up to 140/);
    const Z = host(1, 'create', { ...L, question: 'One with a goal?', goal: '200', goal_text: 'At 200 votes the drop grows.' }); assert.deepEqual([Z.goal, Z.goal_text, r.goal, r.goal_text], [200, 'At 200 votes the drop grows.', null, '']);
    vote(2, 'a', undefined, Z.id); const z = vote(6, 'b', 'home', Z.id); assert.deepEqual([z.goal, z.discord_n + z.guest_n], [200, 2]); const again = vote(2, 'b', undefined, Z.id); assert.equal(again.discord_n + again.guest_n, 2, 'the goal counts frens: a changed vote is still one'); assert.equal(list(0).items.find(x => x.id === Z.id).goal, 200);
    sql(`delete from games.referendums where id=${Z.id};delete from games.push_test where url like '%=${Z.id}'`);

    // the end: no more votes, both results for everybody, one notification, network marks go after a week
    sql(`update games.referendums set opens_at=now()-interval '3 days',closes_at=now()-interval '1 minute'`);
    assert.throws(() => vote(3, 'a'), /closed/); const end = top(0); assert.equal(end.over, true);
    assert.deepEqual(end.options.map(o => [o.id, o.discord, o.guests]), [['a', 1, 2], ['b', 2, 0], ['c', 0, 0]]); list(2); assert.equal(sql('select count(*) from games.push_test'), '2');
    sql(`update games.referendums set opens_at=now()-interval '12 days',closes_at=now()-interval '8 days'`); list(0); assert.equal(sql('select count(ip_hash) from games.referendum_votes'), '0');
    assert.deepEqual(JSON.parse(as(0, 'select public.gry_gazette_list()')).ballots, []);

    for (const t of ['referendums', 'referendum_votes', 'ballot_rang']) assert.throws(() => as(2, `select * from games.${t}`), /permission denied/, t);
    for (const f of ['games.vote_right(null,now(),5)', "games.guest_twin(null,'{}')", 'games.referendum_tick()', 'games.ballots_out()', 'games.discord_born(null)']) assert.throws(() => as(2, `select ${f}`), /permission denied/, f);
  } finally { sql('drop database ' + db + ' with (force)', 'postgres'); }
});
