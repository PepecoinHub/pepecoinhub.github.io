// Frog Post parcels and the morning note on the real taskbar controller. Local fixture services only.
//   PLAYWRIGHT_MODULE=/path/to/playwright HAZE_CHROMIUM=/usr/bin/google-chrome node tests/pepegochi-post-browser.cjs
//   (PEPEGOCHI_QA_SCREENSHOTS=/some/dir saves screenshots)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../docs');
const shot = async (page, name) => { if (process.env.PEPEGOCHI_QA_SCREENSHOTS) await page.screenshot({ path: path.join(process.env.PEPEGOCHI_QA_SCREENSHOTS, `post-${name}.png`) }); };
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/meme/meme.css">
<body class="pondos" style="background:#3a6ea5;min-height:100vh"><header style="position:fixed;bottom:0;width:100%"><div class="bar"><button class="start">Start</button></div></header>
<script type="module">
import { mountTaskbarFrog } from '/meme/pepegochi-taskbar.mjs';
const day = new Date().toISOString().slice(0, 10);
window.t = { owner: 'owner-a', apps: [], calls: [], seen: [], day,
  pet: { life_id: 'frog-a', name: 'Pickle', stage: 'adult', status: 'healthy', care_days: 12, needs: { hunger: 90, hygiene: 90, mood: 90, energy: 90 } },
  post: { day, unopened: 2,
    parcels: [{ id: 't1', kind: 'tip', from: 'Lemon', amount_atomic: '50000000000', reaction: 'rocket', note: 'great PEP Spotted find!', txid: 'ab'.repeat(32), direct: true },
              { id: 'g1:1', kind: 'drop', from: 'Naux', amount_atomic: '2500000000', reaction: null, note: 'Pepmas drop', txid: 'cd'.repeat(32), direct: false }],
    recent: [{ id: 't1', kind: 'tip', from: 'Lemon', amount_atomic: '50000000000' }, { id: 'g1:1', kind: 'drop', from: 'Naux', amount_atomic: '2500000000' }, { id: 'old', kind: 'tip', from: 'Jurek', amount_atomic: '1000000000' }],
    brief: { move: { code: 'K7Q2', game: 'chess' }, guesser: { num: 42 }, gazette: { num: 15, title: 'PepeGochi soon' } } } };
t.dispose = mountTaskbarFrog({ bar: document.querySelector('.bar'), base: '/', open: () => t.apps.push('room'), openPassport: () => {},
  commands: Object.fromEntries(['games', 'news', 'passport', 'tv', 'lan', 'table', 'lilies', 'guesser', 'gazette', 'spotted'].map(n => [n, (...a) => t.apps.push([n, ...a].join(':'))])),
  session: () => t.owner ? { discord: true, userId: t.owner } : null, random: () => 0,
  rpc: async (name, args) => { t.calls.push(name);
    if (name === 'gry_pepegochi_state') return { pet: structuredClone(t.pet) };
    if (name === 'gry_pepegochi_post') return structuredClone(t.owner === 'owner-a' ? t.post : { day, unopened: 0, parcels: [], recent: [], brief: null });
    if (name === 'gry_pepegochi_post_seen') { t.seen.push(args); if (args.p_parcels) { t.post.unopened = 0; t.post.parcels = []; } if (args.p_brief) t.post.brief = null; return { ok: true }; }
    if (name === 'gry_quiz_today') return { day, question: null };
    throw new Error('not installed'); } });
