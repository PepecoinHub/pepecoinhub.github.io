// The PEPSTATION robot: the same game stays the same, a swapped one does not, and nothing odd from the first job gets on the site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mark, verdict } from '../scripts/pepstation_robot.mjs';
test('the daily look: a new visit is the same game, new files are not', () => {
  const page = (js, token) => `<html><script src="${js}?t=${token}"></script><script>var csrf="${token}";start(1)</script><canvas></canvas></html>`;
  const a = mark(page('game-v1.js', 'aB3dE5gH7jK9mN1pQ3sT5v')), b = mark(page('game-v1.js', 'zZ9yX8wV7uT6sR5qP4oN3m')), c = mark(page('drainer.js', 'aB3dE5gH7jK9mN1pQ3sT5v'));
  assert.equal(a, b); assert.notEqual(a, c); assert.notEqual(a, mark(page('game-v1.js', 'x') + '<script>connectWallet()</script>'));
  assert.deepEqual([verdict(200, a, undefined), verdict(200, b, a), verdict(200, c, a), verdict(404, a, a), verdict(429, a, a), verdict('TimeoutError', a, a)], ['ok', 'ok', 'CHANGED', 'DOWN', 'ok', 'DOWN']);
});
const pillow = (() => { try { execFileSync('python3', ['-c', 'import PIL']); return true; } catch (e) { return false; } })();
test('the shelf takes only real pictures of live games, as small new JPEGs', { skip: !pillow }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'ps-')), look = join(dir, 'look'), root = join(dir, 'data'); mkdirSync(look); mkdirSync(join(root, 'pepstation'), { recursive: true });
  execFileSync('python3', ['-c', `from PIL import Image; Image.new('RGB',(480,853),(200,30,30)).save(${JSON.stringify(join(look, '7.jpg'))},'JPEG',comment=b'SECRET-GPS')`]);
  writeFileSync(join(look, '8.jpg'), '<svg onload=alert(1)>'); writeFileSync(join(look, '9.jpg'), 'x'); writeFileSync(join(root, 'pepstation', '5-old.jpg'), 'old');
  writeFileSync(join(root, 'pepstation.json'), JSON.stringify({ 5: { r: 1, mark: 'aa', pic: '5-old.jpg' } }));
  writeFileSync(join(look, 'found.json'), JSON.stringify({ live: [7, 8], found: { 7: { r: 0.5627, mark: 'abc123<script>', evil: 1 }, 8: { r: 99, mark: '' }, 9: { r: 1 }, '../../x': { r: 1 } } }));
  execFileSync('python3', ['-c', `import sys,pathlib; sys.path.insert(0, ${JSON.stringify(fileURLToPath(new URL('../scripts', import.meta.url)))}); import pepstation_shelve as s; s.main(${JSON.stringify(look)}, pathlib.Path(${JSON.stringify(root)}))`]);
  const book = JSON.parse(readFileSync(join(root, 'pepstation.json'), 'utf8')), files = readdirSync(join(root, 'pepstation'));
  assert.deepEqual(Object.keys(book), ['7', '8']); assert.equal(book[7].r, 0.563); assert.equal(book[7].mark, 'abc123c'); assert.equal(book[7].evil, undefined); assert.deepEqual([book[8].pic, book[8].r], [null, null]);
  assert.deepEqual(files, [book[7].pic]); assert.match(book[7].pic, /^7-[0-9a-f]{8}\.jpg$/); const jpg = readFileSync(join(root, 'pepstation', book[7].pic)); assert.equal(jpg.includes('SECRET-GPS'), false); assert.ok(jpg.length < 60000);
});
