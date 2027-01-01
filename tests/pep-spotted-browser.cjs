// Local Chromium check (owner, 2026-11-28): the Pond Bulletin invites to a game when no table is open, and
// PEP SPOTTED.EXE lists frens' finds, pins a new one and hides the form from guests. Fixture RPCs only, no network.
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); let f = path.join(root, decodeURIComponent(u.pathname));
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (f.endsWith('/')) f += 'index.html';
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const ago = h => new Date(Date.now() - h * 36e5).toISOString(), ahead = h => new Date(Date.now() + h * 36e5).toISOString();
const items = [
  { id: 2, user_id: '00000000-0000-4000-8000-000000000002', nick: 'dissectionx', url: 'https://changenow.io/blog/pepe-crypto-difference', host: 'changenow.io', kind: 'article',
    note: 'PEP vs PEPE <b>explained</b>', at: ago(3), featured: true, mine: false, chat_id: 41, tip_until: ahead(21), tips: 3 },
  { id: 1, user_id: '00000000-0000-4000-8000-000000000001', nick: 'Byl', url: 'https://x.com/PepecoinHub/status/1', host: 'x.com', kind: 'x',
    note: '', at: ago(5), featured: false, mine: true, chat_id: 39, tip_until: null, tips: 0 },
  // older than 24 hours: the raid is over, so it leaves the board (owner, 30 Nov 2026)
  { id: 0, user_id: '00000000-0000-4000-8000-000000000003', nick: 'OldFrog', url: 'https://x.com/old/status/7', host: 'x.com', kind: 'x',
    note: '', at: ago(30), featured: false, mine: false, chat_id: 30, tip_until: null, tips: 0 }
];
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    // 1. the Pond Bulletin with no open table: an invitation, and its buttons ask PondOS for the right window
    for (const width of [360, 900]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } }), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', r => {
        const u = r.request().url();
        if (u.includes('/rpc/gry_bulletin')) return r.fulfill({ json: { king: null, open: [], events: [] } });
        if (u.includes('/rpc/gry_lobby')) return r.fulfill({ json: { rooms: [] } });
        if (u.includes('/rpc/gry_tables_lobby')) return r.fulfill({ json: [] });
        return u.startsWith(origin) ? r.continue() : r.fulfill({ json: null });
      });
      await page.goto(origin + '/games/bulletin.html');
      const invite = page.locator('#tables li.invite');
      await invite.waitFor();
      assert.equal(await invite.locator('button').count(), 5, 'one big button and four small ones (Three Lilies retired)');
      const box = await page.locator('.tables-panel').boundingBox(), win = await page.locator('.window').boundingBox();
      assert.ok(box.x >= win.x && box.x + box.width <= win.x + win.width + 1, 'the invitation stays inside the window at ' + width + 'px');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no sideways scroll at ' + width + 'px');
      // outside PondOS the buttons go to the game pages: the lobby with "play with a fren" and the game picked
      const sea = invite.locator('button', { hasText: 'Sea Battle' });
      if (await sea.count()) { await sea.click(); await page.waitForURL(/tmode=fren&tgame=battleship#tcreate$/); }
      assert.deepEqual(errors, []);
      await page.close();
    }
    // 2. PEP SPOTTED.EXE in PondOS: the list, a pin, and guests see the log-on note instead of the form
    for (const [width, canPin] of [[1100, true], [390, false]]) {
      const page = await browser.newPage({ viewport: { width, height: 860 } }), calls = [];
      await page.route('**/*', r => {
        const u = r.request().url();
        if (u.includes('/rpc/gry_spotted_list')) return r.fulfill({ json: { can_pin: canPin, mod: false, total: 3, week: 1, items } });
        if (u.includes('/rpc/gry_spotted_pin')) { calls.push(JSON.parse(r.request().postData())); return r.fulfill({ json: items[0] }); }
        if (u.startsWith(origin)) return r.continue();
        return u.includes('/rpc/') ? r.fulfill({ json: null }) : r.abort();
      });
      await page.goto(origin + '/meme/#spotted');
      const win = page.locator('.app-win[aria-label="PEP SPOTTED.EXE"]');
      await win.locator('.sp-item').first().waitFor({ timeout: 20000 });
      assert.equal(await win.locator('.sp-item').count(), 2);
      assert.equal(await win.locator('.sp-item', { hasText: 'OldFrog' }).count(), 0, 'a find older than 24 h is gone');
      assert.match(await win.locator('.sp-item').first().textContent(), /In the Gazette/);
      assert.equal(await win.locator('.sp-item b', { hasText: 'explained' }).count(), 0, 'a note is text, never HTML');
      const link = win.locator('.sp-link').first();
      assert.equal(await link.getAttribute('rel'), 'noopener noreferrer nofollow ugc');
      assert.equal(await link.getAttribute('target'), '_blank');
      assert.equal(await win.locator('.sp-item.is-mine').getByRole('button', { name: 'Take down' }).count(), 1);
      assert.equal(await win.locator('.sp-form').isVisible(), canPin);
      assert.equal(await win.locator('.sp-gate').isVisible(), !canPin);
      if (canPin) {
        await win.locator('.sp-url').fill('not a link'); await win.locator('.sp-pin').click();
        assert.match(await win.locator('.sp-msg').textContent(), /https:\/\//);
        assert.equal(calls.length, 0, 'a bad link never reaches the server');
        await win.locator('.sp-url').fill('https://x.com/frog/status/42'); await win.locator('.sp-note').fill('Big frog news');
        await win.locator('.sp-pin').click();
        await page.waitForFunction(() => /Pinned!/.test(document.querySelector('.sp-msg').textContent));
        assert.deepEqual(calls, [{ p_url: 'https://x.com/frog/status/42', p_note: 'Big frog news' }]);
        assert.equal(await win.locator('.sp-addr').isVisible(), false, 'Discord frens get Haze tips, no address field');
      }
      // the window and everything in it fit the screen (the PondOS desktop itself is not this test's business)
      assert.equal(await win.evaluate(w => { const r = w.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && w.querySelector('.app-body').scrollWidth <= w.querySelector('.app-body').clientWidth + 1; }), true, 'PEP Spotted fits at ' + width + 'px');
      await page.close();
    }
    // 2b. the owner puts a raid into What's new (1 Jan 2027); a moderator has no such button
    for (const owner of [true, false]) {
      const page = await browser.newPage({ viewport: { width: owner ? 390 : 1100, height: 900 } }), calls = [], errors = []; let news = [1], asked = 0;
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', r => {
        const u = r.request().url();
        if (u.includes('/rpc/gry_spotted_list')) return r.fulfill({ json: { can_pin: true, mod: true, total: 3, week: 1, items, queue: [] } });
        if (u.includes('/rpc/gry_spotted_in_news')) return r.fulfill({ json: owner ? news : null });
        if (u.includes('/rpc/gry_pond_news')) { asked++; return r.fulfill({ json: { now: new Date().toISOString(), items: [] } }); }
        if (u.includes('/rpc/gry_spotted_news')) { const c = JSON.parse(r.request().postData()); calls.push(c); news = c.p_on ? news.concat(c.p_id) : news.filter(x => x !== c.p_id); return r.fulfill({ json: c.p_on }); }
        if (u.startsWith(origin)) return r.continue();
        return u.includes('/rpc/') ? r.fulfill({ json: null }) : r.abort();
      });
      await page.goto(origin + '/meme/#spotted');
      const win = page.locator('.app-win[aria-label="PEP SPOTTED.EXE"]'); await win.locator('.sp-item').first().waitFor({ timeout: 20000 });
      if (!owner) { assert.equal(await win.locator('.sp-news').count(), 0); await page.close(); continue; }
      const one = win.locator('.sp-item', { hasText: 'dissectionx' }), two = win.locator('.sp-item', { hasText: 'Byl' });
      assert.match(await two.locator('.sp-news').textContent(), /In the news/);
      await one.locator('.sp-news').click(); const t = one.locator('.sp-newsbox input'); assert.equal(await t.inputValue(), 'PEP vs PEPE <b>explained</b>');
      await t.fill('PEP is not PEPE'); await page.screenshot({ path: '/tmp/spotted-news.png' }); const before = asked; await one.locator('.sp-newsbox button').click();
      await page.waitForFunction(() => /in What’s new now/.test(document.querySelector('.sp-msg').textContent)); await one.locator('.sp-news', { hasText: 'In the news' }).waitFor();
      assert.ok(asked > before, 'the board on the desktop asks for the news again');
      await two.locator('.sp-news').click(); await two.locator('.sp-news', { hasText: 'Add to news' }).waitFor();
      assert.deepEqual(calls, [{ p_id: 2, p_title: 'PEP is not PEPE', p_on: true }, { p_id: 1, p_title: '', p_on: false }]);
      assert.equal(await win.evaluate(w => w.querySelector('.app-body').scrollWidth <= w.querySelector('.app-body').clientWidth + 1), true); assert.deepEqual(errors, []); await page.close();
    }
    // 3. a guest pins with a PEP address (checked before it leaves the page); the Editor sees the queue
    {
      const guestFind = { id: 9, user_id: '00000000-0000-4000-8000-000000000009', nick: 'Guest-9', url: 'https://x.com/g/status/9', host: 'x.com', kind: 'x',
        note: 'guest find', at: ago(1), featured: false, mine: false, chat_id: null, tip_until: null, tips: 0, status: 'pending', guest: true, tip_address: 'PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3t' };
      const liveGuest = Object.assign({}, guestFind, { id: 8, status: 'live', raid_until: ahead(20), raids: 0, raided: false, chat_id: 50, tip_until: ahead(20) });
      for (const role of ['guest', 'editor']) {
        const page = await browser.newPage({ viewport: { width: 1100, height: 900 } }), calls = [];
        await page.route('**/*', r => {
          const u = r.request().url();
          if (u.includes('/rpc/gry_spotted_list')) return r.fulfill({ json: role === 'guest'
            ? { can_pin: true, needs_review: true, mod: false, total: 1, week: 1, items: [liveGuest], waiting: [Object.assign({}, guestFind, { mine: true })], queue: [] }
            : { can_pin: true, needs_review: false, mod: true, total: 1, week: 1, items: [liveGuest], waiting: [], queue: [guestFind] } });
          if (u.includes('/rpc/gry_spotted_pin')) { calls.push(JSON.parse(r.request().postData())); return r.fulfill({ json: Object.assign({}, guestFind, { status: 'pending' }) }); }
          if (u.includes('/rpc/gry_spotted_review')) { calls.push(JSON.parse(r.request().postData())); return r.fulfill({ json: liveGuest }); }
          if (u.startsWith(origin)) return r.continue();
          return u.includes('/rpc/') ? r.fulfill({ json: null }) : r.abort();
        });
        await page.goto(origin + '/meme/#spotted');
        const win = page.locator('.app-win[aria-label="PEP SPOTTED.EXE"]');
        await win.locator('.sp-item').first().waitFor({ timeout: 20000 });
        assert.match(await win.locator('.sp-list:not(.sp-qlist) .sp-addr-t').textContent(), /PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3t/, 'a live guest find shows its tip address');
        // 2 Dec 2026: on a live guest find the address is a button (Haze tip) plus 💚 Tip with Haze; Copy stays
        assert.equal(await win.locator('.sp-list:not(.sp-qlist) .sp-addr-t button.sp-addr-btn').textContent(), 'PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3t');
        assert.equal(await win.locator('.sp-list:not(.sp-qlist) .sp-addr-t .sp-hztip').count(), 1);
        assert.equal(await win.locator('.sp-list:not(.sp-qlist) .sp-addr-t .sp-copy').count(), 1);
        if (role === 'editor') await page.screenshot({ path: '/tmp/pep-spotted-guest-tip.png', clip: await win.boundingBox() });
        if (role === 'guest') {
          assert.equal(await win.locator('.sp-addr').isVisible(), true);
          assert.match(await win.locator('.sp-queue').textContent(), /Waiting for the Editor/);
          await win.locator('.sp-url').fill('https://x.com/g/status/10');
          await win.locator('.sp-addr').fill('PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3u'); await win.locator('.sp-pin').click();
          await page.waitForFunction(() => /does not check out/.test(document.querySelector('.sp-msg').textContent));
          assert.equal(calls.length, 0, 'a mistyped address never reaches the server');
          await win.locator('.sp-addr').fill('PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3t'); await win.locator('.sp-pin').click();
          await page.waitForFunction(() => /Editor checks it soon/.test(document.querySelector('.sp-msg').textContent));
          assert.deepEqual(calls, [{ p_url: 'https://x.com/g/status/10', p_note: '', p_address: 'PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3t' }]);
        } else {
          assert.match(await win.locator('.sp-queue').textContent(), /Waiting for review \(1\)/);
          await win.locator('.sp-queue').getByRole('button', { name: '✓ Approve' }).click();
          await page.waitForFunction(() => /raid is live/.test(document.querySelector('.sp-msg').textContent));
          assert.deepEqual(calls, [{ p_id: 9, p_ok: true }]);
        }
        await page.close();
      }
    }
    console.log('PASS: Pond Bulletin game invitation (360/900px) and PEP SPOTTED.EXE list, pin, guest note (390/1100px). Fixture RPCs only.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
