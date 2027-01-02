// The little doors of the Pond Map in PondOS, with a mouse and on a phone: the locked archive opens one window however
// it is clicked, and Date and time opens from the Start menu (a phone has no clock). The fake server knows no real answer.
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), root = path.join(__dirname, '../docs');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    for (const phone of [false, true]) {
      const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 800 } : { width: 1440, height: 860 }, hasTouch: phone, isMobile: phone }), errors = [];
      await ctx.addInitScript(() => { sessionStorage.setItem('pondos-booted', '1'); for (const k of ['pondos-pepmas26', 'pondos-guide-open']) localStorage.setItem(k, '1'); localStorage.setItem('pondos-welcome', 'seen');
        localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 36000, user: { id: '00000000-0000-4000-8000-000000000005', is_anonymous: false, identities: [{ provider: 'discord' }], app_metadata: { provider: 'discord', providers: ['discord'] } } })); });
      await ctx.route('**/*', r => { const u = r.request().url(), n = (/\/rpc\/(\w+)/.exec(u) || [])[1]; if (u.startsWith(origin) || /^(data|blob):/.test(u)) return r.continue();
        return r.fulfill({ json: n === 'gry_map_state' ? { allowed: true, found: [], count: 0, done: false } : n === 'gry_map_unlock' ? { ok: true, word: 'TEST' } : n === 'gry_lobby_chat' ? { online: 1, messages: [] } : null }); });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      const load = async () => { await page.goto(origin + '/meme/?season=none'); await page.locator('.desk a[href="#guide"]').waitFor({ state: 'attached' }); await page.waitForTimeout(2500); await page.evaluate(() => { document.querySelectorAll('.balloon, .reward98').forEach(x => x.remove()); }); };
      const ways = phone ? [z => z.tap()] : [z => z.dblclick({ delay: 40 }), async z => { await z.click(); await page.waitForTimeout(900); await z.dblclick({ delay: 40 }); }, async z => { await z.click(); await page.waitForTimeout(900); await z.click(); }];
      for (const way of ways) {
        await load(); if (!phone) await page.evaluate(() => document.querySelectorAll('.w-min').forEach(x => x.click()));
        const bin = page.locator('.icons a[href="#bin"]').first(); if (phone) await bin.tap(); else await bin.dblclick();
        await way(page.locator('.bin-files li', { hasText: 'map_piece.zip' })); await page.waitForTimeout(1000);
        assert.equal(await page.locator('.map-zip').count(), 1, 'one window with the password, and it stays');
      }
      await page.locator('.map-zip input').fill('1'); await page.keyboard.press('Enter'); await page.locator('.map-word', { hasText: 'TEST' }).waitFor(); assert.equal(await page.locator('.os-dlg').count(), 1);
      await load(); await page.locator('.start').click();
      const set = page.locator('.startmenu .sm-item', { hasText: /^\W*Settings/ }).first(); if (phone) await set.tap(); else await set.hover();
      await page.locator('.sm-setlist .sm-item', { hasText: 'Date and time' }).click();
      const d = page.locator('.os-dlg', { hasText: 'days ago' }); await d.waitFor(); const b = await d.boundingBox(); assert.ok(b.x >= 0 && b.x + b.width <= page.viewportSize().width);
      if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'date-' + (phone ? 'phone' : 'pc') + '.png') });
      assert.deepEqual(errors, []); await ctx.close();
    }
    console.log('pond-map-doors-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
