// POND CURLING: the taskbar frog speaks when the last round of a freshly seen match starts, and at the final whistle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createArcadeObserver } from '../docs/meme/pepegochi-arcade.mjs';

const origin = 'https://pepecoinhub.com';
const source = {}, frame = { contentWindow: source, src: origin + '/games/curling.html?embed=1' };
const ctx = { origin, frames: [frame], owner: 'u1', life: 'l1' };
const msg = data => ({ origin, source, data: { type: 'pondos:arcade-round', game: 'curling', run: 'r1', ...data } });

test('round 3 starts: the frog comments; the result follows', () => {
  const o = createArcadeObserver();
  assert.deepEqual(o.accept(msg({ phase: 'start', final: true }), ctx), { action: 'curlFinal', memory: null, game: true });
  assert.deepEqual(o.accept(msg({ phase: 'finish', outcome: 'win', record: false, swing: 'clutch' }), ctx), { action: 'curlClutch', memory: 'win', game: true });
  assert.equal(o.accept(msg({ phase: 'finish', outcome: 'win', record: false }), ctx), null, 'one result per match');
});
test('a skipped replay: silent start, then the result', () => {
  const o = createArcadeObserver();
  assert.equal(o.accept(msg({ phase: 'start', final: false }), ctx), null);
  assert.equal(o.accept(msg({ phase: 'finish', outcome: 'loss', record: false, swing: 'heartbreak' }), ctx).action, 'curlHeartbreak');
});
test('draw, plain loss, and foreign pages are ignored', () => {
  let o = createArcadeObserver(); o.accept(msg({ phase: 'start' }), ctx);
  assert.equal(o.accept(msg({ phase: 'finish', outcome: 'draw', record: false }), ctx).action, 'curlDraw');
  o = createArcadeObserver(); o.accept(msg({ phase: 'start' }), ctx);
  assert.equal(o.accept(msg({ phase: 'finish', outcome: 'loss', record: false, swing: 'clutch' }), ctx).action, 'curlLoss', 'clutch only counts for a win');
  const other = { origin, source, data: { type: 'pondos:arcade-round', game: 'curling', run: 'r9', phase: 'start', final: true } };
  assert.equal(createArcadeObserver().accept(other, { ...ctx, frames: [{ contentWindow: source, src: origin + '/games/yeet.html' }] }), null);
});
