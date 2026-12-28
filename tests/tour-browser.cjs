// Welcome to the Pond, the PepeGochi's tour (owner, 28 Dec 2026), in the whole PondOS on a computer and two phones. Outside addresses are refused.
//   TOUR_SHOTS=/some/dir saves screenshots
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const docs = path.resolve(__dirname, '../docs'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.gif': 'image/gif', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => { let f = path.join(docs, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); s.end(e ? '' : d); }); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
  try {
    for (const [name, w, h, phone] of [['pc', 1366, 768, false], ['phone', 390, 780, true], ['small', 320, 568, true]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1 }), errors = [];
      await ctx.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      const shot = async n => { if (process.env.TOUR_SHOTS) { await page.waitForTimeout(550); await page.screenshot({ path: path.join(process.env.TOUR_SHOTS, 'tour-' + name + '-' + n + '.png') }); } };
      const seen = async (sel, what) => { const b = await page.locator(sel).first().boundingBox(); assert.ok(b && b.x >= -1 && b.y >= -1 && b.x + b.width <= w + 1 && b.y + b.height <= h + 1, name + ' ' + what + ': on the screen ' + JSON.stringify(b)); return b; };
      const apart = (a, b) => a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1;
      // the very first visit: after the boot screen the frog says hello, everything on one screen
      await page.goto(base + '/meme/', { waitUntil: 'load' }); await page.locator('.tour-hello').waitFor({ timeout: 15000 }); await page.waitForTimeout(450);
      assert.equal(await page.locator('.tour-road').count(), 3); await seen('.tour-frog', 'frog'); await seen('.tour-hello .tour-skip', 'way out'); await seen('.tour-hello .tour-x', 'close'); await shot('1-hello');
      for (const [k, road] of ['people', 'play', 'read'].entries()) {
        if (k) await page.goto(base + '/meme/?tour=1&n=' + k, { waitUntil: 'load' });
        await page.locator('[data-r="' + road + '"]').click();
        for (let i = 1; i <= 3; i++) {
          await page.locator('.tour-no', { hasText: i + ' of 3' }).waitFor(); await page.waitForTimeout(520);
          const spot = await seen('.tour-spot', road + i + ' icon'), card = await seen('.tour-card', road + i + ' card'), frog = await seen('.tour-point', road + i + ' frog');
          assert.ok(apart(spot, card), name + ' ' + road + i + ': the card does not cover the icon'); assert.ok(apart(spot, frog), 'nor does the frog'); assert.ok(apart(card, frog), name + ' ' + road + i + ': the card does not cover the frog');
          await shot(2 + '-' + road + i);
          if (road === 'read' && i === 3) { await page.locator('.tour-open').click(); await page.locator('.app-win', { hasText: 'Pond Guide' }).first().waitFor(); await seen('.tour-chip', 'the frog waits'); await shot('3-open'); await page.locator('.tour-chip').click(); }
          else await page.locator('.tour-go').click();
        }
        await page.locator('.tour-egg').waitFor(); await page.waitForTimeout(400); await seen('.tour-take', 'egg'); await seen('.tour-dc', 'discord'); await seen('.tour-egg .tour-skip', 'later'); if (!k) await shot('4-egg');
        if (road === 'play') { await page.locator('.tour-take').click(); await page.locator('.app-win', { hasText: 'Log On' }).first().waitFor(); assert.equal(await page.evaluate(() => localStorage.getItem('pondos-egg')), '1'); }
        else await page.locator('.tour-egg .tour-skip').click();
        assert.equal(await page.locator('.tour').count(), 0);
      }
      // never again by itself; Escape closes; a link to one thing is not interrupted
      await page.goto(base + '/meme/?n=9', { waitUntil: 'load' }); await page.waitForTimeout(900); assert.equal(await page.locator('.tour').count(), 0);
      await page.goto(base + '/meme/?tour=1&n=10', { waitUntil: 'load' }); await page.locator('.tour-hello').waitFor(); await page.keyboard.press('Escape'); assert.equal(await page.locator('.tour').count(), 0);
      const two = await browser.newContext({ viewport: { width: w, height: h } }); await two.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      const link = await two.newPage(); await link.goto(base + '/meme/#guide', { waitUntil: 'load' }); await link.waitForTimeout(4200); assert.equal(await link.locator('.tour').count(), 0, 'a shared link opens what it points at'); await two.close();
      assert.deepEqual(errors, [], name); await ctx.close();
    }
    console.log('tour-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
