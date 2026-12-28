// The PepeGochi room on Frog Year's Eve (owner, 27 Dec 2026): it dresses up and undresses by itself, on the same days as PondOS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { roomSeason, hatFor, skyAt, HAT_AT, NYE_GLASS } from '../docs/games/js/pepegochi-season.mjs';
import { SPRITES } from '../docs/games/js/pepegochi-room.mjs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('the room and the PondOS desktop have the same season on every day of the year', () => {
  const boot = read('docs/meme/boot.js'), rule = /if \(mo === 11 && dd <= 26\)[^\n]*/.exec(boot)[0];
  for (let d = new Date(2026, 0, 1, 12); d.getFullYear() < 2028; d.setDate(d.getDate() + 1)) {
    const desk = vm.runInNewContext("var season = '';" + rule + ';season', { mo: d.getMonth(), dd: d.getDate() });
    assert.equal(roomSeason(d), desk, d.toDateString());
  }
  assert.equal(roomSeason(new Date(2026, 11, 26, 23, 59)), 'pepmas');
  assert.equal(roomSeason(new Date(2026, 11, 27)), 'nye');
  assert.equal(roomSeason(new Date(2027, 0, 1, 23, 59)), 'nye');
  assert.equal(roomSeason(new Date(2027, 0, 2)), '');
});

test('?season= on PondOS previews the room too', () => {
  for (const [saved, season] of [['nye', 'nye'], ['pepmas', 'pepmas'], ['none', '']]) {
    globalThis.sessionStorage = { getItem: () => saved };
    assert.equal(roomSeason(new Date(2027, 5, 1)), season);
  }
  delete globalThis.sessionStorage;
});

test('a party hat for every stage, but not for a neglected or a packing frog', () => {
  for (const id of Object.keys(SPRITES)) {
    if (id.startsWith('hatch')) { assert.equal(hatFor(id), null, id); continue; }
    if (/neglected|packing/.test(id)) assert.equal(hatFor(id), null, id);
    else assert.deepEqual(hatFor(id), HAT_AT[id.split('_')[0]], id);
  }
  assert.equal(hatFor('adult_tinfoil'), null); assert.equal(hatFor(undefined), null);
});

test('the sky is rarely empty and stays near the window', () => {
  let empty = 0;
  for (let t = 0; t < 60000; t += 90) {
    const dots = skyAt(t); if (dots.length < 12) empty++;
    for (const [x, y, k] of dots) { assert.ok(Math.abs(x - NYE_GLASS.x - NYE_GLASS.w / 2) < 110 && Math.abs(y - NYE_GLASS.y) < 130); assert.match(k, /^#/); }
  }
  assert.ok(empty < 60000 / 90 * .15, 'empty ' + empty);
});

test('decorations only draw: no clicks, no storage writes, no network, and the room changes at midnight by itself', () => {
  const js = read('docs/games/js/pepegochi-season.mjs').replace(/\/\/[^\n]*/g, '');
  assert.doesNotMatch(js, /setItem|localStorage|fetch\(|rpc|postMessage|addEventListener/);
  assert.match(read('docs/games/pepegochi.css'), /\.pgr-nye \{[^}]*pointer-events: none/);
  const live = read('docs/games/js/pepegochi-live.mjs');
  assert.match(live, /JSON\.stringify\(\[season, /); assert.match(live, /dressRoom\(room, \{ season/);
});

test('the console keeps its picture under the mouse: no short "background" in a :hover rule', () => {
  const css = read('docs/pepboy/present/present.css');
  for (const rule of css.match(/[^{}]*:hover[^{}]*\{[^}]*\}/g)) assert.doesNotMatch(rule, /background\s*:/, rule);
});
