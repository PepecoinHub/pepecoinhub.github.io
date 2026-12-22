// Windows loaded on demand (owner, 22 Dec 2026): every openPart() has its file and function, and a part only uses names
// that meme.js really hands over. A missing name would break the window only when somebody opens it, so check it here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { partFiles, pondosSource } from './pondos-source.mjs';
const read = f => readFileSync(new URL('../docs/meme/' + f, import.meta.url), 'utf8');
const meme = read('meme.js');
const api = new Set([...meme.matchAll(/get (\w+)\(\) \{ return \1; \}/g)].map(m => m[1]));
const sets = new Set([...meme.matchAll(/set (\w+)\(v\) \{ \1 = v; \}/g)].map(m => m[1]));

test('every window opened on demand has a file that hands back its function', () => {
  const calls = [...meme.matchAll(/openPart\('([a-z-]+)', '(\w+)'/g)];
  assert.ok(calls.length >= 7);
  for (const [, part, fn] of calls) {
    const src = read('part-' + part + '.js');
    assert.match(src, new RegExp("\\['" + part + "'\\] = function \\(OS\\) \\{"));
    assert.match(src, new RegExp('\\n    return \\{[^}]*\\b' + fn + ': ' + fn + '\\b'), part + ' returns ' + fn);
  }
  for (const [, part] of meme.matchAll(/loadPart\('([a-z-]+)'\)/g)) assert.ok(partFiles.includes('part-' + part + '.js'));
});

test('a part uses only names from PARTS_API, and never hides OS behind its own variable', () => {
  for (const f of partFiles) {
    const src = read(f).replace(/\/\*[\s\S]*?\*\//, '');
    for (const [, name] of src.matchAll(/\bOS\.(\w+)/g)) assert.ok(api.has(name), f + ' uses OS.' + name + ', which meme.js does not hand over');
    for (const [, name] of src.matchAll(/\bOS\.(\w+)\s*(?:=(?!=)|\+\+|--|[-+*/|&]=)/g)) assert.ok(sets.has(name), f + ' changes OS.' + name + ' without a set in PARTS_API');
    assert.doesNotMatch(src, /\b(?:var|let|const|function)\s+OS\b/, f);
  }
});

test('the parts sit next to meme.js (import() counts paths from the file it is in) and the whole program still parses', () => {
  assert.ok(partFiles.length >= 7);
  assert.doesNotThrow(() => new Script(pondosSource()));
});
