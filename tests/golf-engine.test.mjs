// POND GOLF: the engine the page plays with is the one the Edge Function checks with, and it is deterministic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = new URL('../docs/games/js/golf-engine.js', import.meta.url);
const edge = new URL('../games/supabase/functions/golf-round/golf-engine.js', import.meta.url);
await import(page.href);
const G = globalThis.PondGolf;

test('the page and the Edge Function use the very same engine file', () => {
  assert.equal(readFileSync(edge, 'utf8'), readFileSync(page, 'utf8'));
});

test('the engine uses only exact arithmetic (no sin, cos, pow, hypot, atan2, exp, log)', () => {
  const src = readFileSync(page, 'utf8').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(src, /Math\.(sin|cos|tan|pow|hypot|atan2?|exp|log\w*|cbrt)\s*\(/);
  assert.doesNotMatch(src, /\*\*/);
});

test('every day has 3 holes at par 4, made the same way every time', () => {
  for (let i = 0; i < 20; i++) {
    const day = new Date(Date.UTC(2026, 11, 1) + i * 864e5).toISOString().slice(0, 10);
    const a = JSON.stringify(G.course(day).holes);
    const c = G.course(day);
    assert.equal(c.holes.length, 3);
    assert.equal(c.par, 12);
    G.course('2000-01-01');   // flush the cache, then make it again
    assert.equal(JSON.stringify(G.course(day).holes), a);
  }
});

test('a real round replays to the same strokes; a made-up one is refused', () => {
  const day = '2026-12-07', c = G.course(day);
  const bots = c.holes.map((h, k) => G.bot(h, 'test' + k));
  const shots = bots.map((b) => b.shots);
  assert.deepEqual(G.playRound(day, shots), bots.map((b) => b.strokes));
  // a shot that is not rounded to 0.01, one that is too strong, shots after the ball is in, a missing hole
  const off = JSON.parse(JSON.stringify(shots)); off[0][0][0] += 0.001;
  assert.equal(G.playRound(day, off), null);
  const fast = JSON.parse(JSON.stringify(shots)); fast[1][0] = [900, 0];
  assert.equal(G.playRound(day, fast), null);
  const more = JSON.parse(JSON.stringify(shots)); more[2].push([50, 0]);
  assert.equal(G.playRound(day, more), null);
  assert.equal(G.playRound(day, shots.slice(0, 2)), null);
  assert.equal(G.playRound('2026-12-7', shots), null);
  // a hole not finished is not a round either (unless all 9 shots were used)
  const short = JSON.parse(JSON.stringify(shots)); short[0] = [[45, 0]];
  if (G.playHole(c.holes[0], short[0]) === null) assert.equal(G.playRound(day, short), null);
});

test('the pond day turns at midnight Warsaw time, like games.pond_day()', () => {
  assert.equal(G.pondDay(Date.UTC(2026, 11, 7, 22, 59)), '2026-12-07');   // 23:59 in Warsaw (winter)
  assert.equal(G.pondDay(Date.UTC(2026, 11, 7, 23, 0)), '2026-12-08');
  assert.equal(G.pondDay(Date.UTC(2026, 6, 7, 21, 59)), '2026-07-07');    // 23:59 in Warsaw (summer)
  assert.equal(G.pondDay(Date.UTC(2026, 6, 7, 22, 0)), '2026-07-08');
});

test('the golf page keeps to its CSP: no inline style or script', () => {
  const html = readFileSync(new URL('../docs/games/golf.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /\sstyle="/);
  assert.doesNotMatch(html, /<script>(?!<\/script>)/);
  const js = readFileSync(new URL('../docs/games/js/golf.js', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /style="/);
});
