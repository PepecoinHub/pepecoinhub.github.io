// No loading screen in front of the desktop; the old one plays once after Start > Shut down > Restart (owner, 28 Dec 2026).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const docs = path.resolve(__dirname, '../docs'), T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => { let f = path.join(docs, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); s.end(e ? '' : d); }); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
  try {
    for (const [w, h] of [[1366, 768], [390, 780]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
      await ctx.route(u => !u.href.startsWith(base) && !/^(data|blob):/.test(u.href), r => r.abort());
      await p.goto(base + '/meme/', { waitUntil: 'load' }); await p.locator('.desk a[href="#guide"]').waitFor({ state: 'attached' }); await p.waitForTimeout(400);
      assert.equal(await p.locator('.boot').count(), 0, 'straight to the desktop'); assert.equal(await p.locator('.desk a[href="#guide"]').isVisible(), true);
      await p.evaluate(() => [...document.querySelectorAll('button.sm-item')].find(b => /Shut down/.test(b.textContent)).click());
      await Promise.all([p.waitForEvent('load'), p.locator('.os-dlg button', { hasText: 'Restart' }).evaluate(b => b.click())]);
      await p.locator('.boot').waitFor({ state: 'attached' }); await p.locator('.boot').waitFor({ state: 'detached', timeout: 9000 });
      await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400); assert.equal(await p.locator('.boot').count(), 0, 'once');
      assert.deepEqual(errors, []); await ctx.close();
    }
    console.log('no-boot-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
