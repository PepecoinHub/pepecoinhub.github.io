// Local Chromium check of PEPSTATION, the Community Arcade (owner, 22 and 26 Dec 2026). Fixture RPCs only, no network: the start,
// the shelf, the vote, the form without files, likes, sorting, the reminder that a game is not ours, full screen, phone and laptop, and that a hostile
// game stays inside its frame.
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs'), shots = process.env.CA_SHOTS || '';
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); let f = path.join(root, decodeURIComponent(u.pathname));
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (f.endsWith('/')) f += 'index.html';
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const pic = fs.readFileSync(path.join(root, 'assets/og-image.png'));
const game = (id, more = {}) => ({ id, title: 'Lily Jump ' + id, nick: 'Fren' + id, url: 'https://fren' + id + '.github.io/game/', pitch: 'Jump from lily to lily before the pond freezes.', shape: ['case', 'disc', 'cart', 'tv', 'cab', 'block'][id % 6], mobile: id % 2 === 0, ai: id === 2, address: id === 1 ? 'P' + 'a'.repeat(33) : null, pic_path: 'arcade-' + id + '-abcd.jpg', status: 'live', contest: true, mine: false, played: false, voted: false, ...more });
const base = { phase: 'open', submit_from: '2027-01-01T00:00:00Z', submit_to: '2027-01-27T00:00:00Z', vote_from: '2027-01-27T00:00:00Z', vote_to: '2027-01-30T00:00:00Z', discord: true, can: 'discord', owner: false, mod: false, juror: false, items: [game(1), game(2), game(3, { title: '<img src=x onerror=alert(1)>' })], mine: [], queue: [], jury: [] };
// a game that tries to break out: move the page, read its storage, open a window, ask for the clipboard
const HOSTILE = `<body style="background:#123;color:#fff;font:20px sans-serif"><p>GAME</p><script>window.res={};try{top.location='https://evil.example/';res.nav='tried'}catch(e){res.nav='blocked'}
  try{res.store=parent.localStorage.length}catch(e){res.store='blocked'}try{res.pop=window.open('https://evil.example/')?'opened':'blocked'}catch(e){res.pop='blocked'}
  try{localStorage.setItem('save','1');res.save=localStorage.getItem('save')}catch(e){res.save='no'}</script>`;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (state, { width = 1200, dark = false, hash = '#pepstation', beta = '?beta=arcade', signed = true, full = '0', init = null, ok = '1,2,3' } = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 800 : 900 }, colorScheme: dark ? 'dark' : 'light' });
    if (signed) await ctx.addInitScript(() => localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: '00000000-0000-4000-8000-000000000005', is_anonymous: false, identities: [{ provider: 'discord' }], app_metadata: { provider: 'discord', providers: ['discord'] } } })));
    await ctx.addInitScript(t => { try { localStorage.setItem('phw-theme', t); } catch (e) {} }, dark ? 'dark' : 'light');
    await ctx.addInitScript(f => { try { if (f !== null) localStorage.setItem('pepstation-full', f); } catch (e) {} }, full); await ctx.addInitScript(k => { try { if (k && !localStorage.getItem('pepstation-ok')) localStorage.setItem('pepstation-ok', k); } catch (e) {} }, ok); if (init) await ctx.addInitScript(init);
    const page = await ctx.newPage(), calls = [], errors = []; page.calls = calls; page.errors = errors;
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (/Content Security Policy/.test(m.text()) && /frame|arcade/i.test(m.text())) errors.push(m.text()); });
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u.includes('/rpc/gry_ca_')) { const n = /gry_ca_\w+/.exec(u)[0], a = JSON.parse(r.request().postData() || '{}'); calls.push([n, a]);
        if (n === 'gry_ca_list') return r.fulfill({ json: state });
        if (n === 'gry_ca_claim') return r.fulfill({ json: { moved: 1, full: false } });
        if (n === 'gry_ca_submit' && !state.discord) return r.fulfill({ json: { ...a.p, id: 50, claim: 'c'.repeat(64) } });
        if (n === 'gry_ca_like') { const g = state.items.find(x => x.id === a.p_id); return r.fulfill({ json: { liked: a.p_on, likes: (g.likes || 0) + (a.p_on ? 1 : 0) } }); }
        if (n === 'gry_ca_vote') return r.fulfill({ json: { voted: a.p_on } });
        return r.fulfill({ json: { id: 9 } }); }
      if (u.includes('/storage/')) calls.push(['storage', u]);
      if (u.endsWith('/data/pepstation.json')) return r.fulfill({ json: { 1: { pic: '1-abcd1234.jpg', r: 1.333 }, 2: { pic: '../../evil.js', r: .5625 } } });   // game 3: the robot was not there yet
      if (u.includes('/data/pepstation/')) { calls.push(['pic', u]); return r.fulfill({ body: pic, contentType: 'image/png' }); }
      if (/^https:\/\/fren\d\.github\.io\//.test(u)) return r.fulfill({ body: HOSTILE, contentType: 'text/html' });
      if (u.includes('/rpc/gry_lobby_chat')) return r.fulfill({ json: { online: 3, messages: [] } });
      return u.startsWith(origin) ? r.continue() : r.fulfill({ json: null });
    });
    await page.goto(origin + '/meme/' + beta + hash); await page.keyboard.press('Shift');   // past the boot screen
    await page.waitForTimeout(900);
    return page;
  };
  const snap = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
  const on = async (state, o) => { const p = await open(state, o); await p.locator('.ps-con').waitFor(); if (await p.locator('.ps-boot').isVisible()) await p.locator('.ps-boot').click(); return p; };
  const shelf = async (state, o) => { const p = await on(state, o); await p.locator('.ps-cell').first().waitFor(); return p; };
  const inside = async (p, q, width) => { const b = await p.locator(q).boundingBox(); assert.ok(b.x >= -1 && b.x + b.width <= width + 1, q + ' fits at ' + width); };
  try {
    if (Date.now() < Date.UTC(2027, 0, 1)) { const p = await open(base, { beta: '' }); await p.waitForTimeout(1500); assert.equal(await p.locator('.ps-con').count(), 0, 'closed before 1 January'); assert.equal(await p.locator('a[href="#frenarcade"]').count(), 0); await p.context().close(); }
    { // the first start asks once about the full screen and remembers the answer; Skip works
      const p = await open(base, { full: null }); await p.locator('.ps-ask').waitFor(); await p.waitForTimeout(300); await snap(p, 'ask'); await p.getByText('Stay in the window').click(); await p.locator('.ps-boot').waitFor(); await p.waitForTimeout(1500); await snap(p, 'start'); await p.locator('.ps-boot').click(); await p.locator('.ps-cell').first().waitFor();
      assert.equal(await p.evaluate(() => localStorage.getItem('pepstation-full')), '0'); await p.locator('.app-win .w-x').last().click(); assert.equal(await p.locator('.ps-con').count(), 0); assert.deepEqual(p.errors, []); await p.context().close(); }
    for (const [width, dark] of [[1200, false], [1200, true], [390, true], [360, false]]) {
      const p = await shelf(base, { width, dark }); assert.equal(await p.locator('.ps-cell').count(), 6, 'three games and three empty slots'); assert.equal(await p.locator('.ps-cell img').count(), 0, 'a title is text, never HTML');
      assert.equal(p.calls.filter(c => c[0] === 'gry_ca_open').length, 0, 'no game loads before Play'); assert.equal(await p.locator('iframe.ca-frame').count(), 0); assert.deepEqual(p.calls.filter(c => c[0] === 'pic').map(c => c[1].split('/').pop()), ['1-abcd1234.jpg'], 'only pictures with a proper name'); assert.match(await p.locator('.ps-foot').textContent(), /not by Pepecoin Hub/);
      await inside(p, '.app-win.ps-win', width); await p.waitForTimeout(1300); await snap(p, 'shelf-' + width + (dark ? '-dark' : ''));
      await p.locator('.ps-cell', { hasText: 'Your game here' }).first().click(); await p.locator('.ps-form').waitFor(); assert.equal(await p.locator('.ps-con input[type=file]').count(), 0, 'nobody uploads anything'); await p.fill('[name=title]', 'Żabka Jumper 3000'); await p.locator('[data-s=cab]').click(); await p.waitForTimeout(700); await snap(p, 'form-' + width + (dark ? '-dark' : ''));
      assert.equal(await p.evaluate(() => { const b = document.querySelector('.ps-send .ps-txt'); return b.scrollWidth <= b.clientWidth + 1; }), true, 'no sideways scroll at ' + width); assert.deepEqual(p.errors, []); await p.context().close();
    }
    { // keys: arrows walk the shelf, Escape goes back one step
      const p = await shelf(base); await p.keyboard.press('ArrowRight'); assert.equal(await p.locator('.ps-cell.on').evaluate(b => [...b.parentNode.children].indexOf(b)), 1); await p.keyboard.press('Enter'); await p.locator('.ps-game').waitFor(); await p.waitForTimeout(500); await p.keyboard.press('Escape'); await p.locator('.ps-shelf').waitFor(); await p.keyboard.press('Escape'); assert.equal(await p.locator('.ps-con').count(), 0, 'turned off'); await p.context().close(); }
    { // the game: a hostile one stays inside, the window takes its shape, the page keeps no keys
      for (const id of [1, 2, 3]) {
        const p = await on(base, { hash: '#pepstation=' + id }); const before = await p.locator('.app-win.ps-win').boundingBox(); await p.locator('.ps-game .ps-k', { hasText: 'Play' }).click(); const f = p.frameLocator('.ca-frame'); await f.locator('p').waitFor(); await p.waitForTimeout(300);
        const res = await p.frames().find(x => x.url().includes('fren' + id + '.github.io')).evaluate(() => window.res); assert.equal(res.store, 'blocked'); assert.equal(res.pop, 'blocked'); assert.equal(res.save, '1', 'a game can keep its own saves'); assert.ok(p.url().startsWith(origin + '/meme/'), 'the page did not move');
        const g = await p.locator('.ca-frame').boundingBox(), w = await p.locator('.app-win.ps-win').boundingBox(), r = [0, 1.333, .5625][id % 3]; if (r) { assert.ok(Math.abs(g.width / g.height - r) < .02, 'the frame has the shape of the game: ' + g.width + '×' + g.height); assert.ok(w.width - g.width < (id === 2 ? 130 : 24), 'and the window follows it: ' + (w.width - g.width)); } else assert.ok(Math.abs(w.width - before.width) < 2 && w.width - g.width < 24, 'not measured yet: the game fills the window as it is'); assert.ok(w.y >= 0 && w.y + w.height <= 900 - 40, 'above the taskbar');
        await p.locator('.ps-bar').click({ position: { x: 5, y: 5 } }); await p.keyboard.press('Escape'); assert.equal(await p.locator('.ca-frame').count(), 1, 'Escape belongs to the game'); await snap(p, 'game-' + id); assert.ok(p.calls.some(c => c[0] === 'gry_ca_open' && c[1].p_id === id));
        if (id === 1) { await p.locator('.ps-bar .ps-fs').click(); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => !!document.fullscreenElement), true); const x = await p.locator('.ca-frame').boundingBox(); assert.ok(x.height > 780, 'big: ' + x.height); await snap(p, 'full'); await p.locator('.ps-bar .ps-fs').click(); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => !!document.fullscreenElement || !!document.querySelector('.ps-full')), false); }
        await p.locator('.ps-close').click(); assert.equal(await p.locator('.ca-frame').count(), 0, 'closed means gone, sound too'); await p.waitForTimeout(250); const after = await p.locator('.app-win.ps-win').boundingBox(); assert.ok(Math.abs(after.width - before.width) < 2 && Math.abs(after.height - before.height) < 2, 'the window gets its size back: ' + JSON.stringify([before, after])); assert.deepEqual(p.errors.filter(e => !/frame|navigat/i.test(e)), []); await p.context().close(); }
      const m = await on(base, { hash: '#pepstation=2', width: 390, init: () => { Element.prototype.requestFullscreen = undefined; Element.prototype.webkitRequestFullscreen = undefined; } }); await m.waitForTimeout(500); await snap(m, 'detail-390');
      // no wasted half of the screen, and nobody likes a game while going for Play (owner, 2 Jan 2027)
      const box = q => m.locator('.ps-game ' + q).boundingBox(), con = await m.locator('.ps-con').boundingBox(), st = await box('.ps-stage'), act = await box('.ps-acts'), go = await box('.ps-go .ps-k[data-k=A]'); assert.ok(st.height > con.height * .4, 'the picture gets the free space: ' + st.height); assert.ok(go.height >= 56 && go.y - (act.y + act.height) > 30, 'Play is big and far from Like'); assert.ok(con.y + con.height - (go.y + go.height) < 40, 'Play stands at the bottom'); await m.locator('.ps-game .ps-k', { hasText: 'Play' }).click(); await m.locator('.ca-frame').waitFor(); await m.waitForTimeout(300); await snap(m, 'game-390');
      await m.locator('.ps-bar .ps-fs').click(); await m.waitForTimeout(200); const b = await m.locator('.ps-con').boundingBox(); assert.deepEqual([b.x, b.y, b.width, b.height], [0, 0, 390, 800], 'an iPhone: the console takes the whole page'); await m.locator('.ps-bar .ps-fs').click(); await m.context().close();
    }
    { // before the first start of every game: it is not ours. Said once per game, also after a reload.
      const p = await on(base, { hash: '#pepstation=1', ok: '' }); await p.locator('.ps-game .ps-k', { hasText: 'Play' }).click(); await p.getByText('This game is not ours').waitFor(); assert.equal(await p.locator('.ca-frame').count(), 0); assert.equal(p.calls.some(c => c[0] === 'gry_ca_open'), false); assert.match(await p.locator('.ps-game .ps-txt').textContent(), /not responsible.*it is a scam/); await p.waitForTimeout(300); await snap(p, 'not-ours');
      await p.getByText('I understand, play').click(); await p.locator('.ca-frame').waitFor(); assert.match(await p.locator('.ps-bar small').textContent(), /Not our game/); await p.locator('.ps-close').click(); await p.locator('.ps-game .ps-k', { hasText: 'Play' }).click(); await p.locator('.ca-frame').waitFor(); await p.context().close(); }
    { // likes and sorting
      const items = [game(1, { title: 'zebra run', likes: 4, liked: false, played: true }), game(2, { title: 'Apple Frog', likes: 9, liked: true, played: true }), game(3, { title: 'Żaba 10', likes: 0, liked: false, played: false }), game(4, { title: 'żaba 9', likes: 1, liked: false, mine: true })], p = await shelf({ ...base, items, mine: [items[3]] });
      const names = async v => { await p.locator('.ps-sort').selectOption(v); return (await p.locator('.ps-cell').allTextContents()).map(x => x.trim()); };
      assert.deepEqual(await names('az'), ['Apple Frog +9', 'żaba 9 +1', 'Żaba 10', 'zebra run +4'].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true }))); assert.deepEqual(await names('new'), ['żaba 9 +1', 'Żaba 10', 'Apple Frog +9', 'zebra run +4']); assert.deepEqual(await names('top'), ['Apple Frog +9', 'zebra run +4', 'żaba 9 +1', 'Żaba 10']); assert.match(await p.locator('.ps-info h3').textContent(), /Apple Frog/); await p.waitForTimeout(900); await snap(p, 'sorted');
      await p.locator('.ps-cell', { hasText: 'zebra' }).click(); assert.equal(await p.locator('.ps-game .ps-like').textContent(), 'Like +4'); await p.locator('.ps-game .ps-like').click(); await p.getByText('✓ Liked +5').waitFor(); assert.deepEqual(p.calls.find(c => c[0] === 'gry_ca_like')[1], { p_id: 1, p_on: true }); await snap(p, 'liked'); await p.locator('.ps-game .ps-k', { hasText: 'Back' }).click();
      await p.locator('.ps-cell', { hasText: 'żaba 9' }).click(); assert.equal(await p.locator('.ps-game .ps-like').count(), 0, 'not your own'); await p.locator('.ps-game .ps-k', { hasText: 'Back' }).click(); await p.locator('.ps-cell', { hasText: 'Żaba 10' }).click(); await p.locator('.ps-game .ps-like').click(); await p.locator('.ca-frame').waitFor(); assert.equal(p.calls.filter(c => c[0] === 'gry_ca_like').length, 1, 'play first'); assert.deepEqual(p.errors.filter(e => !/frame|navigat/i.test(e)), []); await p.context().close();
      const v = await shelf({ ...base, phase: 'vote', items: [game(1), game(2)] }); assert.equal(await v.locator('.ps-sort option').count(), 3, 'nobody sees who is ahead'); await v.locator('.ps-cell').first().click(); assert.equal(await v.locator('.ps-like').count(), 0); await v.context().close(); }
    { // the window of a game: whose it is, what it is, and Tip next to Like. With Haze, from any wallet, or not yet.
      const A1 = 'P' + 'a'.repeat(33), list = [game(1, { title: 'Both', nick: 'Maker', address: A1, haze: true, likes: 3 }), game(2, { title: 'Hazeonly', address: null, haze: true, likes: 3 }), game(3, { title: 'Nothing', address: null, haze: false, likes: 3 }), game(4, { title: 'Mine', mine: true, address: A1, haze: true, likes: 3 })];
      const p = await shelf({ ...base, items: list }), go = async n => { await p.locator('.ps-cell', { hasText: n }).click(); await p.locator('.ps-game').waitFor(); }, back = () => p.locator('.ps-game .ps-k', { hasText: 'Back' }).click();
      await go('Both'); assert.equal(await p.locator('.ps-by').textContent(), 'by Maker'); assert.deepEqual((await p.locator('.ps-game .ps-acts').last().locator('.ps-b').allTextContents()).slice(0, 2), ['Like +3', '💚 Tip']); await p.waitForTimeout(500); await snap(p, 'detail'); await p.locator('.ps-tip').click();
      await p.getByText('Tip with Haze Wallet').waitFor(); assert.equal(await p.locator('.ps-addr').textContent(), A1); await p.waitForTimeout(300); await snap(p, 'tip'); await p.getByText('Tip with Haze Wallet').click(); await p.locator('.haze-tip-dialog, dialog, .haze-tip-modal, [class*=haze-tip]').first().waitFor({ timeout: 8000 }); await p.waitForTimeout(400); await snap(p, 'tip-haze'); assert.deepEqual(p.errors.filter(e => !/frame|navigat/i.test(e)), []); await p.context().close();
      const q = await shelf({ ...base, items: list }), go2 = async n => { await q.locator('.ps-cell', { hasText: n }).click(); await q.locator('.ps-game').waitFor(); };
      await go2('Hazeonly'); await q.locator('.ps-tip').click(); assert.equal(await q.locator('.ps-addr').count(), 0); assert.equal(await q.getByText('Tip with Haze Wallet').count(), 1); await q.locator('.ps-game .ps-k', { hasText: 'Back' }).click(); await q.locator('.ps-game .ps-k', { hasText: 'Back' }).click();
      await go2('Nothing'); await q.locator('.ps-tip').click(); await q.getByText('has not left a PEP address yet').waitFor(); assert.equal(await q.getByText('Tip with Haze Wallet').count(), 0); await q.locator('.ps-game .ps-k', { hasText: 'Back' }).click(); await q.locator('.ps-game .ps-k', { hasText: 'Back' }).click(); await go2('Mine'); assert.equal(await q.locator('.ps-tip').count(), 0); await q.context().close(); }
    { // the screensaver never covers a fren's game that is being played, and still comes when nobody plays
      const p = await open(base, { hash: '#pepstation=1' }), thrown = []; p.on('pageerror', e => thrown.push(String(e))); await p.clock.install(); await p.reload(); await p.keyboard.press('Shift'); await p.clock.runFor(1500);
      await p.locator('.ps-game .ps-k', { hasText: 'Play' }).click(); await p.locator('.ca-frame').waitFor(); await p.locator('.ca-frame').click(); await p.mouse.move(600, 400); await p.clock.runFor(130000); await p.clock.runFor(130000); assert.equal(await p.locator('.saver').count(), 0, 'no screensaver over a game');
      await p.evaluate(() => document.activeElement.blur()); await p.clock.runFor(130000); assert.equal(await p.locator('.saver').count(), 1); assert.deepEqual(thrown.filter(x => /pondPoke/.test(x)), []); await p.context().close();
    }
    { // voting: a minute first, then one click
      const p = await shelf({ ...base, phase: 'vote', items: [game(1, { played: true }), game(2), game(3, { mine: true })] }); assert.equal(await p.locator('.ps-cell').count(), 3, 'no empty slots after the submissions'); const go = async n => { await p.locator('.ps-cell', { hasText: 'Lily Jump ' + n }).click(); await p.locator('.ps-game').waitFor(); };
      await go(1); await p.locator('.ps-vote').click(); await p.waitForTimeout(300); assert.deepEqual(p.calls.find(c => c[0] === 'gry_ca_vote')[1], { p_id: 1, p_on: true }); assert.equal(await p.locator('.ps-vote').textContent(), '✓ Your vote is in'); await p.locator('.ps-game .ps-k', { hasText: 'Back' }).click();
      await go(2); await p.locator('.ps-game .ps-vote').click(); await p.locator('.ps-bar .ps-vote').waitFor(); assert.match(await p.locator('.ps-bar .ps-vote').textContent(), /Vote in \d+ s/); assert.equal(await p.locator('.ps-bar .ps-vote').isDisabled(), true); assert.deepEqual(p.errors.filter(e => !/frame|navigat/i.test(e)), []); await p.context().close();
    }
    { // the form: an itch.io code becomes its link, a test run comes back to a full form, only words are sent
      const p = await on(base, { hash: '#pepstation=send' }); await p.locator('.ps-form').waitFor(); assert.equal(await p.locator('.ps-how a').getAttribute('href'), 'https://pepecoinhub.com/pepstation/make/'); assert.match(await p.locator('.ps-ck a').getAttribute('href'), /pepstation\/$/); await p.fill('[name=title]', 'Pep Test'); await p.fill('[name=url]', 'https://fren4.github.io/game/'); await p.fill('[name=pitch]', 'A small test of the form.'); assert.equal(await p.locator('.ps-form select').count(), 0, 'nobody is asked for sizes'); await p.locator('[data-s=disc]').click();
      await p.locator('.ps-test').click(); await p.locator('.ca-frame').waitFor(); assert.equal(p.calls.some(c => c[0] === 'gry_ca_open'), false); await p.locator('.ps-close').click(); assert.equal(await p.inputValue('[name=title]'), 'Pep Test');
      await p.fill('[name=url]', '<iframe src="https://itch.io/embed-upload/123?color=333333" width="960"></iframe>'); await p.check('[name=rules]');
      const raw = Buffer.concat([Buffer.from([56]), Buffer.alloc(20, 7)]), sha = b => require('node:crypto').createHash('sha256').update(b).digest(), A58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'; let n = BigInt('0x' + Buffer.concat([raw, sha(sha(raw)).subarray(0, 4)]).toString('hex')), good = ''; while (n > 0n) { good = A58[Number(n % 58n)] + good; n /= 58n; }
      await p.fill('[name=address]', good.slice(0, -1) + (good.endsWith('z') ? 'y' : 'z')); await p.locator('.ps-form [type=submit]').click(); await p.locator('.ps-say.bad', { hasText: 'Checksum failed' }).waitFor(); assert.equal(p.calls.some(c => c[0] === 'gry_ca_submit'), false, 'a typo would lose the tips');
      await p.fill('[name=address]', good); await p.locator('.ps-form [type=submit]').click(); await p.waitForTimeout(500);
      const sent = p.calls.filter(c => c[0] === 'gry_ca_submit'); assert.equal(sent.length, 1);
      assert.deepEqual(sent[0][1].p, { title: 'Pep Test', url: 'https://itch.io/embed-upload/123?color=333333', pitch: 'A small test of the form.', address: good, shape: 'disc', mobile: false, ai: false, rules: true }); await p.context().close();
      const m = await on({ ...base, mine: [game(7, { status: 'changes', note: 'The sound is very loud.', mine: true })] }, { hash: '#pepstation=send' }); await m.locator('.ps-mine').waitFor(); assert.match(await m.locator('.ps-mine').textContent(), /small fix.*very loud/); assert.equal(await m.locator('.ps-form').count(), 0, 'one game per fren'); await snap(m, 'mine'); await m.context().close();
    }
    { // a message is dark on light, whatever the page around it says
      const p = await on(base, { hash: '#pepstation=99' }); await p.getByText('not on the shelf any more').waitFor(); assert.deepEqual(await p.locator('.ps-say').evaluate(e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]), ['rgb(10, 14, 19)', 'rgb(223, 232, 239)']); await snap(p, 'message'); await p.context().close(); }
    for (const width of [1200, 360]) { // a guest sends a game: a name, a bot check, a reminder about Discord, and the code stays in this browser
      const p = await on({ ...base, discord: false, can: 'logon', max: 2 }, { signed: false, hash: '#pepstation=send', width }); await p.locator('.ps-form').waitFor(); await p.getByText('You send it as a guest').waitFor(); await snap(p, 'guest-' + width);
      const over = await p.locator('.ps-send .ps-txt').evaluate(e => e.scrollWidth - e.clientWidth); assert.ok(over <= 1, 'nothing sticks out: ' + over);
      await p.context().route('**/games/js/human.js*', r => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: 'export const humanToken=async()=>"t"' }));
      await p.context().route('**/auth/v1/signup', r => r.fulfill({ json: { access_token: 'g', refresh_token: 'h', expires_in: 3600, user: { id: '00000000-0000-4000-8000-000000000077', is_anonymous: true } } }));
      await p.fill('[name=nick]', 'Visitor'); await p.fill('[name=title]', 'Pep Test'); await p.fill('[name=url]', 'https://fren4.github.io/game/'); await p.fill('[name=pitch]', 'A small test of the form.'); await p.check('[name=rules]'); await p.locator('.ps-form [type=submit]').click();
      await p.getByText('Come back here to see the answer').waitFor(); assert.equal(p.calls.find(c => c[0] === 'gry_ca_submit')[1].p.nick, 'Visitor'); assert.equal(await p.evaluate(() => localStorage.getItem('pepstation-codes')), JSON.stringify(['c'.repeat(64)])); await p.context().close();
    }
    { // back with Discord: the code moves the game over, once
      const p = await on({ ...base, max: 2 }, { hash: '#pepstation=send', init: () => { if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.setItem('pepstation-codes', JSON.stringify(['c'.repeat(64)])); } } });
      await p.locator('.ps-form').waitFor(); assert.equal(await p.locator('[name=nick]').count(), 0); assert.deepEqual(p.calls.filter(c => c[0] === 'gry_ca_claim').map(c => c[1]), [{ p_codes: ['c'.repeat(64)] }]); assert.equal(await p.evaluate(() => localStorage.getItem('pepstation-codes')), '[]'); await p.context().close(); }
    { // the second game: a button, then an empty form. A guest's own card says what is missing
      const p = await on({ ...base, max: 2, discord: false, mine: [game(7, { status: 'pending', mine: true, guest: true })] }, { hash: '#pepstation=send' }); await p.getByText('Sent as a guest. Log on with Discord by 29 January').waitFor(); await snap(p, 'guest-mine'); await p.getByText('Add another game').click(); await p.locator('.ps-form').waitFor(); assert.equal(await p.locator('.ps-mine').count(), 0); await p.context().close(); }
    { // the host desk: plays the waiting game and says yes, nothing else to do. Moderators and jurors get less.
      const own = { votes: 12, likes: 5, same_net: 3, opens: 240, reports: ['asks for a wallet'], jury_n: 2, jury_avg: 7.5, note: '' };
      const p = await shelf({ ...base, owner: true, mod: true, juror: false, jury: ['Lemon'], items: [game(1, own), game(2, { ...own, reports: [], same_net: 0 })], queue: [game(5, { status: 'pending', ...own, reports: [] })] });
      await p.locator('.ps-desk', { hasText: 'Host desk (1)' }).click(); await p.locator('.ca-body').waitFor(); await p.waitForTimeout(400); await snap(p, 'desk');
      await p.getByText('▶ Play and check').click(); await p.locator('.ps-hostbar').waitFor(); await p.waitForTimeout(300); await snap(p, 'check'); await p.getByText('✓ Approve').click(); await p.getByText('on the shelf for everybody').waitFor(); assert.equal(p.calls.some(c => c[0] === 'gry_ca_host'), false, 'the first click only asks'); await p.getByText('✓ Yes, make it public').click(); await p.getByText('is live.').waitFor(); assert.deepEqual(p.calls.filter(c => c[0] === 'gry_ca_host').map(c => c[1]), [{ p_action: 'approve', p_id: 5, p_text: null }]); assert.equal(p.calls.some(c => c[0] === 'storage'), false); assert.deepEqual(p.errors.filter(e => !/frame|navigat/i.test(e)), []); await p.context().close();
      const j = await shelf({ ...base, juror: true, items: [game(1, { my_score: 8 })] }); await j.locator('.ps-desk').click(); assert.equal(await j.locator('.ca-score .app-btn[aria-pressed=true]').textContent(), '8'); assert.equal(await j.getByText('Play and check').count(), 0); await j.context().close();
    }
    { const p = await shelf({ ...base, phase: 'done', items: [game(1, { votes: 3 }), game(2, { votes: 31, award: 'community' }), game(3, { title: 'Pond Kart', votes: 18, award: 'jury' })] }, { dark: true }); assert.match(await p.locator('.ps-cell').first().textContent(), /Community C/); assert.match(await p.locator('.ps-cell').nth(1).textContent(), /Jury Pick/); await p.waitForTimeout(900); await snap(p, 'results'); await p.context().close(); }
    { // no WebGL: names in boxes, everything still works
      const p = await shelf(base, { init: () => { HTMLCanvasElement.prototype.getContext = (o => function (t, ...a) { return /webgl/.test(t) ? null : o.call(this, t, ...a); })(HTMLCanvasElement.prototype.getContext); } }); await p.locator('.ps-cell').first().click(); await p.locator('.ps-game .ps-k', { hasText: 'Play' }).waitFor(); assert.deepEqual(p.errors, []); await p.context().close(); }
    { // the contest page, and its old address
      for (const [w, u] of [[1200, '/pepstation/'], [390, '/pepstation/'], [1200, '/arcade/'], [1200, '/pepstation/make/'], [390, '/pepstation/make/']]) { const c = await browser.newContext({ viewport: { width: w, height: 900 } }), p = await c.newPage(); await c.route('**/*', r => r.request().url().startsWith(origin) ? r.continue() : r.abort()); await p.goto(origin + u); await p.locator('h1', { hasText: 'PEPSTATION' }).waitFor(); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); if (u === '/pepstation/') await snap(p, 'page-' + w); if (u.endsWith('/make/')) { assert.equal(await p.locator('#cloudflare, #itch, #github, #netlify').count(), 4); await snap(p, 'make-' + w); } await c.close(); } }
    console.log('pepstation: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
