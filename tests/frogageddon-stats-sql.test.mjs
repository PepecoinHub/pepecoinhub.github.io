// FROGAGEDDON online records (games/supabase/update_frogageddon_stats.sql) on a real local PostgreSQL.
// Every call runs as anon/authenticated like a browser. Skipped without PASSPORT_PG_URL + PASSPORT_PG_MODULE.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SKIP, pondDb, caller, addUser, uid } from './pond-sql-setup.mjs';

const FILES = ['update_frogageddon_online.sql', 'update_frogageddon_stats.sql'];
const host = { user: uid(1), ip: '10.0.0.1' }, guest = { user: uid(2), ip: '10.0.0.2' }, stranger = { user: uid(3), ip: '10.0.0.3' };
const STATS = { teams: [{ dmg: 260, kos: 3, shots: 9 }, { dmg: 140, kos: 1, shots: 8 }], turns: 17, secs: 412, map: 'island', per: 3,
  best: { dmg: 88, name: 'Hoppy', team: 0, weapon: 'Bazooka' }, frogs: [{ n: 'Hoppy', t: 0, d: 160, o: 0, k: 2, a: true }, { n: 'Fudster', t: 1, d: 140, o: 20, k: 1, a: false }],
  evil: '<script>', teamsx: 1 };

async function room(call) {
  const r = await call(host, "select public.gry_fg_create('Hosty', false) v");
  await call(guest, 'select public.gry_fg_join($1, $2) v', [r.code, 'Guesty']);
  return r.code;
}
const back = (db, code) => db.query("update games.fg_results set created_at = created_at - interval '1 minute' where code = $1", [code]);

test('FROGAGEDDON online records', { skip: SKIP }, async t => {
  const { db, drop } = await pondDb('fgstats', []);
  // gry_can_access (in the online file) names the LAN Party tables; a stand-in is enough here
  await db.query('create table games.rooms(code text primary key); create table games.players(room_code text, user_id uuid, kicked boolean); create table games.tables(code text, status text); create table games.table_members(table_code text, user_id uuid, left_at timestamptz); create function games.tycoon_can_read(text, uuid) returns boolean language sql as $$ select false $$');
  for (const f of FILES) await db.query(await readFile(new URL('../games/supabase/' + f, import.meta.url), 'utf8'));
  const call = caller(db);
  try {
    for (const i of [1, 2, 3]) await addUser(db, i);
    const code = await room(call);

    await t.test('a win counts once for both players, the second report reads it back', async () => {
      const a = await call(host, "select public.gry_fg_result($1, 'abc123', 0, 'win', $2::jsonb) v", [code, JSON.stringify(STATS)]);
      assert.equal(a.recorded, true); assert.equal(a.winner, 0);
      assert.deepEqual(a.players.map(p => [p.nick, p.wins, p.losses, p.played]), [['Hosty', 1, 0, 1], ['Guesty', 0, 1, 1]]);
      assert.equal(a.players[0].damage, 260); assert.equal(a.players[0].kos, 3); assert.equal(a.players[0].best_hit, 88); assert.equal(a.players[1].best_hit, 0);
      assert.equal(a.stats.evil, undefined); assert.equal(a.stats.teamsx, undefined); assert.equal(a.stats.frogs.length, 2);
      const b = await call(guest, "select public.gry_fg_result($1, 'abc123', 1, 'win', '{}'::jsonb) v", [code]);
      assert.equal(b.recorded, false); assert.equal(b.winner, 0);
      assert.deepEqual(b.players.map(p => p.played), [1, 1]);
      assert.deepEqual(b.room, { games: 1, host: 1, guest: 0, draws: 0 });
    });

    await t.test('strangers, bad ids and floods are refused', async () => {
      await assert.rejects(call(stranger, "select public.gry_fg_result($1, 'zzz999', 0, 'win', null) v", [code]), /not playing/);
      await assert.rejects(call(host, "select public.gry_fg_result($1, 'NO!', 0, 'win', null) v", [code]), /Unknown match/);
      await assert.rejects(call(host, "select public.gry_fg_result($1, 'abc124', 0, 'win', null) v", [code]), /Slow down/);
      await assert.rejects(call({}, "select public.gry_fg_result($1, 'abc124', 0, 'win', null) v", [code]), /permission denied|Log on/);
      await assert.rejects(call(host, "select public.gry_fg_result($1, 'abc124', 5, 'win', null) v", [code]).then(() => back(db, code)), /Unknown winner|Slow down/);
    });

    await t.test('draw, left and forfeit; streaks', async () => {
      await back(db, code);
      let r = await call(guest, "select public.gry_fg_result($1, 'game02', null, 'draw', null) v", [code]);
      assert.equal(r.winner, null); assert.deepEqual(r.players.map(p => p.draws), [1, 1]);
      await back(db, code);
      r = await call(host, "select public.gry_fg_result($1, 'game03', null, 'left', null) v", [code]);   // the host gives up
      assert.equal(r.winner, 1); assert.deepEqual(r.players.map(p => [p.wins, p.losses, p.streak]), [[1, 1, 0], [1, 1, 1]]);
      await back(db, code);
      r = await call(guest, "select public.gry_fg_result($1, 'game04', null, 'forfeit', null) v", [code]);   // the host vanished
      assert.equal(r.winner, 1); assert.equal(r.players[1].streak, 2); assert.equal(r.players[1].best_streak, 2);
      assert.deepEqual(r.room, { games: 4, host: 1, guest: 2, draws: 1 });
    });

    await t.test('my record, recent games and the top list', async () => {
      const me = await call(guest, 'select public.gry_fg_me() v');
      assert.deepEqual([me.played, me.wins, me.losses, me.draws], [4, 2, 1, 1]);
      assert.equal(me.recent.length, 4); assert.equal(me.recent[0].vs, 'Hosty'); assert.equal(me.recent[0].won, true);
      assert.equal(await call({}, 'select public.gry_fg_me() v').catch(e => e.message).then(v => v === null || /permission/.test(v)), true);
      const fresh = await call(stranger, 'select public.gry_fg_me() v');
      assert.equal(fresh.played, 0);
      const top = await call({}, 'select public.gry_fg_top(5) v');
      assert.deepEqual(top.map(p => p.nick), ['Guesty', 'Hosty']);
    });

    await t.test('the tables are closed to the browser', async () => {
      await assert.rejects(call(host, 'select count(*) v from games.fg_results'), /permission denied/);
      await assert.rejects(call(host, 'select count(*) v from games.fg_players'), /permission denied/);
      await assert.rejects(call(host, "update games.fg_players set wins = 99 returning 1 v"), /permission denied/);
    });

    await t.test('a room nobody joined has nothing to report', async () => {
      const r = await call(stranger, "select public.gry_fg_create('Lonely', true) v");
      await assert.rejects(call(stranger, "select public.gry_fg_result($1, 'solo01', 0, 'win', null) v", [r.code]), /no match/);
    });
  } finally { await drop(); }
});
