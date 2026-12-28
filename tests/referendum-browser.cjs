// Local Chromium check of the ballots in Frog Mail (owner, 22 Dec 2026). Fixture RPCs only, no network: the red number, voting,
// guests, results, the host's form, the contest ballot, dark and light, phone and laptop.
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs'), shots = process.env.RF_SHOTS || '';
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); let f = path.join(root, decodeURIComponent(u.pathname));
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (f.endsWith('/')) f += 'index.html';
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const PICS = ['beach-break', 'fren-bus', 'dream', 'pepe-doge', 'empty-pool', 'popcorn-watch', 'born-to-fren', 'laptop'].map(n => fs.readFileSync(path.join(root, 'meme/img/' + n + '.webp'))), DAY = 864e5, iso = d => new Date(Date.now() + d * DAY).toISOString();
const ref = (more = {}) => ({ id: 3, question: 'What do we play every day from January?', body: 'Pepmas ends on 31 December and the daily drop goes with it.\n\nPick the game you would come back for.', options: [{ id: 'a', label: 'Price Call: guess the PEP price at midnight' }, { id: 'b', label: 'Last Frog: the lowest number nobody else picked' }, { id: 'c', label: 'Drawing of the day' }],
  only_discord: false, opens_at: iso(-1), closes_at: iso(2), open: true, over: false, known_before: iso(-1), guest_drops: 5, picks: 1, discord_n: 31, guest_n: 11, mine: null, can: 'discord', ...more });
