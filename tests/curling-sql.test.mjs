// Optional PostgreSQL integration test for POND CURLING (games/supabase/update_curling.sql).
// Every game call runs as the browser roles (anon / authenticated), never as the table owner.
//   PASSPORT_PG_URL=postgres://postgres@localhost:5432/postgres \
//   PASSPORT_PG_MODULE=/abs/path/node_modules/pg/lib/index.js \
//   node --test tests/curling-sql.test.mjs
// It creates and drops its own database. Never point it at Supabase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { SKIP, pondDb, caller, addUser } from './pond-sql-setup.mjs';
const S = createRequire(import.meta.url)('../docs/games/js/curling-sim.js');

const aim = (side, tx, ty, pow, spin = 0) => {
  const [lx, ly] = S.LAUNCH[side], dx = tx - lx, dy = ty - ly, L = Math.sqrt(dx * dx + dy * dy);
  return [dx / L * pow * S.MAXV, dy / L * pow * S.MAXV, spin];
};
// a small seeded random, so a failing case can be repeated
const rnd = seed => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

test('Pond Curling: server physics = page physics, secret shots, rounds, walkovers, limits', { skip: SKIP, timeout: 240000 }, async () => {
  const { db, connect, drop } = await pondDb('curling_test', ['update_pond_bulletin.sql', 'update_curling.sql', 'update_curling_cleanup.sql']);
  const call = caller(db);
  try {
    // ---------- 1. the server slides frogs exactly like the page (bit for bit) ----------
    const r = rnd(7);
    for (let k = 0; k < 60; k++) {
      const board = [];
      for (let i = 0; i < Math.floor(r() * 5); i++) board.push([i % 2, 90 + r() * 220, 110 + r() * 260]);
      const shots = [aim(0, 180 + r() * 160, 120 + r() * 200, 0.35 + r() * 0.65, Math.floor(r() * 5) - 2),
                     aim(1, 180 + r() * 160, 120 + r() * 200, 0.35 + r() * 0.65, Math.floor(r() * 5) - 2)];
      const js = S.run(board, shots);
      const sql = (await db.query('select games.curl_sim($1::jsonb, $2::jsonb) as v', [JSON.stringify(board), JSON.stringify(shots)])).rows[0].v;
      assert.deepEqual(sql.board, js.board, 'board, case ' + k);
      assert.deepEqual(sql.score, js.score, 'score, case ' + k);
      assert.equal(sql.best, js.best < 0 ? null : js.best, 'best, case ' + k);
      assert.equal(sql.frames, js.frames, 'frames, case ' + k);
    }

    // a stand-in for update_push.sql: catch the notifications
    await db.query(`create table games.push_test (to_user uuid, title text, body text, url text);
      create function games.push_enqueue(p_kind text, p_to uuid, p_not uuid, p_title text, p_body text, p_url text, p_tag text)
      returns boolean language sql security definer set search_path = '' as $$ insert into games.push_test values (p_to, p_title, p_body, p_url) returning true $$;`);

    const A = { user: await addUser(db, 1, 'FrogKing'), ip: '1.1.1.1' };   // Discord
    const B = { user: await addUser(db, 2), ip: '2.2.2.2' };               // guest
    const C = { user: await addUser(db, 3), ip: '3.3.3.3' };               // guest, not in the match
    const create = (who, s, nick, rematch = null) => call(who, 'select public.gry_curl_create($1, $2, $3, $4, $5) as v', [s[0], s[1], s[2], nick, rematch]);
    const accept = (who, id, s, nick) => call(who, 'select public.gry_curl_accept($1, $2, $3, $4, $5) as v', [id, s[0], s[1], s[2], nick]);
    const shoot = (who, id, round, s) => call(who, 'select public.gry_curl_shoot($1, $2, $3, $4, $5) as v', [id, round, s[0], s[1], s[2]]);
    const match = (who, id) => call(who, 'select public.gry_curl_match($1) as v', [id]);
    const my = who => call(who, 'select public.gry_curl_my() as v');
    const open = who => call(who, 'select public.gry_curl_open(30) as v');
    const pushes = async () => (await db.query('select * from games.push_test')).rows;
    // nobody has the match on screen (a player who does gets no notification: see step 6b)
    const idle = () => db.query("update games.curl_seen set active_at = now() - interval '5 minutes'");

    // ---------- 2. closed doors ----------
    await assert.rejects(call(null, 'select public.gry_curl_create(0, -5, 0) as v'), /permission denied/);
    await assert.rejects(call(null, "select public.gry_curl_shoot('00000000-0000-4000-8000-000000000001', 1, 0, -5, 0) as v"), /permission denied/);
    for (const who of [null, A]) {
      for (const t of ['curl_shots', 'curl_matches', 'curl_rounds', 'curl_seen', 'curl_stats'])
        await assert.rejects(call(who, `select 1 as v from games.${t}`), /permission denied/);
      await assert.rejects(call(who, "select games.curl_sim('[]', '[[0,-5,0],[0,-5,0]]') as v"), /permission denied/);
    }

    // ---------- 3. bad shots ----------
    assert.equal((await create(A, [0, -20, 0], 'FrogKing')).error, 'shot', 'too fast');
    assert.equal((await create(A, [0, -0.1, 0], 'FrogKing')).error, 'shot', 'too slow');
    assert.equal((await create(A, [0, -5, 3], 'FrogKing')).error, 'shot', 'spin 3');
    assert.equal((await create(A, ['NaN', -5, 0], 'FrogKing')).error, 'shot', 'NaN');
    assert.equal((await create(A, ['Infinity', -5, 0], 'FrogKing')).error, 'shot', 'Infinity');

    // ---------- 4. a challenge: only metadata leaves the server ----------
    const a1 = aim(0, 260, 215, 0.57, 1);
    const c1 = await create(A, a1, 'FrogKing');
    assert.equal(c1.ok, true); const id = c1.match.id;
    assert.equal(c1.match.status, 'open'); assert.deepEqual(c1.match.my_shot, a1, 'the author sees their own shot');
    assert.equal(new Date(c1.match.expires_at) - new Date(c1.match.created_at), 48 * 3600e3);
    const ob = await open(null);
    assert.equal(ob.length, 1); assert.equal(ob[0].creator, 'FrogKing');
    assert.ok(!JSON.stringify(ob).includes(String(a1[1])), 'no shot in the lobby');
    const pubB = (await match(B, id)).match;
    assert.equal(pubB.rounds, undefined); assert.equal(pubB.my_shot, undefined);
    assert.equal((await accept(A, id, a1, 'FrogKing')).error, 'self');

    // ---------- 5. B accepts: round 1 is played at once ----------
    const b1 = aim(1, 260, 215, 0.58, -1);
    await idle();
    const acc = await accept(B, id, b1, 'Tadpole');
    assert.equal(acc.ok, true);
    let mb = acc.match;
    assert.equal(mb.status, 'playing'); assert.equal(mb.round, 2); assert.equal(mb.side, 1);
    assert.equal(mb.rounds.length, 1);
    assert.deepEqual(mb.rounds[0].shots, [a1, b1], 'both round-1 shots revealed after the round');
    const js1 = S.run([], [a1, b1]);
    assert.deepEqual(mb.rounds[0].end, js1.board, 'the stored round replays the same on the page');
    assert.deepEqual(mb.score, js1.score);
    assert.equal(mb.your_turn, true); assert.equal(mb.their_shot_in, false);
    assert.equal((await accept(C, id, b1, 'Late')).error, 'taken');
    let p = await pushes();
    assert.equal(p.length, 1); assert.equal(p[0].to_user, A.user); assert.match(p[0].title, /round 1 played/);
    assert.equal(p[0].url, '/meme/#curling=' + id);

    // ---------- 6. round 2: A shoots, B cannot see where ----------
    const a2 = aim(0, 180, 230, 0.6, 0);
    await idle();
    const s2 = await shoot(A, id, 2, a2);
    assert.equal(s2.ok, true); assert.equal(s2.match.round, 2); assert.equal(s2.match.your_turn, false);
    mb = (await match(B, id)).match;
    assert.equal(mb.their_shot_in, true); assert.equal(mb.your_turn, true); assert.equal(mb.rounds.length, 1);
    assert.ok(!JSON.stringify(mb).includes(String(a2[0])), 'A’s round-2 shot is still secret');
    assert.equal((await shoot(A, id, 2, a2)).error, 'already');
    assert.equal((await shoot(B, id, 3, b1)).error, 'round');
    assert.equal((await shoot(C, id, 2, b1)).error, 'missing');
    const pubC = (await match(C, id)).match;
    assert.equal(pubC.rounds, undefined, 'outsiders see the scoreboard only');
    p = await pushes(); assert.equal(p.length, 2); assert.equal(p[1].to_user, B.user); assert.match(p[1].title, /your turn/);

    const b2 = aim(1, 280, 200, 0.62, 2);
    await idle();
    mb = (await shoot(B, id, 2, b2)).match;
    assert.equal(mb.round, 3); assert.equal(mb.rounds.length, 2);
    const js2 = S.run(js1.board, [a2, b2]);
    assert.deepEqual(mb.rounds[1].start, js1.board); assert.deepEqual(mb.rounds[1].end, js2.board);
    p = await pushes(); assert.equal(p[2].to_user, A.user, 'the frog who shot first hears that the round is in');

    // ---------- 6b + 7. both frogs have the match on screen and shoot round 3 at the same moment ----------
    await match(A, id); await match(B, id);
    const before = (await pushes()).length;
    const db2 = await connect(); const call2 = caller(db2);
    const a3 = aim(0, 260, 215, 0.55, 0), b3 = aim(1, 260, 215, 0.55, 0);
    const [x3, y3] = await Promise.all([
      call(A, 'select public.gry_curl_shoot($1, 3, $2, $3, $4) as v', [id, ...a3]),
      call2(B, 'select public.gry_curl_shoot($1, 3, $2, $3, $4) as v', [id, ...b3])]);
    await db2.end();
    assert.equal(x3.ok && y3.ok, true);
    assert.equal((await pushes()).length, before, 'a frog with the match open is not buzzed');
    const fin = (await match(A, id)).match;
    assert.equal(fin.status, 'completed'); assert.equal(fin.rounds.length, 3);
    const js3 = S.run(js2.board, [a3, b3]);
    assert.deepEqual(fin.score, js3.score);
    const want = js3.score[0] > js3.score[1] ? 'win' : js3.score[0] < js3.score[1] ? 'lose' : 'draw';
    assert.equal(fin.outcome, want);
    assert.equal((await shoot(A, id, 3, a3)).error, 'over');
    const ev = (await db.query("select kind, data from games.bulletin_events where game = 'curling'")).rows;
    assert.equal(ev.length, 1, 'one line on the Pond Bulletin');
    assert.equal(ev[0].kind, js3.score[0] === js3.score[1] ? 'curl_draw' : 'curl_win');
    const board = await call(null, 'select public.gry_bulletin(20) as v');
    assert.equal(board.events[0].game, 'curling'); assert.equal(board.events[0].ref, id);
    const myA = await my(A);
    assert.equal(myA.stats.wins + myA.stats.losses + myA.stats.draws, 1);

    // ---------- 8. watched rounds ----------
    assert.equal(fin.seen, 0);
    assert.equal(await call(A, 'select public.gry_curl_seen($1, 2) as v', [id]), true);
    assert.equal(await call(A, 'select public.gry_curl_seen($1, 1) as v', [id]), true);
    assert.equal((await match(A, id)).match.seen, 2, 'never goes back');
    assert.equal(await call(C, 'select public.gry_curl_seen($1, 3) as v', [id]), false);

    // ---------- 9. rematch: only for the other frog ----------
    const re = await create(B, b1, 'Tadpole', id);
    assert.equal(re.ok, true); assert.equal(re.match.invitee, 'FrogKing');
    assert.equal((await accept(C, re.match.id, a1, 'Late')).error, 'invite');
    assert.equal((await create(C, b1, 'Late', id)).error, 'rematch');

    // ---------- 10. the clock: a walkover, and a match nobody finishes ----------
    const w = (await create(A, a1, 'FrogKing')).match.id;
    await accept(C, w, b1, 'Late');
    await shoot(A, w, 2, a2);
    await db.query("update games.curl_matches set turn_ends_at = now() - interval '1 minute' where id = $1", [w]);
    const wa = (await match(A, w)).match;
    assert.equal(wa.status, 'completed'); assert.equal(wa.outcome, 'win'); assert.equal(wa.walkover, true);
    assert.equal((await match(C, w)).match.outcome, 'lose');
    const z = (await create(A, a1, 'FrogKing')).match.id;
    await accept(C, z, b1, 'Late');
    await db.query("update games.curl_matches set turn_ends_at = now() - interval '1 minute' where id = $1", [z]);
    assert.equal((await match(C, z)).match.status, 'expired', 'nobody shot: called off');
    const ex = (await create(A, a1, 'FrogKing')).match.id;
    await db.query("update games.curl_matches set expires_at = now() - interval '1 minute' where id = $1", [ex]);
    assert.equal((await accept(B, ex, b1, 'Tadpole')).error, 'expired');

    // ---------- 11. limits and cancel ----------
    await db.query('delete from games.curl_matches');
    const ids = [];
    for (let i = 0; i < 3; i++) ids.push((await create(A, a1, 'FrogKing')).match.id);
    assert.equal((await create(A, a1, 'FrogKing')).error, 'open_limit');
    assert.equal((await call(B, 'select public.gry_curl_cancel($1) as v', [ids[0]])).error, 'missing', 'only the author cancels');
    assert.equal((await call(A, 'select public.gry_curl_cancel($1) as v', [ids[0]])).ok, true);
    assert.equal((await create(A, a1, 'FrogKing')).ok, true);
    const lead = await call(null, 'select public.gry_curl_leaders() as v');
    assert.ok(Array.isArray(lead.wins) && Array.isArray(lead.streaks));
  } finally {
    await drop();
  }
});
