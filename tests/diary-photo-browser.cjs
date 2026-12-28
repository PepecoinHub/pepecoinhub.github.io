// The diary picture with its photo, and the short address /pondOS (owner, 27 Dec 2026). Local Chromium, no network.
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), root = path.join(__dirname, '../docs');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' }, missing = [];
// like GitHub Pages: /pondOS -> /pondOS/, a missing page gives 404.html
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), qs = q.url.includes('?') ? q.url.slice(q.url.indexOf('?')) : ''; let f = path.join(root, u);
  if (u === '/games/blank.html') { r.setHeader('Content-Type', 'text/html'); return r.end('<!doctype html><link rel="stylesheet" href="pepegochi.css"><body></body>'); }
  if (f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isDirectory()) { if (!u.endsWith('/')) { r.writeHead(301, { Location: u + '/' + qs }); return r.end(); } f = path.join(f, 'index.html'); }
  if (!f.startsWith(root) || !fs.existsSync(f)) { missing.push(u); r.writeHead(404, { 'Content-Type': 'text/html' }); return r.end(fs.readFileSync(path.join(root, '404.html'))); }
  r.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + server.address().port, browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ serviceWorkers: 'block' }); await ctx.route('**/*', r => r.request().url().startsWith(origin) ? r.continue() : r.fulfill({ json: null }));
    for (const [from, to] of [['/pondOS', '/meme/'], ['/pondOS/?season=nye#lan', '/meme/?season=nye#lan'], ['/pondos#guide', '/meme/#guide'], ['/PondOS/', '/meme/']]) {
      const p = await ctx.newPage(); await p.goto(origin + from).catch(() => {}); await p.waitForURL(u => u.pathname === '/meme/', { timeout: 15000 }); assert.ok(p.url().startsWith(origin + to), from + ' -> ' + p.url()); await p.close(); }
    { const p = await ctx.newPage(); await p.goto(origin + '/pondosaur'); await p.waitForTimeout(400); assert.equal(new URL(p.url()).pathname, '/pondosaur', 'other missing pages stay 404'); await p.close(); }
    missing.length = 0; const p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(String(e))); await p.goto(origin + '/games/blank.html');
    const out = await p.evaluate(async () => {
      const c = await import('/games/js/pepegochi-cards.mjs?t'), d = await import('/meme/pepegochi-diary.mjs?t'), P = c.PHOTO, res = [];
      for (const [id, , text] of d.ENTRIES) { const k = await c.drawDiaryPage(document, { id, day: 42, text }), x = k.getContext('2d').getImageData(P.x - 250, P.y - 100, 500, 200).data, seen = new Set();
        for (let i = 0; i < x.length; i += 40) seen.add((x[i] >> 4) * 256 + (x[i + 1] >> 4) * 16 + (x[i + 2] >> 4)); res.push([id, k.width, k.height, seen.size, k.toDataURL('image/png').length]); }
      return res; });
    for (const [id, w, h, colours] of out) { assert.equal(w + 'x' + h, '1200x675'); assert.ok(colours > 25, id + ' has a real picture, not paper (' + colours + ' colours)'); }
    assert.deepEqual(errors, []); assert.deepEqual(missing.filter(u => !/favicon/.test(u)), []); console.log('diary photo: ok, ' + out.length + ' pages, largest ' + Math.round(Math.max(...out.map(x => x[4])) / 1370) + ' KB');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
