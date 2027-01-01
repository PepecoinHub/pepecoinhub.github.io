// The server's notices in LAN Party have a button (owner, 1 Jan 2027): a raid opens PEP Spotted, a new game opens that game on PEPSTATION.
// A stand-in chat server; the same words typed in the middle of a message draw nothing.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  const at = new Date(Date.now() - 6e4).toISOString(), msg = (id, body) => ({ id, user_id: '00000000-0000-4000-8000-00000000000' + id, nick: 'Fren' + id, verified: false, body, at });
  const chat = [msg(1, '📰 spotted PEP on Reddit! Read it in PEP Spotted on the desktop: “GAME <b>CONTEST</b>”'), msg(2, '🕹️ has a new game on PEPSTATION: Frogsmith. Go play it, frens!'),
    msg(3, 'he said 📰 spotted PEP on X! Read it in PEP Spotted'), msg(4, '📰 spotted PEP in an article! Read it in PEP Spotted on the desktop')];
  const game = { id: 7, title: 'Frogsmith', nick: 'Eadril', pitch: 'Frog themed merge game', url: 'https://kgolob.github.io/frogsmith-play/', status: 'live', shape: 'case', mobile: true, ai: true, contest: true, likes: 2, created_at: at };
  try {
    for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 860 } }), errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', r => {
        const u = r.request().url(); if (u.startsWith(base)) return r.continue();
        const json = x => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(x) });
        if (r.request().method() === 'OPTIONS') return json({});
        if (u.includes('/rpc/gry_lobby_chat')) return json({ online: 3, messages: chat, hidden: [] });
        if (u.includes('/rpc/gry_spotted_list')) return json({ can_pin: false, mod: false, total: 0, week: 0, items: [] });
        if (u.includes('/rpc/gry_ca_list')) return json({ phase: 'open', submit_from: '2026-12-30T00:00:00Z', discord: false, can: null, owner: false, mod: false, juror: false, queue: [], jury: [], items: [game], mine: [], vote_from: '2027-01-27T00:00:00Z', vote_to: '2027-01-30T00:00:00Z', submit_to: '2027-01-27T00:00:00Z' });
        return u.includes('/rpc/') ? json(null) : r.abort();
      });
      await page.goto(base + '/meme/#lan');
      const row = n => page.locator('.lan-log .lan-msg', { hasText: 'Fren' + n + ':' }); await row(4).waitFor({ timeout: 20000 });
      assert.equal(await row(1).locator('.lan-go').textContent(), '⚔️ Open the raid'); assert.equal(await row(4).locator('.lan-go').count(), 1); assert.equal(await row(3).locator('.lan-go').count(), 0);
      assert.equal(await row(1).locator('b', { hasText: 'CONTEST' }).count(), 0, 'a note is text'); assert.equal(await row(2).locator('.lan-go').textContent(), '🎮 Play it');
      await page.screenshot({ path: '/tmp/chat-notices-' + width + '.png' });
      await row(1).locator('.lan-go').click(); await page.locator('.app-win[aria-label="PEP SPOTTED.EXE"]').waitFor({ timeout: 15000 });
      await row(2).locator('.lan-go').evaluate(b => b.click()); const ps = page.locator('.app-win[aria-label="PEPSTATION"]'); await ps.locator('h2', { hasText: 'Frogsmith' }).waitFor({ timeout: 15000 });
      assert.deepEqual(errors, []); await page.close();
    }
    console.log('ok: chat notices');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
