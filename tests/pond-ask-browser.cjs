// Ask me… on the taskbar frog and questions in Find, in the whole PondOS (owner, 28 Dec 2026). Nothing leaves this machine: Supabase is a fixture.
//   POND_ASK_SHOTS=/some/dir saves screenshots
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const docs = path.resolve(__dirname, '../docs'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.gif': 'image/gif', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => { let f = path.join(docs, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); s.end(e ? '' : d); }); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
  try {
    for (const [name, w, h, phone] of [['pc', 1280, 800, false], ['phone', 390, 780, true], ['small', 320, 568, true]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone, deviceScaleFactor: 2 }), errors = [];
      const pet = { life_id: 'frog-a', name: 'Pickle', stage: 'adult', status: 'healthy', care_days: 12, needs: { hunger: 90, hygiene: 90, mood: 90, energy: 90 } }, day = new Date().toISOString().slice(0, 10);
      await ctx.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => {
        const m = /\/rpc\/(gry_[a-z_]+)/.exec(r.request().url()); if (!m) return r.abort();
        const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: H });
        const body = { gry_pepegochi_state: { pet }, gry_quiz_today: { day, question: null }, gry_pepegochi_post: { day, unopened: 0, parcels: [], recent: [], brief: null } }[m[1]];
        return body ? r.fulfill({ status: 200, headers: H, json: body }) : r.fulfill({ status: 404, headers: H, json: { message: 'not here' } });
      });
      await ctx.route(/part-gazette-archive\.js/, async r => { await new Promise(f => setTimeout(f, 900)); await r.continue().catch(() => {}); });   // a slow printing press
      await require('./lib/day.cjs').ordinaryDay(ctx);
      await ctx.addInitScript(() => {
        localStorage.setItem('pondos-pepmas26', '1'); localStorage.setItem('pondos-welcome', 'seen');
        if (!location.search.includes('guest')) localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x.y.z', expires_at: Math.floor(Date.now() / 1000) + 36000, user: { id: '00000000-0000-4000-8000-000000000001', is_anonymous: false, identities: [{ provider: 'discord', identity_data: { full_name: 'Tester' } }], app_metadata: { providers: ['discord'] } } }));
        else localStorage.removeItem('sb-azbwciqfbsdpwubznncg-auth-token');
      });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      const shot = async n => { if (process.env.POND_ASK_SHOTS) await page.screenshot({ path: path.join(process.env.POND_ASK_SHOTS, name + '-' + n + '.png') }); };
      const shut = () => page.evaluate(() => document.querySelectorAll('.app-win .w-x').forEach(x => x.click()));
      const inside = async l => { const b = await l.boundingBox(); assert.ok(b && b.x >= 0 && b.x + b.width <= w + 1 && b.y >= 0 && b.y + b.height <= h, name + ': on the screen ' + JSON.stringify(b)); };
      await page.goto(base + '/meme/?season=nye&t=1', { waitUntil: 'load' });
      const frog = page.locator('.pg-companion-button'), panel = page.locator('.pg-conversation'); await frog.waitFor({ state: 'visible', timeout: 15000 }); await page.waitForTimeout(900); await page.keyboard.press('Shift'); await page.waitForFunction(() => !document.querySelector('.boot')); await page.waitForTimeout(700); await shut();
      const talk = async () => { await frog.evaluate(b => b.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))); await panel.waitFor(); };
      await talk(); const bubbles = panel.locator('.pg-menu-bubble'); assert.equal(await bubbles.count(), 4);
      const boxes = await bubbles.evaluateAll(l => l.map(b => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
      boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => assert.ok(a[2] <= b[0] + 1 || b[2] <= a[0] + 1 || a[3] <= b[1] + 1 || b[3] <= a[1] + 1, name + ': two bubbles overlap')));
      await inside(bubbles.first()); await shot('1-menu');
      await panel.getByRole('button', { name: 'Ask me…' }).click(); assert.equal(await panel.locator('.pg-ask-actions button').count(), 5); await inside(panel); await shot('2-ask');
      await panel.locator('.pg-ask-in').fill('how do I get free pep'); await panel.locator('.pg-ask-in').press('Enter');
      await panel.getByRole('button', { name: 'Open LAN Party' }).waitFor(); assert.match(await panel.locator('.pg-fact-q').innerText(), /Never pay a fee/); await inside(panel); await shot('3-answer');
      await panel.locator('.pg-ask-in').fill('how do I bake a cake'); await panel.getByRole('button', { name: 'Ask', exact: true }).click();
      await panel.getByRole('button', { name: 'Ask Byl' }).waitFor(); await inside(panel); await shot('4-lost');
      await panel.getByRole('button', { name: 'Back to interactions' }).click(); assert.equal(await panel.locator('.pg-ask-actions button').count(), 5, 'Back from an answer: the first questions again');
      await panel.getByRole('button', { name: 'Just chatting…' }).click(); await panel.getByRole('button', { name: 'Tell me a joke' }).waitFor(); await inside(panel); await shot('7-chat');
      await panel.getByRole('button', { name: 'Back to interactions' }).click(); await panel.locator('.pg-ask-in').waitFor(); await panel.getByRole('button', { name: 'Back to interactions' }).click(); await bubbles.first().waitFor(); assert.match(await panel.locator('.pg-fact-q').innerText(), /Anything else/);
      await panel.getByRole('button', { name: 'Play…' }).click(); await inside(panel); await shot('8-play'); await panel.getByRole('button', { name: 'Tricks…' }).click(); await panel.getByRole('button', { name: 'High five' }).waitFor(); await inside(panel); await shot('9-tricks');
      for (let i = 0; i < 2; i++) await panel.getByRole('button', { name: 'Back to interactions' }).click(); await panel.getByRole('button', { name: 'Ask me…' }).click();
      await panel.locator('.pg-ask-in').fill('tell me a joke'); await panel.locator('.pg-ask-in').press('Enter'); assert.doesNotMatch(await panel.locator('.pg-fact-q').innerText(), /duck does not know|look it up/);
      await panel.locator('.pg-ask-in').fill('<img src=x onerror=alert(1)>'); await panel.locator('.pg-ask-in').press('Enter'); await page.waitForTimeout(150); assert.equal(await panel.locator('.pg-fact-q img').count(), 0);
      await panel.locator('.pg-ask-in').fill('how do I play golf'); await panel.locator('.pg-ask-in').press('Enter'); await panel.getByRole('button', { name: 'Read more' }).click();
      await page.locator('.pgd-h h3', { hasText: 'POND GOLF' }).waitFor(); assert.equal(await panel.count(), 0, 'the frog steps aside'); await shut();
      await talk(); await panel.getByRole('button', { name: 'Ask me…' }).click(); await panel.getByRole('button', { name: 'Where do I start?' }).click(); await panel.getByRole('button', { name: 'Show me around' }).waitFor();
      await panel.locator('.pg-ask-in').fill('asdfgh'); await panel.locator('.pg-ask-in').press('Enter'); await panel.getByRole('button', { name: 'Ask Byl' }).click(); const letter = page.locator('.app-win .letter .lt-body'); await letter.waitFor(); await letter.fill('Dear Byl, wen bali?');
      await page.waitForTimeout(1500); assert.equal(await letter.inputValue(), 'Dear Byl, wen bali?', name + ': the letter stays'); assert.match(await page.locator('.app-win .gz-odo-sr').textContent(), /^Issue \d+/, 'the issue counter is not blank'); await shot('10-letter'); await shut();
      // a slow Gazette must not paint over a letter that was opened meanwhile
      await page.evaluate(() => { location.hash = ''; }); await page.locator('a[href="#gazette"]').first().evaluate(a => a.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true })));
      const mail = page.locator('.app-win .mail'); if (!await mail.count()) await page.locator('a[href="#gazette"]').first().evaluate(a => a.click()); await mail.waitFor();
      await page.locator('.mail-list [data-v="write"]').click(); await letter.fill('still here'); await page.waitForTimeout(1500); assert.equal(await letter.inputValue(), 'still here', name + ': a late issue leaves the letter alone'); await shut();

      // a guest has no frog: Find takes the same questions
      await page.goto(base + '/meme/?season=nye&guest=1#find', { waitUntil: 'load' }); await page.waitForTimeout(800); await shut();
      const icon = page.locator('a[href="#find"][data-id]').first(); if (phone) await icon.tap(); else await icon.dblclick();
      await page.locator('.find-ask button').first().waitFor(); await shot('5-find');
      await page.locator('.find-in').fill('how do I connect my wallet'); assert.match(await page.locator('.find-card').innerText(), /Link my Haze wallet[\s\S]*Discord first/);
      await page.locator('.find-in').press('Enter'); assert.equal(await page.locator('.find-card').isVisible(), true, 'Enter shows the answer first'); await shot('6-find-answer');
      for (const [q, want] of [['wallet', 'Wallets'], ['golf', 'POND GOLF'], ['whales', 'Whale watch'], ['curlng', 'POND CURLING']]) { await page.locator('.find-in').fill(q); assert.equal(await page.locator('.find-card b').innerText(), want); }
      await page.locator('.find-in').fill(''); await page.locator('.find-ask button', { hasText: 'free PEP' }).click(); await page.locator('.find-card [data-ans="0"]').click(); await page.locator('.app-win', { hasText: 'LAN Party' }).first().waitFor();
      assert.deepEqual(errors, [], name); await ctx.close();
    }
    console.log('pond-ask-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
