// The "Bali 2027?" stamp in PondOS (owner, 27 Dec 2026): when the page asks the server, and how often. Local Chromium, fake server.
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), root = path.join(__dirname, '../docs'), eligible = require('./nye-window.cjs');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  // the fake server keeps its own clock: skew = how far it is behind the browser, in ms
  const open = async (time, { who = 'discord', url = '/meme/', expired = false, skew = 0, zone = 'Europe/Warsaw', width = 390, down = 0, more = {} } = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height: 844 }, timezoneId: zone, ...more }), t = Date.parse(time), log = { asks: [], renewals: 0, errors: [] }; let has = false, p;
    await ctx.addInitScript(([w, exp]) => { sessionStorage.setItem('pondos-booted', '1'); if (w && !localStorage.getItem('sb-azbwciqfbsdpwubznncg-auth-token')) localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: exp,
      user: { id: '00000000-0000-4000-8000-000000000005', is_anonymous: w === 'guest', identities: w === 'guest' ? [] : [{ provider: 'discord' }], app_metadata: w === 'guest' ? {} : { provider: 'discord', providers: ['discord'] } } })); }, [who, Math.floor(t / 1000) + (expired ? -60 : 3600)]);
    await ctx.route('**/*', async r => { const u = r.request().url(), n = (/\/rpc\/(\w+)/.exec(u) || [])[1]; if (u.startsWith(origin)) return r.continue(); const now = await p.evaluate(() => Date.now()).catch(() => t);
      if (/\/auth\/v1\/token/.test(u) && r.request().method() === 'POST') { log.renewals++; return r.fulfill({ json: { access_token: 'z', refresh_token: 'y2', expires_at: Math.floor(now / 1000) + 3600 } }); }
      if (n === 'gry_passport_nye' && r.request().method() === 'POST') { const z = r.request().postDataJSON(); log.asks.push(z); if (down-- > 0) return r.abort();
        const ok = has || eligible(new Date(now - skew), z.p_zone), fresh = ok && !has; if (ok) has = true; return r.fulfill({ json: ok ? { signed_in: true, got: true, new: fresh } : { signed_in: true, got: false, opens_in: Math.ceil(skew / 1000) || undefined } }); }
      return r.fulfill({ json: n === 'gry_lobby_chat' ? { online: 1, messages: [] } : null }); });
    p = await ctx.newPage(); p.on('pageerror', e => log.errors.push(String(e))); await p.clock.install({ time: new Date(time) }); await p.goto(origin + url); return { p, log, ctx }; };
  const run = async (p, s) => { for (; s > 0; s -= 4) { await p.clock.fastForward(Math.min(s, 4) * 1000); await p.waitForTimeout(50); } }, notice = p => p.locator('.reward98', { hasText: 'Still waiting for Bali.' });
  const end = async x => { assert.deepEqual(x.log.errors, []); await x.ctx.close(); };
  try {
    for (const width of [360, 1366]) { // a visit inside the window: one question, one notice with the stamp; nothing after a refresh
      const x = await open('2026-12-31T22:30:00+01:00', { width }); await run(x.p, 8); await notice(x.p).waitFor(); assert.deepEqual(x.log.asks, [{ p_zone: 'Europe/Warsaw' }]);
      const b = await notice(x.p).boundingBox(); assert.ok(b.x >= 0 && b.x + b.width <= width); assert.equal(await notice(x.p).locator('.pp-art-stamp.is-v3').count(), 1); if (process.env.SHOTS) await x.p.screenshot({ path: process.env.SHOTS + '/stamp-' + width + '.png' });
      await run(x.p, 300); await x.p.reload(); await run(x.p, 30); assert.equal(x.log.asks.length, 1, 'no polling'); assert.equal(await notice(x.p).count(), 0); await end(x); }
    { // a tab open since before 22:00: nothing earlier, then one question, no refresh needed
      const x = await open('2026-12-31T21:58:00+01:00'); await run(x.p, 100); assert.equal(x.log.asks.length, 0); await run(x.p, 60); await notice(x.p).waitFor(); assert.equal(x.log.asks.length, 1); await end(x); }
    { // an expired log-on is renewed first
      const x = await open('2027-01-01T01:59:00+01:00', { expired: true }); await run(x.p, 10); await notice(x.p).waitFor(); assert.equal(x.log.renewals, 1); assert.equal(x.log.asks.length, 1); await end(x); }
    { // the server's clock is 40 s behind: the page waits as long as it says
      const x = await open('2026-12-31T22:00:01+01:00', { skew: 40000 }); await run(x.p, 20); assert.equal(x.log.asks.length, 1); assert.equal(await notice(x.p).count(), 0); await run(x.p, 60); await notice(x.p).waitFor(); assert.equal(x.log.asks.length, 2); await end(x); }
    { // the connection drops twice and comes back
      const x = await open('2026-12-31T23:10:00+01:00', { down: 2 }); await run(x.p, 160); await notice(x.p).waitFor(); assert.equal(x.log.asks.length, 3); await end(x); }
    { // midnight itself: the notice waits for the end of the show
      const x = await open('2026-12-31T23:59:57+01:00'); await run(x.p, 8); await x.p.locator('html.nye-show').waitFor({ state: 'attached' }); assert.equal(await notice(x.p).isVisible(), false); await run(x.p, 14); assert.equal(await notice(x.p).isVisible(), true); await end(x); }
    { const x = await open('2026-12-31T22:30:00-05:00', { zone: 'America/New_York', more: { reducedMotion: 'reduce' } }); await run(x.p, 8); await notice(x.p).waitFor(); assert.deepEqual(x.log.asks, [{ p_zone: 'America/New_York' }]); await end(x); }
    for (const [time, o] of [['2027-01-01T02:00:00+01:00', {}], ['2026-12-31T23:00:00+01:00', { who: 'guest' }], ['2026-12-31T23:00:00+01:00', { who: '' }], ['2026-12-28T12:00:00+01:00', { url: '/meme/?season=nye&fireworks=1' }]]) {
      const x = await open(time, o); await run(x.p, 40); assert.equal(x.log.asks.length, 0, time + JSON.stringify(o)); await end(x); }
    console.log('nye stamp: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
