// The first card on the PondOS home page (owner, 2026-12-23): Lily's 25 Days of Pepmas until the end of 25 December, then
// a gm GIF with the Great Book of Pond Awareness. Readable in the light and the dark look, in December and after it, on a
// phone, a small window and a wide screen; a click opens the book. Local Chromium, no outside calls.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
// contrast of an element's letters with the first solid colour behind it (the middle of a gradient counts as solid)
const contrast = (page, sel) => page.evaluate(sel => {
  const rgb = s => (s.match(/rgba?\([^)]+\)/) || [''])[0].match(/[\d.]+/g)?.map(Number), lum = c => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const e = document.querySelector(sel); let b = e, bg = null;
  while (b && !bg) { const s = getComputedStyle(b), g = rgb(s.backgroundImage), c = rgb(s.backgroundColor); bg = g || (c && (c[3] ?? 1) > .5 ? c : null); b = b.parentElement; }
  const a = lum(rgb(getComputedStyle(e).color)), z = lum(bg); return (Math.max(a, z) + .05) / (Math.min(a, z) + .05);
}, sel);
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    for (const day of ['2026-12-25T23:30:00Z', '2026-12-26T00:30:00Z', '2026-12-28T12:00:00Z', '2027-01-05T12:00:00Z']) for (const [width, height] of [[1366, 768], [1700, 900], [1040, 800], [390, 780]]) for (const theme of ['light', 'dark']) {
      if (width >= 1100 && day < '2026-12-26') continue;   // Pond HQ came after Lily's event (28 Dec 2026)
      const ctx = await browser.newContext({ viewport: { width, height }, timezoneId: 'UTC' }), page = await ctx.newPage(), errors = [], tag = day.slice(5, 10) + '-' + width + '-' + theme;
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(t => localStorage.setItem('phw-theme', t), theme);
      await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort());
      await page.clock.install({ time: new Date(day) });
      await page.goto(base + '/meme/'); await page.waitForFunction(() => !document.documentElement.classList.contains('pond-boot'));
      await page.addStyleTag({ content: '.boot,.balloon{display:none!important}' });
      // from 2 Jan 2027 a phone or a small window has POND HQ too: the book is an icon in Start here, without the card
      if (width < 1100 && day > '2027') {
        assert.equal(await page.locator('#gm-fig').isVisible(), false, tag); assert.equal(await page.locator('.pond-do').isVisible(), false, tag);
        const book = page.locator('.hq-start .hq-game', { hasText: 'Pond Guide' }); assert.equal(await book.isVisible(), true, tag);
        for (const s of ['.hq-start .hq-game b', '.hq-t', '.hq-line']) assert.ok(await contrast(page, s) >= 4.5, tag + s);
        await book.evaluate(b => b.click()); await page.locator('.app-win[aria-label="Pond Guide - the Great Book of Pond Awareness"]').waitFor({ timeout: 8000 });
        assert.deepEqual(errors, [], tag); await ctx.close(); continue;
      }
      const lily = day < '2026-12-26', card = lily ? '#pepmas' : '#gm-fig';
      assert.equal(await page.locator('#pepmas').count(), lily ? 1 : 0, tag); assert.equal(await page.locator('#gm-fig').isVisible(), !lily, tag); assert.equal(await page.locator(card).isVisible(), true, tag);
      for (const s of [' .pm-t', ' .pm-t b', ' .pm-go'].concat(lily ? [] : [' .cap'])) assert.ok(await contrast(page, card + s) >= 4.5, tag + s + ' ' + await contrast(page, card + s));
      if (process.env.SHOTS) { await page.addStyleTag({ content: '.app-win{display:none!important}' }); await page.waitForTimeout(400); await page.locator(card).scrollIntoViewIfNeeded(); await page.locator(card).screenshot({ path: process.env.SHOTS + '/card-' + tag + '.png' }); if (theme === 'light') await page.screenshot({ path: process.env.SHOTS + '/home-' + tag + '.png' }); await page.evaluate(() => document.querySelectorAll('style').forEach(x => { if (x.textContent.startsWith('.app-win{display:none')) x.remove(); })); }
      // one way into the book on the page itself: the door or the strip before, the card after
      const ways = await page.evaluate(() => [...document.querySelectorAll('main .hq-book, main .pd-book, main #gm-fig')].filter(e => e.offsetParent).length); assert.equal(ways, 1, tag + ' ways into the book: ' + ways);
      // the other doors keep their order with and without the book's own door
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.pond-do .pd-door:not(.pd-book)')].map(d => /King|throne/i.test(d.textContent) ? 'king' : (d.textContent.match(/Curling|Gazette|Bulletin|LAN Party|Spotted|LEADERS|Find/) || ['?'])[0])), ['king', 'Curling', 'Gazette', 'Bulletin', 'LAN Party', 'Spotted', 'LEADERS', 'Find'], tag);
      if (!lily) {
        const box = await page.locator('#gm-fig').boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= width + 1, tag + ' fits'); assert.ok(box.height < 560, tag + ' height ' + box.height);
        // top right corner, on the first screen (owner, 23 Dec 2026): never under the games again
        if (width < 760) assert.equal(await page.evaluate(() => document.getElementById('gm-fig').getBoundingClientRect().bottom <= document.querySelector('.pond-do').getBoundingClientRect().top), true, tag + ' over the doors on a phone');
        // since 28 Dec 2026 the panel "Today in the pond" stands above it: for somebody new it has its own way into the book, and folded it gives the place back
        if (width >= 1040) { await page.evaluate(() => scrollTo(0, 0)); if (width < 1101) await page.locator('.pnow-min').click(); const top = await page.locator('#gm-fig').boundingBox(); assert.ok(top.y < height * (width < 1101 ? .52 : .46) && top.x > width * .55, tag + ' place ' + JSON.stringify(top)); if (width >= 1366) assert.ok(top.y + top.height < height - 40, tag + ' whole card without scrolling ' + JSON.stringify(top)); }
        const gm = await page.locator('#gm-pic img').getAttribute('src'); assert.match(gm, /gm-0(41|73|15|19)\.webp$/);
        await page.locator('#gm-fig').dispatchEvent('click'); await page.locator('.app-win[aria-label="Pond Guide - the Great Book of Pond Awareness"]').waitFor({ timeout: 8000 });
        assert.doesNotMatch(page.url(), /#guide/);
      }
      assert.deepEqual(errors, [], tag); await ctx.close();
    }
    // every visit another one, all four sooner or later: drawn by chance, 14 visits alone missed one in 1.5% of the runs and stopped a deploy
    const ctx = await browser.newContext(), page = await ctx.newPage(), seen = new Set(); await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort()); await page.clock.install({ time: new Date('2027-01-05T12:00:00Z') });
    let last = ''; for (let i = 0; i < 14 || (seen.size < 4 && i < 80); i++) { await page.goto(base + '/meme/'); const g = await page.locator('#gm-pic img').getAttribute('src'); assert.notEqual(g, last); last = g; seen.add(g); } assert.equal(seen.size, 4);
    console.log('PASS: Lily until 25 December, then a gm GIF with the Great Book; readable, fits and opens the book on phone, small and wide screens, light and dark, in Pepmas, New Year and plain looks.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
