// Local Chromium check (owner, 2026-12-26): stretching a PondOS window must not show empty grey background under its content.
// Text and list windows (Notepad, folders, Find...) fill the new height; the others stop growing where their content ends.
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  let b = fs.readFileSync(f);
  if (f.endsWith(path.join('meme', 'meme.js'))) {   // a handle on the desktop's own functions, only in this test
    const t = b.toString(), k = t.lastIndexOf('  window.Meme = {'); assert.ok(k > 0);
    b = t.slice(0, k) + 'window.__pond = function (s) { return eval(s); };\n' + t.slice(k);
  }
  res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(b);
});
const rpc = n => n === 'gry_wp_today' ? { live: true, num: 60, now: new Date().toISOString(), next_at: new Date(Date.now() + 36e5).toISOString(), streak: 0, signed_in: false }
  : n === 'gry_spotted_list' ? { can_pin: false, total: 0, week: 0, items: [] } : n === 'gry_wp_top' ? [] : /^gry_lobby/.test(n) ? { online: 1, messages: [] } : null;
const icon = h => `DESK_ACT['${h}']()`;
// [how it opens, the pane that must grow ('' = the window stops at its content)]
const WINDOWS = [[icon('#hazereadme'), '.notepad'], ['hazeHowto()', '.notepad'], [icon('#nerdreadme'), '.notepad'], ['wpReadme()', '.notepad'], ['notes()', '.notepad'],
  [icon('#haze'), '.folder'], [icon('#nerds'), '.folder'], ['wpFolder()', '.folder'], ['gamesFolder()', '.folder'], ['boardsFolder()', '.folder'], ['adsFolder()', '.folder'],
  ['paperHands()', '.bin-list'], ['finder()', '.find-list'], ['wallsApp()', '.walls-list'], ['wpHallOfFame()', '.hof-pane'], ['guideApp()', '.pgd-art'],
  ['lanParty()', '.lan-main'], ["frogMail('gz')", '.gazette'], ['bulletinApp()', '.app-frame'],
  ['dropRules()', ''], ['aboutMe()', ''], ['addressCheck()', ''], ['logOn()', ''], ['tipsApp()', ''], ['notifyApp()', ''], ['highScores()', ''], ['laptop()', ''], ['pondTV()', ''],
  ['adPlayer(0)', ''], ['pepSpotted()', ''], ['wheresPepe()', ''], ['avatarMaker()', ''], ['snake()', ''], ['pepmasApp()', ''], ["boardGame('chess', 'Chess')", '']];
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    const open = async (opts, js) => {
      const ctx = await browser.newContext(opts), page = await ctx.newPage();
      await page.addInitScript(() => { try { sessionStorage.setItem('pondos-boot', '1'); } catch (e) {} });   // no boot screen over the windows
      await page.route('**/*', r => {
        const u = r.request().url(), m = /\/rpc\/(\w+)/.exec(u);
        if (m) return r.fulfill({ json: rpc(m[1]) });
        return u.startsWith(origin) ? r.continue() : r.abort();
      });
      await page.goto(origin + '/meme/#x');
      await page.waitForFunction(() => window.__pond);
      await page.evaluate(s => { window.__pond('Object.keys(apps).forEach(function (k) { apps[k].close(); })'); window.__pond(s); }, js);
      await page.waitForSelector('.app-win .app-body > *', { timeout: 20000 });
      await page.waitForTimeout(1200);
      await page.addStyleTag({ content: '.balloon { display: none !important; }' });   // a tip balloon can cover the corner
      return page;
    };
    const measure = (page, pane) => page.evaluate(sel => {
      const h = [...document.querySelectorAll('.app-win')].pop(), b = h.querySelector('.app-body'), box = b.getBoundingClientRect(), r = h.getBoundingClientRect();
      const end = Math.max(...[...b.children].filter(x => x.offsetHeight && getComputedStyle(x).position !== 'absolute').map(x => x.getBoundingClientRect().bottom));
      const p = sel && b.querySelector(sel);
      return { empty: Math.round(box.bottom - end), pane: p ? p.offsetHeight : 0, h: h.offsetHeight, left: r.left, top: r.top, right: r.right, bottom: r.bottom, over: b.scrollHeight - b.clientHeight };
    }, pane);
    for (const [js, pane] of WINDOWS) {
      const page = await open({ viewport: { width: 1500, height: 1000 } }, js);
      const pull = async (dx, dy) => { const m = await measure(page, pane); await page.mouse.move(m.right - 4, m.bottom - 4); await page.mouse.down(); await page.mouse.move(m.right - 4 + dx, m.bottom - 4 + dy, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(350); return measure(page, pane); };
      // to the top of the screen first, so there is room below it
      await page.evaluate(() => { const h = [...document.querySelectorAll('.app-win')].pop(); h.style.top = '4px'; });
      const a = await measure(page, pane), b = await pull(20, 900 - a.h > 60 ? 900 - a.h : 60);
      assert.ok(b.empty <= 16, js + ': ' + b.empty + ' px of empty background after stretching');
      if (pane) assert.ok(b.h > a.h + 20 && b.pane >= a.pane + (b.h - a.h) - 60, js + ': the pane did not grow with the window ' + JSON.stringify([a, b]));
      if (pane === '.notepad' || pane === '.folder' || pane === '.find-list') {
        const c = await pull(0, 260 - b.h);
        assert.ok(c.h < b.h - 100 && c.over <= 1 && c.empty <= 16, js + ': a small window keeps everything in view ' + JSON.stringify(c));
      }
      await page.context().close();
    }
    for (const opts of [{ viewport: { width: 1366, height: 768 } }, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]) {
      for (const js of ['wpReadme()', icon('#nerds'), 'finder()', 'wallsApp()']) {
        const page = await open(opts, js);
        await page.locator('.app-win .w-full').last().click();
        await page.waitForTimeout(400);
        const m = await measure(page, '');
        assert.ok(m.empty <= 16, js + ' full window at ' + opts.viewport.width + ': ' + m.empty + ' px empty');
        await page.context().close();
      }
    }
    console.log('window-resize-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
