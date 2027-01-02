// The Pond Map (behind the Golden Foot): the six pieces lie three by two and fit together, on a phone and on a computer.
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), root = path.resolve(__dirname, '../docs');
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/games/pond-map.css"><body style="margin:0"><script type="module">
import { openPondMap } from '/games/js/pond-map.mjs';
const found = (new URLSearchParams(location.search).get('f') || '').split('').map(Number), R = { gry_map_state: { allowed: true, found, count: found.length, done: false }, gry_map_notes: [],
  gry_map_try: { ok: true, piece: 6, count: 6, done: true, new: true }, gry_map_finale: { ok: true, rank: 1, title: 'A message', text: 'One.\\n\\nTwo.', signature: 'Someone', image: '' }, gry_map_wall: [] };
openPondMap({ rpc: async n => structuredClone(R[n] ?? null) });</script>`;
const mime = { '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
const server = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/games/x.html') { r.setHeader('content-type', 'text/html'); return r.end(html); } const f = path.join(root, u); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch(process.env.HAZE_CHROMIUM ? { executablePath: process.env.HAZE_CHROMIUM } : {});
  try {
    for (const [w, h] of [[360, 740], [1280, 800]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }), errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(base + '/games/x.html?f=12345'); await page.locator('.pm-slot.got img').nth(4).waitFor();
      const b = await page.locator('.pm-grid').boundingBox(), s = await page.locator('.pm-slot').evaluateAll(l => l.map(n => { const r = n.getBoundingClientRect(), i = n.querySelector('img'), m = i && i.getBoundingClientRect(); return [r.left, r.top, r.width, r.height, m && m.width]; }));
      assert.equal(s.length, 6); assert.ok(Math.abs(b.width / b.height - 1.5) < .02, 'the board has the shape of the map');
      s.forEach((r, i) => { assert.ok(Math.abs(r[0] - b.x - (i % 3) * b.width / 3) < 1.5 && Math.abs(r[1] - b.y - Math.floor(i / 3) * b.height / 2) < 1.5, w + ': piece ' + (i + 1) + ' in its place'); if (r[4]) assert.ok(Math.abs(r[4] / r[2] - 416 / 350) < .01, 'the torn edges reach into the neighbours'); });
      if (process.env.MAP_SHOTS) await page.screenshot({ path: path.join(process.env.MAP_SHOTS, 'map-5-' + w + '.png') });
      await page.locator('.pm-in').fill('word'); await page.keyboard.press('Enter'); await page.locator('.pm-ping').waitFor(); await page.waitForTimeout(600); assert.equal(await page.locator('.pm-slot.got').count(), 6);
      if (process.env.MAP_SHOTS) await page.screenshot({ path: path.join(process.env.MAP_SHOTS, 'map-6-' + w + '.png') });
      await page.locator('.pm-ping').click(); await page.locator('.pm-letter .pm-text').nth(1).waitFor(); assert.deepEqual(errors, []); await page.close();
    }
    console.log('pond-map-browser: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
