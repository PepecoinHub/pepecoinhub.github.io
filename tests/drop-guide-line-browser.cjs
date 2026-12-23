// The drop window in LAN Party (owner, 24 Dec 2026): the red Santa line is gone, one thin line opens the Pond Guide.
// Phone and laptop, light and dark, before and after joining. Local Chromium, every server answer is a stand-in.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const NOW = '2026-12-24T00:10:00Z';
const days = Array.from({ length: 30 }, (_, i) => ({ day: '2026-12-' + String(i + 2).padStart(2, '0'), frens: i < 22 ? 100 : 0, pool: 30000 }));
const answers = mine => ({
  gry_gdrop_state: { enabled: true, daily: true, is_host: false, signed_in: false, human: false, pool: 250000, minutes: 1440, drop: { id: 23, title: 'Pepmas Drop · 24 Dec', pool: 250000, entries: 39, closes_at: '2026-12-24T23:00:00Z', mine: mine ? { address: 'PabcdefghijkLmnopqrstuvwxyz1234567' } : null }, last: null, next_at: null },
  gry_pepmas_stats: { days, today: '2026-12-24', total: 1250000, sent: 543950, frens: 882 },
  gry_chat_poll_pinned: { id: 'cp_pepmas_eve', goal: 100, voters: 114, open: true, options: [] },
  gry_scrypt_pepmas_state: { open: true, entered: false, closes_at: '2026-12-26T04:00:00Z' }
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    for (const [width, height] of [[360, 760], [412, 900], [1366, 768]]) for (const theme of ['light', 'dark']) for (const mine of [false, true]) {
      const tag = width + '-' + theme + (mine ? '-in' : ''), ctx = await browser.newContext({ viewport: { width, height }, timezoneId: 'UTC' }), page = await ctx.newPage(), errors = [], rpc = answers(mine);
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(t => localStorage.setItem('phw-theme', t), theme);
      await page.route('**/*', r => {
        const u = r.request().url(); if (u.startsWith(base)) return r.continue();
        const m = /\/rpc\/(\w+)/.exec(u); if (!m || !(m[1] in rpc)) return r.abort();
        return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: r.request().method() === 'OPTIONS' ? '' : JSON.stringify(rpc[m[1]]) });
      });
      await page.clock.install({ time: new Date(NOW) });
      await page.goto(base + '/meme/#lan'); await page.waitForFunction(() => !document.documentElement.classList.contains('pond-boot'));
      await page.addStyleTag({ content: '.boot,.balloon{display:none!important}' });
      const line = page.locator('.lan-drop .drop-guide'); await line.waitFor({ timeout: 15000 });
      assert.equal(await page.locator('.lan-drop .pe-goal').count(), 0, tag + ' no Santa line'); assert.doesNotMatch(await page.locator('.lan-drop').innerText(), /Santa is coming/, tag);
      const b = await line.boundingBox(), w = await page.locator('.lan-drop').boundingBox();
      assert.ok(b.height <= 50, tag + ' thin: ' + b.height); assert.ok(b.x >= w.x && b.x + b.width <= w.x + w.width + 1, tag + ' fits');
      assert.equal(await line.locator('img').evaluate(i => i.complete && i.naturalWidth > 0), true, tag + ' icon');
      if (process.env.SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOTS + '/drop-' + tag + '.png' }); }
      await line.locator('button').click(); await page.locator('.app-win[aria-label="Pond Guide - the Great Book of Pond Awareness"]').waitFor({ timeout: 8000 });
      assert.deepEqual(errors, [], tag); await ctx.close();
    }
    console.log('PASS: no Santa line in the drop window; the thin Pond Guide line fits and opens the book on phone and laptop, light and dark, before and after joining.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
