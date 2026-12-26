// Pepe Bros shadow races (update_pepbros_shadows.sql) on a disposable PostgreSQL: a run is kept and found by its number, refuses
// what cannot be true, the same run is the same shadow, limits, the board shows the best shadow of a stage next to PEP Boy.
// Runs with HAZE_SQL_DOCKER=<container> or GDROP_SQL_LOCAL=1 like pepbros-scores-sql.test.mjs. Skipped otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const container = process.env.HAZE_SQL_DOCKER || '', local = process.env.GDROP_SQL_LOCAL === '1';
const uid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
test('Pepe Bros shadows: saved, found, refused, limited, on the board', { skip: !container && !local }, () => {
  const db = 'pepshadow_' + Date.now();
  const run = (text, database) => container
    ? execFileSync('docker', ['exec', '-i', container, 'psql', '-U', 'postgres', '-d', database, '-XAtq', '-v', 'ON_ERROR_STOP=1'], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
    : execFileSync('su', ['postgres', '-c', `psql -d ${database} -XAtq -v ON_ERROR_STOP=1`], { input: text, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], cwd: '/tmp' });
  const sql = (text, database = db) => { try { return run(text, database).trim(); } catch (e) { throw Error(String(e.stderr)); } };
  const as = (who, ip, text) => { const x = sql(`begin;select set_config('test.uid','${who ? uid(who) : ''}',true),set_config('test.ip','${ip}',true);set local role ${who ? 'authenticated' : 'anon'};select coalesce((${text})::text,'null');commit;`).split('\n').at(-1); return JSON.parse(x); };
  const path = n => `(select array_agg(45000 + i * 900) from generate_series(1, ${n}) i)::int[]`;
  const save = (who, ip, stage, nick, score, ms, bros = 3, p = path(Math.round(ms * 15 / 1000))) => as(who, ip, `public.gry_pepbros_shadow_save(${stage},'${nick}',${score},${ms},${bros},${p})`);
  const get = (who, id) => as(who, 'z', `public.gry_pepbros_shadow('${id}')`), board = who => as(who, 'z', 'public.gry_open_duels()');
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
      create table games.arcade_scores(nick text,verified boolean);
      create table games.lobby_chat(id bigserial,user_id uuid,nick text,verified boolean,body text,hidden_at timestamptz,created_at timestamptz default now());
      create table games.golf_rounds(id uuid,user_id uuid,nick text,verified boolean,strokes int,day date);
      create function games.pond_day() returns date language sql stable as $$select current_date$$;
      insert into auth.users values('${uid(1)}'),('${uid(2)}');insert into games.names values('${uid(1)}','Naux'),('${uid(2)}','Lemon 🐸');`);
    const file = n => readFileSync(new URL('../games/supabase/' + n, import.meta.url), 'utf8');
    for (const f of ['update_pepboy_scores.sql', 'update_pepbros_scores.sql', 'update_open_duels.sql', 'update_pepbros_shadows.sql', 'update_pepbros_shadows.sql']) sql(file(f));
    const a = save(1, 'a', 1, 'whatever', 3400, 20000); assert.match(a.id, /^[0-9a-f]{12}$/); assert.deepEqual([a.stage, a.nick, a.ms, a.bros], [1, 'Naux', 20000, 3]);
    assert.equal(save(1, 'a', 1, '', 3400, 20000).id, a.id, 'the same run is the same shadow');
    const g = save(0, 'c', 1, 'Frog Guest', 3000, 18000, 1);
    const s = get(0, a.id); assert.deepEqual([s.stage, s.nick, s.verified, s.score, s.ms, s.bros, s.mine, s.path.length, s.path[0]], [1, 'Naux', true, 3400, 20000, 3, false, 300, 45900]);
    assert.equal(get(1, a.id).mine, true); assert.equal(get(0, 'ffffffffffff'), null); assert.doesNotMatch(JSON.stringify(s), /0000-4000|ip_hash|user_id|player/);
    // the run is in the TOP 10 too, and a slower shared run does not hide the best one
    save(1, 'a', 1, '', 3000, 30000); assert.equal(as(0, 'z', 'public.gry_pepbros_top()').stages['1'][0].score, 3400);
    // what cannot be true
    assert.throws(() => save(1, 'a', 1, '', 3400, 9000), /time does not add up/); assert.throws(() => save(1, 'a', 1, '', 9000, 20000), /score does not add up/); assert.throws(() => save(1, 'a', 16, '', 900, 60000), /No table/);
    for (const [bros, p] of [[4, path(300)], [-1, path(300)], [3, path(100)], [3, "'{}'::int[]"], [3, 'null::int[]'], [3, 'array_fill(-1,array[300])'], [3, 'array_fill(9000000,array[300])'], [3, 'array_fill(null::int,array[300])'], [3, 'array_fill(1,array[300,2])']]) assert.throws(() => save(1, 'a', 1, '', 3399, 20000, bros, p), /shadow does not add up/);
    assert.throws(() => save(1, 'a', 1, '', 100, 700000), /shadow does not add up/); assert.throws(() => save(0, 'e', 1, 'naux', 900, 30000), /belongs to a Discord player/);
    // the board: one note per stage, the shadow with the most bros, then the fastest; a deleted message takes it off
    const say = (who, nick, body) => sql(`insert into games.lobby_chat(user_id,nick,verified,body) values(${who ? `'${uid(who)}'` : 'null'},'${nick}',${!!who},'${body}')`);
    say(1, 'Naux', `go [bros:${a.id}]`); say(0, 'Frog Guest', `go [bros:${g.id}]`); say(2, 'Lemon', 'x [pep:7:1234]'); say(2, 'Lemon', 'x [bros:ffffffffffff] [bros:nope]');
    let b = board(1); assert.deepEqual(b.bros.map(x => [x.id, x.stage, x.ms, x.bros, x.nick, x.mine]), [[a.id, 1, 20000, 3, 'Naux', true]]); assert.equal(b.pep[0].score, 1234); assert.deepEqual(b.golf, []);
    sql("update games.lobby_chat set hidden_at=now() where nick='Naux'"); assert.equal(board(0).bros[0].nick, 'Frog Guest');
    // limits, no direct access, old ones go, a deleted account takes its shadows along
    sql(`insert into games.pepbros_shadows(stage,player,nick,verified,ip_hash,score,ms,bros,path) select 2,'n:x','x',false,'flood',i,20000,0,'{1}' from generate_series(1,60) i`);
    assert.throws(() => save(0, 'flood', 1, 'guest', 900, 30000), /lot of shadows/);
    for (const role of ['anon', 'authenticated']) assert.throws(() => sql(`grant usage on schema games to ${role};set role ${role};select * from games.pepbros_shadows`), /permission denied/);
    sql("update games.pepbros_shadows set at=now()-interval '61 days' where nick='x'"); save(2, 'b', 2, '', 1500, 40000); assert.equal(sql("select count(*) from games.pepbros_shadows where nick='x'"), '0');
    sql(`delete from auth.users where id='${uid(1)}'`); assert.equal(get(0, a.id), null);
  } finally { sql('drop database ' + db + ' with(force)', 'postgres'); }
});
