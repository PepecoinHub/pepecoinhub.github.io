// LAN Party after Pepmas (owner, 2 Jan 2027): one thin PEPSTATION line on top, live drops stay under the chat, the big
// 🎁 Drop window with "Guests too", and a guest who joins with an address. Local Chromium, every server answer is a stand-in.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs'), SHOTS = process.env.SHOTS || '';
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const ME = '00000000-0000-4000-8000-000000000001', FREN = '00000000-0000-4000-8000-000000000002', ADDR = 'PYZwHhaL8w15Wc9dmjWjcVjhD4roNXzhCJ';
const CHAT = [['MossyFren', 'gm pond'], ['PuddleJump', 'gm! anyone up for curling?'], ['lilypad_42', 'first day here, hello frens'], ['Tadpole_Tim', '@Byl do you have the link to the contest rules?'], ['MossyFren', 'who is making a game?'], ['PuddleJump', 'me. it is about a frog. obviously']];
const drop = (n, o) => ({ id: '00000000-0000-4000-8000-00000000010' + n, owner: FREN, creator: 'MossyFren', mode: 'airdrop', audience: 'all', title: 'Join the PEP airdrop', note: '', total_atomic: '500000000000', state: 'open', max_winners: 200, entries: 18, count: 0, recipients: [], joined: false, eligible: false, guests: false, ...o });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  const open = async (who, o = {}) => {
    const now = new Date(o.now || '2027-01-02T12:00:00Z'), at = m => new Date(+now + m * 60000).toISOString();
    const ctx = await browser.newContext({ viewport: { width: o.width || 390, height: o.height || 844 }, timezoneId: 'UTC' }), page = await ctx.newPage(), calls = [], errors = [];
    page.on('pageerror', e => errors.push(e.message));
    let drops = (o.drops || []).map(d => ({ created_at: at(-5), closes_at: at(30), expires_at: null, ...d })), human = true;
    const feed = () => ({ now: now.toISOString(), member_count: 66, members: [], drops });
    const rpc = {
      gry_gdrop_state: () => ({ enabled: true, daily: false, is_host: who === 'owner', human: true, pool: 1, minutes: 1440, drop: null, next_at: null, last: { id: 30, title: 'Pepmas Drop · 31 Dec', phase: 'paid', entries: 331, pool: 171600, txid: 'ab'.repeat(32) }, ...(o.state || {}) }),
      gry_lobby_chat: () => ({ online: 23, last: 6, messages: CHAT.map(([nick, body], i) => ({ id: i + 1, nick, body, verified: nick !== 'lilypad_42', user_id: '00000000-0000-4000-8000-00000000002' + ['MossyFren', 'PuddleJump', 'lilypad_42', 'Tadpole_Tim'].indexOf(nick), at: at(i * 2 - 15) })) }), gry_haze_groups: feed, gry_haze_groups_public: feed, gry_reports_new: () => null, gry_lobby_say: b => { calls.push(['say', b.p_text]); return {}; }, gry_lobby_who: () => ({ frens: [{ user_id: '00000000-0000-4000-8000-000000000009', nick: 'Slightly Stoopid' }], guests: [], lurkers: 0 }),
      gry_haze_status: () => ({ address: who === 'fren' ? ADDR : null, pending: [] }),
      gry_haze_group_create: b => { calls.push(['create', b.p_options]); drops = [{ ...drop(5, { owner: ME, creator: 'Byl', guests: !!b.p_options.guests }), created_at: now.toISOString(), closes_at: at(15) }]; return { id: drops[0].id, state: 'open' }; },
      gry_haze_group_join_address: b => { calls.push(['join', b]); if (human) { human = false; throw Error('HUMAN_CHECK: one quick human check first, then you are in.'); } drops[0].joined = true; return { joined: true }; }
    };
    await page.addInitScript(([who, me, exp]) => {
      localStorage.setItem('phw-theme', 'dark'); localStorage.setItem('pondos-paint', 'purple');
      if (who !== 'nobody') localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x.y.z', refresh_token: 'r', expires_at: exp, user: { id: me, is_anonymous: who === 'guest', user_metadata: {}, app_metadata: {}, identities: who === 'guest' ? [] : [{ provider: 'discord' }] } }));
    }, [who, ME, Math.floor(+now / 1000) + 86400]);
    await page.route('**/*', async r => {
      const u = r.request().url(); if (u.startsWith(base)) return /\/js\/human\.js/.test(u) ? r.fulfill({ contentType: 'text/javascript', body: 'export const humanToken=async()=>"t";' }) : r.continue();
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, m = /\/rpc\/(\w+)/.exec(u);
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: cors });
      if (/functions\/v1\/human-pass/.test(u)) { calls.push(['human']); return r.fulfill({ headers: cors, json: { ok: true } }); }
      if (!m || !rpc[m[1]]) return r.abort();
      try { return await r.fulfill({ headers: cors, json: rpc[m[1]](r.request().postDataJSON() || {}) }); } catch (e) { return r.fulfill({ status: 400, headers: cors, json: { message: e.message } }); }
    });
    await page.clock.install({ time: now });
    await page.goto(base + '/meme/#lan'); await page.waitForFunction(() => !document.documentElement.classList.contains('pond-boot'));
    await page.addStyleTag({ content: '.boot,.balloon{display:none!important}' }); await page.locator('.haze-give-b').waitFor({ timeout: 20000 });
    return { page, calls, errors, shot: n => SHOTS && page.screenshot({ path: SHOTS + '/' + n + '.png' }), done: async () => { assert.deepEqual(errors, []); await ctx.close(); } };
  };
  try {
    // the line: thin, right words for each part of the contest, can be put away, gone after 30 January
    for (const [now, text] of [['2027-01-02T12:00:00Z', 'Make a game, win PEP'], ['2027-01-26T23:59:00Z', 'Make a game, win PEP'], ['2027-01-27T00:01:00Z', 'Pick the best frog game'], ['2027-01-30T10:00:00Z', 'The winners are in!']]) {
      const t = await open('nobody', { now }), line = t.page.locator('.lan-ad'); await line.waitFor(); assert.match(await line.innerText(), new RegExp(text.replace(/[?!]/g, '\\$&')));
      const b = await line.boundingBox(); assert.ok(b.height <= 64, 'thin: ' + b.height);   // one line of text with the fonts of a phone, at most two with the wide fonts on GitHub await t.done();
    }
    { const t = await open('nobody', { now: '2027-01-31T00:10:00Z' }); assert.equal(await t.page.locator('.lan-ad').count(), 0); await t.done(); }
    for (const width of [360, 1366]) { const t = await open('nobody', { width, height: 760 }); await t.page.locator('.lan-ad').waitFor(); await t.shot('line-' + width);
      await t.page.getByText('obviously').last().waitFor(); const wide = await t.page.locator('.lan-win .app-body').evaluate(b => [b.scrollWidth - b.clientWidth, ...[...b.children].filter(c => c.offsetWidth).map(c => c.className + ' ' + c.offsetWidth + '/' + c.scrollWidth)]); assert.ok(wide[0] <= 1, 'nothing runs out of the window: ' + wide.join(', '));
      const top = await t.page.locator('.lan-top').boundingBox(); assert.ok(top.height < 44, width + ' one row on top: ' + top.height); assert.equal(await t.page.locator('.lan-help').isVisible(), false);
      await t.page.locator('.lan-ad-x').click(); assert.equal(await t.page.locator('.lan-drop').isVisible(), false); await t.page.reload(); await t.page.locator('.haze-give-b').waitFor(); await t.page.waitForTimeout(300); assert.equal(await t.page.locator('.lan-drop').isVisible(), false, 'stays away'); await t.done(); }
    // a PEP Drop of the site, or a payout on its way, still takes the place
    { const t = await open('nobody', { state: { drop: { id: 31, title: 'Birthday Drop', pool: 1000, entries: 2, opens_at: '2027-01-02T10:00:00Z', closes_at: '2027-01-02T20:00:00Z', mine: null } } }); await t.page.locator('.lan-drop .drop-form').waitFor(); assert.equal(await t.page.locator('.lan-ad').count(), 0); await t.done(); }
    { const t = await open('owner'); await t.page.locator('.lan-ad-x').click(); await t.page.locator('.drop-host').waitFor(); await t.done(); }
    // the window
    for (const width of [360, 1000]) {
      const t = await open('fren', { width, height: 800 }); await t.page.locator('.haze-give-b').click(); const f = t.page.locator('.haze-give'); await f.waitFor(); await t.shot('window-' + width);
      const d = await t.page.locator('.haze-tip-dialog').evaluate(e => ({ over: e.scrollWidth > e.clientWidth + 1, h: e.offsetHeight })); assert.equal(d.over, false); assert.ok(d.h <= 800);
      const s = await f.getByRole('button', { name: 'Start' }).boundingBox(); assert.ok(s.y + s.height <= 800, 'Start in sight');
      const light = await f.locator('.haze-give-sum').evaluate(e => getComputedStyle(e).backgroundColor); assert.equal(light, 'rgb(246, 243, 251)');
      await f.getByRole('button', { name: /Trivia/ }).click(); assert.equal(await f.getByText('Who can join?').isVisible(), false); await t.shot('trivia-' + width);
      await f.getByRole('button', { name: /^Airdrop/ }).click(); await f.getByRole('button', { name: '5,000' }).click(); await f.getByRole('button', { name: '12 h', exact: true }).click();
      await f.getByRole('button', { name: /Guests too/ }).click(); await t.shot('guests-' + width); await f.getByRole('button', { name: 'Start' }).click();
      await t.page.locator('.haze-drop-card').waitFor(); assert.deepEqual(t.calls[0], ['create', { mode: 'airdrop', total_atomic: '500000000000', title: '', note: '', seconds: 43200, guests: true }]);
      assert.match(await t.page.locator('.haze-drop-card').innerText(), /guests welcome/); await t.done();
    }
    { const t = await open('fren'); await t.page.locator('.haze-give-b').click(); await t.page.locator('.haze-give').getByRole('button', { name: 'Start' }).click(); await t.page.locator('.haze-drop-card').waitFor(); assert.equal('guests' in t.calls[0][1], false, 'default is logged-on frens'); await t.done(); }
    // the two commands from the hint, typed into the real chat box
    { const t = await open('fren'), box = t.page.locator('.lan-form input[name=t]'), say = async x => { await box.fill(x); await box.press('Enter'); }, note = t.page.locator('.lan-note');
      await t.page.getByText('obviously').last().waitFor(); await t.page.waitForTimeout(500);
      await say('/AirDrop 500 Pepe 12h'); await t.page.locator('.haze-drop-card').waitFor({ state: 'attached' }); assert.deepEqual(t.calls[0], ['create', { mode: 'airdrop', audience: 'all', total_atomic: '50000000000', seconds: 43200, title: '', note: '' }]); assert.equal(await box.inputValue(), '');
      for (const [x, who, n] of [['/tip @PuddleJump 10', 'PuddleJump', '10'], ['/tip @puddlejump 10 Pepe', 'PuddleJump', '10'], ['/tip PuddleJump 25 pep', 'PuddleJump', '25'], ['/tip @Slightly Stoopid 10', 'Slightly Stoopid', '10']]) {
        await say(x); await t.page.locator('.haze-tip-dialog[open] h2', { hasText: who }).waitFor(); assert.equal(await t.page.getByLabel('Tip amount in native PEP').inputValue(), n, x); assert.doesNotMatch(await t.page.locator('.haze-tip-dialog').innerText(), /null|undefined/); if (n === '25') await t.shot('tip'); await t.page.locator('.haze-tip-close').click(); }
      await say('/tip @puddle 10'); await note.getByText('Did you mean @PuddleJump?').waitFor(); assert.equal(await t.page.locator('.haze-tip-dialog[open]').count(), 0); assert.equal(t.calls.length, 1, 'nothing reached the chat or the wallet'); await t.done(); }
    // a guest: two live drops under the chat, the open one takes an address, the other asks for Discord
    { const t = await open('guest', { width: 360, drops: [drop(1, { guests: true, title: 'gm frens' }), drop(2, {})] }); const p = t.page.locator('.haze-drop-panel'); await p.waitFor(); await p.locator('summary').first().click();
      const ad = await t.page.locator('.lan-ad').boundingBox(), pb = await p.boundingBox(), log = await t.page.locator('.lan-log').boundingBox(); assert.ok(ad.y < log.y && pb.y > log.y, 'contest on top, drops under the chat'); await t.shot('guest');
      assert.ok((await t.page.locator('.lan-top').boundingBox()).height < 44, 'still one row with a live drop'); assert.equal(await p.locator('.haze-drop-card').first().evaluate(e => e.scrollWidth > e.clientWidth + 1), false, 'the card fits');
      assert.equal(await p.locator('.haze-guest-addr').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(246, 243, 251)'); await t.shot('guest');
      assert.equal(await p.locator('.haze-guest-join').count(), 1); assert.equal(await p.getByRole('button', { name: 'Log on with Discord to join' }).count(), 1);
      const i = p.locator('.haze-guest-addr'); await i.fill('Pwrong'); await p.getByRole('button', { name: 'Join as guest' }).click(); await p.getByText(/Wrong length/).waitFor();
      await i.fill(ADDR); await p.getByRole('button', { name: 'Join as guest' }).click(); await p.getByRole('button', { name: '✓ You’re in' }).waitFor(); await t.shot('guest-in');
      assert.deepEqual(t.calls.map(c => c[0]), ['join', 'human', 'join']); assert.equal(t.calls[2][1].p_address, ADDR); await t.done(); }
    console.log('PASS contest line, drop window and guest join');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
