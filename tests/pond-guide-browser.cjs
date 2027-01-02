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
      await require('./lib/day.cjs').inPepmas(ctx);   // the Pepmas entries of the guide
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

      await load('?season=none'); await icon('#walls'); await page.locator('.walls').waitFor(); assert.equal(await page.locator('.walls input:not([type="checkbox"])').count(), 0, 'nothing to upload');
      await page.locator('[data-w="day"]').click(); assert.equal(await page.locator('.sky').isVisible(), true); await page.locator('[data-w=""]').click(); await shut();

      // a right click on the wallpaper opens the folder as well
      if (!phone) { await page.evaluate(() => document.body.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 300 }))); await page.locator('.ctx button', { hasText: 'Wallpaper…' }).click(); await page.locator('[data-p="wall"] .walls-list').waitFor(); await shut(); }

      // the first page: the cover, the welcome (it opens things straight from the text), what is on, six doors. Phones start on it too
      const toc = async () => { if (phone && await page.locator('.pgd-back').isVisible()) await page.locator('.pgd-back').click(); };
      await icon('#guide'); assert.match(await page.locator('.pgd-art').evaluate(a => a.textContent), /First time here\?You are in the right place\.[\s\S]*beating the Pond King at rock, paper, scissors[\s\S]*Where to, fren\?/);
      assert.equal(await page.locator('.pgd-cover').isVisible(), true);
      // Pepe's whole head is in the picture at every width: it is cropped from the top, never above
      assert.ok(await page.locator('.pgd-cover > img').evaluate(i => { const c = getComputedStyle(i); return c.objectFit !== 'cover' || c.objectPosition.split(' ')[1].startsWith('0'); }), 'the cover is cropped from the top'); assert.ok(await page.locator('.pgd-card').count() >= 7);
      await page.locator('.pgd-card[data-e="pepboy"]').click(); assert.match(await page.locator('.pgd-art').innerText(), /PEP Boy 98[\s\S]*9999/); await shut();
      await icon('#guide'); await page.locator('.pgd-art .pgd-link[data-go="#curling"]').click(); await page.locator('.app-win', { hasText: 'Curling' }).first().waitFor(); await shut();

      // the book has a place on the home screen, a link of its own (#guide=drop, used on /pepmas) and an ad with a button to it
      await load('?season=pepmas'); const spot = page.locator(phone ? '.hq-start .hq-game:nth-child(2), .pd-door.pd-book, #gm-fig:not([hidden])' : '.hq-book, .pd-door.pd-book, #gm-fig:not([hidden])').first(); if (phone || await spot.isVisible()) { await spot.evaluate(b => b.click()); await page.locator('.pgd-cover').waitFor(); }
      await load('?season=none&t=1#guide=drop'); await page.locator('.pgd-h h3', { hasText: 'Pepmas Drops' }).waitFor();
      await load('?season=none&t=2#ad=the_great_book.mpg'); await page.locator('.look-book [data-any="#guide"]').evaluate(b => b.click()); await page.locator('.pgd-cover').waitFor(); await shut();
      // the waving Pepe on the first page, "NEW?" on the icon until the guide was opened, and the bars in PEPMAS.EXE
      assert.equal(await page.locator('.guide-badge').count(), 0, 'NEW? goes away once the guide was opened');
      // the guide: contents, a page, its links, A-Z, search in Polish too
      await icon('#guide'); await toc(); const bad = await page.locator('.pgd-toc img').evaluateAll(l => Promise.all(l.map(i => fetch(i.src).then(r => r.ok ? '' : i.getAttribute('src')))).then(r => r.filter(Boolean))); assert.deepEqual(bad, [], 'every page has its picture');
      await page.locator('.pgd-toc [data-e="golf"]').click(); assert.match(await page.locator('.pgd-art').innerText(), /3 new holes every day/);
      await page.locator('.pgd-art .pgd-link[data-e="lan"]').first().click(); assert.equal(await page.locator('.pgd-h h3').innerText(), 'LAN Party');
      await page.locator('[data-by="az"]').click(); assert.ok(await page.locator('.pgd-toc h4').count() > 12);
      await page.locator('.pgd-q').fill('tajemnice'); assert.equal(await page.locator('.pgd-toc button').first().innerText(), 'Secrets');
      // a word: pages about it first, then every page that only mentions it in the text
      await page.locator('.pgd-q').fill('golden foot'); assert.match(await page.locator('.pgd-toc').innerText(), /ALSO MENTIONED IN\s+FROGAGEDDON/i);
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
