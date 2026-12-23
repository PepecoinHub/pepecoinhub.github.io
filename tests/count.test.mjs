// Every public page counts visits through docs/count.js, exactly once: by its own tag or through chrome.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const docs = new URL('../docs/', import.meta.url);
const src = readFileSync(new URL('count.js', docs), 'utf8');
// Pages with a closed security policy (sandboxed games that PondOS counts as windows), tests and previews.
const SKIP = /^(google|fren-preview\/|haze-test\/|scrypt-preview|games\/(haze-community|pepe-sweeper|pepegochi|pond-echo|pondwars\.)|pepboy\/|pepstationbeta\/)/;

test('every page has the counter once', () => {
  const pages = readdirSync(docs, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.html') && !SKIP.test(f));
  assert.ok(pages.length > 200);
  for (const f of pages) {
    const t = readFileSync(new URL(f, docs), 'utf8');
    assert.equal((t.match(/src="[^"]*chrome\.js/g) || []).length + (t.match(/src="(?:\.\.\/|\/)?count\.js/g) || []).length, 1, f);
    if (t.includes('connect-src')) assert.match(t, /connect-src[^;]*azbwciqfbsdpwubznncg/, f);
  }
});

function visit({ host = 'pepecoinhub.com', saved, referrer = '', url = '/meme/', search = '', framed = false, now = '2026-12-23T23:30:00Z' } = {}) {
  const sent = [], store = new Map(saved ? [['phw-day-id', JSON.stringify(saved)]] : []);
  class D extends Date { constructor(...a) { super(...(a.length ? a : [now])); } }
  const window = { crypto: { randomUUID: () => 'aaaaaaaa-1111' } }; window.self = window; window.top = framed ? {} : window;
  vm.runInNewContext(src, { window, crypto: window.crypto, URL, Date: D, JSON, Math, location: { hostname: host, pathname: url, search: '' },
    document: { referrer }, navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 15) Mobile', language: 'pl-PL' },
    performance: { getEntriesByType: () => [{ name: 'https://pepecoinhub.com' + url + search }] },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    fetch: (u, o) => { sent.push(JSON.parse(o.body)); return Promise.resolve(); } });
  return { sent, saved: JSON.parse(store.get('phw-day-id') || 'null') };
}

test('counts by the Polish day and sends only rough facts', () => {
  const a = visit({ referrer: 'https://www.reddit.com/r/pepecoin/comments/1' });
  assert.deepEqual(a.sent, [{ p_path: '/meme/', p_visitor: 'aaaaaaaa-1111', p_info: { from: 'reddit.com', device: 'phone', lang: 'pl', back: 'new', bot: false } }]);
  assert.equal(a.saved.day, '2026-12-24');
  assert.equal(visit({ saved: a.saved }).sent[0].p_info.back, 'new');
  assert.equal(visit({ saved: { day: '2026-12-23', id: 'x' } }).sent[0].p_info.back, 'yesterday');
  assert.equal(visit({ saved: { day: '2026-12-20', id: 'x' } }).sent[0].p_info.back, 'week');
  assert.equal(visit({ saved: { day: '2026-11-20', id: 'x' } }).sent[0].p_info.back, 'longer');
  assert.equal(visit({ search: '?ref=tv', referrer: 'https://x.com/' }).sent[0].p_info.from, 'link:tv');
  assert.equal(visit({ referrer: 'https://pepecoinhub.com/' }).sent[0].p_info.from, 'inside');
});

test('stays quiet in PondOS windows and off the live site', () => {
  assert.equal(visit({ framed: true }).sent.length, 0);
  assert.equal(visit({ host: 'localhost' }).sent.length, 0);
});
