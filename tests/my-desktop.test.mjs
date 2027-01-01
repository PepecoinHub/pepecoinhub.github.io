// The paints of Personalize > Colours (owner, 27 Dec 2026): every letter stays readable, light and dark, and boot.js and paint.css agree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../docs/meme/paint.css', import.meta.url), 'utf8'), boot = readFileSync(new URL('../docs/meme/boot.js', import.meta.url), 'utf8');
const paints = {};
for (const [, id, body] of css.matchAll(/^\[data-paint="(\w+)"\] \{([^}]+)\}/gm)) paints[id] = Object.fromEntries([...body.matchAll(/--([ld][a-z0-9]+): (#[0-9a-f]{6});/g)].map(m => [m[1], m[2]]));
const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
test('every paint in the list has its colours, and the other way round', () => {
  const list = [...boot.split('var PAINTS = [')[1].split('];')[0].matchAll(/^\s*\['(\w*)'/gm)].map(m => m[1] || 'green');
  assert.deepEqual(list.sort(), Object.keys(paints).sort());
  for (const p of Object.values(paints)) assert.equal(Object.keys(p).length, 22);
});
// (Pond Green is PondOS as it always was: only the new paints are measured)
test('letters are readable on windows, in fields and on buttons', () => {
  for (const [id, p] of Object.entries(paints)) if (id !== 'green') for (const m of ['l', 'd']) {
    assert.ok(ratio(p[m + 'i'], p[m + 'c']) >= 7, `${id} ${m}: letters on a window`); assert.ok(ratio(p[m + 'i'], p[m + 'p']) >= 7, `${id} ${m}: letters in a field`);
    assert.ok(ratio(p[m + 'm'], p[m + 'c']) >= 4.2, `${id} ${m}: small print on a window ${ratio(p[m + 'm'], p[m + 'c'])}`); assert.ok(ratio(p[m + 'm'], p[m + 'p']) >= 4.5, `${id} ${m}: small print in a list`);
    assert.ok(ratio('#ffffff', p[m + 's']) >= 4, `${id} ${m}: white on the selection ${ratio('#ffffff', p[m + 's'])}`); assert.ok(ratio('#ffffff', p[m + 'g']) >= 4, `${id} ${m}: white on a big button ${ratio('#ffffff', p[m + 'g'])}`); assert.ok(ratio('#ffffff', p[m + 't']) >= 4.5, `${id} ${m}: the title ${ratio('#ffffff', p[m + 't'])}`);
  }
});
