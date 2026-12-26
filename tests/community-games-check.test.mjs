import test from 'node:test';
import assert from 'node:assert/strict';
import { mark, verdict } from '../scripts/check_community_games.mjs';
test('the daily check: a new visit is the same game, new files are not', () => {
  const page = (js, token) => `<html><script src="${js}?t=${token}"></script><script>var csrf="${token}";start(1)</script><canvas></canvas></html>`;
  const a = mark(page('game-v1.js', 'aB3dE5gH7jK9mN1pQ3sT5v')), b = mark(page('game-v1.js', 'zZ9yX8wV7uT6sR5qP4oN3m')), c = mark(page('drainer.js', 'aB3dE5gH7jK9mN1pQ3sT5v'));
  assert.equal(a, b); assert.notEqual(a, c); assert.notEqual(a, mark(page('game-v1.js', 'x') + '<script>connectWallet()</script>'));
  assert.deepEqual([verdict(200, a, undefined), verdict(200, b, a), verdict(200, c, a), verdict(404, a, a), verdict(429, a, a), verdict('TimeoutError', a, a)], ['ok', 'ok', 'CHANGED', 'DOWN', 'ok', 'DOWN']);
});
