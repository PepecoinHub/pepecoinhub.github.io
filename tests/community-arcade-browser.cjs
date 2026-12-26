// Local Chromium check of the Community Arcade (owner, 22 Dec 2026). Fixture RPCs only, no network: the shelf, the vote,
// the form, the host desk, dark and light, phone and laptop, and that a hostile game stays inside its frame.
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
const game = (id, more = {}) => ({ id, title: 'Lily Jump ' + id, nick: 'Fren' + id, url: 'https://fren' + id + '.github.io/game/', pitch: 'Jump from lily to lily before the pond freezes.', how_to: 'Arrow keys to move, space to jump. Reach the far bank.', mobile: id % 2 === 0, ai: id === 2, address: id === 1 ? 'P' + 'a'.repeat(33) : null, pic_path: 'arcade-' + id + '-abcd.jpg', status: 'live', contest: true, mine: false, played: false, voted: false, ...more });
const base = { phase: 'open', submit_from: '2027-01-01T00:00:00Z', submit_to: '2027-01-27T00:00:00Z', vote_from: '2027-01-27T00:00:00Z', vote_to: '2027-01-30T00:00:00Z', discord: true, can: 'discord', owner: false, mod: false, juror: false, items: [game(1), game(2), game(3, { title: '<img src=x onerror=alert(1)>' })], mine: [], queue: [], jury: [] };
// a game that tries to break out: move the page, read its storage, open a window, ask for the clipboard
const HOSTILE = `<body style="background:#123;color:#fff;font:20px sans-serif"><p>GAME</p><script>window.res={};try{top.location='https://evil.example/';res.nav='tried'}catch(e){res.nav='blocked'}
  try{res.store=parent.localStorage.length}catch(e){res.store='blocked'}try{res.pop=window.open('https://evil.example/')?'opened':'blocked'}catch(e){res.pop='blocked'}
  try{localStorage.setItem('save','1');res.save=localStorage.getItem('save')}catch(e){res.save='no'}</script>`;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  const open = async (state, { width = 1200, dark = false, hash = '#frenarcade', beta = '?beta=arcade', signed = true } = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 800 : 900 }, colorScheme: dark ? 'dark' : 'light' });
    if (signed) await ctx.addInitScript(() => localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: '00000000-0000-4000-8000-000000000005', is_anonymous: false, identities: [{ provider: 'discord' }], app_metadata: { provider: 'discord', providers: ['discord'] } } })));
    await ctx.addInitScript(t => { try { localStorage.setItem('phw-theme', t); } catch (e) {} }, dark ? 'dark' : 'light');
    const page = await ctx.newPage(), calls = [], errors = []; page.calls = calls; page.errors = errors;
    page.on('console', m => { if (/Content Security Policy/.test(m.text()) && /frame|arcade/i.test(m.text())) errors.push(m.text()); });
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u.includes('/rpc/gry_ca_')) { const n = /gry_ca_\w+/.exec(u)[0], a = JSON.parse(r.request().postData() || '{}'); calls.push([n, a]);
        if (n === 'gry_ca_list') return r.fulfill({ json: state });
        if (n === 'gry_ca_pic') return r.fulfill({ json: pic.toString('base64') });
        if (n === 'gry_ca_vote') return r.fulfill({ json: { voted: a.p_on } });
        return r.fulfill({ json: { id: 9 } }); }
      if (u.includes('/storage/v1/object/public/gazette/')) return r.fulfill({ body: pic, contentType: 'image/png' });
      if (u.includes('/storage/v1/object/gazette/')) { calls.push(['upload', u]); return r.fulfill({ json: {} }); }
      if (/^https:\/\/fren\d\.github\.io\//.test(u)) return r.fulfill({ body: HOSTILE, contentType: 'text/html' });
      return u.startsWith(origin) ? r.continue() : r.fulfill({ json: null });
    });
    await page.goto(origin + '/meme/' + beta + hash); await page.keyboard.press('Shift');   // past the boot screen
    await page.waitForTimeout(900);
    return page;
  };
  const snap = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };
  try {
    if (Date.now() < Date.UTC(2027, 0, 1)) { const p = await open(base, { beta: '' }); await p.waitForTimeout(1500); assert.equal(await p.locator('.ca-pane').count(), 0, 'closed before 1 January'); assert.equal(await p.locator('a[href="#frenarcade"]').count(), 0); await p.context().close(); }
    for (const [width, dark] of [[1200, false], [1200, true], [390, true], [360, false]]) {
      const p = await open(base, { width, dark }); await p.locator('.ca-card').first().waitFor();
      assert.equal(await p.locator('.ca-card').count(), 3); assert.equal(await p.locator('.ca-card h3 img').count(), 0, 'a title is text, never HTML');
      assert.equal(await p.locator('.ca-row .app-btn', { hasText: 'Vote' }).count(), 0, 'no votes before the voting days');
      const box = await p.locator('.app-win:has(.ca-pane)').boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= width + 1, 'fits at ' + width);
      assert.equal(await p.evaluate(() => { const b = document.querySelector('.app-win .ca-pane'); return b.scrollWidth <= b.clientWidth + 1; }), true, 'no sideways scroll at ' + width);
      await p.waitForTimeout(500); await snap(p, 'shelf-' + width + (dark ? '-dark' : '')); await p.locator('[data-t=send]').click(); await p.locator('.ca-form').waitFor(); await snap(p, 'form-' + width + (dark ? '-dark' : ''));
      assert.deepEqual(p.errors, []); await p.context().close();
    }
    { // the game window: everything on one screen, and a hostile game stays inside
      const p = await open(base, { hash: '#frenarcade=1' }), f = p.frameLocator('.ca-frame'); await f.locator('p').waitFor();
      const res = await p.frames().find(x => x.url().includes('fren1.github.io')).evaluate(() => window.res);
      assert.equal(res.store, 'blocked'); assert.equal(res.pop, 'blocked'); assert.equal(res.save, '1', 'a game can keep its own saves'); await p.waitForTimeout(400);
      assert.ok(p.url().startsWith(origin + '/meme/'), 'the page did not move');
      const b = await p.locator('.app-win:has(.ca-frame)').boundingBox(); assert.ok(b.y + b.height <= 900 - 40, 'the whole game fits above the taskbar: ' + (b.y + b.height));
      assert.ok(p.calls.some(c => c[0] === 'gry_ca_open' && c[1].p_id === 1)); await snap(p, 'game-1200'); await p.context().close();
      const m = await open(base, { hash: '#frenarcade=1', width: 390 }); await m.locator('.ca-frame').waitFor(); await m.waitForTimeout(500); await snap(m, 'game-390'); await m.context().close();
    }
    { // the screensaver never covers a fren's game that is being played, and still comes when nobody plays
      const p = await open(base, { hash: '#frenarcade=1' }), thrown = []; p.on('pageerror', e => thrown.push(String(e))); await p.clock.install(); await p.reload(); await p.keyboard.press('Shift'); await p.clock.runFor(1500);
      await p.locator('.ca-frame').waitFor(); await p.locator('.ca-frame').click(); await p.mouse.move(600, 400); await p.clock.runFor(130000); await p.clock.runFor(130000); assert.equal(await p.locator('.saver').count(), 0, 'no screensaver over a game');
      await p.evaluate(() => document.activeElement.blur()); await p.clock.runFor(130000); assert.equal(await p.locator('.saver').count(), 1); assert.deepEqual(thrown.filter(x => /pondPoke/.test(x)), []); await p.context().close();
    }
    { // voting: a minute first, then one click
      const p = await open({ ...base, phase: 'vote', items: [game(1, { played: true }), game(2), game(3, { mine: true })] }); await p.locator('.ca-card').first().waitFor(); await p.waitForTimeout(400); await snap(p, 'vote');
      assert.equal(await p.locator('.ca-card .app-btn', { hasText: '👍 Vote' }).count(), 2, 'no vote button on your own game');
      await p.locator('.ca-card', { hasText: 'Lily Jump 1' }).locator('.app-btn', { hasText: 'Vote' }).click(); await p.waitForTimeout(300);
      assert.deepEqual(p.calls.find(c => c[0] === 'gry_ca_vote')[1], { p_id: 1, p_on: true });
      await p.locator('.ca-card', { hasText: 'Lily Jump 2' }).locator('.app-btn', { hasText: 'Vote' }).click(); await p.locator('.ca-vote').waitFor();
      assert.match(await p.locator('.ca-vote').textContent(), /Vote in \d+ s/); assert.equal(await p.locator('.ca-vote').isDisabled(), true); await p.context().close();
    }
    { // the form: an itch.io code becomes its link, the picture is redrawn as a small JPEG
      const p = await open(base, { hash: '#frenarcade=send' }); await p.locator('.ca-form').waitFor();
      await p.fill('[name=title]', 'Pep Test'); await p.fill('[name=url]', '<iframe src="https://itch.io/embed-upload/123?color=333333" width="960"></iframe>'); await p.fill('[name=pitch]', 'A small test of the form.'); await p.fill('[name=how_to]', 'Click around and win.');
      await p.setInputFiles('[name=pic]', path.join(root, 'assets/og-image.png')); await p.locator('.ca-shot img').waitFor(); await p.check('[name=rules]'); await p.click('.ca-form [type=submit]'); await p.waitForTimeout(300);
      const sent = p.calls.find(c => c[0] === 'gry_ca_submit')[1].p; assert.equal(sent.url, 'https://itch.io/embed-upload/123?color=333333'); assert.match(sent.pic, /^\/9j\//); assert.ok(sent.pic.length < 160000); assert.equal(sent.rules, true); await p.context().close();
    }
    { // a log-on gate without Discord
      const p = await open({ ...base, discord: false }, { signed: false, hash: '#frenarcade=send' }); await p.getByText('Log on with Discord to send a game.').waitFor(); assert.equal(await p.locator('.ca-form').count(), 0); await p.context().close(); }
    { // the host desk: approve puts the picture on the shelf first
      const own = { votes: 12, same_net: 3, opens: 240, reports: ['asks for a wallet'], jury_n: 2, jury_avg: 7.5, note: '' };
      const p = await open({ ...base, phase: 'count', owner: true, mod: true, juror: false, jury: ['Lemon'], items: [game(1, own), game(2, { ...own, reports: [], same_net: 0 })], queue: [game(5, { status: 'pending', pic_path: null, ...own, reports: [] })] });
      await p.locator('[data-t=desk]').click(); await p.locator('.ca-rows').waitFor(); await p.waitForTimeout(400); if (shots) { await p.locator('.app-win:has(.ca-pane)').screenshot({ path: path.join(shots, 'desk.png') }); }
      await p.getByText('✓ Approve').click(); await p.waitForTimeout(400); const order = p.calls.map(c => c[0]); assert.ok(order.indexOf('upload') > 0 && order.indexOf('upload') < order.lastIndexOf('gry_ca_host'));
      assert.match(p.calls.find(c => c[0] === 'gry_ca_host')[1].p_text, /^arcade-5-[a-z0-9]+\.jpg$/); await p.context().close();
      const j = await open({ ...base, juror: true, items: [game(1, { my_score: 8 })] }); await j.locator('[data-t=desk]').click(); assert.equal(await j.locator('.ca-score .app-btn[aria-pressed=true]').textContent(), '8'); assert.equal(await j.getByText('Approve').count(), 0); await j.context().close();
    }
    { const p = await open({ ...base, phase: 'done', items: [game(1, { votes: 3 }), game(2, { votes: 31, award: 'community' }), game(3, { title: 'Pond Kart', votes: 18, award: 'jury' })] }, { dark: true }); await p.locator('.ca-card').first().waitFor(); assert.match(await p.locator('.ca-card').first().textContent(), /Community Choice/); await p.waitForTimeout(400); await snap(p, 'results'); await p.context().close(); }
    console.log('community arcade: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
