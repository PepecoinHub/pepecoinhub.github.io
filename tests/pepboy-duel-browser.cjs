// PEP Boy challenges through LAN Party (owner, 2026-12-22): a result goes to the chat as one line, another player's button
// opens the same cartridge with the score to beat, and the answer names them. Local Chromium, a stand-in chat server.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
// the console forbids eval inside the page (CSP), so the waiting happens here
const until = async (f, expr) => { for (let i = 0; i < 100; i++) { if (await f.evaluate(expr)) return; await new Promise(r => setTimeout(r, 100)); } throw new Error('timeout: ' + expr); };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    for (const width of [1280, 390]) {
      const said = [], errors = []; let refuse = true;
      const at = new Date('2026-12-28T12:00:00Z');
      const chat = [{ id: 1, user_id: '00000000-0000-4000-8000-000000000001', nick: 'Naux', verified: false, body: '🎮 500 pts in Brick Party. Who beats that? [pep:10000:500]', at: at.toISOString() },
        { id: 2, user_id: '00000000-0000-4000-8000-000000000002', nick: 'Odd', verified: false, body: 'nope [pep:77777:5] <b>x</b>', at: at.toISOString() }];
      const page = await browser.newPage({ viewport: { width, height: 800 } }); page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', r => {
        const u = r.request().url(); if (u.startsWith(base)) return r.continue();
        const json = (x, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(x) });
        if (r.request().method() === 'OPTIONS') return json({});
        if (/\/rpc\/gry_lobby_(feed|chat)$/.test(u)) return json({ online: 3, messages: chat, hidden: [] });
        if (u.includes('/rpc/gry_lobby_say')) { if (refuse) { refuse = false; return json({ message: 'Slow down' }, 400); } said.push(JSON.parse(r.request().postData()).p_text); return json({ id: 9 }); }
        return r.abort();
      });
      await page.clock.setFixedTime(at);
      await page.goto(base + '/meme/?pepboy=all#lan');
      const beat = page.locator('.lan-msg .lan-pep'); await beat.waitFor({ timeout: 15000 });
      assert.equal(await beat.count(), 1, 'an unknown cartridge gets no button'); assert.match(await beat.textContent(), /Beat 500/);
      await beat.dispatchEvent('click');
      const con = page.frameLocator('iframe[src^="/pepboy/"]'); await con.locator('#tv').waitFor();
      const frame = () => page.frames().find(f => f.url().includes('/pepboy/'));
      await page.waitForFunction(() => /PEP-10000-500$/.test(document.querySelector('iframe[src^="/pepboy/"]').src));
      await until(frame(), 'typeof rival!=="undefined"&&rival===500&&n===10000');
      await frame().evaluate('start();q.score=900;q.result="won"'); await until(frame(), 'scene==="result"');
      await con.locator('#send').dispatchEvent('click'); const post = con.locator('#post');
      await post.dispatchEvent('click'); await until(frame(), 'document.getElementById("post").textContent==="Slow down"');
      await post.dispatchEvent('click'); await until(frame(), 'document.getElementById("post").textContent==="POSTED"');
      await post.dispatchEvent('click'); await page.waitForTimeout(200);
      assert.deepEqual(said, ['@Naux I beat your 500: 900 pts in Brick Party. Your move, fren! [pep:10000:900]']);
      // a new run of a classic game: an open challenge
      await con.locator('#closeShare').dispatchEvent('click'); await frame().evaluate('menu();load(7);start();q.score=1234;q.result="lost"'); await until(frame(), 'scene==="result"');
      await con.locator('#send').dispatchEvent('click'); if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/duel-' + width + '.png' });
      await post.dispatchEvent('click'); await until(frame(), 'document.getElementById("post").textContent==="POSTED"');
      assert.equal(said[1], '🎮 1234 pts in Lily Leap #0007. Who beats that? [pep:7:1234]'); assert.ok(said.every(t => t.length <= 200));
      assert.deepEqual(errors, []); await page.close();
    }
    // an old PondOS tab (it does not know the request) and a chat that never answers: the button says so and works again
    for (const kind of ['old', 'silent']) {
      const p = await browser.newPage(); await p.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.request().url().includes('gry_lobby_say') ? undefined : r.abort());
      if (kind === 'old') await p.addInitScript(() => window.addEventListener('message', e => { if (e.data && e.data.open === 'pepboy-post') e.stopImmediatePropagation(); }));   // registered first, so PondOS never hears it
      await p.goto(base + '/meme/?pepboy=all'); await p.locator('[data-id="PEP Boy"]').waitFor({ state: 'attached' });
      await p.evaluate(() => { const a = document.querySelector('[data-id="PEP Boy"]'); a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); a.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true })); });
      await p.locator('iframe[src^="/pepboy/"]').waitFor({ state: 'attached' }); await p.waitForTimeout(800);
      const f = p.frames().find(f => f.url().includes('/pepboy/')); await f.evaluate('load(1);start();q.score=5;q.result="lost"'); await until(f, 'scene==="result"');
      await f.evaluate('document.getElementById("send").click();document.getElementById("post").click()'); await p.waitForTimeout(kind === 'old' ? 4600 : 16000);
      assert.match(await f.evaluate('document.getElementById("post").textContent'), kind === 'old' ? /OUT OF DATE/ : /NO ANSWER/, kind); assert.equal(await f.evaluate('document.getElementById("post").disabled'), false);
      await p.close();
    }
    // outside PondOS there is no chat to post to
    const p = await browser.newPage(); await p.goto(base + '/pepboy/'); await p.evaluate('load(1);start();q.score=5;q.result="lost"'); await until(p, 'scene==="result"');
    await p.evaluate('document.getElementById("send").click()'); assert.equal(await p.evaluate('document.getElementById("post").hidden'), true);
    console.log('PASS: PEP Boy challenge posted once, refused message shown, taken from the chat, answered by name, 1280/390px.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
