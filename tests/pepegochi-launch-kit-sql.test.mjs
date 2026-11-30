// PepeGochi launch day (owner, 2026-11-29): games/supabase/deploy/PEPEGOCHI_LAUNCH_RESET.sql wipes the beta progress of
// every tester and keeps the owner's; the launch stamp files then deliver stamps to the owner only. The Pond Quiz
// ranking hides the owner (update_pond_quiz.sql). On a production-like database with the real migrations.
//   PASSPORT_PG_URL=... PASSPORT_PG_MODULE=.../pg/lib/index.js node --test tests/pepegochi-launch-reset-sql.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SUPABASE_STUB, OPEN_SEASON, addPlayer, callRpc, asDb, uid } from '../scripts/pepegochi_sim.mjs';
import { buildSql } from '../scripts/build_pond_quiz_sql.mjs';

const ROOT = new URL('../', import.meta.url);
const read = p => readFile(new URL(p, ROOT), 'utf8');
const URI = process.env.PASSPORT_PG_URL, MOD = process.env.PASSPORT_PG_MODULE;
const PASSPORT = ['update_yeet.sql', 'update_wheres_pepe.sql', 'update_wheres_pepe_guests.sql', 'update_lobby_chat.sql',
  'update_open_chat.sql', 'update_lobby_mentions.sql', 'update_frog_letters.sql', 'update_letters_community.sql',
  'update_miner_cloud.sql', 'update_fren_passport.sql', 'update_fren_avatar.sql', 'update_passport_awards.sql'];
const LAUNCH = ['update_pepegochi_passport.sql', 'update_pepegochi_rewards.sql', 'update_passport_awards.sql', 'update_pond_quiz.sql', 'update_pepegochi_life.sql'];