const away = (more = {}) => ref({ id: 4, picks: 3, question: 'What keeps you from hanging out in the pond more?', body: 'Be honest, I can take it. Pick up to three.', options: ['I don’t know where to start or what’s new', 'Nobody’s around when I log on', 'The games get old fast', 'Too much stuff, I get lost', 'It’s clunky on my phone', 'Nothing, I’m here every day'].map((label, i) => ({ id: 'abcdef'[i], label })), ...more });
const over = (more = {}) => ref({ id: 2, question: 'Should the Gazette come out twice a week?', opens_at: iso(-5), closes_at: iso(-2), open: false, over: true, can: 'over', mine: ['a'], discord_n: 40, guest_n: 10, options: [{ id: 'a', label: 'Yes', discord: 30, guests: 4 }, { id: 'b', label: 'No, once is fine', discord: 10, guests: 6 }], ...more });
const game = (id, more = {}) => ({ id, title: 'Lily Jump ' + id, nick: 'Fren' + id, url: 'https://fren' + id + '.github.io/game/', pitch: 'Jump from lily to lily.', how_to: 'Arrows.', mobile: true, ai: false, address: null, pic_path: 'arcade-' + id + '-abcd.jpg', status: 'live', contest: true, mine: false, played: true, voted: false, ...more });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  const open = async (state, { width = 1200, dark = false, hash = '', signed = true, notes = null, ballots = null, clock = false } = {}) => {
    const items = state.items || [], ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 800 : 900 }, colorScheme: dark ? 'dark' : 'light' });
    const out = ballots || items.map(r => ({ id: 'r' + r.id, q: r.question, from: r.opens_at, to: r.closes_at })).concat(state.arcade ? [{ id: 'arcade', q: 'Which game is the best?', from: state.arcade.vote_from, to: state.arcade.vote_to }] : []);
    if (signed) await ctx.addInitScript(() => localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token', JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: '00000000-0000-4000-8000-000000000005', is_anonymous: false, identities: [{ provider: 'discord' }], app_metadata: { provider: 'discord', providers: ['discord'] } } })));
    await ctx.addInitScript(([t, n]) => { try { localStorage.setItem('phw-theme', t); if (n && !localStorage.getItem('pondos-ballots')) localStorage.setItem('pondos-ballots', JSON.stringify(n)); } catch (e) {} }, [dark ? 'dark' : 'light', notes]);
    const page = await ctx.newPage(), calls = [], errors = []; page.calls = calls; page.errors = errors;
    page.on('pageerror', e => errors.push(String(e)));
    await ctx.route('**/*', r => {
      const u = r.request().url(), n = (/\/rpc\/(gry_\w+)/.exec(u) || [])[1];
      if (n) { const a = JSON.parse(r.request().postData() || '{}'); if (/referendum|ca_/.test(n)) calls.push([n, a]);
        if (n === 'gry_gazette_list') return r.fulfill({ json: { issues: [{ num: 38, title: 'Fresh news', at: iso(-1), edition: 'Weekly' }], ads: [], ballots: out } });
        if (n === 'gry_gazette_issue') return r.fulfill({ json: { num: 38, title: 'Fresh news', edition: 'Weekly', blocks: [{ heading: 'Fresh news', body: 'Ribbit.' }] } });
        if (n === 'gry_letters') return r.fulfill({ json: state.owner ? { letters: [], unread: 0 } : null });
        if (n === 'gry_referendums') return r.fulfill({ json: { now: iso(0), owner: !!state.owner, items } });
        if (n === 'gry_referendum_vote') { if (state.refuse) return r.fulfill({ status: 400, json: { message: state.refuse } }); const it = items.find(x => x.id === a.p_id); it.mine = a.p_choice; return r.fulfill({ json: it }); }
        if (n === 'gry_referendum_host') return r.fulfill({ json: { id: 9 } });
        if (n === 'gry_ca_list') return r.fulfill({ json: state.arcade || null });
        if (n === 'gry_ca_vote') return r.fulfill({ json: { voted: a.p_on } });
        return r.fulfill({ json: n === 'gry_lobby_chat' ? { online: 3, messages: [] } : null }); }
      if (u.endsWith('/data/pepstation.json')) return r.fulfill({ json: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [i + 1, i === 4 ? { pic: null, r: null } : { pic: (i + 1) + '-abcd1234.jpg', r: 1.5 }])) });
      if (u.includes('/data/pepstation/')) return r.fulfill({ body: PICS[+/(\d+)-abcd/.exec(u)[1] % PICS.length], contentType: 'image/webp' });
      return u.startsWith(origin) ? r.continue() : r.fulfill({ json: null });
    });
    if (clock) await page.clock.install();
    await page.goto(origin + '/meme/' + hash); await page.keyboard.press('Shift'); await page.waitForTimeout(700);
    return page;
  };
  const snap = async (page, name) => { if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(shots, name + '.png') }); } };
  const q = '.mail-pane .rf-q';
  try {
    { // no ballot: no extra request, no tab, the Gazette opens as always
      const p = await open({ items: [] }); await p.waitForTimeout(2600); assert.equal(await p.locator('.tray-mail[data-votes]').count(), 0);
      await p.locator('.tray-mail').first().click(); await p.getByText('Ribbit.').waitFor(); assert.equal(await p.locator('.ml-votes').isVisible(), false); assert.equal(p.calls.length, 0); assert.deepEqual(p.errors, []); await p.context().close(); }
    { // the red number: it leads to the ballot, stays after reading, goes after voting, survives a refresh; the Gazette stays unread meanwhile
      const p = await open({ items: [ref(), over()] }); await p.locator('.tray-mail[data-votes="1"]').first().waitFor({ timeout: 6000 }); await snap(p, 'badge-1200');
      await p.locator('.tray-mail').first().click(); await p.locator('.rf-ballot').waitFor(); assert.equal(await p.locator(q).textContent(), ref().question);
      assert.equal(await p.locator('.tray-mail[data-votes="1"]').count() > 0, true, 'reading is not voting'); assert.equal(await p.locator('.gz-bars').count(), 0, 'no split before the end');
      assert.equal(await p.locator('.rf-ballot .go').isDisabled(), true); await p.locator('.rf-o').nth(1).click(); await p.locator('.rf-ballot .go').click(); await p.getByText('Your vote is in').waitFor();
      assert.deepEqual(p.calls.find(c => c[0] === 'gry_referendum_vote')[1], { p_id: 3, p_choice: ['b'] }); assert.equal(await p.locator('.tray-mail[data-votes]').count(), 0); await snap(p, 'voted-1200');
      await p.locator('.gz-odo').click(); await p.locator('.gz-arch button').first().click(); await p.getByText('Ribbit.').waitFor(); await p.locator('[data-v=votes]').click(); await p.locator('.rf-more button', { hasText: 'twice a week' }).click(); await p.getByText('Guests · 10 votes').waitFor(); await snap(p, 'result-1200');
      await p.reload(); await p.waitForTimeout(3400); assert.equal(await p.locator('.tray-mail[data-votes]').count(), 0); assert.deepEqual(p.errors, []); await p.context().close(); }
    for (const [width, dark] of [[390, false], [390, true], [360, false], [1200, true]]) {
      const p = await open({ items: [ref(), over()] }, { width, dark, hash: '#pondvote=3' }); await p.locator('.rf-ballot').waitFor(); await p.waitForTimeout(300);
      const b = await p.locator('.app-win:has(.mail)').boundingBox(); assert.ok(b.x >= 0 && b.x + b.width <= width + 1, 'fits at ' + width);
      assert.equal(await p.evaluate(() => { const x = document.querySelector('.rf'); return x.scrollWidth <= x.clientWidth + 1; }), true, 'no sideways scroll at ' + width); await snap(p, 'ballot-' + width + (dark ? '-dark' : '')); assert.deepEqual(p.errors, []); await p.context().close();
    }
    for (const [width, dark] of [[1200, false], [390, true]]) { // up to three answers, and a letter for what is not on the list
      const p = await open({ items: [away()] }, { width, dark, hash: '#pondvote=4' }), o = p.locator('.rf-o'), go = p.locator('.rf-ballot .go'), hint = p.locator('.rf-hint'); await o.first().waitFor();
      assert.equal(await hint.textContent(), 'Pick up to 3.'); assert.equal(await go.isDisabled(), true); await snap(p, 'three-' + width);
      await o.nth(4).click(); await o.nth(1).click(); assert.equal(await hint.textContent(), '2 of 3 picked.'); await o.nth(2).click(); assert.match(await hint.textContent(), /That is 3 of 3/); assert.equal(await p.locator('.rf-o input:disabled').count(), 3, 'a full ballot locks the rest'); await snap(p, 'three-full-' + width);
      await o.nth(2).click(); assert.equal(await p.locator('.rf-o input:disabled').count(), 0); await o.nth(3).click();
      await p.getByText('Write me a letter').click(); await p.locator('.lt-body').waitFor(); assert.equal(await p.locator('.lt-body').inputValue(), 'About the Pond Vote “What keeps you from hanging out in the pond more?”:\n\n'); await snap(p, 'three-letter-' + width);
      await p.locator('[data-v=votes]').click(); await o.first().waitFor(); assert.equal(await p.locator('.rf-o input:checked').count(), 3, 'the ticks wait for you'); await go.click(); await p.getByText('Your vote is in').waitFor();
      assert.deepEqual(p.calls.find(c => c[0] === 'gry_referendum_vote')[1], { p_id: 4, p_choice: ['b', 'd', 'e'] }); assert.equal(await go.isDisabled(), true); assert.equal(await go.textContent(), 'Change my vote'); await snap(p, 'three-voted-' + width); assert.deepEqual(p.errors, []); await p.context().close(); }
    { const n = [12, 21, 17, 9, 14, 6], g = [5, 3, 2, 4, 6, 1], end = away({ open: false, over: true, can: 'over', mine: ['b', 'd', 'e'], opens_at: iso(-4), closes_at: iso(-1) }); end.options.forEach((x, i) => { x.discord = n[i]; x.guests = g[i]; });
      const p = await open({ items: [end] }, { width: 390, hash: '#pondvote=4' }); await p.getByText('add up to more than 100%').waitFor(); assert.equal(await p.locator('.gz-bars').first().locator('li.mine').count(), 3); assert.match(await p.locator('.gz-bars li.lead').first().textContent(), /Nobody.*68% \(21\)/); assert.equal(await p.getByText('Write me a letter').count(), 0); await snap(p, 'three-result-390'); await p.context().close(); }
    const G = { goal: 200, goal_text: 'If 200 frens vote, we add 100,000 PEP to the New Year’s Eve PEP Drop.' };
    for (const [n, width, dark] of [[143, 1200, false], [143, 390, true], [204, 390, false]]) { // a goal for the whole pond, under the letter
      const p = await open({ items: [away({ ...G, discord_n: n - 60, guest_n: 60 })] }, { width, dark, hash: '#pondvote=4' }), g = p.locator('.rf-goal'); await g.waitFor();
      assert.equal(await g.locator('b').textContent(), n < 200 ? '🎁 143 of 200 frens voted' : '🎁 Goal reached: 204 frens voted'); assert.equal(await g.locator('[role=progressbar]').getAttribute('aria-valuenow'), String(Math.min(n, 200))); assert.match(await g.textContent(), /add 100,000 PEP to/);
      assert.equal(await p.evaluate(() => { const x = document.querySelector('.rf'); return x.scrollWidth <= x.clientWidth + 1; }), true); await snap(p, 'goal-' + n + '-' + width); assert.deepEqual(p.errors, []); await p.context().close(); }
    { // who may not vote reads why, once
      const p = await open({ items: [ref({ can: 'guest_new', only_discord: true })] }, { width: 390, hash: '#pondvote' }); await p.getByText('Guests can vote after 5 PEP Drops').waitFor(); assert.equal(await p.locator('.rf-ballot .go').count(), 0); assert.equal(await p.locator('.rf-o input:disabled').count(), 3);
      await p.waitForTimeout(2600); assert.equal(await p.locator('.tray-mail[data-votes]').count(), 0); await snap(p, 'guest-new-390'); await p.context().close();
      const g = await open({ items: [ref({ can: 'guest' })], refuse: 'A guest from your network has already voted. Log on with Discord to vote too.' }, { hash: '#pondvote' }); await g.locator('.rf-o').first().click(); await g.locator('.rf-ballot .go').click(); await g.getByText('has already voted').waitFor(); assert.equal(await g.locator('.rf-ballot .go').isDisabled(), false); await g.context().close(); }
    { // the result rings once for a fren who had the letter, never for a newcomer
      const p = await open({ items: [over()] }, { notes: { r2: 'v' } }); await p.locator('.tray-mail[data-votes="1"]').first().waitFor({ timeout: 6000 }); await p.locator('.tray-mail').first().click(); await p.getByText('Discord frens · 40 votes').waitFor(); assert.equal(await p.locator('.tray-mail[data-votes]').count(), 0); await p.context().close();
      const n = await open({ items: [over()] }); await n.waitForTimeout(3200); assert.equal(await n.locator('.tray-mail[data-votes]').count(), 0); await n.context().close(); }
    for (const [width, dark] of [[1200, false], [390, true], [360, false]]) { // the host sees the result so far, the pond does not
      const peek = { a: { discord: 4, guests: 4 }, b: { discord: 2, guests: 0 }, c: { discord: 3, guests: 0 }, d: { discord: 1, guests: 2 }, e: { discord: 1, guests: 3 }, f: { discord: 10, guests: 2 } }, items = [away({ ...G, discord_n: 14, guest_n: 7, peek })];
      const p = await open({ items, owner: true }, { width, dark, hash: '#pondvote=4' }), b = p.locator('.rf-peek'); await b.waitFor();
      assert.match(await b.locator('.gz-bars li.lead').first().textContent(), /every day.*57% \(12\)/); assert.match(await b.textContent(), /21 votes so far/); assert.equal(await b.locator('details .gz-bars').first().isVisible(), false);
      await b.locator('summary').click(); await b.getByText('Guests · 7 votes').waitFor(); assert.equal(await p.locator('.rf-ballot').count(), 1, 'the host can still vote');
      assert.equal(await p.evaluate(() => { const x = document.querySelector('.rf'); return x.scrollWidth <= x.clientWidth + 1; }), true); await b.scrollIntoViewIfNeeded(); await snap(p, 'peek-' + width); assert.deepEqual(p.errors, []); await p.context().close();
      const f = await open({ items }, { width, dark, hash: '#pondvote=4' }); await f.locator('.rf-ballot').waitFor(); assert.equal(await f.locator('.rf-peek, .gz-bars').count(), 0, 'nobody else has the box'); assert.equal(await f.getByText('only the host sees the result').count(), 1); assert.equal(await f.getByText('Tick the closest answer so your vote counts').count(), 1, 'a letter alone is not a vote, and the ballot says so'); await f.context().close(); }
    { // the box refreshes by itself and keeps the ticks
      const it = away({ discord_n: 1, guest_n: 0, peek: { a: { discord: 1, guests: 0 } } }), p = await open({ items: [it], owner: true }, { hash: '#pondvote=4', clock: true });
      await p.locator('.rf-peek').waitFor(); await p.locator('.rf-o').nth(2).click(); it.discord_n = 2; it.peek = { a: { discord: 2, guests: 0 } }; await p.clock.runFor(61000); await p.getByText('2 votes so far').waitFor(); assert.equal(await p.locator('.rf-o input:checked').count(), 1); assert.deepEqual(p.errors, []); await p.context().close(); }
    { // the host: writes a letter, two clicks to send
      const p = await open({ items: [ref({ discord_n: 0, guest_n: 0, shared_net: 2 })], owner: true }, { hash: '#pondvote' }); await p.getByText('2 Discord votes share a network').waitFor(); assert.equal(await p.getByText('Tear it up').count(), 1); await p.getByText('New Pond Vote').click(); await p.locator('.rf-form').waitFor(); await snap(p, 'host-1200');
      await p.fill('[name=question]', 'A new question?'); await p.locator('[name=o]').nth(0).fill('Yes'); await p.locator('[name=o]').nth(1).fill('No'); await p.fill('[name=goal]', '200'); await p.fill('[name=goal_text]', 'More PEP'); await p.check('[name=pep]'); await p.locator('.rf-form .go').click(); assert.equal(p.calls.filter(c => c[0] === 'gry_referendum_host').length, 0); await p.locator('.rf-form .go').click(); await p.waitForTimeout(300);
      const sent = p.calls.find(c => c[0] === 'gry_referendum_host')[1]; assert.deepEqual([sent.p.goal, sent.p.goal_text], ['200', 'More PEP']); assert.deepEqual([sent.p.days, sent.p.picks, sent.p.only_discord, sent.p.options.filter(Boolean)], [3, 1, true, ['Yes', 'No']]); assert.deepEqual(p.errors, []); await p.context().close(); }
    const NAMES = ['Lily Jump', 'Frog Kart', 'Pond Invaders', 'Pepe Pinball Deluxe: Midnight Edition', 'Swamp Runner', 'Ribbit Tower', 'Fly Catcher 98', 'Toad Racer'];
    const contest = (n, more = {}) => ({ phase: 'vote', vote_from: iso(-1), vote_to: iso(2), can: 'discord', discord: true, items: Array.from({ length: n }, (_, i) => game(i + 1, { title: NAMES[i % 8] + (i > 7 ? ' ' + (i + 1) : ''), played: i % 3 === 0, mine: i === 1 })), mine: [], queue: [], jury: [], ...more });
    for (const width of [1200, 390]) for (const n of [3, 14, 60]) { // the contest ballot: the games are the answers, with pictures, for few and for very many
      const A = contest(n); if (n === 3 && width === 390) A.items[2].title = '<img src=x onerror=alert(1)>';
      const p = await open({ items: [], arcade: A }, { width }); await p.locator('.tray-mail[data-votes="1"]').first().waitFor({ timeout: 6000 }); await p.locator('.tray-mail').first().click(); await p.locator('.rf-games').waitFor();
      assert.equal(await p.locator('.rf-games li').count(), Math.min(n, 24)); assert.equal(await p.locator('.rf-games b img').count(), 0); assert.equal(await p.locator('.rf-bar').count(), n > 6 ? 1 : 0, 'filters only when they help');
      assert.equal(await p.evaluate(() => { const x = document.querySelector('.rf'); return x.scrollWidth <= x.clientWidth + 1; }), true, 'no sideways scroll'); await snap(p, 'games-' + n + '-' + width);
      const order = () => p.locator('.rf-games b').allTextContents(), first = await order();
      if (n === 60) { await p.getByText('Show 24 more of 36').click(); assert.equal(await p.locator('.rf-games li').count(), 48); await p.getByText('Show 12 more of 12').click(); assert.equal(await p.locator('.rf-games li').count(), 60); assert.deepEqual((await order()).slice(0, 24), first, 'the order stays'); }
      if (n < 25) assert.equal(await p.locator('.rf-games .app-btn').count(), n - 1, 'no like for your own game');
      await p.locator('.rf-games .app-btn', { hasText: '👍 Vote' }).first().click(); await p.locator('.rf-games').getByText('✓ Voted').waitFor(); assert.equal(await p.locator('.tray-mail[data-votes]').count(), 0); assert.equal(p.calls.filter(c => c[0] === 'gry_ca_vote').length, 1);
      if (n === 14) { await p.locator('[data-f=liked]').click(); assert.equal(await p.locator('.rf-games li').count(), 1); await p.locator('[data-f=new]').click(); assert.equal(await p.locator('.rf-games li').count(), 8); assert.match(await p.locator('.rf-count').textContent(), /You played 5 of 13 and voted for 1/); }
      await p.locator('.rf-pic').first().click(); await p.locator('.app-win:has(.ps-con)').waitFor(); assert.deepEqual(p.errors, []); await p.context().close(); }
    { const A = contest(9, { phase: 'done', vote_from: iso(-4), vote_to: iso(-1), can: 'logon' }); A.items.forEach((g, i) => { g.votes = 30 - i * 3; g.guest_votes = 9 + i; }); A.items[2].award = 'jury'; A.items[0].award = 'community';
      const p = await open({ items: [], arcade: A }, { dark: true, signed: false, hash: '#pondvote=arcade' }); await p.locator('.rf-games').waitFor(); assert.match(await p.locator('.rf-games li').first().textContent(), /Community Choice.*👍 30 · guests 9/); assert.match(await p.locator('.rf-games li').nth(1).textContent(), /Jury Pick/); await snap(p, 'games-done'); await p.context().close(); }
    console.log('referendum: ok');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
