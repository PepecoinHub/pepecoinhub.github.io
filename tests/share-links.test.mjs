// Shared links: every game has its own picture and words, none falls back to the picture of the front page,
// and no code shares a /meme/#game=... address any more (Discord, X and Reddit never see what follows the #).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const DOCS = new URL('../docs/', import.meta.url), read = f => readFileSync(new URL(f, DOCS), 'utf8');
const meta = (page, name) => (new RegExp('<meta (?:property|name)="' + name + '" content="([^"]*)"').exec(page) || [])[1];
const jpeg = b => { for (let i = 2; i < b.length;) { const m = b[i + 1], n = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + n; } };
const play = readdirSync(new URL('play/', DOCS)).filter(d => !d.includes('.')).map(d => 'play/' + d + '/index.html');
const own = ['pepboy/index.html', ...['miner', 'gold-hook', 'yeet', 'pepe-sweeper', 'pond-echo', 'pepegochi-live', 'curling', 'golf', 'pond-king', 'pondwars', 'pondwars-beta', 'pepaint', 'room', 'table'].map(g => 'games/' + g + '.html')];

test('every shared page has its own title, words and a 1200 x 630 picture', () => {
  assert.deepEqual(play.map(p => p.split('/')[1]).sort(), ['curling', 'frogageddon', 'gazette', 'golf', 'pepaint', 'pepe-bros', 'pepe-guesser', 'pond-king', 'table']);
  for (const f of [...play, ...own]) {
    const page = read(f), img = meta(page, 'og:image');
    assert.match(img, /^https:\/\/pepecoinhub\.com\/assets\/share\/[a-z-]+\.jpg\?v=[0-9a-f]{8}$/, f);
    const file = readFileSync(new URL(img.split('/').slice(3).join('/').split('?')[0], DOCS));
    assert.deepEqual(jpeg(file), [1200, 630], f); assert.ok(file.length < 300e3, f + ': previews must stay light');
    assert.equal(meta(page, 'twitter:image'), img); assert.equal(meta(page, 'twitter:card'), 'summary_large_image');
    assert.ok(meta(page, 'og:title').length > 5 && meta(page, 'og:title').length < 60, f); assert.ok(meta(page, 'og:description').length < 160, f);
    assert.equal(page.split('og:image"').length, 2, f + ': one picture only');
  }
  const pics = play.map(f => meta(read(f), 'og:image')); assert.equal(new Set(pics).size, pics.length, 'no two games share a picture');
});

test('no code hands out an address whose preview is the front page', () => {
  const files = [...readdirSync(new URL('games/js/', DOCS)).map(f => 'games/js/' + f), ...readdirSync(new URL('meme/', DOCS)).filter(f => f.endsWith('.js')).map(f => 'meme/' + f), 'pepboy/index.html'];
  for (const f of files) {
    if (!/\.(m?js|html)$/.test(f)) continue;
    const s = read(f);
    assert.doesNotMatch(s, /pepecoinhub\.com\/meme\/(?:\?ref=wp)?#(?:curling|golf|bros|king|frog|wp|gazette)/, f);
    assert.doesNotMatch(s, /pepecoinhub\.com\/games\/(?:room|table)\.html\?/, f);
    if (f !== 'games/js/lilies.js') assert.doesNotMatch(s, /N\.SITE \+ '#/, f);
    for (const m of s.matchAll(/(?:pepecoinhub\.com\/play\/|PLAY \+ ')([a-z-]+)\//g)) assert.ok(existsSync(new URL('play/' + m[1] + '/index.html', DOCS)), f + ': /play/' + m[1] + '/ does not exist');
  }
});
