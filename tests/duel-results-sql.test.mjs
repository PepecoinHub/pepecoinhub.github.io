// LAN Party challenges tell how it went (update_duel_results.sql) on a disposable PostgreSQL: tries are counted per fren, only the
// best winner is named, one push at the first win, your own challenge and muted frens do not count, impossible results are refused.
// Runs with HAZE_SQL_DOCKER=<container> or GDROP_SQL_LOCAL=1 like pepbros-shadows-sql.test.mjs. Skipped otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const container = process.env.HAZE_SQL_DOCKER || '', local = process.env.GDROP_SQL_LOCAL === '1';
const uid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
test('Challenge results: counted, named, pushed once, refused', { skip: !container && !local }, () => {
  const db = 'duelres_' + Date.now();
  const run = (text, database) => container
    ? execFileSync('docker', ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', database, '-XAtq', '-v', 'ON_ERROR_STOP=1'], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
    : execFileSync('su', ['postgres', '-c', `psql -d ${database} -XAtq -v ON_ERROR_STOP=1`], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], cwd: '/tmp' });
  const sql = (text, database = db) => { try { return run(text, database).trim(); } catch (e) { throw Error(String(e.stderr)); } };
  const as = (who, ip, text) => JSON.parse(sql(`begin;select set_config('test.uid','${who ? uid(who) : ''}',true),set_config('test.ip','${ip}',true);set local role ${who ? 'authenticated' : 'anon'};select coalesce((${text})::text,'null');commit;`).split('\n').at(-1));
  const go = (who, ip, tag, nick, value, ms = 60000, stage = 4, bros = 3) => as(who, ip, `public.gry_duel_result('${tag}',${nick === null ? 'null' : `'${nick}'`},${value},${ms},${stage},${bros})`);
  const lines = (who = 0) => as(who, 'z', 'public.gry_duel_lines()');
  sql('create database ' + db, 'postgres');
  try {
    sql(`do $$begin create role anon nologin;exception when duplicate_object or unique_violation then null;end$$;do $$begin create role authenticated nologin;exception when duplicate_object or unique_violation then null;end$$;
      create schema auth;create schema games;create schema realtime;grant usage on schema auth to anon,authenticated;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
      create table games.names(u uuid,name text);
      create function games.discord_identity(u uuid) returns jsonb language sql stable set search_path='' as $$select jsonb_build_object('name',n.name) from games.names n where n.u=discord_identity.u$$;
      create function games.client_ip_hash() returns text language sql stable as $$select nullif(current_setting('test.ip',true),'')$$;
      create function games.is_profane(t text) returns boolean language sql stable as $$select t ilike '%badword%'$$;
      create function games.is_blocked(t text) returns boolean language sql stable as $$select false$$;
      create function games.nick_key(t text) returns text language sql immutable as $$select lower(t)$$;
      create table games.profiles(user_id uuid,nick text,nick_key text);
      create table games.arcade_scores(nick text,verified boolean);
      create table games.lobby_mutes(user_id uuid,until timestamptz);create table games.lobby_ip_mutes(ip_hash text,until timestamptz);
      create table games.lobby_chat(id bigserial primary key,user_id uuid,nick text,verified boolean,body text,hidden_at timestamptz,created_at timestamptz default now());
      create table games.golf_rounds(id uuid,user_id uuid,nick text,verified boolean,strokes int,day date);
      create function games.pond_day() returns date language sql stable as $$select current_date$$;
      create table games.pushed(kind text,to_user uuid,title text,body text,url text,tag text);create table realtime.rung(event text);
      create function games.push_enqueue(a text,b uuid,c uuid,d text,e text,f text,g text) returns boolean language sql as $$insert into games.pushed values(a,b,d,e,f,g);select true$$;
      create function realtime.send(a jsonb,b text,c text,d boolean) returns void language sql as $$insert into realtime.rung values(b)$$;
      insert into auth.users values('${uid(1)}'),('${uid(2)}'),('${uid(3)}');insert into games.names values('${uid(1)}','Budzik'),('${uid(2)}','Byl raw'),('${uid(3)}','Lemon');
      insert into games.profiles values('${uid(2)}','Byl','byl');`);
    const file = n => readFileSync(new URL('../games/supabase/' + n, import.meta.url), 'utf8');
    for (const f of ['update_pepboy_scores.sql', 'update_pepbros_scores.sql', 'update_pepbros_shadows.sql', 'update_duel_results.sql', 'update_duel_results.sql']) sql(file(f));
    const say = (who, nick, body) => sql(`insert into games.lobby_chat(user_id,nick,verified,body) values(${who ? `'${uid(who)}'` : 'null'},'${nick}',${!!who},'${body}') returning id`);
    const pushed = () => sql('select coalesce(json_agg(p),\'[]\') from games.pushed p'), P = 'pep:13:3460';
    say(1, 'Budzik', 'who beats that? [' + P + ']'); say(3, 'Lemon', 'same one again [' + P + ']');
    assert.deepEqual(lines(), [], 'nothing under a challenge nobody took');
    // two frens lose, one of them twice: two tried, nobody named
    assert.deepEqual(go(3, 'c', P, '', 100), { id: 1, tag: P, n: 1, nick: null, verified: false, result: null, by: null, mine: false });
    go(3, 'c', P, '', 3460); assert.equal(go(0, 'g1', P, 'Frog Guest', 200).n, 2, 'the same score is not a win'); assert.equal(pushed(), '[]');
    assert.doesNotMatch(JSON.stringify(lines()), /Lemon|Frog Guest/, 'who lost is not named');
    // Byl wins: named by the pond nickname, one push for Budzik, one ring for the open chats
    const w = go(2, 'b', P, 'liar', 9640); assert.deepEqual([w.n, w.nick, w.verified, w.result, w.mine], [3, 'Byl', true, 9640, false]);
    assert.deepEqual(JSON.parse(pushed()), [{ kind: 'challenge_mine', to_user: uid(1), title: 'Byl beat your 3460 in Lily Leap', body: '9640 pts. Your move, fren!', url: '/meme/#lan', tag: 'duel-1' }]);
    assert.equal(sql('select count(*) from realtime.rung'), '1'); assert.equal(lines(1)[0].mine, true); assert.equal(lines(3)[0].mine, false);
    // a later loss does not take the win away; a better guest takes the crown without a second push
    assert.equal(go(2, 'b', P, '', 50).result, 9640); assert.deepEqual([lines()[0].n, lines()[0].nick], [3, 'Byl']);
    const g = go(0, 'g1', P, 'Frog Guest', 9999); assert.deepEqual([g.n, g.nick, g.verified, g.result], [3, 'Frog Guest', false, 9999]); assert.equal(JSON.parse(pushed()).length, 1);
    // a guest cannot use a Discord player's name or a bad one, and stays nameless
    for (const [i, nick] of [[1, 'BYL'], [2, 'badword'], [3, '<b>x</b>'], [4, null]]) { const r = go(0, 'n' + i, P, nick, 10000 + i); assert.deepEqual([r.nick, r.result], [null, 10000 + i], String(nick)); }
    // what does not count: your own challenge, a muted fren, a message that is gone
    const n = lines()[0].n; assert.equal(go(1, 'a', P, '', 99999, 60000, 9), null);
    sql(`insert into games.lobby_mutes values('${uid(3)}',now()+interval '1 hour');insert into games.lobby_ip_mutes values('bad',now()+interval '1 hour')`);
    assert.equal(go(3, 'c', P, '', 5000), null); assert.equal(go(0, 'bad', P, 'x y', 5000), null); assert.equal(lines()[0].n, n); assert.equal(go(2, 'b', 'pep:13:777', '', 900), null);
    // what cannot be true
    assert.throws(() => go(2, 'b', P, '', 999999), /does not add up/); assert.throws(() => go(2, 'b', P, '', 5000, 10), /does not add up/);
    for (const tag of ['pep:1', 'x', '%', 'bros:zz', "pep:13:3460]"]) assert.throws(() => go(2, 'b', tag, '', 1), /No such challenge/, tag);
    // a shadow race: faster with fewer bros is a loss
    const id = as(1, 'a', `public.gry_pepbros_shadow_save(1,'',3000,20000,2,(select array_agg(45000+i) from generate_series(1,300) i)::int[])`).id, B = 'bros:' + id, bm = +say(1, 'Budzik', 'race [' + B + ']');
    assert.equal(go(2, 'b', B, '', 18000, 18000, 1, 1).result, null); const r = go(2, 'b', B, '', 18760, 18760, 1, 3); assert.deepEqual([r.id, r.n, r.nick, r.result, r.by], [bm, 1, 'Byl', 18760, 1240]);
    assert.equal(JSON.parse(pushed())[1].title, 'Byl beat your shadow in Pepe Bros'); assert.equal(JSON.parse(pushed())[1].body, '1.24 s faster. Your move, fren!');
    assert.throws(() => go(2, 'b', B, '', 5000, 5000, 1, 3), /time does not add up/); assert.equal(go(1, 'a', B, '', 15000, 15000, 1, 3), null, 'your own shadow');
    // a broken push or bell never loses the result; a hidden or deleted message takes its line along
    sql('drop table games.pushed;drop table realtime.rung'); const pm = say(1, 'Budzik', 'x [pep:7:10]'); assert.equal(go(2, 'b', 'pep:7:10', '', 500).nick, 'Byl');
    sql('update games.lobby_chat set hidden_at=now() where id=' + pm); assert.equal(lines().length, 2); sql('delete from games.lobby_chat where id=' + pm); assert.equal(sql('select count(*) from games.duel_tries where msg_id=' + pm), '0');
    assert.doesNotMatch(JSON.stringify(lines(1)), /0000-4000|ip_hash|user_id|player/);
    for (const role of ['anon', 'authenticated']) assert.throws(() => sql(`grant usage on schema games to ${role};set role ${role};select * from games.duel_tries`), /permission denied/);
  } finally { sql('drop database ' + db + ' with(force)', 'postgres'); }
});
