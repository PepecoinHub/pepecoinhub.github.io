// What's new + where to start, and Personalize > Comfort (owner, 28 Dec 2026), on a phone and a computer, with and without the SQL.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const docs = path.resolve(__dirname, '../docs'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((q, s) => { let f = path.join(docs, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); s.end(e ? '' : d); }); });
const H = 36e5, at = h => new Date(Date.now() - h * H).toISOString();
const items = [{ id: 'gazette-47', kind: 'gazette', title: 'A pen <b>is</b> all', body: 'In this issue:\n- One\n- Two', go: 'gz47', label: 'Read it', at: at(1) }, { id: 'pond-vote', kind: 'announcement', title: 'The first Pond Vote is open', body: 'If **200 frens** vote', go: '#curling', label: 'Vote', at: at(13) },
  { id: 'old-one', kind: 'update', title: 'An old one', body: 'x', url: 'https://pepecoinhub.com/', label: 'Look', at: at(80) }];
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
  try {
    for (const phone of [true, false]) for (const sql of [true, false]) {
      const open = async (ls = {}, hash = '') => {
        const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 780 } : { width: 1366, height: 768 }, hasTouch: phone, isMobile: phone, colorScheme: 'light' }), page = await ctx.newPage(); page.bad = [];
        page.on('pageerror', e => page.bad.push(e.message));
        await ctx.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => {
          const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, m = /rpc\/(\w+)/.exec(r.request().url());
          if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
          const v = m && { gry_pond_news: sql ? { now: new Date().toISOString(), items } : null, gry_gazette_list: { issues: [{ num: 47, title: 'From the list', at: at(1), edition: 'Weekly' }], ads: [] } }[m[1]];
          return v ? r.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify(v) }) : r.abort();
        });
        await ctx.addInitScript(() => { if (!localStorage.getItem('pondos-now')) localStorage.setItem('pondos-now', '{"tour":1}'); });   // the welcome tour has its own test (tour-browser)
        await ctx.addInitScript(l => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); for (const k in l) localStorage.setItem(k, l[k]); } }, ls);
        page.go = async h => { await page.goto(base + '/meme/?season=none' + (h || '')); await page.locator('.desk a[href="#guide"]').waitFor({ state: 'attached' }); await page.waitForTimeout(900); };
        await page.go(hash); return page;
      };
      const clear = p => p.evaluate(() => { document.querySelectorAll('.boot, .balloon').forEach(x => x.remove()); });
      const tag = (phone ? 'phone' : 'computer') + (sql ? '' : ', before the SQL');
      // somebody new: three steps, no window jumps up, nothing is marked NEW
      let p = await open(); assert.equal(await p.locator('.boot').count(), 0, 'no loading screen in front of anybody'); await clear(p);
      await p.locator('.pnow .nw').first().waitFor(); await p.waitForTimeout(2200);
      assert.equal(await p.locator('.app-win:not(.app-gadget)').count(), 0, tag + ' no window over the panel'); assert.match(await p.locator('.pnow-l').innerText(), /New here\?[\s\S]*1[\s\S]*Say gm[\s\S]*2[\s\S]*3[\s\S]*Find Pepe/); assert.equal(await p.locator('.pnow .is-new').count(), 0); assert.ok((await p.locator('.pnow-g').boundingBox()).y < (phone ? 780 : 768) / 2 + 40, tag + ' the Great Book is offered on the first screen');
      const seen = await p.evaluate(() => { const r = document.querySelector('.pnow').getBoundingClientRect(); return [r.top >= 0, r.top < (innerWidth > 1100 ? 330 : 60), r.right <= innerWidth, document.documentElement.scrollWidth <= innerWidth]; }); assert.deepEqual(seen, [true, true, true, true], tag + ' first on the screen, inside it');
      await p.locator('.pnow-k').click(); assert.equal(await p.locator('.win-host.is-min').count(), 0, 'the click is not a click on the wallpaper'); assert.match(await p.locator('.pnow-l').textContent(), /Today[\s\S]*Golf/); await p.go(); await clear(p); assert.doesNotMatch(await p.locator('.pnow-l').innerText(), /New here/, 'it does not come back'); await p.locator(phone ? '.pnow-l button' : '.hq-lan').first().click(); await p.locator('.app-win', { hasText: 'LAN Party' }).first().waitFor(); assert.deepEqual(p.bad.filter(e => !/online|filter/.test(e)), []); await p.context().close();

      // a regular: what came since the last visit is NEW; unfold, fold, one at a time; the panel folds and stays folded
      p = await open({ 'pondos-news-seen': at(20), 'pondos-welcome': 'seen', 'pondos-boot-x': '1' }); await clear(p); await p.locator('.pnow .nw').first().waitFor();
      assert.doesNotMatch(await p.locator('.pnow-l').innerText(), /New here/);
      if (sql) {
        assert.equal(await p.locator('.pnow-n').innerText(), '2 new'); assert.equal(await p.locator('.hq-news .hq-h .pnow-n').count(), phone ? 0 : 1); const rows = p.locator('.pnow .nw'); assert.match(await rows.nth(1).innerText(), /A pen <b>is<\/b> all\s+Gazette · 1h ago/);
        await rows.nth(1).locator('.nw-h').click(); assert.match(await rows.nth(1).locator('.nw-b').innerText(), /One[\s\S]*Read it[\s\S]*Share[\s\S]*Fold/);
        await rows.nth(0).locator('.nw-h').click(); assert.equal(await p.locator('.pnow .nw-b').count(), 1, 'one at a time'); await rows.nth(0).locator('.nw-x').click(); assert.equal(await p.locator('.pnow .nw-b').count(), 0);
        await rows.nth(0).locator('.nw-h').click(); await rows.nth(0).locator('.nw-go').click(); await p.locator('.app-win', { hasText: /curling/i }).first().waitFor(); await p.evaluate(() => document.querySelectorAll('.app-win .w-x').forEach(x => x.click()));
      } else assert.match(await p.locator('.pnow .nw').first().innerText(), /From the list/, 'the Gazette and PEP-TV are there without the SQL');
      if (sql) {   // the filters of the panel (owner, 30 Dec 2026): Official is pinned for two days, an empty tab says so
        assert.match(await p.locator('.pnow .nw').first().innerText(), /first Pond Vote[\s\S]*Official[\s\S]*📌/);
        const tab = k => p.locator('.pnow .nws-f [data-k="' + k + '"]').click(); await tab('announcement'); assert.equal(await p.locator('.pnow .nw').count(), 1);
        await tab('social'); assert.match(await p.locator('.pnow .nws-l').innerText(), /Nothing here yet/); await tab(''); assert.ok(await p.locator('.pnow .nw').count() > 2);
      }
      // Pond HQ: what is new, what is on and the chat are on the first screen of a computer, side by side, and nothing sticks out
      if (!phone) { assert.match(await p.locator('.win-host .win-t').first().innerText(), /^POND HQ/); const b = await p.evaluate(() => ['.hq-news', '.hq-now', '.hq-chat'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.top), r.bottom <= innerHeight - 40, r.right <= innerWidth]; })); assert.ok(b.every(x => x[0] === b[0][0] && x[1] && x[2]), JSON.stringify(b));
        assert.ok(await p.evaluate(() => [...document.querySelectorAll('.hq-box, .hq-feat, .hq-game')].every(n => n.scrollHeight <= n.clientHeight + 2 && n.scrollWidth <= n.clientWidth + 2)), 'nothing is cut off');
        // two rows of seven doors, and Discord at the top
        assert.deepEqual(await p.locator('.hq-start .hq-game b').allInnerTexts(), ['Pond Tour', 'Pond Guide', 'LAN Party', 'Pond Gazette', 'PepeGochi', 'Personalize', 'PEP Spotted']); assert.equal(await p.locator('.hq-play .hq-game b').first().innerText(), 'Pepe Bros');
        assert.match(await p.locator('a.hq-login').getAttribute('href'), /games\/\?login=1/); }
      else {
        // a phone (owner, 2 Jan 2027): two boxes of eight icons, four in a row; Discord at the top, no white card of the old layout
        for (const q of ['.hq-start', '.hq-play']) assert.deepEqual(await p.evaluate(q => { const t = [...document.querySelectorAll(q + ' .hq-game')].map(b => Math.round(b.getBoundingClientRect().top)); return [t.length, new Set(t).size]; }, q), [8, 2], q);
        assert.ok(await p.evaluate(() => [...document.querySelectorAll('.hq-box, .hq-feat, .hq-game')].every(n => n.scrollWidth <= n.clientWidth + 2)), 'nothing is cut off on a phone');
        assert.match(await p.locator('a.hq-login').getAttribute('href'), /games\/\?login=1/); assert.equal(await p.locator('.pond-do, .today-pond').first().isVisible(), false);
      await p.locator('.pnow-min').click(); assert.equal(await p.locator('.pnow-body').isVisible(), false); await p.go(); await clear(p); assert.equal(await p.locator('.pnow-body').isVisible(), false, 'folded stays folded'); await p.locator('.pnow .win-bar').click({ position: { x: 60, y: 10 } }); assert.equal(await p.locator('.pnow-body').isVisible(), true); }
      await p.context().close();

      // the window: a shared link unfolds its story; filters
      p = await open({ 'pondos-welcome': 'seen' }, sql ? '#news=pond-vote' : '#news'); await clear(p); await p.locator('.app-win .nws-f [data-k="gazette"]').waitFor();
      if (sql) { assert.match(await p.locator('.app-win .is-open').innerText(), /The first Pond Vote is open[\s\S]*200 frens/); await p.locator('.app-win .nws-f [data-k="update"]').click(); assert.equal(await p.locator('.app-win .nw').count(), 1); }
      assert.deepEqual(p.bad.filter(e => !/online|filter/.test(e)), []); await p.context().close();
    }
    // Comfort: each switch works at once and after a reload, and goes back
    for (const phone of [true, false]) {
      const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 780 } : { width: 1366, height: 768 }, hasTouch: phone, isMobile: phone }), p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
      await ctx.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort()); await require('./lib/day.cjs').inPepmas(ctx); await ctx.addInitScript(() => localStorage.setItem('pondos-welcome', 'seen'));
      const go = async () => { await p.evaluate(() => { try { sessionStorage.clear(); } catch (e) {} }).catch(() => {}); await p.goto(base + '/meme/?season=nye'); await p.locator('.desk a[href="#guide"]').waitFor({ state: 'attached' }); await p.waitForTimeout(700); };
      const tab = async () => { await p.evaluate(() => { document.querySelectorAll('.boot, .balloon').forEach(x => x.remove()); location.hash = ''; }); if (!phone) await p.locator('.show-desk').click(); const a = p.locator('.icons a[href="#walls"]'); if (phone) await a.tap(); else await a.dblclick(); await p.locator('[data-t="comfort"]').click(); };
      const sw = k => p.locator('.cf-row', { has: p.locator('[data-c="' + k + '"]') }).click(), moving = () => p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect.getTiming().iterations === Infinity).map(a => a.animationName));
      await go(); assert.equal(await p.locator('.boot').count(), 0); assert.ok((await moving()).length > 0); await tab();
      const size = () => p.locator('.icons a[href="#guide"] img').first().evaluate(i => i.offsetWidth), small = await size();
      await sw('big'); assert.ok(await size() > small + 10, 'bigger at once'); await sw('calm'); await p.waitForTimeout(300); assert.deepEqual(await moving(), [], 'nothing blinks');
      if (!phone) { await p.evaluate(() => document.querySelectorAll('.app-win .w-x').forEach(x => x.click())); const out = await p.evaluate(() => { const r = [...document.querySelectorAll('.icons li:not([hidden]) a')].map(a => [a.innerText.trim(), a.getBoundingClientRect()]).filter(x => x[1].width); return r.filter(([, b]) => b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight - 36).map(x => x[0]).concat(r.filter(([, b], i) => r.some(([, c], j) => j > i && b.left < c.right - 4 && c.left < b.right - 4 && b.top < c.bottom - 14 && c.top < b.bottom - 14)).map(x => 'on top of another: ' + x[0])); }); assert.deepEqual(out, [], 'big icons fit'); }
      await go(); assert.equal(await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true); await p.waitForTimeout(1500); assert.deepEqual(await moving(), []); assert.ok(await size() > small + 10);
      await tab(); for (const k of ['big', 'calm']) await sw(k); await go(); assert.ok((await moving()).length > 0); assert.equal(await size(), small); 
      // the old boot screen lives on in one place: Start > Shut down > Restart, and only that once
      await p.evaluate(() => [...document.querySelectorAll('button.sm-item')].find(b => /Shut down/.test(b.textContent)).click()); await Promise.all([p.waitForEvent('load'), p.locator('.os-dlg button', { hasText: 'Restart' }).click()]);
      await p.locator('.boot').waitFor({ state: 'attached' }); await p.locator('.boot').waitFor({ state: 'detached', timeout: 9000 }); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400); assert.equal(await p.locator('.boot').count(), 0, 'once');
      assert.deepEqual(errors.filter(e => !/online|filter/.test(e)), []); await ctx.close();
    }
    console.log('whats-new-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
