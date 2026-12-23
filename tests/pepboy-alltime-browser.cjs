// PEP Boy ALL TIME in PondOS (owner, 2026-12-23): the ALL TIME button instead of RANDOM, six games (nine from 27 Dec) to
// turn through, the top 5 on the game's own page, a Discord player's best run goes in by itself, a guest signs a top 10
// run with a nickname, a refused nickname says why, scores wait when PondOS is not there. The windows look like PondOS,
// light and dark, and fit the screen. Local Chromium, a stand-in score server.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const until = async (f, expr) => { for (let i = 0; i < 120; i++) { if (await f.evaluate(expr)) return; await new Promise(r => setTimeout(r, 100)); } throw new Error('timeout: ' + expr); };
const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' }); };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    for (const [width, height, dark, day, discord] of [[1366, 768, false, '2026-12-24', false], [1366, 768, true, '2026-12-28', true], [390, 780, true, '2026-12-24', false]]) {
      const tag = width + (dark ? 'd' : 'l'), errors = [], sent = [], phone = width < 760;
      const board = { 1: ['Slightly Stoopid', 'Naux', 'Lemon', 'a guest', 'Psilocybe', 'BeebleBoxn', 'Lily', 'jkam2807', 'Lewy', 'A very long nickname here'].map((nick, i) => ({ nick, score: 24000 - i * 2100, verified: nick !== 'a guest', mine: false })), 6: [{ nick: 'Slightly Stoopid', score: 98350, verified: true, mine: false }] };
      const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, timezoneId: 'Europe/Warsaw' });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      const at = new Date(day + 'T12:00:00Z');
      await page.addInitScript(([d, disc, exp]) => {
        localStorage.setItem('phw-theme', d ? 'dark' : 'light');
        if (disc) localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x.y.z', refresh_token: 'r', expires_at: exp, user: { id: '00000000-0000-4000-8000-000000000001', identities: [{ provider: 'discord' }], app_metadata: { providers: ['discord'] }, user_metadata: { full_name: 'Byl' } } }));
      }, [dark, discord, Math.floor(at / 1000) + 86400]);
      await page.route('**/*', r => {
        const u = r.request().url(); if (u.startsWith(base)) return r.continue();
        const json = (x, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(x) });
        if (r.request().method() === 'OPTIONS') return json({});
        if (u.includes('/rpc/gry_pepboy_top')) return json({ top: board, me: discord && sent.length ? { [sent.at(-1).p_cart]: { score: sent.at(-1).p_score, place: 4 } } : {} });
        if (u.includes('/rpc/gry_pepboy_submit')) {
          const b = JSON.parse(r.request().postData()); sent.push(b);
          if (!discord && /^naux$/i.test(b.p_nick)) return json({ message: 'That nickname belongs to a Discord player. Pick another' }, 400);
          const nick = discord ? 'Byl' : b.p_nick, rows = board[b.p_cart] ||= [];
          rows.push({ nick, score: b.p_score, verified: discord, mine: discord }); rows.sort((x, y) => y.score - x.score); rows.splice(10);
          return json({ cart: b.p_cart, nick, verified: discord, best: b.p_score, place: rows.findIndex(x => x.nick === nick) + 1 });
        }
        return r.abort();
      });
      await page.clock.install({ time: at });
      await page.goto(base + '/meme/?pepboy=all'); await page.locator('[data-id="PEP Boy"]').waitFor({ state: 'attached' });
      await page.evaluate(() => { const a = document.querySelector('[data-id="PEP Boy"]'); for (const t of ['click', 'dblclick']) a.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true })); });
      await page.addStyleTag({ content: '.boot,.app-win:not(.pst-win),.balloon,.os-dlg{display:none!important}' });   // greetings of the season lie on top
      const con = page.frameLocator('iframe[src^="/pepboy/"]'); await con.locator('#tv').waitFor(); await page.waitForTimeout(700);
      const f = page.frames().find(f => f.url().includes('/pepboy/'));
      if (day > '2026-12-26') await f.evaluate('switchPack(1)');
      assert.equal(await con.locator('#random').count(), 0); assert.equal(await f.evaluate('document.documentElement.dataset.theme'), dark ? 'dark' : 'light');
      await shot(page, tag + '-menu');
      // the windows: inside the console's page, nothing cut off
      const fits = async id => { const r = await f.evaluate(id => { const d = document.getElementById(id), b = d.getBoundingClientRect(); return { l: b.left, t: b.top, r: innerWidth - b.right, b: innerHeight - b.bottom, wide: d.scrollWidth - d.clientWidth, tall: d.scrollHeight - d.clientHeight }; }, id); assert.ok(r.l >= 0 && r.t >= 0 && r.r >= 0 && r.b >= 0 && r.wide <= 0 && r.tall <= 1, tag + ' ' + id + ' ' + JSON.stringify(r)); };
      for (const [btn, id] of [['jump', 'dialog'], ['daily', 'board'], ['keysBtn', 'keys'], ['openCam', 'cam'], ['allTime', 'allTimeWin']]) {
        await f.evaluate(id => document.getElementById(id).click(), btn); await page.waitForTimeout(350); await fits(id); await shot(page, tag + '-' + id);
        if (id !== 'allTimeWin') { await con.locator('#' + id + ' .wx').click(); assert.equal(await f.evaluate(id => document.getElementById(id).open, id), false, 'the x closes ' + id); }
      }
      // turning the pages: buttons, keys, swipe; six games before 27 December, nine after
      const games = day > '2026-12-26' ? 9 : 6, name = () => f.evaluate('document.getElementById("atName").textContent');
      assert.equal(await name(), 'LILY LEAP'); assert.equal(await f.evaluate('document.getElementById("atPage").textContent'), '1 / ' + games);
      assert.equal(await con.locator('#atList li').count(), 10); assert.match(await con.locator('#atList li').first().textContent(), /1\.Slightly Stoopid24,000/);
      const seen = []; for (let i = 0; i < games; i++) { seen.push(await name()); await con.locator('#atNext').click(); } assert.equal(new Set(seen).size, games); assert.equal(await name(), 'LILY LEAP');
      if (!phone) { await page.keyboard.press('ArrowLeft'); assert.equal(await name(), games === 9 ? 'THE MORNING AFTER' : 'DUCK DUTY'); await page.keyboard.press('ArrowRight'); }
      const box = await con.locator('#atList').boundingBox(); await page.mouse.move(box.x + box.width * .8, box.y + 40); await page.mouse.down(); await page.mouse.move(box.x + box.width * .2, box.y + 44, { steps: 4 }); await page.mouse.up(); assert.equal(await name(), 'POND TANK', 'swipe');
      assert.match(await f.evaluate('document.getElementById("atNote").textContent'), /Be the first/);
      await con.locator('#atPlay').click(); assert.deepEqual(await f.evaluate('[scene,n]'), ['info', 2]);
      await f.evaluate('load(1)'); await page.waitForTimeout(400); await shot(page, tag + '-info');
      if (games === 9) for (const id of [10001, 40]) { await f.evaluate(`load(${id})`); await page.waitForTimeout(300); await shot(page, tag + '-info' + id); }
      if (!phone && !dark) for (const id of [2, 3, 4, 5, 6]) { await f.evaluate(`load(${id})`); await page.waitForTimeout(200); await shot(page, tag + '-info' + id); }
      await f.evaluate('load(1)'); await con.locator('.tap').click(); assert.equal(await f.evaluate('document.getElementById("allTimeWin").open'), true, 'the table on the game page opens the top 10'); await con.locator('#closeAllTime').click();
      // a finished run
      const finish = (id, score) => f.evaluate(`load(${id});start();q.score=${score};q.t=80;q.stage=3;q.result="lost"`);
      await finish(1, 17000);
      if (discord) { await until(f, 'q.place===5'); assert.deepEqual(sent.map(x => [x.p_cart, x.p_score, x.p_ms > 79000, x.p_stage]), [[1, 17000, true, 3]]); }
      else {
        await until(f, 'document.getElementById("sign").open'); assert.equal(sent.length, 0); await fits('sign'); await shot(page, tag + '-sign');
        await con.locator('#nick').fill('Naux'); await con.locator('#signSave').click(); await until(f, '/Discord player/.test(document.getElementById("signNote").textContent)');
        await con.locator('#nick').fill('Pond Guest'); await con.locator('#signSave').click(); await until(f, '!document.getElementById("sign").open&&q.place===5');
        assert.equal(sent.at(-1).p_nick, 'Pond Guest'); assert.equal(await page.evaluate(() => localStorage.getItem('pepgry-nick')), 'Pond Guest');
      }
      await page.waitForTimeout(500); await shot(page, tag + '-result');
      let n = sent.length; await finish(1, 9000); await page.waitForTimeout(500); assert.equal(sent.length, n, 'a worse run is not sent');
      await finish(7, 9000); await page.waitForTimeout(500); assert.equal(sent.length, n, 'the remixes have no table');
      await finish(2, 5000); await until(f, 'q.place===1'); assert.equal(sent.length, n + 1);
      await f.evaluate('menu();load(2)'); await until(f, 'AllTime.rows(2)[0]?.mine===true');
      await f.evaluate('start();requestMenu()'); await page.waitForTimeout(300); await fits('exit'); await shot(page, tag + '-exit'); await con.locator('#leave').click();
      await finish(3, 800); await until(f, 'scene==="result"'); await f.evaluate('document.getElementById("send").click()'); await page.waitForTimeout(300); await shot(page, tag + '-share'); await fits('share');
      await page.waitForTimeout(300); assert.equal(await f.evaluate('Object.keys(JSON.parse(localStorage.getItem("pond98.alltime.wait")||"{}")).length'), 0, 'nothing left waiting');
      assert.deepEqual(errors, []); await ctx.close();
    }
    // outside PondOS the page has no network: the score waits in the browser and goes in when PondOS opens
    const ctx = await browser.newContext(), p = await ctx.newPage(), sent = []; await p.addInitScript(() => localStorage.setItem('pepgry-nick', 'Waiter'));
    await p.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.request().url().includes('gry_pepboy_submit') ? (r.request().postData() && sent.push(JSON.parse(r.request().postData())), r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{"best":700,"place":1,"nick":"Waiter"}' })) : r.abort());
    await p.goto(base + '/pepboy/'); await p.evaluate('load(5);start();q.score=700;q.t=30;q.result="lost"'); await until(p, 'scene==="result"'); await p.evaluate('menu();AllTime.open(5)');
    assert.match(await p.locator('#atNote').textContent(), /Open PondOS/); assert.equal(await p.locator('#sign').evaluate(d => d.open), false);
    await p.goto(base + '/meme/?pepboy=all'); await p.locator('[data-id="PEP Boy"]').waitFor({ state: 'attached' });
    await p.evaluate(() => { const a = document.querySelector('[data-id="PEP Boy"]'); for (const t of ['click', 'dblclick']) a.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true })); });
    for (let i = 0; i < 60 && !sent.length; i++) await p.waitForTimeout(100);
    assert.deepEqual(sent, [{ p_cart: 5, p_nick: 'Waiter', p_score: 700, p_ms: 30000, p_stage: 1 }]);
    console.log('PASS: PEP Boy ALL TIME, Discord and guest, light and dark, 6 and 9 games, laptop and phone, and from outside PondOS.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
