// My desktop (owner, 27 Dec 2026): icons to the Recycle Bin and back, shortcuts from the Start menu, favourites, ready-made
// desktops and the colours of the windows, with a mouse and on a phone. Same local setup as pond-guide-browser.cjs.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const docs = path.resolve(__dirname, '../docs'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((q, s) => { let f = path.join(docs, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); s.end(e ? '' : d); }); });
const SHOTS = process.env.SHOTS;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
  try {
    for (const phone of [false, true]) {
      const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 780 } : { width: 1440, height: 860 }, hasTouch: phone, isMobile: phone, colorScheme: 'light', deviceScaleFactor: SHOTS ? 2 : 1 }), errors = [];
      await ctx.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      await ctx.addInitScript(() => { localStorage.setItem('pondos-pepmas26', '1'); localStorage.setItem('pondos-welcome', 'seen'); localStorage.setItem('pondos-guide-open', '1'); });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      const load = async (p = '?season=none') => { await page.goto(base + '/meme/' + p, { waitUntil: 'load' }); await page.locator('.desk a[href="#guide"]').waitFor({ state: 'attached' }); await page.waitForTimeout(400); await page.evaluate(() => document.querySelectorAll('.boot').forEach(x => x.remove())); if (!phone && !await page.evaluate(() => document.documentElement.classList.contains('desk-view'))) await page.locator('.show-desk').click(); };
      const shot = async n => { if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOTS, (phone ? 'tel-' : 'pc-') + n + '.png') }); } };
      const icon = k => page.locator('.icons a[href="' + k + '"][data-id], .icons a[data-key="' + k + '"]').first();
      const open = async k => { await page.evaluate(() => { document.querySelectorAll('.balloon').forEach(b => b.remove()); scrollTo(0, 0); }); if (phone) await icon(k).tap(); else await icon(k).dblclick(); };
      const shut = () => page.evaluate(() => { document.querySelectorAll('.app-win .w-x').forEach(x => x.click()); document.querySelectorAll('.balloon, .ctx').forEach(b => b.remove()); });
      // the menu: a right click, or a finger that stays down
      const cdp = await ctx.newCDPSession(page);
      const menu = async loc => {
        await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
        if (!phone) return page.mouse.click(x, y, { button: 'right' });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await page.waitForTimeout(620);
        // Android's own long press comes now, on whatever is under the finger: the edge of our menu or a button in it
        assert.equal(await page.evaluate(([x, y]) => [document.elementFromPoint(x, y), document.querySelector('.ctx')].every(n => !n.dispatchEvent(new PointerEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerType: 'touch' }))), [x, y]), true);
        assert.equal(await page.locator('.ctx', { hasText: 'Arrange windows' }).count(), 0, 'the menu of the icon stays, not the one of the wallpaper');
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(80);
      };
      const pick = async t => { await page.locator('.ctx button', { hasText: t }).click(); };
      const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('pondos-mydesk') || 'null'));
      await load(); await shut();
      assert.equal(await saved(), null, 'nothing is saved until somebody changes something');

      // throw one away: gone, in the bin, still gone after a reload; the bin's own files and its secret stay
      await menu(icon('#golf')); assert.equal(await page.locator('.app-win').count(), 0, 'a long press does not open the icon'); await shot('1-menu');
      await pick('Move to Recycle Bin'); assert.equal(await icon('#golf').isVisible(), false);
      await load(); await shut(); assert.equal(await icon('#golf').isVisible(), false, 'it stays away');
      await open('#bin'); assert.match(await page.locator('.bin-thrown').innerText(), /Pond Golf\.lnk/); assert.equal(await page.locator('.bin-files li').count() >= 8, true);
      await page.locator('.bin-files li', { hasText: 'notes.txt' }).click(); if (!phone) await page.locator('.bin-files li', { hasText: 'notes.txt' }).dblclick();
      await page.locator('.notepad', { hasText: 'NOTES.TXT' }).first().waitFor(); await page.evaluate(() => [...document.querySelectorAll('.app-win')].filter(w => /notes\.txt - /.test(w.innerText)).forEach(w => w.querySelector('.w-x').click())); await shot('2-bin');
      await page.locator('.bin-thrown [data-k="#golf"]').click(); assert.equal(await page.locator('.bin-thrown').count(), 0); await shut(); assert.equal(await icon('#golf').isVisible(), true, 'Restore puts it back');
      assert.equal(await saved(), null, 'all as it was, nothing to save');
      // back in the same place in the row
      const order = () => page.locator('.g-top .icons a').evaluateAll(l => l.map(a => a.getAttribute('data-id')).join());
      assert.match(await order(), /Pond Curling,Pond Golf,Pond King/);

      // LAN Party, the guide, this window and the bin cannot be lost
      for (const k of ['#lan', '#guide', '#walls', '#bin']) { await menu(icon(k)); assert.equal(await page.locator('.ctx button', { hasText: 'Move to Recycle Bin' }).count(), 0); await page.evaluate(() => document.querySelector('.ctx').remove()); }

      // from the Start menu to the desktop (owner: Wallets)
      await page.locator('.start').click(); { const g = page.locator('.sm-item', { hasText: 'Buy, store, mine' }); if (phone) await g.click(); else await g.hover(); }
      const w = page.locator('.startmenu [data-sc="page:wallets"]'); await menu(w); await shot('3-start'); await pick('Send to desktop');
      assert.equal(await page.evaluate(() => location.pathname), '/meme/', 'the long press does not follow the link');
      await page.evaluate(() => { document.body.click(); document.querySelectorAll('.balloon').forEach(b => b.remove()); });
      assert.equal(await icon('page:wallets').isVisible(), true); await load(); await shut(); assert.equal(await icon('page:wallets').isVisible(), true, 'and it stays');
      await open('page:wallets'); await page.waitForURL(/wallets\.html/); await load(); await shut();

      // favourites
      await menu(icon('#kraken')); await pick('Add to favourites'); await menu(icon('page:wallets')); await pick('Add to favourites');
      assert.equal(await page.locator('.g-fav .icons a').evaluateAll(l => l.map(a => a.innerText.trim()).join()), 'Kraken,Wallets'); await shut(); await page.evaluate(() => scrollTo(0, 0)); await shot('4-favourites');
      const fy = (await page.locator('.g-fav').boundingBox()).y, ty = (await page.locator('.g-top').boundingBox()).y; assert.ok(fy < ty, 'favourites are on top');
      await menu(icon('#kraken')); await pick('Take out of favourites'); await menu(icon('page:wallets')); await pick('Move to Recycle Bin'); assert.equal(await page.locator('.g-fav').count(), 0); await shut();

      // ready-made desktops: a look first. Go back, Escape and a reload change nothing; only Keep it saves. Nothing sticks out of the screen
      const sets = async () => { await open('#walls'); await page.locator('[data-t="icons"]').click(); };
      if (!phone) { const b = await icon('#reddit').boundingBox(); await page.mouse.move(b.x + 40, b.y + 20); await page.mouse.down(); await page.mouse.move(900, 300, { steps: 5 }); await page.mouse.up(); }
      const place = () => page.evaluate(() => [localStorage.getItem('pondos-icons5'), localStorage.getItem('pondos-mydesk'), JSON.stringify([...document.querySelectorAll('.icons li:not([hidden]) a')].map(a => { const r = a.getBoundingClientRect(); return [a.getAttribute('data-id'), Math.round(r.left), Math.round(r.top + scrollY)]; }))]);
      await page.evaluate(() => scrollTo(0, 0)); const was = await place(); await sets(); await shot('5-icons');
      await page.locator('[data-s="classic"]').click(); assert.equal(await page.locator('.desk-ask').count(), 0, 'the one you have needs no preview');
      for (const [id, has, not] of [['gamer', 'yeet', '#reddit'], ['nerd', 'page:price', '#golf'], ['socials', '#discord', '#curling'], ['clean', '#lan', '#kraken']]) {
        await page.locator('[data-s="' + id + '"]').click(); await page.locator('.desk-ask').waitFor();
        assert.equal(await icon(not).isVisible(), false, id + ' has no ' + not); assert.equal(await icon(has).isVisible(), true, id + ' shows ' + has);
        for (const k of ['#lan', '#guide', '#walls', '#bin']) assert.equal(await icon(k).isVisible(), true, id + ' keeps ' + k);
        assert.equal(await page.locator('.app-win').first().isVisible(), false, 'the windows step aside'); assert.deepEqual((await place()).slice(0, 2), was.slice(0, 2), 'a look saves nothing');
        if (!phone) { const out = await page.evaluate(() => { const r = [...document.querySelectorAll('.icons li:not([hidden]) a')].map(a => [a.innerText.trim(), a.getBoundingClientRect()]); return r.filter(([, b]) => b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight - 40).map(x => x[0]).concat(r.filter(([, b], i) => r.some(([, c], j) => j > i && b.left < c.right - 4 && c.left < b.right - 4 && b.top < c.bottom - 14 && c.top < b.bottom - 14)).map(x => 'on top of another: ' + x[0])); }); assert.deepEqual(out, [], id); }
        await shot('6-' + id);
        if (id === 'nerd') await page.keyboard.press('Escape'); else await page.locator('.desk-no').click();
        assert.equal(await page.locator('.desk-ask').count(), 0); assert.equal(await page.locator('[data-s="' + id + '"]').isVisible(), true, 'back in the window');
      }
      await shut(); await page.evaluate(() => scrollTo(0, 0)); assert.deepEqual(await place(), was, 'every icon stands exactly where it stood');
      await sets(); await page.locator('[data-s="gamer"]').click(); await page.locator('.desk-ask').waitFor(); await load(); await shut(); assert.equal(await icon('#kraken').isVisible(), true, 'a reload in the middle: the old desktop');
      await sets(); await page.locator('[data-s="gamer"]').click(); await page.locator('.desk-yes').click(); assert.equal(await icon('yeet').isVisible(), true); assert.equal(await page.locator('.app-win').count(), 0, 'the new desktop is in view');
      await load(); await shut(); assert.equal(await icon('yeet').isVisible(), true, 'kept'); assert.equal(await icon('#reddit').isVisible(), false);
      await sets(); assert.equal(await page.locator('[data-s="gamer"]').getAttribute('aria-pressed'), 'true');
      await page.locator('[data-k="#fud"] input').check(); await page.locator('[data-s="classic"]').click(); assert.match(await page.locator('.desk-ask').innerText(), /replaces the icons you picked yourself/); await page.locator('.desk-yes').click(); assert.equal(await saved(), null, 'Classic = as the pond made it');
      await shut(); await sets();
      // the list: a tick and a star
      await page.locator('[data-k="miner"] input').check(); assert.equal(await icon('miner').count(), 1); await page.locator('[data-k="miner"] input').uncheck(); assert.equal(await page.locator('.desk-mine').count(), 0);
      assert.equal(await page.locator('[data-k="#lan"] input').isDisabled(), true);

      // colours: up at once, on every page, and before meme.js runs
      await page.locator('[data-t="colours"]').click(); await shot('7-colours');
      const title = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--title').trim());
      const green = await title(); await page.locator('[data-c="purple"]').click(); assert.notEqual(await title(), green); await shot('8-purple');
      await page.goto(base + '/meme/price.html', { waitUntil: 'load' }); assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-paint')), 'purple');
      await load(); await shut(); await open('#walls'); await page.locator('[data-t="colours"]').click(); await page.locator('[data-c="terminal"]').click();
      assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-theme')), 'dark', 'Night Terminal switches dark windows on'); await shot('9-terminal');
      for (const c of ['moon', 'ember', 'cola', 'dragonfly', 'mud']) { await page.locator('[data-c="' + c + '"]').click(); await shot('9-' + c); }
      await page.locator('[data-c=""]').click(); assert.equal(await title(), '#1f7a40', 'Pond Green is the old green');
      if (SHOTS) { await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light')); }
      await shut();

      if (!phone) {
        // drag to the bin; an icon that was moved keeps its place when another one goes (and more than 300 px is fine now)
        const at = async k => { const b = await icon(k).boundingBox(); return [b.x + b.width / 2, b.y + 20]; };
        const drag = async (k, x, y) => { const [a, b] = await at(k); await page.mouse.move(a, b); await page.mouse.down(); await page.mouse.move((a + x) / 2, (b + y) / 2, { steps: 4 }); await page.mouse.move(x, y, { steps: 4 }); await page.mouse.up(); };
        await drag('#reddit', 1000, 300); const p1 = await at('#reddit'); assert.ok(Math.abs(p1[0] - 1000) < 56 && Math.abs(p1[1] - 300) < 46, 'dragged, into the nearest square: ' + p1);
        const bin = await at('#bin'); await drag('#shop', bin[0], bin[1]); assert.equal(await icon('#shop').isVisible(), false, 'dropped on the bin');
        const p2 = await at('#reddit'); assert.ok(Math.abs(p2[0] - p1[0]) < 3 && Math.abs(p2[1] - p1[1]) < 3, 'the moved icon stayed put: ' + p1 + ' / ' + p2);
        await drag('#golf', bin[0], bin[1]); assert.equal(await icon('#golf').isVisible(), false, 'from the left strip too');
        await drag('#lan', bin[0], bin[1]); assert.equal(await icon('#lan').isVisible(), true, 'LAN Party does not go in');
        await load(); const p3 = await at('#reddit'); assert.ok(Math.abs(p3[0] - p1[0]) < 3 && Math.abs(p3[1] - p1[1]) < 3, 'also after a reload: ' + p1 + ' / ' + p3);
        await page.evaluate(() => document.body.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 700, clientY: 300 }))); await pick('Line up icons'); const p4 = await at('#reddit'); assert.ok(p4[1] > 600, 'Line up icons');
      }
      // rubbish in the storage does not break the desktop
      await page.evaluate(() => { localStorage.setItem('pondos-mydesk', '{"off":["#lan","nope",5],"add":["zzz","page:price"],"fav":"x"}'); localStorage.setItem('pondos-paint', 'nope'); }); await load(); assert.equal(await icon('page:price').count(), 1); assert.equal(await icon('#lan').isVisible(), true, 'LAN Party is there whatever the storage says');
      assert.deepEqual(errors.filter(e => !/reading 'online'|filter is not/.test(e)), []); await ctx.close();
    }
    console.log('my-desktop-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
