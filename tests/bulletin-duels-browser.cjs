// Pond Bulletin: open challenges of every game on one board (owner, 2026-12-22). Local Chromium, a stand-in server.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const G = '00000000-0000-4000-8000-0000000000aa', C = '00000000-0000-4000-8000-0000000000cc';
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    for (const [width, date, sql] of [[1280, '2026-12-28T12:00:00Z', true], [390, '2026-12-28T12:00:00Z', true], [1280, '2026-12-22T12:00:00Z', true], [1280, '2026-12-28T12:00:00Z', false]]) {
      const now = new Date(date), ago = m => new Date(now - m * 60000).toISOString(), errors = [];
      const data = {
        gry_bulletin: { king: null, events: [] }, gry_lobby: { rooms: [] }, gry_tables_lobby: [],
        gry_curl_open: [{ id: C, creator: 'Lemon', created_at: ago(30), expires_at: new Date(+now + 864e5).toISOString() }],
        gry_fg_open: [{ code: 'ABCDEF', host: 'Tank', created_at: ago(5) }],
        gry_open_duels: { pep: [{ cart: 10001, score: 24770, nick: '<i>Naux</i>', n: 3, mine: false, at: ago(10) }, { cart: 7, score: 900, nick: 'Me', n: 1, mine: true, at: ago(60) }, { cart: 77777, score: 5, nick: 'Odd', n: 1, at: ago(1) }],
          bros: [{ id: '0123456789ab', stage: 3, ms: 41250, bros: 3, nick: 'Lily', mine: false, at: ago(5) }],
          golf: [{ id: G, strokes: 7, nick: 'Putter', mine: false, at: ago(20) }] }
      };
      const page = await browser.newPage({ viewport: { width, height: 850 } }); page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', r => {
        const u = r.request().url(); if (u.startsWith(base)) return r.continue();
        const json = (x, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(x) });
        if (r.request().method() === 'OPTIONS') return json({});
        const fn = /\/rpc\/(\w+)/.exec(u)?.[1]; if (fn === 'gry_open_duels' && !sql) return json({ message: 'no function' }, 404);
        return fn in data ? json(data[fn]) : r.abort();
      });
      await page.clock.setFixedTime(now); await page.addInitScript(() => { try { sessionStorage.setItem('pondos-booted', '1'); } catch {} });
      await page.goto(base + '/meme/#bulletin');
      const b = page.frameLocator('iframe[src*="bulletin.html"]'); await b.locator('#open .note-bar').first().waitFor({ timeout: 15000 });
      const files = await b.locator('#open .note-bar').allTextContents(), nye = date > '2026-12-27';
      assert.deepEqual(files, !sql ? ['FROGAGEDDON.TXT', 'CURLING.TXT'] : nye ? ['SHADOW.TXT', 'FROGAGEDDON.TXT', 'PEPBOY.TXT', 'GOLF.TXT', 'CURLING.TXT', 'PEPBOY.TXT'] : ['FROGAGEDDON.TXT', 'GOLF.TXT', 'CURLING.TXT', 'PEPBOY.TXT'], width + ' ' + date);
      if (sql && nye) {
        assert.equal(await b.locator('#open i').count(), 0, 'names are text'); assert.match(await b.locator('#open').textContent(), /24,770 pts in Firework Fren\. Best of 3/); assert.match(await b.locator('#open').textContent(), /LilyPepe Bros stage 3 in 41\.25 s, 3 bros saved\. Outrun the shadow\./);
        const wide = await b.locator('body').evaluate(x => document.documentElement.scrollWidth - innerWidth); assert.ok(wide <= 0, 'no sideways scroll');
        if (process.env.SHOTS) { await page.waitForTimeout(6000); await page.screenshot({ path: process.env.SHOTS + '/bul-' + width + '.png' }); }
        const press = async (label, sel) => { await b.getByRole('button', { name: label, exact: true }).dispatchEvent('click'); await page.locator(sel).waitFor({ state: 'attached' }); };
        await press('Beat 24770', 'iframe[src="/pepboy/?duel=PEP-10001-24770"]');
        await press('Race the shadow', 'iframe[src$="shadow=0123456789ab"]');
        await press('Play the same holes', 'iframe[src*="golf.html"][src*="' + G + '"]');
        await press('Play Curling', 'iframe[src*="curling.html"][src*="' + C + '"]');
        await press('Join the battle', 'iframe[src*="online=ABCDEF"]');
      }
      assert.deepEqual(errors, []); await page.close();
    }
    console.log('PASS: Pond Bulletin shows PEP Boy, Golf, Curling and FROGAGEDDON challenges, opens each, hides New Year games before 27 Dec, works without the new SQL.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
