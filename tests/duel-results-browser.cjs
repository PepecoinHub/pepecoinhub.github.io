// LAN Party challenges tell how it went (owner, 2026-12-26): a line under the message with how many tried and who beat it, sent by
// the console itself on a win and on a loss, one balloon for the challenger. Local Chromium, a stand-in chat server. SHOTS=<folder>.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const until = async (f, expr) => { for (let i = 0; i < 100; i++) { try { if (await (typeof f === 'function' ? f() : f).evaluate(expr)) return; } catch (e) { /* the frame is just changing its page */ } await new Promise(r => setTimeout(r, 100)); } throw new Error('timeout: ' + expr); };
const uid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), SH = 'abcdef000001';
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    for (const [width, dark, down] of [[1280, true, false], [390, true, false], [390, false, false], [1280, false, true]]) {
      const sent = [], errors = [], at = new Date('2026-12-28T12:00:00Z'); let loads = 0;
      const msg = (id, who, nick, body) => ({ id, user_id: uid(who), nick, verified: true, body, at: at.toISOString() });
      const chat = [msg(1, 1, 'Budzik', '🎮 3460 pts in Lily Leap #0013. Who beats that? [pep:13:3460]'), msg(2, 2, 'Byl', '🎮 500 pts in Brick Party. Who beats that? [pep:10000:500]'),
        msg(3, 3, 'Lemon', '👻 Race my shadow! Pepe Bros stage 1 in 20.00 s, 3 bros saved. [bros:' + SH + ']'), msg(4, 4, 'Naux', '🎮 77 pts in Duck Duty #0006. Who beats that? [pep:6:77]'), msg(5, 4, 'Naux', 'gm frens')];
      const lines = [{ id: 1, tag: 'pep:13:3460', n: 1, nick: null, verified: false, result: null, by: null, mine: false }, { id: 2, tag: 'pep:10000:500', n: 4, nick: 'Gvandal <i>', verified: true, result: 900, by: null, mine: true },
        { id: 3, tag: 'bros:' + SH, n: 2, nick: null, verified: false, result: 18760, by: 1240, mine: false }];
      const page = await browser.newPage({ viewport: { width, height: 800 } }); page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(([d, exp, id]) => { localStorage.setItem('phw-theme', d ? 'dark' : 'light'); localStorage.setItem('pepgry-nick', 'Byl');
        localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x.y.z', refresh_token: 'r', expires_at: exp, user: { id, identities: [{ provider: 'discord', identity_data: { full_name: 'Byl' } }], app_metadata: { providers: ['discord'] } } })); }, [dark, Math.floor(at / 1000) + 86400, uid(2)]);
      await page.route('**/*', r => {
        const u = r.request().url(); if (u.startsWith(base)) return r.continue();
        const json = (x, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(x) });
        if (r.request().method() === 'OPTIONS') return json({});
        if (u.includes('/rpc/gry_lobby_chat')) { const a = JSON.parse(r.request().postData()).p_after; return json({ online: 3, messages: chat.filter(m => m.id > a), hidden: [] }); }
        if (u.includes('/rpc/gry_duel_lines')) { loads++; return down ? json({ message: 'no such function' }, 404) : json(lines); }
        if (u.includes('/rpc/gry_duel_result')) {
          const b = JSON.parse(r.request().postData()); sent.push(b); if (down) return json({ message: 'no' }, 404);
          return json(b.p_tag === 'pep:13:3460' ? { ...lines[0], n: 2, ...(b.p_value > 3460 ? { nick: 'Byl', verified: true, result: b.p_value } : {}) } : { ...lines[2], n: 3, nick: 'Byl', result: 15000, by: 5000 });
        }
        if (u.includes('/rpc/gry_pepbros_shadow')) return json({ id: SH, stage: 1, nick: 'Lemon', verified: true, score: 3000, ms: 20000, bros: 0, path: Array(300).fill(45000), mine: false });
        return r.abort();
      });
      await page.clock.setFixedTime(at);
      await page.goto(base + '/meme/?pepboy=all#lan');
      const row = i => page.locator('.lan-log .lan-msg').nth(i), line = i => row(i).locator('.lan-tries');
      await row(4).waitFor({ timeout: 15000 });
      if (!down) {
        await line(0).waitFor(); assert.deepEqual(await page.locator('.lan-tries').allTextContents(), ['⚔ 1 fren tried · still standing', '⚔ 4 frens tried · 👑 Gvandal <i> beat it: 900', '⚔ 2 frens tried · 👑 A guest beat it by 1.24 s']);
        assert.equal(await line(3).count(), 0, 'nobody tried: no line');
        // my own challenge was beaten: one balloon
        const bal = page.locator('.balloon', { hasText: 'beat your 500' }); await bal.waitFor({ timeout: 15000 }); assert.match(await bal.textContent(), /Gvandal <i> beat your 500.*Brick Party: 900 pts/s); assert.equal(await page.locator('.balloon', { hasText: 'beat your' }).count(), 1);
      }
      if (process.env.SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: `${process.env.SHOTS}/lines-${width}${dark ? 'd' : 'l'}${down ? '-down' : ''}.png` }); }
      // a loss and then a win go to the server by themselves, with nothing to press
      await row(0).locator('.lan-pep').dispatchEvent('click'); const frame = () => page.frames().find(f => f.url().includes('/pepboy/'));
      await page.frameLocator('iframe[src^="/pepboy/"]').locator('#tv').waitFor(); await until(frame, 'typeof rival!=="undefined"&&rival===3460&&n===13');
      await frame().evaluate('start();q.score=100;q.result="lost"'); await until(frame, 'scene==="result"');
      if (!down) await page.waitForFunction(() => /2 frens tried · still standing/.test(document.querySelector('.lan-tries').textContent));
      await frame().evaluate('start();q.score=9640;q.stage=4;q.result="lost"'); await until(frame, 'scene==="result"');
      if (!down) await page.waitForFunction(() => /2 frens tried · 👑 Byl beat it: 9640/.test(document.querySelector('.lan-tries').textContent));
      await page.waitForTimeout(300); assert.deepEqual(sent.map(b => [b.p_tag, b.p_nick, b.p_value, b.p_stage]), [['pep:13:3460', 'Byl', 100, 1], ['pep:13:3460', 'Byl', 9640, 4]]);
      // a game that is nobody's challenge tells nothing
      await frame().evaluate('menu();load(7);start();q.score=5;q.result="lost"'); await until(frame, 'scene==="result"'); await page.waitForTimeout(300); assert.equal(sent.length, 2);
      // a shadow race
      await row(2).locator('.lan-bros').dispatchEvent('click'); await page.waitForFunction(() => /shadow=/.test(document.querySelector('iframe[src^="/pepboy/"]').src));
      await until(frame, 'typeof ShadowRace!=="undefined"&&ShadowRace.ready()'); await frame().evaluate('pbPlay();q.elapsed=15;q.result="won"'); await until(frame, 'scene==="result"');
      for (let i = 0; i < 30 && sent.length < 3; i++) await page.waitForTimeout(100); assert.deepEqual([sent[2].p_tag, sent[2].p_ms >= 15000 && sent[2].p_ms < 15600, sent[2].p_stage], ['bros:' + SH, true, 1]);
      if (!down) await page.waitForFunction(() => /3 frens tried · 👑 Byl beat it by 5\.00 s/.test(document.querySelectorAll('.lan-tries')[2].textContent));
      assert.ok(loads <= 2, 'the lines are asked for once, not all the time: ' + loads); assert.equal(await page.evaluate(() => { const l = document.querySelector('.lan-log'); return l.scrollWidth <= l.clientWidth + 1; }), true, 'fits');
      assert.deepEqual(errors, []); await page.close();
    }
    console.log('PASS: challenge results in LAN Party, loss, win, shadow race, balloon once, server without the function, 1280/390px, dark and light.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
