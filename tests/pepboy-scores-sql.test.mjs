// PEP Boy ALL TIME (update_pepboy_scores.sql) on a disposable PostgreSQL.
// Runs with HAZE_SQL_DOCKER=<container> or GDROP_SQL_LOCAL=1 like pepmas-stats-sql.test.mjs. Skipped otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const container = process.env.HAZE_SQL_DOCKER || '', local = process.env.GDROP_SQL_LOCAL === '1';
const uid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
test('PEP Boy ALL TIME: best run per player, names, caps, limits, no direct access', { skip: !container && !local }, () => {
  const db = 'pbscores_' + Date.now();
  const run = (text, database) => container
    ? execFileSync('docker', ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', database, '-XAtq', '-v', 'ON_ERROR_STOP=1'], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
    : execFileSync('su', ['postgres', '-c', `psql -d ${database} -XAtq -v ON_ERROR_STOP=1`], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], cwd: '/tmp' });
  const sql = (text, database = db) => { try { return run(text, database).trim(); } catch (e) { throw Error(String(e.stderr)); } };
  const as = (who, ip, text) => JSON.parse(sql(`begin;select set_config('test.uid','${who ? uid(who) : ''}',true),set_config('test.ip','${ip}',true);set local role ${who ? 'authenticated' : 'anon'};select ${text};commit;`).split('\n').at(-1));
  const send = (who, ip, cart, nick, score, ms = 60000, stage = 3) => as(who, ip, `public.gry_pepboy_submit(${cart},'${nick}',${score},${ms},${stage})`);
  const top = who => as(who, 'z', 'public.gry_pepboy_top()');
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
    const file = readFileSync(new URL('../games/supabase/update_pepboy_scores.sql', import.meta.url), 'utf8');
    sql(file); sql(file);   // safe to run twice
    assert.deepEqual(top(0), { me: {}, top: {} });
    assert.deepEqual(send(1, 'a', 1, 'whatever', 5000), { cart: 1, nick: 'Naux', verified: true, best: 5000, place: 1 });
    assert.equal(send(2, 'b', 1, '', 7000).place, 1);
    assert.deepEqual(send(1, 'a', 1, '', 100), { cart: 1, nick: 'Naux', verified: true, best: 5000, place: 2 }, 'a worse run changes nothing');
    assert.equal(send(1, 'a', 1, '', 9000).place, 1);
    assert.equal(send(0, 'c', 1, ' Frog  Guest ', 8000).nick, 'Frog Guest');
    assert.equal(send(0, 'c', 1, 'frog guest', 8500).place, 2);
    assert.equal(send(3, 'd', 1, 'No Discord', 10).verified, false);   // a session without Discord plays as a guest
    let t = top(1);
    assert.deepEqual(t.top['1'].map(x => [x.nick, x.score, x.verified, x.mine]), [['Naux', 9000, true, true], ['frog guest', 8500, false, false], ['Lemon 🐸', 7000, true, false], ['No Discord', 10, false, false]]);
    assert.deepEqual(t.me, { 1: { place: 1, score: 9000 } }); assert.deepEqual(top(0).me, {});
    assert.doesNotMatch(JSON.stringify(t), /0000-4000|ip_hash|user_id/);
    // names
    assert.throws(() => send(0, 'e', 1, 'naux', 50), /belongs to a Discord player/); assert.throws(() => send(0, 'e', 1, 'SNAKE KING', 50), /belongs to a Discord player/);
    assert.throws(() => send(0, 'e', 1, 'x', 50), /Nickname/); assert.throws(() => send(0, 'e', 1, '<b>x</b>', 50), /Nickname/); assert.throws(() => send(0, 'e', 1, 'badword', 50), /different nickname/);
    // only the nine games, only runs that can be true
    for (const cart of [0, 7, 9999, 10003]) assert.throws(() => send(1, 'a', cart, '', 50), /No table/);
    assert.throws(() => send(1, 'a', 2, '', 999999, 60000, 3), /add up/); assert.throws(() => send(1, 'a', 2, '', 50, 60000, 900), /add up/);
    assert.throws(() => send(1, 'a', 4, '', 12000, 60000, 1), /add up/); assert.throws(() => send(1, 'a', 4, '', 500, 60000, 2), /add up/); assert.throws(() => send(1, 'a', 3, '', 5, 100, 1), /too short/);
    // a real one from the pond: 211,785 points in Duck Duty takes 30 stages
    assert.equal(send(1, 'a', 6, '', 211785, 3000000, 30).best, 211785); assert.throws(() => send(2, 'b', 6, '', 211785, 3000000, 20), /add up/);
    for (const cart of [10000, 10001, 10002]) assert.equal(send(2, 'b', cart, '', 9000).place, 1);
    // floods, and only ten rows
    for (let i = 0; i < 20; i++) send(0, 'flood', 5, 'guest ' + i, 100 + i);
    assert.throws(() => send(0, 'flood', 5, 'guest 99', 900), /Slow down/);
    t = top(0); assert.equal(t.top['5'].length, 10); assert.equal(t.top['5'][0].score, 119);
    // the browser cannot reach the table, and a deleted account leaves the board
    for (const role of ['anon', 'authenticated']) assert.throws(() => sql(`grant usage on schema games to ${role};set role ${role};select * from games.pepboy_scores`), /permission denied/);
    sql(`delete from auth.users where id='${uid(1)}'`); assert.equal(top(0).top['1'][0].nick, 'frog guest');
  } finally { sql('drop database ' + db + ' with(force)', 'postgres'); }
});
