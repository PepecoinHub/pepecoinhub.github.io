// The Wallpapers folder, the Pond Guide and Find's card in a real browser (owner, 22 Dec 2026).
// Same local setup as meme-on-demand-browser.cjs: only this repo's files, every outside address is refused.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const docs = path.resolve(__dirname, '../docs'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => { let f = path.join(docs, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); s.end(e ? '' : d); }); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
  try {
    for (const phone of [false, true]) {
      const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 780 } : { width: 1440, height: 860 }, hasTouch: phone, isMobile: phone }), errors = [];
      await ctx.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      await ctx.addInitScript(() => { localStorage.setItem('pondos-pepmas26', '1'); if (!localStorage.getItem('pondos-welcome')) localStorage.setItem('pondos-welcome', 'seen'); });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      const load = async p => { await page.goto(base + '/meme/' + p, { waitUntil: 'load' }); await page.locator('.desk a[href="#guide"]').waitFor({ state: 'attached' }); };
      const icon = async h => { const a = page.locator('a[href="' + h + '"][data-id]').first(); if (phone) await a.tap(); else await a.dblclick(); };
      const wall = () => page.evaluate(() => getComputedStyle(document.body, '::after').backgroundImage), shut = () => page.evaluate(() => document.querySelectorAll('.app-win .w-x').forEach(x => x.click()));
      await load('?season=none');
      assert.match(await wall(), /wall-(day|night)/, 'nothing picked: the living sky');

      // pick one: up at once, and still there after a visit to another page and back
      await icon('#walls'); await page.locator('[data-w="aurora"]').click();
      assert.match(await wall(), /wall-aurora\.webp/); assert.equal(await page.locator('.sky').isHidden(), true);
      assert.equal(await page.locator('[data-w="aurora"]').getAttribute('aria-checked'), 'true');
      await page.goto(base + '/meme/price.html', { waitUntil: 'load' }); assert.match(await wall(), /wall-aurora\.webp/, 'the other PondOS pages have it too');
      await load('?season=pepmas'); assert.match(await wall(), /wall-aurora\.webp/, 'the season does not take it away');

      await icon('#walls'); await page.locator('[data-w="day"]').click(); assert.match(await wall(), /wall-day\.webp/, 'Summer Pepe has no Santa hat in Pepmas'); assert.equal(await page.locator('.sky').isHidden(), true); await shut();

      // a picture of their own: made smaller, kept here, never sent
      await icon('#walls'); const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 3000; c.height = 2000; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 3000, 2000); x.fillStyle = '#e33'; x.fillRect(0, 0, 900, 900); return c.toDataURL('image/png').split(',')[1]; });
      const sent = []; page.on('request', r => { if (r.method() !== 'GET') sent.push(r.url()); });
      await page.locator('.walls-file').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
      await page.locator('[data-w="own"][aria-checked="true"]').waitFor(); assert.match(await wall(), /^url\("data:image\/(webp|jpeg)/); assert.deepEqual(sent.filter(u => !u.includes('/rpc/')), []);
      assert.equal(await page.evaluate(() => document.documentElement.classList.contains('sky-day')), true, 'a bright picture reads as day');
      await page.locator('.walls-file').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') });
      await page.locator('.walls-msg', { hasText: 'did not open as a picture' }).waitFor();
      await load('?season=none'); assert.match(await wall(), /^url\("data:image/, 'also after coming back');
      await icon('#walls'); await page.locator('.walls-del').click(); assert.match(await wall(), /wall-(day|night)/); assert.equal(await page.evaluate(() => localStorage.getItem('pondos-wall-own')), null);
      await page.locator('[data-w="day"]').click(); assert.equal(await page.locator('.sky').isVisible(), true); await page.locator('[data-w=""]').click(); await shut();

      // a right click on the wallpaper opens the folder as well
      if (!phone) { await page.evaluate(() => document.body.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 300 }))); await page.locator('.ctx button', { hasText: 'Wallpaper…' }).click(); await page.locator('.walls-list').waitFor(); await shut(); }

      // the guide: contents, a page, its links, A-Z, search in Polish too
      await icon('#guide'); await page.locator('.pgd-toc [data-e="golf"]').click(); assert.match(await page.locator('.pgd-art').innerText(), /3 new holes every day/);
      await page.locator('.pgd-art .pgd-link[data-e="lan"]').first().click(); assert.equal(await page.locator('.pgd-h h3').innerText(), 'LAN Party');
      await page.locator('[data-by="az"]').click(); assert.ok(await page.locator('.pgd-toc h4').count() > 12);
      await page.locator('.pgd-q').fill('tajemnice'); assert.equal(await page.locator('.pgd-toc button').first().innerText(), 'Secrets');
      await page.locator('.pgd-q').fill('zzzz'); assert.match(await page.locator('.pgd-toc').innerText(), /Nothing about that yet/);
      const wide = await page.evaluate(() => document.querySelector('.pgd').scrollWidth - document.querySelector('.pgd').clientWidth); assert.ok(wide <= 0, 'nothing sticks out sideways'); await shut();

      // Find: the picture and the one good line, then "Read more" goes to that page of the guide
      await icon('#find'); await page.locator('.find-in').fill('pond golf'); await page.locator('.find-card:not([hidden])').waitFor();
      assert.match(await page.locator('.find-card').innerText(), /POND GOLF[\s\S]*3 new holes every day/); assert.ok(await page.locator('.find-card img').evaluate(i => i.complete && i.naturalWidth > 0));
      for (const [q, want] of [['whales', 'Whale watch'], ['secrets', 'Secrets'], ['tapeta', 'Wallpapers'], ['szachy', 'Chess'], ['wallet', 'Wallets']]) { await page.locator('.find-in').fill(q); assert.equal(await page.locator('.find-card b').innerText(), want, q); }
      await page.locator('.find-in').fill('curling'); await page.locator('.find-card [data-more]').click(); await page.locator('.pgd-h h3', { hasText: 'POND CURLING' }).waitFor();
      assert.deepEqual(errors, []); await ctx.close();
    }
    console.log('pond-guide-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