test('launch kit: reset + stamp files in one paste; testers from zero, the owner keeps everything and is hidden in the quiz ranking',
  { skip: !(URI && MOD) && 'set PASSPORT_PG_URL and PASSPORT_PG_MODULE', timeout: 300000 }, async t => {
  const pg = (await import(MOD)).default;
  const admin = new pg.Client({ connectionString: URI }); await admin.connect();
  const name = 'pepegochi_kit_test_' + process.pid + '_' + Date.now();
  await admin.query('create database ' + name);
  const url = new URL(URI); url.pathname = '/' + name;
  const raw = new pg.Client({ connectionString: url.toString() }); await raw.connect();
  const db = asDb(raw);
  const rows = async (q, a = []) => (await db.query(q, a)).rows;
  const call = async (user, fn) => { const r = await callRpc(db, { user }, 'public.' + fn); assert.ok(r.ok, r.error); return r.value; };
  const count = async (table, user) => Number((await rows(`select count(*) n from games.${table} where user_id = $1`, [uid(user)]))[0].n);
  const badges = async u => (await rows('select badge_id from games.passport_badges where user_id = $1 order by 1', [uid(u)])).map(r => r.badge_id);
  const reset = await read('games/supabase/deploy/PEPEGOCHI_LAUNCH_RESET.sql');
  try {
    await db.exec(SUPABASE_STUB);
    await db.exec(await read('games/supabase/schema.sql'));
    await db.exec(await read('games/supabase/update_passport_season.sql'));
    await db.exec(OPEN_SEASON);
    for (const f of PASSPORT) await db.exec(await read('games/supabase/' + f));
    await db.exec(await read('games/supabase/deploy/PEPEGOCHI_BETA.sql'));
    await db.exec(buildSql(JSON.parse(await read('tests/fixtures/pond-quiz-sample.json')).questions));
    for (const n of [1, 2, 3]) await addPlayer(db, n);

    await t.test('without exactly one owner nothing is removed', async () => {
      await call(2, "gry_pepegochi_adopt('Lemon')");
      await assert.rejects(db.exec(reset), /expected exactly 1 owner account, found 0/);
      await db.exec('rollback');   // the SQL Editor ends the request here; this test connection goes on
      assert.equal(await count('pepegochi_owners', 2), 1);
    });
    await db.query("insert into games.owners(discord_id, note) values ('p1', 'owner')");

    await t.test('the beta: owner and Lemon play; the quiz ranking hides the owner', async () => {
      await call(1, "gry_pepegochi_adopt('Pickle')");
      for (const u of [1, 2]) { await call(u, "gry_pepegochi_action('feed')"); await call(u, 'gry_pepegochi_room_initialize()'); }
      // one right answer each, by the answer the server keeps
      for (const u of [1, 2]) {
        const q = await call(u, 'gry_quiz_today()');
        const truth = (await rows('select answers, correct from games.quiz_questions where id = $1', [q.id]))[0];
        await call(u, `gry_quiz_answer(${q.answers.indexOf(truth.answers[truth.correct])})`);
      }
      const board1 = await call(1, 'gry_quiz_board()'), board2 = await call(2, 'gry_quiz_board()');
      assert.deepEqual(board2.top.map(r => [r.rank, r.points]), [[1, 1]], 'only Lemon in the top, at #1');
      assert.equal(board2.me.rank, 1, 'the owner takes nobody\'s place');
      assert.deepEqual(board1.me, { points: 1, hidden: true, rank: null }, 'the owner sees own points, hidden');
      // a stamp that slipped through during the beta
      await db.query("insert into games.passport_badges(user_id, badge_id) values ($1, 'quiz_first'), ($2, 'moonwalker') on conflict do nothing", [uid(2), uid(2)]);
      await db.query("insert into games.passport_secrets(user_id, secret_id) values ($1, 'night_signal'), ($1, 'wrong_frog')", [uid(2)]);
    });

    await t.test('launch day: reset, then the stamp files', async () => {
      const report = await db.query(reset);
      const last = [].concat(report).at(-1).rows;
      assert.ok(last.some(r => r.what === 'LEFT: frogs (owner only)' && Number(r.removed) === 1), JSON.stringify(last));
      assert.equal(await count('pepegochi_owners', 2), 0);
      assert.equal(await count('pepegochi_lives', 2), 0);
      assert.equal(await count('pepegochi_room_inventory', 2), 0);
      assert.equal(await count('quiz_players', 2), 0);
      assert.equal(await count('quiz_solved', 2), 0);
      assert.deepEqual(await badges(2), ['moonwalker', 'secret_starter'], 'other stamps stay');
      assert.deepEqual((await rows('select secret_id from games.passport_secrets where user_id = $1', [uid(2)])).map(r => r.secret_id), ['wrong_frog']);
      assert.equal(await count('pepegochi_owners', 1), 1, 'the owner keeps the frog');
      assert.equal(await count('quiz_players', 1), 1);
      assert.equal(await count('pepegochi_room_inventory', 1) > 0, true);
      const kit = await read('games/supabase/deploy/PEPEGOCHI_LAUNCH.sql');
      const kitOut = [].concat(await db.query(kit)).at(-1).rows;
      assert.ok(kitOut.some(r => r.what === 'check: PepeGochi stamps on' && Number(r.removed) === 1), JSON.stringify(kitOut));
      assert.ok((await badges(1)).includes('first_hatch'), 'the owner gets the beta stamps on launch day');
      assert.ok((await badges(1)).includes('quiz_first'));
      assert.deepEqual(await badges(2), ['moonwalker', 'secret_starter'], 'the tester gets nothing from the beta');
      // and Lemon simply starts again
      const s = await call(2, "gry_pepegochi_adopt('Lemon2')");
      assert.equal(s.pet.stage, 'egg');
      // running it again changes nothing for the owner
      await db.exec(reset);
      assert.equal(await count('pepegochi_owners', 1), 1);
    });
  } finally {
    await raw.end();
    await admin.query('drop database if exists ' + name + ' with (force)');
    await admin.end();
  }
});
