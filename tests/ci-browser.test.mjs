// The parts of the browser tests (scripts/ci_browser.mjs): together they are the whole list, nothing twice, nothing forgotten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { read, share } from '../scripts/ci_browser.mjs';
const root = new URL('../', import.meta.url), list = read(readFileSync(new URL('tests/browser-tests.txt', root), 'utf8'));
test('every part has its share and the parts are the whole list', () => {
  const parts = share(list, 4), all = parts.flatMap(p => p.tests.map(t => t.f)).sort(); assert.deepEqual(all, list.map(t => t.f).sort()); assert.equal(new Set(all).size, all.length);
  const load = parts.map(p => p.load); assert.ok(Math.max(...load) - Math.min(...load) <= Math.max(...list.map(t => t.s)), String(load));
});
test('every browser test in the folder is on the list', () => {
  for (const t of list) assert.ok(existsSync(new URL(t.f, root)), t.f);
  const text = readFileSync(new URL('tests/browser-tests.txt', root), 'utf8'), names = new Set(list.map(t => t.f)); for (const f of readdirSync(new URL('tests/', root))) if (/-browser\.cjs$/.test(f)) assert.ok(names.has('tests/' + f) || text.includes('# Not run: tests/' + f), 'add it to tests/browser-tests.txt: ' + f);
});
