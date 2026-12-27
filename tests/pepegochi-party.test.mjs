// New Year's night of the PepeGochi (owner, 27 Dec 2026): hours, who goes out, what it says, and that care is never lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { partyPhase, partyOf, goesOut, untilChange, tiredLine, roomLine, TIRED } from '../docs/meme/pepegochi-party.mjs';
import { describeTaskbarFrog } from '../docs/meme/pepegochi-taskbar.mjs';
import { companionReply } from '../docs/meme/pepegochi-interactions.mjs';
import { partyYear } from '../docs/games/js/pepegochi-season.mjs';
const at = (...a) => new Date(...a).getTime();
const pet = more => ({ pet: { life_id: 'l', name: 'Pickle', stage: 'adult', status: 'healthy', needs: { hunger: 100, hygiene: 100, mood: 100, energy: 100 }, ...more } });

test('out from midnight to six, tired until the end of 1 January, normal from the 2nd', () => {
  assert.equal(partyPhase(at(2026, 11, 31, 23, 59)), '');
  assert.equal(partyPhase(at(2027, 0, 1, 0, 0)), 'out'); assert.equal(partyPhase(at(2027, 0, 1, 5, 59)), 'out');
  assert.equal(partyPhase(at(2027, 0, 1, 6, 0)), 'after'); assert.equal(partyPhase(at(2027, 0, 1, 23, 59)), 'after');
  assert.equal(partyPhase(at(2027, 0, 2, 0, 0)), ''); assert.equal(partyPhase(at(2027, 0, 2, 3)), ''); assert.equal(partyPhase(at(2027, 1, 1, 3)), '');
});

test('an open page wakes up right after every change', () => {
  for (const t of [at(2026, 11, 31, 20), at(2027, 0, 1, 0, 5), at(2027, 0, 1, 6, 5)]) {
    const next = t + untilChange(t); assert.notEqual(partyPhase(next), partyPhase(t)); assert.equal(partyPhase(next - 2000), partyPhase(t));
  }
});

test('eggs and frogs that need their owner stay at home', () => {
  const night = at(2027, 0, 1, 2);
  for (const p of [{ stage: 'egg' }, { status: 'neglected' }, { status: 'packing' }, { status: 'recovering' }, { status: 'departed' }]) { assert.equal(goesOut(pet(p).pet), false); assert.equal(partyOf(pet(p).pet, night), ''); assert.ok(!describeTaskbarFrog(pet(p), null, night).gone); }
  for (const stage of ['tadpole', 'froglet', 'adult']) assert.equal(partyOf(pet({ stage }).pet, night), 'out');
  assert.equal(partyOf(null, night), '');
});

test('the taskbar: an empty place, then a sleepy frog; what it really needs stays known', () => {
  const v = describeTaskbarFrog(pet(), null, at(2027, 0, 1, 1)); assert.equal(v.gone, true); assert.equal(v.hasPet, false); assert.equal(v.warning, false);
  const a = describeTaskbarFrog(pet({ needs: { hunger: 40, hygiene: 100, mood: 100, energy: 100 } }), null, at(2027, 0, 1, 9));
  assert.equal(a.sprite, 'taskbar/tb_adult_sleepy.png'); assert.equal(a.needAttention, 'hunger'); assert.equal(a.party, 'after');
  assert.equal(describeTaskbarFrog(pet(), null, at(2027, 0, 2, 9)).party, undefined);
});

test('it asks for silence, whatever you ask', () => {
  const v = describeTaskbarFrog(pet(), null, at(2027, 0, 1, 9));
  assert.match(companionReply(v, 'hello', 0).text, /^Shhhhh/); assert.equal(companionReply(v, 'joke', 1).text, "I'll clean up tomorrow.");
  assert.equal(new Set(TIRED).size, TIRED.length); assert.equal(tiredLine(TIRED.length), TIRED[0]);
  assert.ok(roomLine('rubber_duck', 0)); assert.equal(roomLine('moon_rock', 0), null);
});

test('the foil number is always the right year', () => {
  assert.equal(partyYear(new Date(2026, 11, 27)), 2027); assert.equal(partyYear(new Date(2027, 0, 1)), 2027); assert.equal(partyYear(new Date(2027, 11, 31)), 2028);
});

test('nothing about the party is saved or sent', () => {
  const js = readFileSync(new URL('../docs/meme/pepegochi-party.mjs', import.meta.url), 'utf8').replace(/\/\/[^\n]*/g, '');
  assert.doesNotMatch(js, /setItem|localStorage|fetch\(|rpc|postMessage/);
});
