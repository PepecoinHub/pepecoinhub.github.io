// The drop window tells about a Pond Vote with a goal (owner, 27 Dec 2026), right under "You are in", with the
// Pond Guide and the Discord side by side below it, and only once the fren is in. Phone and laptop, light and dark. Local Chromium, every server answer is a stand-in.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const from = '2026-12-28T12:00:00Z', to = '2026-12-31T12:00:00Z', GOAL = 'If 200 frens vote, we add 100,000 PEP to the New Year’s Eve PEP Drop.';
const days = Array.from({ length: 30 }, (_, i) => ({ day: '2026-12-' + String(i + 2).padStart(2, '0'), frens: i < 27 ? 100 : 0, pool: 30000 }));
const letter = o => ({ id: 1, question: 'What keeps you from hanging out in the pond more?', body: 'Be honest.', picks: 3, only_discord: false, opens_at: from, closes_at: to, open: true, over: false, known_before: from, guest_drops: 3,
  goal: 200, goal_text: GOAL, discord_n: 83, guest_n: 60, mine: null, can: 'guest', options: [{ id: 'a', label: 'Nobody is around' }, { id: 'b', label: 'Too much stuff' }], ...o });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  const open = async ({ width = 412, height = 900, theme = 'light', mine = true, item = letter(), out = true, now = '2026-12-29T10:00:00Z', hash = '#lan' }) => {
    const ctx = await browser.newContext({ viewport: { width, height }, timezoneId: 'UTC' }), page = await ctx.newPage(), calls = []; page.errors = []; page.calls = calls; page.on('pageerror', e => page.errors.push(e.message));
    const state = { item }, rpc = {
      gry_gdrop_state: () => ({ enabled: true, daily: true, is_host: false, signed_in: true, human: false, pool: 60200, minutes: 1440, drop: { id: 28, title: 'Pepmas Drop · 29 Dec', pool: 67300, entries: 139, closes_at: '2026-12-29T23:00:00Z', mine: mine ? { address: 'PabcdefghijkLmnopqrstuvwxyz1234567' } : null }, last: null, next_at: null }),
      gry_pepmas_stats: () => ({ days, today: '2026-12-29', total: 1250000, sent: 943950, frens: 1010 }),
      gry_gazette_list: () => ({ issues: [], ads: [], ballots: out ? [{ id: 'r1', q: item.question, from, to }] : [] }),
      gry_referendums: () => ({ now, owner: false, items: [state.item] }),
      gry_referendum_vote: a => (state.item = { ...state.item, mine: a.p_choice, guest_n: state.item.guest_n + 1 }) };
    await page.addInitScript(([t, exp]) => { localStorage.setItem('phw-theme', t); localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: exp, user: { id: '00000000-0000-4000-8000-000000000005', is_anonymous: false, identities: [{ provider: 'discord' }], app_metadata: { provider: 'discord', providers: ['discord'] } } })); }, [theme, Date.parse('2027-06-01') / 1000]);
    await page.route('**/*', r => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); const m = /\/rpc\/(\w+)/.exec(u); if (!m || !rpc[m[1]]) return r.abort();
      const opt = r.request().method() === 'OPTIONS'; let a = {}; try { a = JSON.parse(r.request().postData() || '{}'); } catch (e) {} if (!opt) calls.push(m[1]);
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: opt ? '' : JSON.stringify(rpc[m[1]](a)) }); });
    await page.clock.install({ time: new Date(now) }); await page.goto(base + '/meme/' + hash); await page.waitForFunction(() => !document.documentElement.classList.contains('pond-boot'));
    await page.addStyleTag({ content: '.boot,.balloon{display:none!important}' }); if (hash === '#lan') await page.locator('.lan-drop .drop-guide').waitFor({ timeout: 15000 }); await page.clock.runFor(4000); await page.waitForTimeout(500); return page; };
  const shot = (p, n) => process.env.SHOTS ? p.screenshot({ path: process.env.SHOTS + '/vote-' + n + '.png' }) : null;
  try {
    for (const [width, height] of [[360, 760], [412, 900], [1366, 768]]) for (const theme of ['light', 'dark', 'wide']) {   // wide: a phone with a much wider font than ours
      const tag = width + '-' + theme, p = await open({ width, height, theme: theme === 'wide' ? 'light' : theme }), v = p.locator('.lan-drop .drop-vote'); await v.waitFor({ timeout: 8000 }); if (theme === 'wide') await p.addStyleTag({ content: '.lan-drop, .lan-drop * { font-family: "DejaVu Sans", Verdana, sans-serif !important; letter-spacing: .4px !important }' });
      assert.match(await v.innerText(), /143 of 200 frens voted/); assert.ok((await v.innerText()).includes(GOAL)); 
      const duo = await p.evaluate(() => [...document.querySelectorAll('.drop-duo > p')].map(t => { const r = e => e.getBoundingClientRect(), txt = [...t.querySelectorAll('span b, span small, span button')].map(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().right; }), go = r(t.querySelector(':scope > button, :scope > a')); return { gap: go.left - Math.max(...txt), inside: go.right <= r(t).right + .5, h: r(t).height, y: r(t).top }; }));
      assert.equal(duo.length, 2, tag + ': the guide and the Discord'); duo.forEach(t => { assert.ok(t.gap >= 2, tag + ' the button keeps off the text: ' + t.gap); assert.ok(t.inside && t.h <= (theme === 'wide' ? 100 : 74), tag + ' ' + JSON.stringify(t)); }); assert.equal(duo[0].y, duo[1].y); assert.equal(await p.locator('.lan-drop .drop-guide').count(), 1);
      const b = await v.boundingBox(), w = await p.locator('.lan-drop').boundingBox(); assert.ok(b.height <= (theme === 'wide' ? 170 : 130), tag + ' height ' + b.height); assert.ok(b.x >= w.x && b.x + b.width <= w.x + w.width + 1, tag); await v.scrollIntoViewIfNeeded(); await shot(p, tag);
      assert.equal(p.calls.filter(c => c === 'gry_referendums').length, 1, 'asked once'); assert.deepEqual(p.errors, []); await p.context().close(); }
    { // from the drop to the letter, and the bar moves right after the vote
      const p = await open({}); await p.locator('.drop-vote-b').click(); await p.locator('.rf-o').first().waitFor({ timeout: 8000 }); await p.locator('.rf-o').first().click(); await p.locator('.rf-ballot .go').click(); await p.locator('.drop-vote.is-in').waitFor({ state: 'attached', timeout: 8000 });
      assert.match(await p.locator('.drop-vote').textContent(), /144 of 200 frens voted.*Your vote is in/); assert.equal(await p.locator('.drop-vote-b').count(), 0); assert.deepEqual(p.errors, []); await p.context().close(); }
    for (const [why, o, dc, asked] of [['not in the drop yet', { mine: false }, 0, 0], ['no letter out', { out: false }, 1, 0], ['a Discord account newer than the letter', { item: letter({ can: 'new' }) }, 1, 1], ['a letter without a goal', { item: letter({ goal: null, goal_text: '' }) }, 1, 1], ['the letter is over', { now: '2026-12-31T13:00:00Z' }, 1, 0]]) {
      const p = await open(o); assert.equal(await p.locator('.drop-vote').count(), 0, why); assert.equal(await p.locator('.lan-drop .drop-dc').count(), dc, why); assert.equal(p.calls.filter(c => c === 'gry_referendums').length, asked, why); assert.deepEqual(p.errors, [], why); await p.context().close(); }
    { // a guest with too few drops: the same bar, and how to vote anyway
      const p = await open({ width: 390, item: letter({ can: 'guest_new' }) }); await p.locator('.drop-vote').waitFor(); assert.match(await p.locator('.drop-vote').innerText(), /Log on with Discord and you can vote too/); await shot(p, 'guest'); await p.locator('.drop-vote-b').click(); await p.getByText('Guests can vote after 3 PEP Drops').waitFor(); assert.equal(await p.getByRole('button', { name: 'Log on with Discord' }).count(), 1); await shot(p, 'guest-letter'); await p.context().close(); }
    { // "I'm in it" leaves the guide in one full line, and the vote stays
      const p = await open({ width: 390 }); await p.locator('.drop-duo .drop-dc-ok').click(); await p.locator('.drop-duo').waitFor({ state: 'detached' }); assert.match(await p.locator('.lan-drop .drop-guide').innerText(), /all in the Pond Guide/); assert.equal(await p.locator('.drop-vote-b').count(), 1); assert.equal(await p.locator('.lan-drop .drop-dc').count(), 0); await p.context().close(); }
    { // the advert on PEP-TV airs with the letter and its button opens it
      const p = await open({ width: 390, hash: '#ad=decision_night.mpg' }), cta = p.locator('.ad-cta[data-any=pondvote]'); for (let i = 0; i < 12 && !await cta.isVisible(); i++) { await p.clock.runFor(2500); await p.waitForTimeout(150); } await cta.waitFor({ timeout: 5000 }); await cta.click(); await p.locator('.rf-ballot').waitFor({ timeout: 8000 }); assert.deepEqual(p.errors, []); await p.context().close();
      const q = await open({ width: 390, hash: '#ad=decision_night.mpg', now: '2026-12-31T13:00:00Z', out: false }); assert.equal(await q.locator('.ad-cta[data-any=pondvote]').count(), 0, 'off the air with the last vote'); await q.context().close(); }
    { const p = await open({ item: letter({ discord_n: 140, guest_n: 64 }) }); assert.match(await p.locator('.drop-vote').innerText(), /Goal reached: 204 frens voted/); await shot(p, 'hit'); await p.context().close(); }
    console.log('PASS: the drop window shows a Pond Vote with a goal above the guide and the Discord, only to frens who are in and may vote; the bar moves after the vote.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