</script>`;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/') { res.setHeader('Content-Type', 'text/html'); res.end(html); return; }
  const file = path.resolve(root, '.' + u.pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.setHeader('Content-Type', /\.m?js$/.test(file) ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'image/png'); res.end(fs.readFileSync(file));
});
// always midday for the browser: in the evening the frog sleeps and the morning note waits, so the test failed at night (30 Dec 2026)
const off = 12 - new Date().getUTCHours(); process.env.TZ = 'Etc/GMT' + (off > 0 ? '-' + off : '+' + -off);
let browser;
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  browser = await chromium.launch({ headless: true, executablePath: process.env.HAZE_CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
  const base = 'http://127.0.0.1:' + server.address().port;
  for (const [w, h] of [[1280, 800], [390, 760]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => new URL(r.request().url()).origin === base ? r.continue() : r.abort());
    await page.goto(base);
    // the parcel appears next to the frog
    const parcel = page.locator('.pg-companion-post');
    await parcel.waitFor({ state: 'visible' });
    assert.equal(await parcel.getAttribute('aria-label'), '2 parcels for you (Frog Post)');
    // the morning note comes by itself a few seconds later: two items, the most urgent first
    const note = page.locator('.pg-post-brief');
    await note.waitFor({ state: 'visible', timeout: 8000 });
    const items = await note.locator('.pg-post-item .pg-fact-out').allTextContents();
    assert.equal(items.length, 2, 'at most two things');
    assert.match(items[0], /your move in chess at table K7Q2/);
    assert.match(items[1], /Pepe Guesser #42/);
    assert.deepEqual(await page.evaluate(() => t.seen), [{ p_parcels: false, p_brief: true }], 'shown = seen, once');
    const box = await note.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= w && box.y >= 0, 'the note fits the screen at ' + w + ' px');
    await shot(page, 'brief-' + w);
    await note.getByRole('button', { name: 'Play' }).first().click();
    assert.deepEqual(await page.evaluate(() => t.apps), ['table:table:K7Q2'], 'Play opens that table');
    await note.waitFor({ state: 'detached' });
    // opening the parcel
    await parcel.click();
    const post = page.locator('.pg-post-parcels');
    await post.waitFor();
    const lines = await post.locator('.pg-post-list li').allTextContents();
    assert.match(lines[0], /🚀 Lemon sent you 500 PEP: "great PEP Spotted find!"/);
    assert.match(lines[1], /🎉 25 PEP from Naux's drop "Pepmas drop"/);
    assert.equal(await post.locator('.pg-post-list a').first().getAttribute('href'), 'https://pepeblocks.com/tx/' + 'ab'.repeat(32));
    assert.match(await post.textContent(), /Earlier: Jurek \(10 PEP\)\./, 'only the older post under Earlier');
    const pbox = await post.boundingBox();
    assert.ok(pbox.x >= 0 && pbox.x + pbox.width <= w && pbox.y >= 0, 'the parcel fits the screen at ' + w + ' px');
    await shot(page, 'parcel-' + w);
    // Escape closes without opening; the parcel stays
    await page.keyboard.press('Escape');
    await post.waitFor({ state: 'detached' });
    assert.ok(await parcel.isVisible());
    await parcel.click();
    await page.getByRole('button', { name: 'Thanks, fren!' }).click();
    await parcel.waitFor({ state: 'hidden' });
    assert.deepEqual(await page.evaluate(() => t.seen.at(-1)), { p_parcels: true, p_brief: false });
    // another account: nothing of the first one stays
    await page.evaluate(() => { t.post.unopened = 1; t.post.parcels = [{ id: 'x', kind: 'tip', from: 'A', amount_atomic: '100000000', reaction: 'heart', note: '' }]; t.owner = 'owner-b'; window.dispatchEvent(new Event('pondos:auth-changed')); });
    await page.waitForFunction(() => t.calls.filter(c => c === 'gry_pepegochi_post').length >= 2);
    await page.waitForTimeout(300);
    assert.ok(!(await parcel.isVisible()), 'owner-b has no parcels');
    // the note is once a day: a reload of owner-a with the note already shown asks nothing
    const reads = await page.evaluate(() => t.calls.filter(c => c === 'gry_pepegochi_post').length);
    assert.ok(reads <= 3, 'reads stay within budget: ' + reads);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('PASS: parcel button, parcel balloon (tip, drop, explorer link, Earlier), Thanks marks opened, Escape keeps it, morning note (two items, priority, Play opens the table, shown once), account isolation, 1280 and 390 px');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => { await browser?.close(); server.close(); });
