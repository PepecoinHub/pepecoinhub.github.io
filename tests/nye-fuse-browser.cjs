// Frog Year's Eve: the fuse with the rocket instead of the bulbs (owner, 27 Dec 2026). Local Chromium, fake server, no network.
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), root = path.join(__dirname, '../docs');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
const days = Array.from({ length: 30 }, (_, i) => ({ day: '2026-12-' + String(i + 2).padStart(2, '0'), pool: (i + 1) * 2150, frens: 5 }));
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  const open = async (time, url, width = 1366, more = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, timezoneId: 'Europe/Warsaw', ...more }), errors = [], close = new Date(Date.parse(time) + 36e5).toISOString();
    await ctx.route('**/*', r => { const u = r.request().url(), n = (/\/rpc\/(\w+)/.exec(u) || [])[1]; if (u.startsWith(origin)) return r.continue();
      return r.fulfill({ json: n === 'gry_gdrop_state' ? { drop: { id: 1, title: 'Pepmas Drop', pool: 63000, entries: 280, closes_at: close, mine: null }, last: null } : n === 'gry_pepmas_stats' ? { today: '2026-12-27', days, sent: 1, total: 1250000, frens: 5 } : n === 'gry_lobby_chat' ? { online: 1, messages: [] } : null }); });
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(String(e))); p.errors = errors; await p.clock.install({ time: new Date(time) }); await p.goto(origin + url); await p.keyboard.press('Shift'); return p;
  };
  const burnt = p => p.evaluate(() => +document.documentElement.style.getPropertyValue('--nye-p')), blinks = p => p.evaluate(() => document.getAnimations().filter(a => /blink|pm-snow$/.test(a.animationName || '')).length);
  const done = async p => { assert.deepEqual(p.errors, []); await p.context().close(); };
  try {
    for (const width of [1366, 390, 360]) { // half of the days, half of the rope; no bulbs, nothing pushed sideways
      const p = await open('2026-12-29T12:00:00+01:00', '/meme/#lan', width); await p.locator('.lan-drop .nye-fuse').waitFor(); assert.ok(Math.abs(await burnt(p) - 0.5) < 0.01); assert.equal(await p.locator('.pm-lights, .pm-card-lights, .pms-lights').count(), 0); assert.equal(await blinks(p), 0);
      const f = await p.locator('.lan-drop .nye-fuse').boundingBox(), s = await p.locator('.lan-drop .nf-spark').evaluate(x => x.offsetLeft + x.offsetWidth / 2), k = await p.locator('.lan-drop .nf-rocket').boundingBox(), w = await p.locator('.lan-drop').boundingBox();
      assert.ok(Math.abs(s / (f.width - 44) - 0.5) < 0.03, 'the spark sits where the rope ends'); assert.ok(k.x + k.width <= w.x + w.width + 2, 'the rocket stays inside at ' + width); await done(p); }
    { const p = await open('2026-12-27T00:00:05+01:00', '/pepmas/', 390); await p.locator('.pms .nye-fuse').waitFor(); assert.ok(await burnt(p) < 0.04); assert.equal(await p.locator('.pms-lights').count(), 0); await done(p); }
    { // midnight with the page open: the rocket goes up once, the fuse is burnt, the canvases clean up
      const p = await open('2026-12-31T23:59:56+01:00', '/meme/'); await p.locator('.nye-fuse').first().waitFor(); assert.equal(await p.locator('html.nye-lit').count(), 0); await p.clock.runFor(6000); await p.locator('html.nye-lit').waitFor({ state: 'attached' });
      await p.locator('.season-canvas.over').first().waitFor({ state: 'attached' }); assert.equal(await p.locator('.nf-rope').first().isVisible(), false); assert.match(await p.locator('.tray-nye').textContent(), /Happy 2027/);
      // the show (owner, 27 Dec 2026): never in the way of a click, notices wait, and after 10.8 s nothing of it is left
      assert.equal(await p.locator('html.nye-show').count(), 1); assert.equal(await p.locator('.season-canvas.over').first().evaluate(c => getComputedStyle(c).pointerEvents), 'none'); assert.equal(await p.locator('.balloon:visible').count(), 0);
      await p.clock.runFor(12000); assert.equal(await p.locator('html.nye-show, .season-canvas.over').count(), 0); await p.locator('.balloon', { hasText: 'Happy 2027!' }).waitFor(); await done(p); }
    { const p = await open('2027-01-01T10:00:00+01:00', '/meme/'); await p.waitForTimeout(1500); assert.equal(await p.locator('html.nye-lit').count(), 1); assert.equal(await p.locator('html.nye-show').count(), 0, 'no late rocket'); await done(p); }
    { const p = await open('2026-12-31T23:59:58+01:00', '/meme/', 390, { reducedMotion: 'reduce' }); await p.clock.runFor(4000); await p.locator('html.nye-lit').waitFor({ state: 'attached' }); assert.equal(await p.locator('html.nye-show').count(), 0); await done(p); }
    { // before and after the season nothing changes: Pepmas keeps its bulbs, January has neither
      const p = await open('2026-12-20T12:00:00+01:00', '/meme/#lan'); await p.locator('.pm-lights').first().waitFor(); assert.equal(await p.locator('.nye-fuse').count(), 0); await done(p);
      const j = await open('2027-01-02T12:00:00+01:00', '/meme/'); await j.waitForTimeout(800); assert.equal(await j.locator('.nye-fuse').count(), 0); await done(j); }
    console.log('nye fuse: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
