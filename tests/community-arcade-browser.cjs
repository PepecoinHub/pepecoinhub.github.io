// Local Chromium check of PEPSTATION, the Community Arcade (owner, 22 and 26 Dec 2026). Fixture RPCs only, no network: the start,
// the shelf, the vote, the form without files, the host desk with its picture, full screen, phone and laptop, and that a hostile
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
const game = (id, more = {}) => ({ id, title: 'Lily Jump ' + id, nick: 'Fren' + id, url: 'https://fren' + id + '.github.io/game/', pitch: 'Jump from lily to lily before the pond freezes.', size: ['16:9', '4:3', '9:16'][id % 3], shape: ['case', 'disc', 'cart', 'tv', 'cab', 'block'][id % 6], mobile: id % 2 === 0, ai: id === 2, address: id === 1 ? 'P' + 'a'.repeat(33) : null, pic_path: 'arcade-' + id + '-abcd.jpg', status: 'live', contest: true, mine: false, played: false, voted: false, ...more });
const base = { phase: 'open', submit_from: '2027-01-01T00:00:00Z', submit_to: '2027-01-27T00:00:00Z', vote_from: '2027-01-27T00:00:00Z', vote_to: '2027-01-30T00:00:00Z', discord: true, can: 'discord', owner: false, mod: false, juror: false, items: [game(1), game(2), game(3, { title: '<img src=x onerror=alert(1)>' })], mine: [], queue: [], jury: [] };
// a game that tries to break out: move the page, read its storage, open a window, ask for the clipboard
const HOSTILE = `<body style="background:#123;color:#fff;font:20px sans-serif"><p>GAME</p><script>window.res={};try{top.location='https://evil.example/';res.nav='tried'}catch(e){res.nav='blocked'}
  try{res.store=parent.localStorage.length}catch(e){res.store='blocked'}try{res.pop=window.open('https://evil.example/')?'opened':'blocked'}catch(e){res.pop='blocked'}
  try{localStorage.setItem('save','1');res.save=localStorage.getItem('save')}catch(e){res.save='no'}</script>`;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (state, { width = 1200, dark = false, hash = '#pepstation', beta = '?beta=arcade', signed = true, full = '0', init = null, slow = false } = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 800 : 900 }, colorScheme: dark ? 'dark' : 'light' });
    if (signed) await ctx.addInitScript(() => localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: '00000000-0000-4000-8000-000000000005', is_anonymous: false, identities: [{ provider: 'discord' }], app_metadata: { provider: 'discord', providers: ['discord'] } } })));
    await ctx.addInitScript(t => { try { localStorage.setItem('phw-theme', t); } catch (e) {} }, dark ? 'dark' : 'light');
    await ctx.addInitScript(f => { try { if (f !== null) localStorage.setItem('pepstation-full', f); } catch (e) {} }, full); if (init) await ctx.addInitScript(init);
    const page = await ctx.newPage(), calls = [], errors = []; page.calls = calls; page.errors = errors;
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (/Content Security Policy/.test(m.text()) && /frame|arcade/i.test(m.text())) errors.push(m.text()); });
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u.includes('/rpc/gry_ca_')) { const n = /gry_ca_\w+/.exec(u)[0], a = JSON.parse(r.request().postData() || '{}'); calls.push([n, a]);
        if (n === 'gry_ca_list') return r.fulfill({ json: state });
        if (n === 'gry_ca_vote') return r.fulfill({ json: { voted: a.p_on } });
        return r.fulfill({ json: { id: 9 } }); }
      if (u.includes('/storage/v1/object/public/gazette/')) return r.fulfill({ body: pic, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' } });
      if (u.includes('/storage/v1/object/gazette/')) { calls.push(['upload', u]); return r.fulfill({ json: {} }); }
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
      assert.equal(p.calls.filter(c => c[0] === 'gry_ca_open').length, 0, 'no game loads before Play'); assert.equal(await p.locator('iframe.ca-frame').count(), 0);
      await inside(p, '.app-win.ps-win', width); await p.waitForTimeout(1300); await snap(p, 'shelf-' + width + (dark ? '-dark' : ''));
      await p.locator('.ps-cell', { hasText: 'Your game here' }).first().click(); await p.locator('.ps-form').waitFor(); assert.equal(await p.locator('.ps-con input[type=file]').count(), 0, 'nobody uploads anything'); await p.fill('[name=title]', 'Żabka Jumper 3000'); await p.locator('[data-s=cab]').click(); await p.waitForTimeout(700); await snap(p, 'form-' + width + (dark ? '-dark' : ''));
      assert.equal(await p.evaluate(() => { const b = document.querySelector('.ps-send .ps-txt'); return b.scrollWidth <= b.clientWidth + 1; }), true, 'no sideways scroll at ' + width); assert.deepEqual(p.errors, []); await p.context().close();
    }
    { // keys: arrows walk the shelf, Escape goes back one step
      const p = await shelf(base); await p.keyboard.press('ArrowRight'); assert.equal(await p.locator('.ps-cell.on').evaluate(b => [...b.parentNode.children].indexOf(b)), 1); await p.keyboard.press('Enter'); await p.locator('.ps-game').waitFor(); await p.waitForTimeout(500); await snap(p, 'detail'); await p.keyboard.press('Escape'); await p.locator('.ps-shelf').waitFor(); await p.keyboard.press('Escape'); assert.equal(await p.locator('.ps-con').count(), 0, 'turned off'); await p.context().close(); }
    { // the game: a hostile one stays inside, the window takes its shape, the page keeps no keys
      for (const id of [1, 2, 3]) {
        const p = await on(base, { hash: '#pepstation=' + id }); const before = await p.locator('.app-win.ps-win').boundingBox(); await p.locator('.ps-game .ps-k', { hasText: 'Play' }).click(); const f = p.frameLocator('.ca-frame'); await f.locator('p').waitFor(); await p.waitForTimeout(300);
        const res = await p.frames().find(x => x.url().includes('fren' + id + '.github.io')).evaluate(() => window.res); assert.equal(res.store, 'blocked'); assert.equal(res.pop, 'blocked'); assert.equal(res.save, '1', 'a game can keep its own saves'); assert.ok(p.url().startsWith(origin + '/meme/'), 'the page did not move');
        const g = await p.locator('.ca-frame').boundingBox(), w = await p.locator('.app-win.ps-win').boundingBox(), r = [16 / 9, 4 / 3, 9 / 16][id % 3]; assert.ok(Math.abs(g.width / g.height - r) < .02, 'the frame has the shape of the game: ' + g.width + '×' + g.height); assert.ok(w.width - g.width < (id === 2 ? 130 : 24), 'and the window follows it: ' + (w.width - g.width)); assert.ok(w.y >= 0 && w.y + w.height <= 900 - 40, 'above the taskbar');
        await p.locator('.ps-bar').click({ position: { x: 5, y: 5 } }); await p.keyboard.press('Escape'); assert.equal(await p.locator('.ca-frame').count(), 1, 'Escape belongs to the game'); await snap(p, 'game-' + id); assert.ok(p.calls.some(c => c[0] === 'gry_ca_open' && c[1].p_id === id));
        if (id === 1) { await p.locator('.ps-bar .ps-fs').click(); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => !!document.fullscreenElement), true); const x = await p.locator('.ca-frame').boundingBox(); assert.ok(x.height > 780, 'big: ' + x.height); await snap(p, 'full'); await p.locator('.ps-bar .ps-fs').click(); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => !!document.fullscreenElement || !!document.querySelector('.ps-full')), false); }
        await p.locator('.ps-close').click(); assert.equal(await p.locator('.ca-frame').count(), 0, 'closed means gone, sound too'); await p.waitForTimeout(250); const after = await p.locator('.app-win.ps-win').boundingBox(); assert.ok(Math.abs(after.width - before.width) < 2 && Math.abs(after.height - before.height) < 2, 'the window gets its size back: ' + JSON.stringify([before, after])); assert.deepEqual(p.errors.filter(e => !/frame|navigat/i.test(e)), []); await p.context().close(); }
      const m = await on(base, { hash: '#pepstation=2', width: 390, init: () => { Element.prototype.requestFullscreen = undefined; Element.prototype.webkitRequestFullscreen = undefined; } }); await m.waitForTimeout(500); await snap(m, 'detail-390'); await m.locator('.ps-game .ps-k', { hasText: 'Play' }).click(); await m.locator('.ca-frame').waitFor(); await m.waitForTimeout(300); await snap(m, 'game-390');
      await m.locator('.ps-bar .ps-fs').click(); await m.waitForTimeout(200); const b = await m.locator('.ps-con').boundingBox(); assert.deepEqual([b.x, b.y, b.width, b.height], [0, 0, 390, 800], 'an iPhone: the console takes the whole page'); await m.locator('.ps-bar .ps-fs').click(); await m.context().close();
    }
    { // the screensaver never covers a fren's game that is being played, and still comes when nobody plays
      const p = await open(base, { hash: '#pepstation=1' }), thrown = []; p.on('pageerror', e => thrown.push(String(e))); await p.clock.install(); await p.reload(); await p.keyboard.press('Shift'); await p.clock.runFor(1500);
      await p.locator('.ps-game .ps-k', { hasText: 'Play' }).click(); await p.locator('.ca-frame').waitFor(); await p.locator('.ca-frame').click(); await p.mouse.move(600, 400); await p.clock.runFor(130000); await p.clock.runFor(130000); assert.equal(await p.locator('.saver').count(), 0, 'no screensaver over a game');
      await p.evaluate(() => document.activeElement.blur()); await p.clock.runFor(130000); assert.equal(await p.locator('.saver').count(), 1); assert.deepEqual(thrown.filter(x => /pondPoke/.test(x)), []); await p.context().close();
    }
    { // voting: a minute first, then one click
      const p = await shelf({ ...base, phase: 'vote', items: [game(1, { played: true }), game(2), game(3, { mine: true })] }); assert.equal(await p.locator('.ps-cell').count(), 3, 'no empty slots after the submissions'); const go = async n => { await p.locator('.ps-cell', { hasText: 'Lily Jump ' + n }).click(); await p.locator('.ps-game').waitFor(); };
      await go(1); await p.locator('.ps-vote').click(); await p.waitForTimeout(300); assert.deepEqual(p.calls.find(c => c[0] === 'gry_ca_vote')[1], { p_id: 1, p_on: true }); assert.equal(await p.locator('.ps-vote').textContent(), '✓ You like it'); await p.locator('.ps-game .ps-k', { hasText: 'Back' }).click();
      await go(2); await p.locator('.ps-game .ps-vote').click(); await p.locator('.ps-bar .ps-vote').waitFor(); assert.match(await p.locator('.ps-bar .ps-vote').textContent(), /Vote in \d+ s/); assert.equal(await p.locator('.ps-bar .ps-vote').isDisabled(), true); assert.deepEqual(p.errors.filter(e => !/frame|navigat/i.test(e)), []); await p.context().close();
    }
    { // the form: an itch.io code becomes its link, a test run comes back to a full form, only words are sent
      const p = await on(base, { hash: '#pepstation=send' }); await p.locator('.ps-form').waitFor(); await p.fill('[name=title]', 'Pep Test'); await p.fill('[name=url]', 'https://fren4.github.io/game/'); await p.fill('[name=pitch]', 'A small test of the form.'); await p.selectOption('[name=size]', '9:16'); await p.locator('[data-s=disc]').click();
      await p.locator('.ps-test').click(); await p.locator('.ca-frame').waitFor(); assert.equal(p.calls.some(c => c[0] === 'gry_ca_open'), false); await p.locator('.ps-close').click(); assert.equal(await p.inputValue('[name=title]'), 'Pep Test');
      await p.fill('[name=url]', '<iframe src="https://itch.io/embed-upload/123?color=333333" width="960"></iframe>'); await p.check('[name=rules]'); await p.locator('.ps-form [type=submit]').click(); await p.waitForTimeout(300);
      assert.deepEqual(p.calls.find(c => c[0] === 'gry_ca_submit')[1].p, { title: 'Pep Test', url: 'https://itch.io/embed-upload/123?color=333333', pitch: 'A small test of the form.', address: '', size: '9:16', shape: 'disc', mobile: false, ai: false, rules: true }); await p.context().close();
      const m = await on({ ...base, mine: [game(7, { status: 'changes', note: 'The sound is very loud.', mine: true })] }, { hash: '#pepstation=send' }); await m.locator('.ps-mine').waitFor(); assert.match(await m.locator('.ps-mine').textContent(), /small fix.*very loud/); assert.equal(await m.locator('.ps-form').count(), 0, 'one game per fren'); await snap(m, 'mine'); await m.context().close();
    }
    { // a log-on gate without Discord
      const p = await on({ ...base, discord: false }, { signed: false, hash: '#pepstation=send' }); await p.getByText('Log on with Discord first').waitFor(); assert.equal(await p.locator('.ps-form').count(), 0); await p.context().close(); }
    { // the host desk: plays the waiting game, takes the picture of it himself, says yes. Moderators and jurors get less.
      const own = { votes: 12, same_net: 3, opens: 240, reports: ['asks for a wallet'], jury_n: 2, jury_avg: 7.5, note: '' };
      // this tab, filmed: grey page, and the frame of the game in green
      const film = () => { navigator.mediaDevices.getDisplayMedia = async () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; const d = () => { x.fillStyle = '#777'; x.fillRect(0, 0, c.width, c.height); const b = document.querySelector('.ca-frame').getBoundingClientRect(); x.fillStyle = '#00c000'; x.fillRect(b.left, b.top, b.width, b.height); }; d(); setInterval(d, 50); return c.captureStream(20); }; };
      const p = await shelf({ ...base, owner: true, mod: true, juror: false, jury: ['Lemon'], items: [game(1, own), game(2, { ...own, reports: [], same_net: 0 })], queue: [game(5, { status: 'pending', pic_path: null, ...own, reports: [] })] }, { init: film });
      await p.locator('.ps-desk', { hasText: 'Host desk (1)' }).click(); await p.locator('.ca-body').waitFor(); await p.waitForTimeout(400); await snap(p, 'desk'); let shot = null; p.on('request', r => { if (r.url().includes('/storage/v1/object/gazette/')) shot = r.postDataBuffer(); });
      await p.getByText('▶ Play and check').click(); await p.locator('.ps-hostbar').waitFor(); await p.waitForTimeout(300); await p.getByText('Take the picture').click(); await p.getByText('Picture saved.').waitFor(); await snap(p, 'check');
      const calls = p.calls.map(c => c[0]); assert.ok(calls.indexOf('upload') > 0 && calls.indexOf('upload') < calls.lastIndexOf('gry_ca_host')); const pc = p.calls.find(c => c[0] === 'gry_ca_host')[1]; assert.equal(pc.p_action, 'picture'); assert.match(pc.p_text, /^arcade-5-[a-z0-9]+\.jpg$/);
      const px = await p.evaluate(async b => { const i = await createImageBitmap(new Blob([new Uint8Array(b)], { type: 'image/jpeg' })), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [i.width, i.height, [...x.getImageData(4, 4, 1, 1).data], [...x.getImageData(635, 355, 1, 1).data]]; }, [...shot]);
      assert.deepEqual(px.slice(0, 2), [640, 360]); for (const c of px.slice(2)) assert.ok(c[1] > 150 && c[0] < 60, 'only the game is in the picture: ' + c); await p.getByText('✓ Approve').click(); await p.getByText('is live.').waitFor(); assert.deepEqual(p.calls.filter(c => c[0] === 'gry_ca_host').at(-1)[1], { p_action: 'approve', p_id: 5, p_text: null }); assert.deepEqual(p.errors.filter(e => !/frame|navigat/i.test(e)), []); await p.context().close();
      const j = await shelf({ ...base, juror: true, items: [game(1, { my_score: 8 })] }); await j.locator('.ps-desk').click(); assert.equal(await j.locator('.ca-score .app-btn[aria-pressed=true]').textContent(), '8'); assert.equal(await j.getByText('Play and check').count(), 0); await j.context().close();
    }
    { const p = await shelf({ ...base, phase: 'done', items: [game(1, { votes: 3 }), game(2, { votes: 31, award: 'community' }), game(3, { title: 'Pond Kart', votes: 18, award: 'jury' })] }, { dark: true }); assert.match(await p.locator('.ps-cell').first().textContent(), /Community C/); assert.match(await p.locator('.ps-cell').nth(1).textContent(), /Jury Pick/); await p.waitForTimeout(900); await snap(p, 'results'); await p.context().close(); }
    { // no WebGL: names in boxes, everything still works
      const p = await shelf(base, { init: () => { HTMLCanvasElement.prototype.getContext = (o => function (t, ...a) { return /webgl/.test(t) ? null : o.call(this, t, ...a); })(HTMLCanvasElement.prototype.getContext); } }); await p.locator('.ps-cell').first().click(); await p.locator('.ps-game .ps-k', { hasText: 'Play' }).waitFor(); assert.deepEqual(p.errors, []); await p.context().close(); }
    { // the contest page, and its old address
      for (const [w, u] of [[1200, '/pepstation/'], [390, '/pepstation/'], [1200, '/arcade/']]) { const c = await browser.newContext({ viewport: { width: w, height: 900 } }), p = await c.newPage(); await c.route('**/*', r => r.request().url().startsWith(origin) ? r.continue() : r.abort()); await p.goto(origin + u); await p.locator('h1', { hasText: 'PEPSTATION' }).waitFor(); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); if (u === '/pepstation/') await snap(p, 'page-' + w); await c.close(); } }
    console.log('pepstation: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
