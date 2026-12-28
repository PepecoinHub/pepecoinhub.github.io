// PepeGochi v2 (28 Dec 2026): the new face everywhere. Every page and script asks for the same version of the redrawn
// modules (two versions = two copies of the room in one page, or an old frog from the browser's memory), and every
// taskbar frame, also the ones only a habit or a rare day shows, stays inside the 48 x 48 / 32 colours format.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { SPRITE_VERSION } from '../docs/games/js/pepegochi-room.mjs';
import { POSE_VERSION } from '../docs/meme/pepegochi-taskbar.mjs';
import { CARD_VERSION } from '../docs/games/js/pepegochi-cards.mjs';
import { decodePng, checkImage } from '../scripts/pepegochi_art_qa.mjs';

const docs = new URL('../docs/', import.meta.url).pathname;
const files = dir => readdirSync(join(docs, dir)).filter(f => /\.(mjs|js|html)$/.test(f)).map(f => join(docs, dir, f));

test('one version of the redrawn PepeGochi modules on every page', () => {
  const seen = {};
  for (const f of [...files('games'), ...files('games/js'), ...files('meme'), ...files('pepstationbeta/present')])
    for (const [, name, v] of readFileSync(f, 'utf8').matchAll(/(pepegochi-(?:room|room-gestures|room-interactions|scenes|cards|season|live|live-view|beta-view|desktop|taskbar)\.mjs)\?v=(\w+)/g))
      (seen[name] ||= new Set()).add(v);
  assert.equal(Object.keys(seen).length, 11);
  for (const [name, v] of Object.entries(seen)) assert.equal(v.size, 1, name + ': ' + [...v]);
  assert.deepEqual([...seen['pepegochi-room.mjs']], [SPRITE_VERSION]);
  assert.equal(POSE_VERSION, SPRITE_VERSION); assert.equal(CARD_VERSION, SPRITE_VERSION);
});

test('every taskbar frame: 48 x 48, hard edges, at most 32 colours', () => {
  const dir = join(docs, 'games/img/pepegochi/taskbar');
  const all = [...readdirSync(dir), ...readdirSync(join(dir, 'anim')).map(f => 'anim/' + f)].filter(f => f.endsWith('.png'));
  assert.equal(all.length, 141);
  // jumps, the climb and the walk out of the frame leave the floor and touch the edge on purpose
  for (const f of all) assert.deepEqual(checkImage(decodePng(readFileSync(join(dir, f))), { format: 'B', prop: true, allowEdge: true }).problems, [], f);
});

test('PEP Boy carries its own copy of the frog: every face an emote asks for is in the file', () => {
  const s = readFileSync(join(docs, 'pepboy/index.html'), 'utf8');
  const faces = [...s.match(/Object\.entries\(\{"idle":.*?\}\)\)\{/s)[0].matchAll(/"(\w+)":"(iVBOR[^"]+)"/g)];
  assert.deepEqual(faces.map(f => f[1]).sort(), ['angry', 'closed', 'idle', 'laugh', 'moody', 'packing', 'sad', 'sleepy', 'smile', 'wow', 'yawn']);
  for (const [, id, data] of faces) { const b = Buffer.from(data, 'base64'); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [128, 128], id); }
  const mood = s.match(/const mood=\{.*?\}\[key\]/s)[0];
  for (const [, id] of mood.matchAll(/[?:]'(\w+)'/g)) assert.ok(faces.some(f => f[1] === id), id);
});
