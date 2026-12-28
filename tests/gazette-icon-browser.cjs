// The Pond Gazette on the PondOS desktop (owner, 2026-12-27): the icon stands after Pond Bulletin, says NEW while the newest
// issue is unread, opens that issue, and the light/dark button never writes over the tips bulb. Local Chromium, no outside calls.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    for (const [width, height, phone] of [[390, 844, true], [820, 1100, true], [1366, 768], [1280, 680], [1800, 900]]) {
      const tag = width + 'x' + height, errors = [], ctx = await browser.newContext({ viewport: { width, height }, hasTouch: !!phone, isMobile: !!phone, colorScheme: 'light' }), page = await ctx.newPage();
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
      await page.addInitScript(() => { if (!localStorage.getItem('pondos-now')) localStorage.setItem('pondos-now', '{"tour":1}'); });   // the welcome tour has its own test
      const open = async () => {
        await page.goto(base + '/meme/'); await page.waitForFunction(() => !document.documentElement.classList.contains('pond-boot'));
        await page.addStyleTag({ content: '.boot,.balloon,.pmx-win{display:none!important}' }); await page.waitForTimeout(800);
      };
      await open();
      const icon = page.locator('.desk a[href="#gazette"]'), badge = icon.locator('.gz-new');
      assert.equal(await icon.count(), 1, tag); assert.equal(await badge.isVisible(), true, tag + ' NEW before reading');
      const m = await page.evaluate(() => {
        const v = [...document.querySelectorAll('.desk .icons a')].filter(a => a.offsetParent).map(a => [a.dataset.id, a.getBoundingClientRect()]), hit = [];
        v.forEach(([n, a], i) => v.slice(i + 1).forEach(([k, b]) => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) hit.push(n + ' x ' + k); }));
        return { hit, ids: v.map(x => x[0]), bottom: Math.max(...v.map(x => x[1].bottom)), bar: document.querySelector('.pondos header.top').getBoundingClientRect().top, pic: document.querySelector('.desk a[href="#gazette"] img').naturalWidth };
      });
      assert.deepEqual(m.hit, [], tag + ' icons overlap'); assert.ok(m.pic > 0, tag + ' picture'); assert.equal(m.ids[m.ids.indexOf('Pond Bulletin') + 1], 'Pond Gazette', tag + ' place');
      if (width > 1100) assert.ok(m.bottom <= m.bar + 1, tag + ' icons under the taskbar: ' + m.bottom + ' > ' + m.bar);
      if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, tag + '.png') });
      const look = () => page.evaluate(() => [document.getElementById('themebtn').textContent.trim(), document.querySelector('.tray-tip').textContent.trim()]);
      const toggle = () => page.evaluate(() => document.getElementById('themebtn').click());
      assert.deepEqual(await look(), ['🌙 Dark mode', '💡'], tag); await toggle(); assert.deepEqual(await look(), ['☀️ Light mode', '💡'], tag + ' dark'); await toggle(); assert.deepEqual(await look(), ['🌙 Dark mode', '💡'], tag + ' light again');
      if (phone) await icon.tap(); else await icon.dblclick();
      await page.locator('.app-win .gazette').first().waitFor({ timeout: 8000 });
      assert.match(await page.locator('.gz-odo-t').textContent(), /latest/, tag + ' the newest issue'); assert.equal(await badge.isVisible(), false, tag + ' read');
      await open(); assert.equal(await badge.isVisible(), false, tag + ' still read after a reload');
      assert.deepEqual(errors, [], tag); await ctx.close();
    }
    console.log('PASS: the Gazette icon stands after the Bulletin, says NEW until read and opens the newest issue; the bulb survives light/dark.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
