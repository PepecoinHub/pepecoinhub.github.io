// POND CURLING physics (docs/games/js/curling-sim.js): plain checks that run everywhere (no database).
// The server copy (games.curl_sim) is compared with this one in tests/curling-sql.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const S = createRequire(import.meta.url)('../docs/games/js/curling-sim.js');

// a shot from a launch spot at a point, with a share of the top speed
const aim = (side, tx, ty, pow, spin = 0) => {
  const [lx, ly] = S.LAUNCH[side], dx = tx - lx, dy = ty - ly, L = Math.sqrt(dx * dx + dy * dy);
  return [dx / L * pow * S.MAXV, dy / L * pow * S.MAXV, spin];
};

test('a soft straight slide stops on the lily, a hard one flies off the far end', () => {
  const soft = S.run([], [aim(0, 260, 215, 0.56), aim(1, 430, 600, 0.05)]);
  const me = soft.board.find(f => f[0] === 0);
  assert.ok(me, 'the frog stays on the water');
  assert.ok(S.dist(me[1] - 260, me[2] - 215) < 112, 'and stops on the lily: ' + me[1].toFixed(1) + ',' + me[2].toFixed(1));
  assert.ok(soft.score[0] >= 1);
  const hard = S.run([], [aim(0, 260, 215, 1), aim(1, 330, 300, 0.3)]);
  assert.equal(hard.board.filter(f => f[0] === 0).length, 0, 'full power leaves the pond');
});

test('spin bends the slide: right spin ends right of a straight one, left spin left, strong more than light', () => {
  const end = spin => S.run([], [aim(0, 190, 215, 0.56, spin), [0, -0.3, 0]]).board.find(f => f[0] === 0)[1];
  const x0 = end(0), r1 = end(1), r2 = end(2), l1 = end(-1);
  assert.ok(r1 > x0 + 20 && r2 > r1 + 10, `right: ${x0} < ${r1} < ${r2}`);
  assert.ok(l1 < x0 - 20, `left: ${l1} < ${x0}`);
});

test('a hit knocks a frog away and the frogs of earlier rounds stay in play', () => {
  const board = [[1, 260, 215]];   // a gold frog sits in the middle
  const r = S.run(board, [aim(0, 260, 215, 0.75), [0, -0.3, 0]]);
  const gold = r.board.filter(f => f[0] === 1);
  const moved = gold.every(f => S.dist(f[1] - 260, f[2] - 215) > 5);
  assert.ok(moved, 'the gold frog was pushed off the middle');
});

test('scoring: rings 5 / 3 / 1 and +2 for the frog closest to the middle', () => {
  const f = [{ p: 0, x: 260, y: 220 }, { p: 1, x: 260, y: 270 }, { p: 1, x: 360, y: 215 }, { p: 0, x: 120, y: 600 }];
  assert.deepEqual(S.score(f), { score: [5 + 2, 3 + 1], best: 0 });
  assert.deepEqual(S.score([]), { score: [0, 0], best: -1 });
});

test('the shot rule matches the server: speed 0.3..9.5, spin -2..2, finite numbers', () => {
  assert.equal(S.shotOk(0, -5, 0), true);
  assert.equal(S.shotOk(0, -9.5, 2), true);
  assert.equal(S.shotOk(0, -9.6, 0), false);
  assert.equal(S.shotOk(0, -0.1, 0), false);
  assert.equal(S.shotOk(0, -5, 3), false);
  assert.equal(S.shotOk(NaN, -5, 0), false);
});

test('the same round twice gives the same numbers (no randomness)', () => {
  const shots = [aim(0, 210, 230, 0.6, 1), aim(1, 190, 210, 0.62, -2)];
  assert.deepEqual(S.run([[0, 240, 240], [1, 290, 200]], shots), S.run([[0, 240, 240], [1, 290, 200]], shots));
});
