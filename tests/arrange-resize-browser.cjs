// The order of the desktop icons and windows that stretch (a fren asked, 29 Dec 2026): a mouse, a finger, a keyboard. Nothing is saved
// before Done, Original really is the original, a window opens the size it was left. Outside addresses are refused.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const docs = path.resolve(__dirname, '../docs'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((q, s) => { let f = path.join(docs, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); s.end(e ? '' : d); }); });
const SHOTS = process.env.SHOTS;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
  try {
    // laptops: no icon stands on another one, normal and big icons (the seventh community icon did, 29 Dec 2026)
    for (const big of ['0', '1']) for (const [W, H] of [[1110, 700], [1280, 720], [1366, 650], [1366, 768], [1536, 700]]) {
      const p = await browser.newPage({ viewport: { width: W, height: H } }); await p.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      await p.addInitScript(b => { localStorage.setItem('pondos-welcome', 'seen'); localStorage.setItem('pondos-big', b); }, big);
      await p.goto(base + '/meme/?season=none'); await p.locator('.desk a[href="#guide"]').waitFor({ state: 'attached' }); await p.waitForTimeout(500);
      const hit = await p.evaluate(() => { document.querySelectorAll('.boot, .tour, .balloon').forEach(x => x.remove()); document.documentElement.classList.add('desk-view'); const r = [...document.querySelectorAll('.icons li:not([hidden]) a')].map(a => [a.getAttribute('href'), a.getBoundingClientRect()]).filter(x => x[1].width); return r.flatMap(([n, b], i) => r.slice(i + 1).filter(([, c]) => b.left < c.right - 4 && c.left < b.right - 4 && b.top < c.bottom - 14 && c.top < b.bottom - 14).map(x => n + ' on ' + x[0])); });
      assert.deepEqual(hit, [], W + 'x' + H + (big === '1' ? ', big icons' : '')); await p.close();
    }
    // a computer: an icon goes anywhere on the wallpaper, lands in the squares, never on another one, and stays there (owner, 2 Jan 2027)
    for (const big of ['0', '1']) {
      const p = await browser.newPage({ viewport: { width: 1440, height: 860 } }); await p.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      await p.addInitScript(b => { localStorage.setItem('pondos-welcome', 'seen'); localStorage.setItem('pondos-big', b); }, big);
      const go = async () => { await p.goto(base + '/meme/?season=none&n=' + Math.random()); await p.locator('.desk a[href="#guide"]').waitFor({ state: 'attached' }); await p.waitForTimeout(500); await p.evaluate(() => { document.querySelectorAll('.boot, .tour, .balloon').forEach(x => x.remove()); document.querySelector('.show-desk').click(); }); await p.waitForTimeout(200); };
      const at = h => p.locator('.icons a[href="' + h + '"]').evaluate(a => { const r = a.getBoundingClientRect(), l = a.closest('li'), o = document.querySelector('.g-top .icons').getBoundingClientRect(), w = l.offsetWidth + 2, t = document.querySelector('.g-top .icons li').offsetHeight + 2; return { x: r.left, y: r.top, off: [(r.left - o.left) / w, (r.top - o.top) / t].map(v => Math.abs(v - Math.round(v))) }; });
      const drag = async (h, x, y) => { const b = await p.locator('.icons a[href="' + h + '"]').boundingBox(); await p.mouse.move(b.x + 30, b.y + 20); await p.mouse.down(); await p.mouse.move(x - 40, y - 20, { steps: 4 }); await p.mouse.move(x, y, { steps: 4 }); await p.mouse.up(); };
      await go(); await drag('#golf', 733, 287); const a = await at('#golf'); assert.ok(Math.abs(a.x - 703) < 70 && Math.abs(a.y - 267) < 50, 'golf stands where it was let go ' + JSON.stringify(a)); assert.ok(a.off.every(v => v < .03), 'golf is in line ' + JSON.stringify(a));
      await drag('#king', a.x + 44, a.y + 30); const k = await at('#king'); assert.ok(k.off.every(v => v < .03)); assert.ok(Math.abs(k.x - a.x) > 60 || Math.abs(k.y - a.y) > 50, 'two icons never share a square'); assert.ok(Math.abs(k.x - a.x) < 130 && Math.abs(k.y - a.y) < 100, 'the next free square');
      await go(); const again = await at('#golf'); assert.ok(Math.abs(again.x - a.x) < 2 && Math.abs(again.y - a.y) < 2, 'still there after a reload');
      await p.setViewportSize({ width: 1300, height: 760 }); await p.waitForTimeout(500); assert.ok((await at('#golf')).off.every(v => v < .03), 'in line in a smaller window too');
      if (process.env.GRID_SHOT && big === '0') { await p.setViewportSize({ width: 1440, height: 860 }); await p.waitForTimeout(400); for (const [h, x, y] of [['#reddit', 860, 290], ['#discord', 960, 290], ['#curling', 760, 380], ['#games', 860, 380]]) await drag(h, x, y); await p.waitForTimeout(300); await p.screenshot({ path: process.env.GRID_SHOT }); }
      await p.close();
    }
    for (const [name, W, H] of [['pc', 1440, 860], ['tel', 390, 780], ['big', 632, 1290]]) {
      const phone = name !== 'pc', ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: phone, isMobile: phone }), errors = [];
      await ctx.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      await ctx.addInitScript(() => { localStorage.setItem('pondos-pepmas26', '1'); localStorage.setItem('pondos-welcome', 'seen'); localStorage.setItem('pondos-tour', '1'); localStorage.setItem('pondos-guide-open', '1'); });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); const cdp = await ctx.newCDPSession(page);
      const load = async () => { await page.goto(base + '/meme/?season=none', { waitUntil: 'load' }); await page.locator('.desk a[href="#guide"]').waitFor({ state: 'attached' }); await page.waitForTimeout(500); await page.evaluate(() => document.querySelectorAll('.boot, .tour, .balloon').forEach(x => x.remove())); };
      const desk = async on => { if (phone) return; if (await page.evaluate(() => document.documentElement.classList.contains('desk-view')) !== on) await page.locator('.show-desk').click(); };
      const shot = async n => { if (SHOTS) { await page.waitForTimeout(350); await page.screenshot({ path: path.join(SHOTS, name + '-' + n + '.png') }); } };
      const icon = k => page.locator('.icons:not(.desk-ghost) a[href="' + k + '"][data-id], .icons:not(.desk-ghost) a[data-key="' + k + '"]').first();
      const row = async c => (await page.locator(c + ' > li:not([hidden]) a').evaluateAll(l => l.map(a => a.getAttribute('data-key') || a.getAttribute('href'))));
      const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('pondos-mydesk') || 'null'));
      const mid = async l => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
      const down = (x, y) => phone ? cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }) : page.mouse.move(x, y).then(() => page.mouse.down());
      const move = (x, y) => phone ? cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }) : page.mouse.move(x, y);
      const up = () => phone ? cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) : page.mouse.up();
      const drag = async (a, b, n) => { const [x, y] = await mid(a), [u, v] = await mid(b); await down(x, y); for (let i = 1; i <= 8; i++) { await move(x + (u - x) * i / 8, y + (v - y) * i / 8); await page.waitForTimeout(16); } if (n) await shot(n); await up(); await page.waitForTimeout(60); };
      await load(); await desk(true);
      const top = '.desk .g-top .icons', low = '.desk .g-low .icons', first = await row(top), under = await row(low);

      // the menu of an icon → Change the order; go back changes nothing
      const arrange = async () => {
        await icon('#king').evaluate(n => n.scrollIntoView({ block: 'center' }));   // with a row of favourites and wide letters it can start below the edge of a small phone
        let [x, y] = await mid(icon('#king')); for (let i = 0; i < 20; i++) { await page.waitForTimeout(150); const n = await mid(icon('#king')); if (n[0] === x && n[1] === y && i > 1) break; [x, y] = n; }   // the news above the icons may still be loading and push them down
        const go = page.locator('.ctx button', { hasText: 'Change the order' });   // a finger holds on until the menu is there: a busy machine is late with it
        if (phone) { await down(x, y); await go.waitFor({ timeout: 8000 }).catch(async e => { throw new Error(name + ' ' + x + ',' + y + ': no menu over ' + await page.evaluate(([a, b]) => { const n = document.elementFromPoint(a, b); return n ? n.outerHTML.slice(0, 200) : 'nothing'; }, [x, y])); }); await page.waitForTimeout(120); await up(); await page.waitForTimeout(80); } else await page.mouse.click(x, y, { button: 'right' });
        await go.click(); await page.locator('.desk-order').waitFor(); await page.waitForTimeout(80);
      };
      await arrange(); await drag(icon('#king'), icon('#guide'), '1-order'); assert.equal((await row(top))[0], '#king'); assert.deepEqual((await row(top)).slice(1), first.filter(k => k !== '#king'), 'the others made room');
      assert.equal(await saved(), null, 'nothing is saved yet'); assert.equal(await page.locator('.desk-ghost, .is-gap').count(), 0); await page.locator('.desk-no').click(); assert.deepEqual(await row(top), first, 'Go back'); assert.equal(await page.locator('.desk-pane').count(), 0);
      // backwards, forwards, into another row; Done; still there after a reload
      await arrange(); await drag(icon('#king'), icon('#guide')); await drag(icon('#guide'), icon('#golf')); await drag(icon('#curling'), icon('#nerds')); await shot('2-moved');
      const now = await row(top), low2 = await row(low); assert.ok(now.indexOf('#guide') > now.indexOf('#lan') && !now.includes('#curling') && low2.includes('#curling'), now + ' / ' + low2); assert.equal(now.length + low2.length, first.length + under.length, 'nobody got lost');
      await page.locator('.desk-yes').click(); await load(); await desk(true); assert.deepEqual([await row(top), await row(low)], [now, low2], 'kept'); await shot('3-kept');
      // off and on again: the same place. A new shortcut comes last
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pondos-mydesk')); s.off.push('#golf'); s.add.push('#paint'); localStorage.setItem('pondos-mydesk', JSON.stringify(s)); }); await load(); await desk(true);
      assert.equal(await icon('#golf').isVisible(), false); assert.equal((await row(top)).pop(), '#paint'); await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pondos-mydesk')); s.off = []; s.add = []; localStorage.setItem('pondos-mydesk', JSON.stringify(s)); }); await load(); await desk(true); assert.deepEqual(await row(top), now);
      // the keyboard, Escape, Original
      await arrange(); await icon('#lan').focus(); const at = (await row(top)).indexOf('#lan'); await page.keyboard.press('ArrowRight'); assert.equal((await row(top)).indexOf('#lan'), at + 1); await page.keyboard.press('Escape'); assert.deepEqual(await row(top), now, 'Escape goes back');
      await arrange(); await page.locator('.desk-old').click(); assert.deepEqual([await row(top), await row(low)], [first, under], 'Original'); await page.locator('.desk-yes').click(); assert.equal(await saved(), null, 'as the pond made it: nothing to keep');
      // favourites: one row, eight places
      await page.evaluate(() => localStorage.setItem('pondos-mydesk', JSON.stringify({ off: [], add: [], bin: [], ord: [], fav: ['#kraken', '#reddit'] }))); await load(); await desk(true); await arrange(); await drag(icon('#reddit'), icon('#kraken')); await drag(icon('#golf'), icon('#kraken')); await page.locator('.desk-yes').click();
      { const s = await saved(); assert.equal(s.fav.length, 3); assert.ok(s.fav.indexOf('#reddit') < s.fav.indexOf('#kraken') && s.fav.includes('#golf'), s.fav.join()); } await page.evaluate(() => localStorage.removeItem('pondos-mydesk')); await load(); await desk(true);

      if (!phone) {
        // without any menu: drop an icon on another one; next to them it still stands where it is dropped
        const li = icon('#gazette'), t = await icon('#lan').boundingBox(), [x, y] = await mid(li); await down(x, y); await move(x + 20, y + 5); await move(t.x + 12, t.y + 30); assert.equal(await page.locator('.ins-l').count(), 1); await shot('4-line'); await up();
        const r = await row(top); assert.equal(r.indexOf('#gazette') + 1, r.indexOf('#lan')); assert.equal(await page.locator('.ins-l, .ins-r').count(), 0); assert.equal(await page.locator('.app-win').count(), 0); await load(); await desk(true); assert.deepEqual(await row(top), r);
        await drag(icon('#kraken'), icon('#gazette')); assert.equal((await row(top)).includes('#kraken'), true, 'from the bottom row to the left'); await page.evaluate(() => localStorage.clear()); await load();

        // windows: every edge, the size is remembered, a double-click brings the normal one back
        await desk(true); await icon('#guide').dblclick(); const win = page.locator('.app-win').first(); await win.waitFor(); await page.waitForTimeout(700);
        const box = () => win.boundingBox(), pull = async (x, y, dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y + dy / 2); await page.mouse.move(x + dx, y + dy); await page.mouse.up(); await page.waitForTimeout(80); }, near = (a, b, m) => assert.ok(Math.abs(a - b) <= 3, m + ': ' + a + ' / ' + b);
        const a = await box(); await pull(a.x + 1, a.y + 200, 60, 0); let b = await box(); near(b.x, a.x + 60, 'left edge'); near(b.width, a.width - 60, 'narrower'); near(b.height, a.height, 'as tall as before');
        await pull(b.x + b.width - 2, b.y + b.height - 2, 90, -120); let c = await box(); near(c.width, b.width + 90, 'corner'); near(c.height, b.height - 120, 'corner'); near(c.y, b.y, 'the top stays'); await shot('5-window');
        await pull(c.x + 200, c.y + 1, 0, 40); const d = await box(); near(d.height, c.height - 40, 'top edge'); near(d.y + d.height, c.y + c.height, 'the bottom stays'); assert.equal(await win.isVisible(), true, 'letting go did not minimize it');
        await pull(d.x + 200, d.y + 14, 50, 20); near((await box()).width, d.width, 'the title bar still moves it'); near((await box()).x, d.x + 50, 'moved');
        await win.locator('.w-x').click(); await icon('#guide').dblclick(); await page.waitForTimeout(700); const e = await box(); near(e.width, d.width, 'remembered'); near(e.height, d.height, 'remembered');
        await pull(e.x + e.width - 2, e.y + 150, 4000, 0); assert.ok((await box()).x + (await box()).width <= W, 'never off the screen'); const f = await box(); await page.mouse.dblclick(f.x + f.width - 2, f.y + 150); await page.waitForTimeout(80); near((await box()).width, a.width, 'normal again'); assert.equal(await page.evaluate(() => localStorage.getItem('pondos-winsize')), null); await win.locator('.w-x').click();
        // Pond HQ
        await desk(false); const hq = page.locator('.win-host').first(), q = async () => hq.boundingBox(), h = await q(); await pull(h.x + h.width - 2, h.y + 300, -260, 0); near((await q()).width, h.width - 260, 'Pond HQ'); await shot('6-hq');
        await pull(h.x + h.width - 262, h.y + 300, -400, 0); assert.ok((await q()).width >= 640); assert.equal(await page.locator('.hq-slim').count(), 1); await shot('7-hq-slim'); const wide = await page.evaluate(() => [...document.querySelectorAll('.hq .hq-box')].filter(n => n.scrollWidth > n.clientWidth + 2).length); assert.equal(wide, 0, 'nothing sticks out');
        const g = (await q()).width; await load(); await desk(false); near((await q()).width, g, 'Pond HQ remembers'); const k = await q(); await page.mouse.dblclick(k.x + k.width - 2, k.y + 300); await page.waitForTimeout(80); near((await q()).width, h.width, 'and back');
      }
      assert.deepEqual(errors, [], name); await ctx.close();
    }
    console.log('arrange-resize-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
