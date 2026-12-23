// LAN Party asks for the chat and the pinned poll in one request (gry_lobby_feed, 23 Dec 2026), and still works when the
// database does not have that function yet. Local Chromium, a stand-in server. DOCS=<folder> measures another copy of the site.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(process.env.DOCS || path.join(__dirname, '../docs')), measure = !!process.env.DOCS;
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
const MIN = Number(process.env.MINUTES) || 3;
const at = new Date('2026-12-28T12:00:00Z');   // after Pepmas Eve: nothing else asks for the pinned poll
const uid = '00000000-0000-4000-8000-000000000001';
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
  try {
    for (const feed of measure ? [true] : [true, false]) {
      const calls = {}, errors = []; let voters = 3, pin = true, sock = null, topic = '';
      const poll = () => ({ id: 'cp_test', chat_id: 2, question: 'Pizza or tacos?', options: [{ id: 'a', label: 'Pizza', votes: 2 }, { id: 'b', label: 'Tacos', votes: 1 }],
        open: true, can_vote: false, show_results: true, total: voters, voters, pinned: true, goal: null, closes_at: '2026-12-29T12:00:00Z', by: 'Naux' });
      const chat = [{ id: 1, user_id: uid, nick: 'Naux', verified: false, body: 'gm frens', at: at.toISOString() }];
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); page.on('pageerror', e => errors.push(e.message));
      // the Realtime doorbell answers, so the chat runs as it does for most people
      await page.routeWebSocket(/realtime\/v1\/websocket/, ws => {
        ws.onMessage(raw => {
          const m = JSON.parse(raw), arr = Array.isArray(m), [jr, ref, tp, ev] = arr ? m : [m.join_ref, m.ref, m.topic, m.event];
          if (ev === 'phx_join') { sock = ws; topic = tp; }
          const body = { status: 'ok', response: ev === 'phx_join' ? { postgres_changes: [] } : {} };
          ws.send(JSON.stringify(arr ? [jr, ref, tp, 'phx_reply', body] : { topic: tp, event: 'phx_reply', payload: body, ref, join_ref: jr }));
        });
      });
      await page.route('**/*', r => {
        const u = r.request().url(); if (u.startsWith(base)) return r.continue();
        const json = (x, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(x) });
        if (r.request().method() === 'OPTIONS') return json({});
        const fn = (/\/rpc\/(\w+)/.exec(u) || [])[1]; if (!fn) return r.abort();
        calls[fn] = (calls[fn] || 0) + 1;
        const after = () => (JSON.parse(r.request().postData() || '{}').p_after || 0), said = () => ({ online: 3, messages: chat.filter(m => m.id > after()), hidden: [] });
        if (fn === 'gry_lobby_chat') return json(said());
        if (fn === 'gry_lobby_feed') return feed ? json({ ...said(), pinned: pin ? poll() : null })
          : json({ code: 'PGRST202', message: 'Could not find the function public.gry_lobby_feed(p_after, p_visitor) in the schema cache' }, 404);
        if (fn === 'gry_chat_poll_pinned') return json(pin ? poll() : null);
        return json({ message: 'not here' }, 404);
      });
      await page.clock.install({ time: at });
      await page.goto(base + '/meme/#lan');
      const run = async s => { for (let i = 0; i < s; i += 5) { await page.clock.runFor(5000); await page.waitForTimeout(15); } };
      await run(10);
      await page.locator('.lan-msg').first().waitFor({ timeout: 15000 });
      const bar = page.locator('.lan-pin:not(.lan-night)');
      await bar.locator('b', { hasText: 'Pizza or tacos?' }).first().waitFor({ timeout: 5000 });
      assert.match(await bar.textContent(), /3 votes/);
      const start = { ...calls }; await run(MIN * 60);
      const used = fn => (calls[fn] || 0) - (start[fn] || 0), sum = { feed: used('gry_lobby_feed'), chat: used('gry_lobby_chat'), pinned: used('gry_chat_poll_pinned') };
      console.log((feed ? 'with' : 'without') + ' gry_lobby_feed, LAN Party open for ' + MIN + ' minutes, doorbell ' + (sock ? 'on' : 'OFF') + ':', JSON.stringify(sum));
      assert.ok(sock, 'the doorbell is connected');
      if (measure) { await page.close(); continue; }
      if (feed) { assert.equal(calls.gry_chat_poll_pinned || 0, 0); assert.ok(sum.feed >= MIN - 1 && sum.feed <= MIN + 1, 'once a minute'); }
      else { assert.equal(calls.gry_lobby_feed, 1, 'a missing function is asked for once'); assert.ok(sum.pinned >= MIN * 3 - 2, 'the pinned poll as before'); }
      // a new message rings the bell: the message and the new vote count arrive
      voters = 4; chat.push({ id: 3, user_id: uid, nick: 'Odd', verified: false, body: 'wagmi', at: at.toISOString() });
      const ring = { type: 'broadcast', event: 'new', payload: { id: 3 } };
      sock.send(JSON.stringify([null, null, topic, 'broadcast', ring])); await run(25);
      assert.equal(await page.locator('.lan-msg').count(), 2); assert.match(await bar.textContent(), /4 votes/);
      // a button in the pinned bar still folds it out, and an unpinned poll goes away
      await bar.locator('.lan-pin-h').dispatchEvent('click'); assert.equal(await bar.locator('.lan-poll').count(), 1);
      await run(65); assert.equal(await bar.locator('.lan-poll').count(), 1, 'stays open after a refresh');
      pin = false; await run(65); assert.equal(await bar.isHidden(), true);
      assert.deepEqual(errors, []); await page.close();
    }
    if (!measure) console.log('PASS: LAN Party takes the pinned poll with the chat, and falls back when the function is missing.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
