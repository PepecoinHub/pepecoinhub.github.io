// A pasted challenge link of ours becomes a challenge with a button in LAN Party (owner, 2026-12-26): Pond Curling, Pond Golf and
// both PEP Boy links, copied from the games themselves. Any other link goes out unchanged, for the server to refuse. A stand-in chat server.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const until = async (f, expr) => { for (let i = 0; i < 100; i++) { if (await f.evaluate(expr)) return; await new Promise(r => setTimeout(r, 100)); } throw new Error('timeout: ' + expr); };
const ID = '10108d28-92f0-44c8-811c-17102a1615a1', S = 'https://pepecoinhub.com/';
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    // what the console really copies: a duel link after a run and the daily invite
    const con = await browser.newPage(); await con.clock.setFixedTime(new Date('2026-12-28T12:00:00Z')); await con.goto(base + '/pepboy/');
    await con.evaluate('load(7);start();q.score=1234;q.result="lost"'); await until(con, 'scene==="result"');
    await con.evaluate('document.getElementById("send").click()');
    const duel = await con.evaluate('document.getElementById("msg").value'), invite = await con.evaluate('dayMessage(pondDay(),7)'); await con.close();
    // the text of the Share buttons, read from the games
    const js = f => fs.readFileSync(path.join(root, 'games/js', f), 'utf8');
    const curlText = /shareRow\(\{ text: '([^']+)', url: N\.PLAY \+ 'curling\/\?' \+ r\.match\.id/.exec(js('curling.js'))[1];
    assert.ok(js('golf.js').includes("url: N.PLAY + 'golf/?' + rd.id"));
    const cases = [
      [curlText + ' ' + S + 'play/curling/?' + ID, '🥌 Pond Curling challenge: who takes it? [curl:' + ID + ']', '🥌 Take the challenge'],
      ['pepecoinhub.com/meme/#curling=' + ID.toUpperCase(), '🥌 Pond Curling challenge: who takes it? [curl:' + ID + ']', '🥌 Take the challenge'],
      ['who is brave? ' + S + 'meme/#curling=' + ID, 'who is brave? [curl:' + ID + ']', '🥌 Take the challenge'],
      ['I shot 12 on today’s Pond Golf (par 12). Beat me, fren ⛳ ' + S + 'play/golf/?' + ID, 'I shot 12 on today’s Pond Golf (par 12). Beat me, fren ⛳ [golf:' + ID + ']', '⛳ Play the same holes'],
      [S + 'meme/#golf=' + ID, '⛳ Pond Golf challenge: who beats this round? [golf:' + ID + ']', '⛳ Play the same holes'],
      [duel, '🎮 1234 pts in Lily Leap #0007. Who beats that? [pep:7:1234]', '🎮 Beat 1234'],
      ['@Naux ' + duel, '@Naux 🎮 1234 pts in Lily Leap #0007. Beat that, fren! [pep:7:1234]', '🎮 Beat 1234'],
      [invite, '🎮 Lily Leap #0007. Same stage for everyone, fren! [cart:7]', '🎮 Play this stage'],
      [S + 'meme/#bros=0123456789ab', '👻 Pepe Bros shadow race: who is faster? [bros:0123456789ab]', '👻 Race the shadow'],
      ['@Naux ' + S + 'meme/#bros=0123456789AB', '@Naux 👻 Pepe Bros shadow race: beat this one, fren! [bros:0123456789ab]', '👻 Race the shadow'],
      [S + 'play/pepe-bros/?0123456789ab', '👻 Pepe Bros shadow race: who is faster? [bros:0123456789ab]', '👻 Race the shadow'],
      // left alone: the server refuses links
      ['https://evil.com/play/golf/?' + ID, null], [S + 'play/golf/?123', null], [S + 'play/table/?ABC12', null],
      ['https://evil.com/meme/#curling=' + ID, null], ['https://evilpepecoinhub.com/meme/#curling=' + ID, null], ['https://pepecoinhub.com.evil.com/pepboy/?duel=PEP-0007-1234', null],
      [S + 'pepboy/?duel=PEP-77777-5', null], [S + 'meme/#curling=123', null], [S + 'meme/#bros=0123', null], ['https://evil.com/meme/#bros=0123456789ab', null], [S + 'pepmas', null], ['gm frens', null]
    ];
    for (const width of [1280, 390]) {
      const said = [], errors = [], chat = []; const at = new Date('2026-12-28T12:00:00Z');
      const page = await browser.newPage({ viewport: { width, height: 800 } }); page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('pepgry-nick', 'Tester'));
      await page.route('**/*', r => {
        const u = r.request().url(); if (u.startsWith(base)) return r.continue();
        const json = (x, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(x) });
        if (r.request().method() === 'OPTIONS') return json({});
        if (u.includes('/rpc/gry_lobby_chat')) return json({ online: 3, messages: chat, hidden: [] });
        if (u.includes('/rpc/gry_lobby_say')) {
          const t = JSON.parse(r.request().postData()).p_text; said.push(t);
          if (/https?:\/\//.test(t)) return json({ message: 'Links are not allowed in the lobby chat' }, 400);
          chat.push({ id: said.length, user_id: '00000000-0000-4000-8000-000000000001', nick: 'Naux', verified: false, body: t, at: at.toISOString() }); return json({ id: said.length });
        }
        return r.abort();
      });
      await page.clock.setFixedTime(at); await page.goto(base + '/meme/?pepboy=all#lan');
      const form = page.locator('.lan-form'), inp = form.locator('input[name=t]'); await inp.waitFor({ state: 'attached', timeout: 15000 });
      const nick = form.locator('input[name=n]'); await page.waitForTimeout(500); if (await nick.isVisible()) await nick.fill('Tester');
      for (const [paste, want, label] of cases) {
        const n = said.length; assert.ok(paste.length <= 200, 'fits the message box: ' + paste);
        await inp.fill(paste); await form.evaluate(f => { f.querySelector('[type=submit]').disabled = false; f.requestSubmit(); });
        for (let i = 0; i < 50 && said.length === n; i++) await page.waitForTimeout(100);
        assert.equal(said[n], want || paste); assert.ok(said[n].length <= 200);
        if (label) { const row = page.locator('.lan-msg').last(); for (let i = 0; i < 50 && !(await row.textContent().catch(() => '')).includes(label); i++) await page.waitForTimeout(100); assert.ok((await row.locator('.lan-curl').textContent()).includes(label), label); }
        else if (/https:/.test(paste)) { await page.waitForFunction(() => /Links are not allowed/.test(document.querySelector('.lan-note').textContent)); assert.equal(await inp.inputValue(), paste, 'a refused message stays in the box'); }
      }
      if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/links-' + width + '.png' });
      // the invite button opens that very game, with no score to beat
      await page.locator('.lan-pep', { hasText: 'Play this stage' }).last().dispatchEvent('click');
      await page.locator('iframe[src="/pepboy/?cart=7"]').waitFor({ state: 'attached' }); await page.waitForTimeout(500);
      const f = page.frames().find(x => x.url().includes('/pepboy/')); await until(f, 'typeof n!=="undefined"&&n===7');
      assert.ok(!(await f.evaluate('rival')), 'no score to beat');
      await page.locator('.lan-pep', { hasText: 'Beat 1234' }).last().dispatchEvent('click');
      await page.locator('iframe[src="/pepboy/?duel=PEP-0007-1234"]').waitFor({ state: 'attached' });
      await page.locator('.lan-bros').last().dispatchEvent('click');   // a shadow race opens with that very shadow
      await page.locator('iframe[src="/pepboy/?shadow=0123456789ab"]').waitFor({ state: 'attached' });
      assert.deepEqual(errors, []); await page.close();
    }
    console.log('PASS: pasted Curling, Golf and PEP Boy links become challenges, other links stay refused, 1280/390px.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
