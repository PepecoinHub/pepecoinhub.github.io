// Pond Curling: the bell under the menu is always there (owner, 27 Dec 2026). Phone and laptop, off and on.
// Local Chromium, every server answer and the browser's push are stand-ins.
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
  const open = async ({ width = 390, signed = true, tab = '' }) => {
    const ctx = await browser.newContext({ bypassCSP: true, viewport: { width, height: 850 } }), page = await ctx.newPage(); page.errors = []; page.on('pageerror', e => page.errors.push(e.message));
    await page.addInitScript(s => {
      sessionStorage.setItem('pondos-booted', '1'); if (s) localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: '00000000-0000-4000-8000-000000000005', is_anonymous: false, identities: [{ provider: 'discord' }], app_metadata: { provider: 'discord', providers: ['discord'] } } }));
      // the browser's own part: permission and the push subscription, shared by the desktop and the game window
      const on = () => localStorage.getItem('t-push') === '1';
      Object.defineProperty(Notification, 'permission', { get: () => on() ? 'granted' : 'default' });
      navigator.serviceWorker.getRegistration = async () => ({ pushManager: { getSubscription: async () => on() ? {} : null } });
    }, signed);
    await page.route('**/*', r => { const u = r.request().url(); if (u.startsWith(base)) return u.includes('/notify.js') ? r.fulfill({ contentType: 'text/javascript', body: "window.PondNotify={quick:function(){localStorage.setItem('t-push','1');return Promise.resolve('on')},open:function(){window.opened=1},sync:function(){}}" }) : r.continue();
      const fn = /\/rpc\/(\w+)/.exec(u); if (!fn) return r.abort(); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: r.request().method() === 'OPTIONS' ? '' : fn[1] === 'gry_curl_my' ? '{"matches":[]}' : '[]' }); });
    await page.goto(base + '/meme/#curling'); const f = page.frameLocator('iframe[src*="curling.html"]'); await f.locator('#tab-open').waitFor({ timeout: 15000 }); await page.addStyleTag({ content: '.boot{display:none!important}' }); await page.waitForTimeout(900); return { page, f, ctx }; };
  const shot = (p, n) => process.env.SHOTS ? p.screenshot({ path: process.env.SHOTS + '/bell-' + n + '.png' }) : null;
  try {
    for (const width of [360, 390, 1280]) {
      const { page, f, ctx } = await open({ width }), bell = f.locator('#bell'); await bell.waitFor({ timeout: 6000 }); await shot(page, width);
      assert.match(await bell.innerText(), /when a fren plays your challenge, or when it’s your turn\?/); const b = await f.locator('#bell-b').boundingBox(), t = await f.locator('#bell-t').boundingBox(); assert.ok(t.x + t.width <= b.x, 'text and button apart'); assert.ok((await bell.boundingBox()).height <= 90);
      await f.locator('[data-tab=mine]').click(); assert.equal(await bell.isVisible(), true); await f.locator('[data-tab=help]').click(); assert.equal(await bell.isVisible(), false); await f.locator('[data-tab=create]').click(); assert.equal(await bell.isVisible(), false, 'never over the pond'); await f.locator('[data-tab=open]').click();
      await f.locator('#bell-b').click(); await f.getByText('You get a ping when it is your turn').waitFor({ timeout: 6000 }); assert.equal(await f.locator('#bell-b').innerText(), 'Settings'); await shot(page, width + '-on');
      await f.locator('#bell-b').click(); await page.waitForFunction(() => window.opened === 1); assert.deepEqual(page.errors, []); await ctx.close(); }
    { // a tab must not grow while it is pressed: at 360px it jumped to the next line and the tap was lost
      const { page, f, ctx } = await open({ width: 360 }), fr = page.frames().find(x => x.url().includes('curling.html?embed')), lost = [];
      for (let k = 0; k <= 16; k++) { await fr.evaluate(v => { document.querySelector('.menubar').style.letterSpacing = v + 'px'; }, k * .15); await fr.addStyleTag({ content: '.menubar button { letter-spacing: inherit; }' }); await f.locator('[data-tab=open]').click();
        const b = await f.locator('[data-tab=mine]').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); if (await f.locator('[data-tab=mine]').getAttribute('aria-pressed') !== 'true') lost.push(k); }
      assert.deepEqual(lost, [], 'taps on My Matches that did nothing'); await ctx.close(); }
    { const { f, ctx } = await open({ signed: false }); assert.equal(await f.locator('#bell').isVisible(), false, 'log on first'); await ctx.close(); }
    console.log('PASS: the Curling bell is there on Open Challenges and My Matches, turns notifications on, then opens their settings; never over the pond.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
