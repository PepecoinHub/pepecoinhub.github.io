// Pepe Bros TOP 10 (update_pepbros_scores.sql) on a disposable PostgreSQL, next to ALL TIME (update_pepboy_scores.sql).
// Runs with HAZE_SQL_DOCKER=<container> or GDROP_SQL_LOCAL=1 like pepboy-scores-sql.test.mjs. Skipped otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const container = process.env.HAZE_SQL_DOCKER || '', local = process.env.GDROP_SQL_LOCAL === '1';
const uid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
test('Pepe Bros TOP 10: best run per player and stage, points and time, the whole adventure, names, limits, no direct access', { skip: !container && !local }, () => {
  const db = 'pepbros_' + Date.now();
  const run = (text, database) => container
    ? execFileSync('docker', ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', database, '-XAtq', '-v', 'ON_ERROR_STOP=1'], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
    : execFileSync('su', ['postgres', '-c', `psql -d ${database} -XAtq -v ON_ERROR_STOP=1`], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], cwd: '/tmp' });
  const sql = (text, database = db) => { try { return run(text, database).trim(); } catch (e) { throw Error(String(e.stderr)); } };
  const as = (who, ip, text) => JSON.parse(sql(`begin;select set_config('test.uid','${who ? uid(who) : ''}',true),set_config('test.ip','${ip}',true);set local role ${who ? 'authenticated' : 'anon'};select ${text};commit;`).split('\n').at(-1));
  const send = (who, ip, stage, nick, score, ms) => as(who, ip, `public.gry_pepbros_submit(${stage},'${nick}',${score},${ms})`);
  const top = who => as(who, 'z', 'public.gry_pepbros_top()');
  sql('create database ' + db, 'postgres');
  try {
    sql(`do $$begin create role anon nologin;exception when duplicate_object or unique_violation then null;end$$;do $$begin create role authenticated nologin;exception when duplicate_object or unique_violation then null;end$$;
      create schema auth;create schema games;grant usage on schema auth to anon,authenticated;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
      create table games.names(u uuid,name text);
      create function games.discord_identity(u uuid) returns jsonb language sql stable set search_path='' as $$select jsonb_build_object('name',n.name) from games.names n where n.u=discord_identity.u$$;
      create function games.client_ip_hash() returns text language sql stable as $$select nullif(current_setting('test.ip',true),'')$$;
      create function games.is_profane(t text) returns boolean language sql stable as $$select t ilike '%badword%'$$;
      create table games.arcade_scores(nick text,verified boolean);insert into games.arcade_scores values('Snake King',true);
      insert into auth.users values('${uid(1)}'),('${uid(2)}'),('${uid(3)}');insert into games.names values('${uid(1)}','Naux'),('${uid(2)}','Lemon 🐸');`);
    const file = n => readFileSync(new URL('../games/supabase/' + n, import.meta.url), 'utf8');
    sql(file('update_pepboy_scores.sql')); sql(file('update_pepbros_scores.sql')); sql(file('update_pepbros_scores.sql'));   // safe to run twice
    assert.deepEqual(top(0), { all: [], me: { all: null, stages: {} }, stages: {} });
    // points first, the time decides between equal points, a worse run changes nothing
    assert.deepEqual(send(1, 'a', 1, 'whatever', 3000, 20000), { stage: 1, nick: 'Naux', verified: true, score: 3000, ms: 20000, place: 1 });
    assert.equal(send(2, 'b', 1, '', 3400, 26000).place, 1, 'more points beat a faster run');
    assert.deepEqual(send(1, 'a', 1, '', 2900, 15000), { stage: 1, nick: 'Naux', verified: true, score: 3000, ms: 20000, place: 2 });
    assert.deepEqual(send(1, 'a', 1, '', 3400, 25000), { stage: 1, nick: 'Naux', verified: true, score: 3400, ms: 25000, place: 1 });
    assert.deepEqual(send(1, 'a', 1, '', 3400, 27000).ms, 25000, 'same points, slower');
    assert.equal(send(0, 'c', 1, ' Frog  Guest ', 3100, 22000).nick, 'Frog Guest'); assert.equal(send(0, 'c', 1, 'frog guest', 3200, 22000).place, 3);
    assert.equal(send(3, 'd', 1, 'No Discord', 900, 60000).verified, false);   // a session without Discord plays as a guest
    // the whole adventure adds up the stages
    send(0, 'c', 2, 'frog guest', 1500, 40000); send(2, 'b', 2, '', 1300, 30000);
    let t = top(1);
    assert.deepEqual(t.stages['1'].map(x => [x.nick, x.score, x.ms, x.verified, x.mine]), [['Naux', 3400, 25000, true, true], ['Lemon 🐸', 3400, 26000, true, false], ['frog guest', 3200, 22000, false, false], ['No Discord', 900, 60000, false, false]]);
    assert.deepEqual(t.all.map(x => [x.nick, x.stages, x.score, x.ms, x.mine]), [['Lemon 🐸', 2, 4700, 56000, false], ['frog guest', 2, 4700, 62000, false], ['Naux', 1, 3400, 25000, true], ['No Discord', 1, 900, 60000, false]]);
    assert.deepEqual(t.me, { all: { score: 3400, ms: 25000, place: 3, stages: 1 }, stages: { 1: { score: 3400, ms: 25000, place: 1 } } });
    assert.doesNotMatch(JSON.stringify(t), /0000-4000|ip_hash|user_id|player/);
    // names, also those on the other boards
    sql("insert into games.pepboy_scores(cart,player,nick,score,ms,stage,verified) values(1,'x','Duck Boss',5,5000,1,true)");
    for (const nick of ['naux', 'SNAKE KING', 'duck boss']) assert.throws(() => send(0, 'e', 1, nick, 900, 30000), /belongs to a Discord player/);
    for (const nick of ['x', '<b>x</b>']) assert.throws(() => send(0, 'e', 1, nick, 900, 30000), /Nickname/); assert.throws(() => send(0, 'e', 1, 'badword', 900, 30000), /different nickname/);
    // only the fifteen stages, only times that can be run
    for (const stage of [0, 16, 10003, 'null']) assert.throws(() => send(1, 'a', stage, '', 900, 60000), /No table/);
    for (const [stage, ms] of [[1, 9000], [15, 40000], [1, 0], [1, -5], [1, 4000000], [1, 'null']]) assert.throws(() => send(1, 'a', stage, '', 900, ms), /time does not add up/);
    for (const [stage, score, ms] of [[1, 9000, 14560], [1, 5400, 20000], [2, 4600, 60000], [15, 9400, 70000], [1, 0, 20000], [1, -4, 20000], [1, 'null', 20000]]) assert.throws(() => send(1, 'a', stage, '', score, ms), /score does not add up/);
    assert.equal(send(1, 'a', 15, '', 7136, 76200).score, 7136);   // a real run
    // floods, and only ten rows
    for (let i = 0; i < 40; i++) send(0, 'flood', 5, 'guest ' + i, 1000 + i, 20000);
    assert.throws(() => send(0, 'flood', 5, 'guest 99', 1900, 15000), /Slow down/);
    t = top(0); assert.equal(t.stages['5'].length, 10); assert.equal(t.stages['5'][0].score, 1039); assert.equal(t.all.length, 10);
    // the browser cannot reach the table, and a deleted account leaves the board
    for (const role of ['anon', 'authenticated']) assert.throws(() => sql(`grant usage on schema games to ${role};set role ${role};select * from games.pepbros_scores`), /permission denied/);
    sql(`delete from auth.users where id='${uid(1)}'`); assert.equal(top(0).stages['1'][0].nick, 'Lemon 🐸');
  } finally { sql('drop database ' + db + ' with(force)', 'postgres'); }
});
