// Turning the phone sideways and back (owner, 2026-12-25): the PEP Boy window kept the pixel width and place it had in
// landscape, so in portrait it was wider than the screen and both sides were cut off. Local Chromium.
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
    for (const [w, h] of [[411, 870], [360, 640], [390, 760]]) {
      const tall = { width: w, height: h }, wide = { width: h, height: w }, errors = [];
      for (const first of ['tall', 'wide']) {
        const page = await browser.newPage({ viewport: first === 'tall' ? tall : wide, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
        await page.clock.setFixedTime(new Date('2026-12-25T10:30:00Z'));
        await page.goto(base + '/meme/?pepboy=all');
        const icon = page.locator('[data-id="PEP Boy"]'); await icon.waitFor({ state: 'attached' });
        await icon.evaluate(a => { for (const t of ['click', 'dblclick']) a.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true })); });
        await page.locator('iframe[src^="/pepboy/"]').waitFor({ state: 'attached' }); await page.waitForTimeout(900);
        const box = () => page.evaluate(() => {
          const host = document.querySelector('.pst-win'), f = host.querySelector('iframe'), r = host.getBoundingClientRect(), x = host.querySelector('.w-x').getBoundingClientRect();
          const o = f.getBoundingClientRect(), k = o.width / f.offsetWidth, m = f.contentDocument.querySelector('main').getBoundingClientRect();
          const bar = document.querySelector('.pondos header.top').getBoundingClientRect().top;
          return { vw: innerWidth, vh: innerHeight, bar, left: r.left, right: r.right, top: r.top, bottom: r.bottom, close: x.right, cl: o.left + m.left * k, cr: o.left + m.right * k, cb: o.top + m.bottom * k, cw: m.width * k, wide: f.contentDocument.documentElement.scrollWidth - f.clientWidth };
        });
        const inside = (b, when) => {
          const s = when + ' ' + JSON.stringify(b);
          assert.ok(b.left >= -.5 && b.right <= b.vw + .5, 'window off the screen: ' + s); assert.ok(b.close <= b.vw && b.cl >= 0 && b.cr <= b.vw, 'console cut off: ' + s);
          assert.ok(b.cb <= b.bottom + .5 && b.bottom <= b.bar + 1, 'console cut at the bottom or under the taskbar: ' + s); assert.ok(b.wide <= 0, 'wider than its frame: ' + s);
        };
        const turn = async to => { await page.setViewportSize(to); await page.waitForTimeout(500); return box(); };
        const name = first + '-' + w;
        const shot = async n => { if (!process.env.SHOTS) return; await page.locator('.pst-win').dispatchEvent('pointerdown'); await page.screenshot({ path: process.env.SHOTS + '/rot-' + name + '-' + n + '.png' }); };
        if (process.env.SHOTS) await page.waitForTimeout(4000);
        const b0 = await box(); if (process.env.LOOK) console.log(name, 'open', b0); else inside(b0, name + ' open'); await shot(0);
        let fresh = first === 'tall' ? b0 : null;
        for (let i = 1; i <= 3; i++) {
          const to = (first === 'tall') === (i % 2 === 1) ? wide : tall, b = await turn(to); await shot(i);
          if (process.env.LOOK) { console.log(name, i, b); continue; }
          inside(b, name + ' turn ' + i);
          if (to === tall) { if (fresh) assert.ok(Math.abs(b.cw - fresh.cw) <= 1 && Math.abs(b.left - fresh.left) <= 1, 'back in portrait it looks as before: ' + JSON.stringify([fresh, b])); fresh = fresh || b; }
        }
        await page.setViewportSize(wide); await page.waitForTimeout(500); await page.locator('.pst-win').dispatchEvent('pointerdown');
        const f = page.frames().find(f => f.url().includes('/pepboy/')); await f.evaluate('window.hits=0;document.getElementById("A").addEventListener("pointerdown",()=>hits++)');
        const at = await page.evaluate(() => { const f = document.querySelector('.pst-win iframe'), o = f.getBoundingClientRect(), k = o.width / f.offsetWidth, a = f.contentDocument.getElementById('A').getBoundingClientRect(); return [o.left + (a.left + a.width / 2) * k, o.top + (a.top + a.height / 2) * k]; });
        await page.waitForTimeout(6000);   // the start-up screen is gone
        await page.locator('.pst-win').dispatchEvent('pointerdown'); await page.touchscreen.tap(...at); await page.waitForTimeout(100);
        assert.equal(await f.evaluate('hits'), 1, 'a tap on A lands in the shrunken console: ' + name);
        await page.locator('.pst-win .w-x').dispatchEvent('click'); await page.locator('[data-id="Find"]').evaluate(a => { for (const t of ['click', 'dblclick']) a.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true })); }); await page.locator('.app-win[aria-label*="ind"]').waitFor({ state: 'attached' });
        await page.setViewportSize(tall); await page.waitForTimeout(500);
        for (const r of await page.evaluate(() => [...document.querySelectorAll('.app-win')].filter(w => w.offsetWidth).map(w => { const r = w.getBoundingClientRect(); return [w.getAttribute('aria-label'), r.left, r.right, innerWidth]; }))) assert.ok(r[1] >= -.5 && r[2] <= r[3] + .5, 'opened sideways, off the screen in portrait: ' + r);
        await page.close();
      }
      assert.deepEqual(errors, []);
    }
    console.log('PASS: PEP Boy 98 fits the screen after turning the phone sideways and back.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
