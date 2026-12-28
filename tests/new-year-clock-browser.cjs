// Midnight 2027 (owner, 28 Dec 2026): the rocket flies at midnight of the visitor's own clock, then the new PondOS (/meme/2027/)
// opens by itself. Nobody loses a game or a message, and nobody gets there early.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const docs = path.resolve(__dirname, '../docs'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' }, missing = new Set();
const server = http.createServer((q, s) => { let f = path.join(docs, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) missing.add(q.url); s.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); s.end(e ? '' : d); }); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
  try {
    const at = async (zone, utc, url, phone) => {
      const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 780 } : { width: 1366, height: 800 }, timezoneId: zone });
      await ctx.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      await ctx.addInitScript(() => { localStorage.setItem('pondos-clock-test', '1'); localStorage.setItem('pondos-pepmas26', '1'); localStorage.setItem('pondos-welcome', 'seen'); localStorage.setItem('pondos-guide-open', '1'); if (!localStorage.getItem('pondos-now')) localStorage.setItem('pondos-now', JSON.stringify({ n: 30 })); });
      const page = await ctx.newPage(); page.errors = []; page.on('pageerror', e => page.errors.push(e.message)); await page.clock.install({ time: new Date(utc) });
      await page.goto(base + url, { waitUntil: 'load' }); return page;
    };
    const where = p => new URL(p.url()).pathname + new URL(p.url()).hash, is = (p, w, why) => assert.equal(where(p), w, why);
    // the desktop is open at midnight: the rocket, then the new version, and no second rocket
    for (const phone of [false, true]) {
      const p = await at('Europe/Warsaw', '2026-12-31T22:59:54Z', '/meme/', phone); await p.waitForTimeout(3000); is(p, '/meme/', 'not a second early');
      await p.locator('html.nye-show').waitFor({ timeout: 15000 }); is(p, '/meme/', 'the rocket flies in the old PondOS');
      await p.waitForURL('**/meme/2027/', { timeout: 40000 }); await p.locator('.desk a[href="#frenarcade"]').waitFor({ state: 'attached', timeout: 15000 });
      await p.waitForTimeout(2500); assert.equal(await p.locator('html.nye-show').count(), 0, 'one rocket is enough'); assert.equal(await p.locator('.balloon', { hasText: 'Happy 2027' }).count(), 1);
      if (process.env.NY_SHOTS) await p.screenshot({ path: path.join(process.env.NY_SHOTS, 'ny-' + (phone ? 'phone' : 'pc') + '.png') });
      assert.deepEqual(p.errors.filter(e => !/reading 'online'|filter is not/.test(e)), []); await p.context().close();
    }
    // in the chat: it opens again on the other side; a half-written message stays
    { const p = await at('Europe/Warsaw', '2026-12-31T22:59:50Z', '/meme/#lan'); const i = p.locator('.lan-form input').first(); await i.waitFor(); await i.fill('happy new'); await p.locator('.balloon', { hasText: 'PondOS 2027 is here' }).waitFor({ timeout: 50000 }); is(p, '/meme/#lan', 'the message is safe');
      await i.fill(''); await p.waitForURL('**/meme/2027/#lan', { timeout: 15000 }); await p.locator('.lan-form').waitFor(); await p.context().close(); }
    // a game is running: a note, and the move when it is closed
    { const p = await at('Europe/Warsaw', '2026-12-31T22:59:50Z', '/meme/#snake'); await p.waitForTimeout(1500); await p.locator('.desk a[href="#find"]').dispatchEvent('dblclick'); await p.locator('.app-win').first().waitFor(); await p.locator('.balloon', { hasText: 'PondOS 2027 is here' }).waitFor({ timeout: 50000 }); is(p, new URL(p.url()).pathname + new URL(p.url()).hash); assert.ok(!p.url().includes('2027'));
      await p.evaluate(() => document.querySelectorAll('.app-win .w-x').forEach(x => x.click())); await p.waitForURL('**/meme/2027/**', { timeout: 15000 }); await p.context().close(); }
    // later that night: the new one at once, links keep pointing where they did
    for (const [url, want] of [['/meme/', '/meme/2027/'], ['/meme/#golf', '/meme/2027/#golf'], ['/meme/price.html', '/meme/2027/price.html']]) { const p = await at('Europe/Warsaw', '2026-12-31T23:30:00Z', url); await p.waitForURL('**/meme/2027/**'); await p.waitForTimeout(1500); is(p, want); await p.context().close(); }
    // the same moment in New York is still 2026; from 9 January /meme/ is the new one itself
    for (const [zone, utc] of [['America/New_York', '2026-12-31T23:30:00Z'], ['Europe/Warsaw', '2027-01-09T10:00:00Z']]) { const p = await at(zone, utc, '/meme/?season=none'); await p.waitForTimeout(2500); is(p, '/meme/', zone + ' ' + utc); await p.context().close(); }
    assert.deepEqual([...missing].filter(u => !/pepstation\.json|price-live|market-live/.test(u)), [], 'no missing files');
    console.log('new-year-clock-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
