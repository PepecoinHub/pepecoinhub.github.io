// Welcome to the Pond, the PepeGochi's tour (owner, 28 Dec 2026), in the whole PondOS on a computer and two phones. Outside addresses are refused.
//   TOUR_SHOTS=/some/dir saves screenshots
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const docs = path.resolve(__dirname, '../docs'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.gif': 'image/gif', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => { let f = path.join(docs, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); s.end(e ? '' : d); }); });
// the third stop is the game contest while it runs, by itself (part-tour.js)
const THIRD = Date.now() >= Date.UTC(2027, 0, 1) && Date.now() < Date.UTC(2027, 0, 31) ? 'PEPSTATION' : 'Pepe Guesser';
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
  try {
    for (const [name, w, h, phone] of [['pc', 1366, 768, false], ['phone', 390, 780, true], ['small', 320, 568, true], ['big', 632, 1290, true]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1 }), errors = [];
      await ctx.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      const shot = async n => { if (process.env.TOUR_SHOTS) { await page.waitForTimeout(550); await page.screenshot({ path: path.join(process.env.TOUR_SHOTS, 'tour-' + name + '-' + n + '.png') }); } };
      const seen = async (sel, what) => { const b = await page.locator(sel).first().boundingBox(); assert.ok(b && b.x >= -1 && b.y >= -1 && b.x + b.width <= w + 1 && b.y + b.height <= h + 1, name + ' ' + what + ': on the screen ' + JSON.stringify(b)); return b; };
      const apart = (a, b) => a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1;
      // the very first visit: the frog says hello at once, everything on one screen
      await page.goto(base + '/meme/', { waitUntil: 'load' }); await page.locator('.tour-hello').waitFor({ timeout: 15000 }); await page.waitForTimeout(450); assert.equal(await page.locator('.boot').count(), 0, 'nothing to wait for');
      await seen('.tour-start', 'start'); await seen('.tour-frog', 'frog'); await seen('.tour-hello .tour-skip', 'way out'); await seen('.tour-hello .tour-x', 'close'); await shot('1-hello');
      if (h > w) assert.match(await page.locator('.tour-hello .tour-sc').evaluate(n => getComputedStyle(n).backgroundImage), /frens-phone/, name + ': the tall picture on a tall screen');
      for (const last of ['egg', 'later']) {
        if (last === 'later') await page.goto(base + '/meme/?tour=1&n=2', { waitUntil: 'load' });
        await page.locator('.tour-start').click();
        for (const [i, label] of ['LAN Party', 'The Pond Gazette', THIRD, 'Personalize', 'Pond Guide'].entries()) {
          await page.locator('.tour-no', { hasText: i + 1 + ' of 5' }).waitFor(); await page.waitForTimeout(520); assert.equal(await page.locator('.tour-name b').innerText(), label);
          const spot = await seen('.tour-spot', label + ' icon'), card = await seen('.tour-card', label + ' card'), frog = await seen('.tour-point', label + ' frog');
          assert.ok(apart(spot, card), name + ' ' + label + ': the card does not cover the icon'); assert.ok(apart(spot, frog), 'nor does the frog'); assert.ok(apart(card, frog), name + ' ' + label + ': the card does not cover the frog');
          if (last === 'egg') await shot('2-stop' + (i + 1));
          if (i === 4 && last === 'later') { await page.locator('.tour-open').click(); await page.locator('.app-win', { hasText: 'Pond Guide' }).first().waitFor(); await seen('.tour-chip', 'the frog waits'); await shot('3-open'); await page.locator('.tour-chip').click(); }
          else await page.locator('.tour-go').click();
        }
        await page.locator('.tour-egg').waitFor(); await page.waitForTimeout(400); await seen('.tour-dc', 'discord'); await seen('.tour-take', 'egg'); await seen('.tour-egg .tour-skip', 'later');
        if (last === 'later') { await page.locator('.tour-egg .tour-skip').click(); assert.equal(await page.locator('.tour').count(), 0); continue; }
        await shot('4-egg'); await page.evaluate(() => { window.open = u => { window.opened = u; }; }); await page.locator('.tour-dc').click();
        assert.equal(await page.evaluate(() => window.opened), 'https://discord.gg/pepecoin'); await seen('.tour-take.tour-go', 'the egg waits'); await shot('5-back');
        await page.locator('.tour-take').click(); await page.locator('.app-win', { hasText: 'Log On' }).first().waitFor(); assert.equal(await page.evaluate(() => localStorage.getItem('pondos-egg')), '1'); assert.equal(await page.locator('.tour').count(), 0);
      }
      // January (the console is on, PR PEPSTATION): the contest takes the third stop, and leaves it by itself
      for (const [n, day, want, what] of [[20, '2027-01-05', 'PEPSTATION', /26 January[\s\S]*300,000 PEP/], [21, '2027-01-28', 'PEPSTATION', /winners come out on 30 January/], [22, '2027-02-03', 'Pepe Guesser', /world map/]]) {
        const jan = await ctx.newPage(); await jan.clock.setFixedTime(new Date(day + 'T12:00:00Z')); await jan.goto(base + '/meme/?tour=1&beta=arcade&season=none&n=' + n, { waitUntil: 'load' }); await jan.locator('.tour-start').click();
        for (let i = 0; i < 2; i++) await jan.locator('.tour-go').click();
        await jan.waitForTimeout(500); assert.equal(await jan.locator('.tour-name b').innerText(), want, day); assert.match(await jan.locator('.tour-what').innerText(), what);
        const box = async s => jan.locator(s).boundingBox(), spot = await box('.tour-spot'), card = await box('.tour-card'), frog = await box('.tour-point');
        assert.ok(apart(spot, card) && apart(spot, frog) && apart(card, frog) && card.y >= 0 && card.y + card.height <= h, name + ' ' + day + ': nothing covers anything');
        if (n === 20 && process.env.TOUR_SHOTS) await jan.screenshot({ path: path.join(process.env.TOUR_SHOTS, 'tour-' + name + '-6-contest.png') }); await jan.close();
      }
      // never again by itself; Escape closes; a link to one thing is not interrupted
      await page.goto(base + '/meme/?n=9', { waitUntil: 'load' }); await page.waitForTimeout(900); assert.equal(await page.locator('.tour').count(), 0);
      await page.goto(base + '/meme/?tour=1&n=10', { waitUntil: 'load' }); await page.locator('.tour-hello').waitFor(); await page.keyboard.press('Escape'); assert.equal(await page.locator('.tour').count(), 0);
      const two = await browser.newContext({ viewport: { width: w, height: h } }); await two.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      const link = await two.newPage(); await link.goto(base + '/meme/#guide', { waitUntil: 'load' }); await link.waitForTimeout(4200); assert.equal(await link.locator('.tour').count(), 0, 'a shared link opens what it points at'); await link.close();
      for (const q of ['?pepboy=all', '?fren=00000000-0000-4000-8000-000000000001']) { const l = await two.newPage(); await l.goto(base + '/meme/' + q, { waitUntil: 'load' }); await l.waitForTimeout(1500); assert.equal(await l.locator('.tour').count(), 0, q); await l.close(); }
      // that visit did not use the welcome up: the next plain one has it
      const next = await two.newPage(); await next.goto(base + '/meme/', { waitUntil: 'load' }); await next.locator('.tour-hello').waitFor({ timeout: 15000 }); await two.close();
      assert.deepEqual(errors, [], name); await ctx.close();
    }
    console.log('tour-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
