// Local Chromium check (owner, 2026-12-22): PondOS windows loaded on demand (docs/meme/part-*.js) open from their links and
// from the Pepe Guesser folder, nothing loads before it is opened, and a part that fails leaves the desktop and the chat alive.
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const rpc = name => name === 'gry_wp_today' ? { live: true, num: 60, now: new Date().toISOString(), next_at: new Date(Date.now() + 36e5).toISOString(), streak: 0, signed_in: false }
  : name === 'gry_spotted_list' ? { can_pin: false, total: 0, week: 0, items: [] } : name === 'gry_wp_top' ? [] : /^gry_lobby/.test(name) ? { online: 1, messages: [] } : null;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    const open = async (hash, width, blocked) => {
      const page = await browser.newPage({ viewport: { width, height: 860 } });
      page.errors = []; page.parts = [];
      page.on('pageerror', e => page.errors.push(e.message));
      await page.route('**/*', r => {
        const u = r.request().url(), m = /\/rpc\/(\w+)/.exec(u), part = /\/part-([a-z-]+)\.js/.exec(u);
        if (part) { page.parts.push(part[1]); if (page.blocked) return r.abort(); }
        if (m) return r.fulfill({ json: rpc(m[1]) });
        return u.startsWith(origin) ? r.continue() : r.abort();
      });
      page.blocked = blocked;
      await page.goto(origin + '/meme/' + hash);
      return page;
    };
    const win = (page, name) => page.locator('.app-win[aria-label^="' + name + '"]');
    for (const width of [1366, 390]) {
      for (const [hash, name, part, text] of [['#wp', 'Pepe Guesser', 'pepe-guesser', /Pepe Guesser #60/], ['#spotted', 'PEP SPOTTED.EXE', 'pep-spotted', /./],
        ['#snake', 'PEP Snake', 'arcade', /./], ['#fud', 'FUD Invaders', 'arcade', /./], ['#gazette=9', 'Frog Mail', 'gazette-archive', /Issue #9/i]]) {
        const page = await open(hash, width);
        if (hash === '#snake' || hash === '#fud') {   // these two have no start-up link: open them from the Start menu
          await page.waitForTimeout(1200);
          assert.deepEqual(page.parts, [], 'nothing on demand loads by itself');
          await page.evaluate(n => [...document.querySelectorAll('.sm-list a, .sm-list button')].find(x => x.textContent.includes(n)).click(), name);
        }
        await win(page, name).first().waitFor({ timeout: 20000 });
        await page.waitForFunction(([n, t]) => new RegExp(t, 'i').test(document.querySelector('.app-win[aria-label^="' + n + '"]').textContent), [name, text.source]);
        assert.deepEqual([...new Set(page.parts)], [part], hash + ' loads only its own file');
        assert.deepEqual(page.errors, [], hash + ' at ' + width);
        await page.close();
      }
    }
    // the file does not arrive: a balloon, no crash, the chat still opens, and the next try works
    const page = await open('#wp', 1366, true);
    await page.locator('text=That window did not load').first().waitFor({ timeout: 20000 });
    assert.equal(await win(page, 'Pepe Guesser').count(), 0);
    page.blocked = false;
    const start = n => page.evaluate(t => [...document.querySelectorAll('.sm-list a, .sm-list button')].find(x => x.textContent.includes(t)).click(), n);
    await start('LAN Party');
    await win(page, 'LAN Party').first().waitFor({ timeout: 20000 });
    await start('Pepe Guesser');
    await win(page, 'Pepe Guesser').first().waitFor({ timeout: 20000 });
    assert.deepEqual(page.errors, []);
    console.log('meme-on-demand-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
