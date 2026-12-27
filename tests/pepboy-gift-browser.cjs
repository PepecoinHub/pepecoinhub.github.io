// PEP Boy 98 · PEPmas present in the real PepeGochi room (owner, 2026-12-20). Local Chromium, isolated fixture backend.
// Hidden without the test link; with it: tree and present for the owner, opened once per frog life (server + browser),
// The tree stands only in the Pepmas season (owner, 2026-12-27); an opened console stays visible under the mouse.
// "opened" message to PondOS (the desktop icon), PLAY NOW opens the PEP Boy window, and a missing present never breaks the room.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const fixtureBackend = `import { LocalPepegochi } from './pepegochi-model.mjs';
const sim=new LocalPepegochi({start:Date.now()});
sim.rpc('gry_pepegochi_adopt',{p_name:'Test Fren'});
const q=new URLSearchParams(location.search);
const life=()=>sim.world.lives[0].life_id;
const gifts=()=>JSON.parse(localStorage.getItem('fixture-server-gifts')||'[]');
window.fixtureCalls=[];
export function userHasDiscord(u){return !!u&&!u.is_anonymous&&!q.has('nodiscord');}
export async function getBackend(){const user={id:'u1',is_anonymous:q.has('guest')};return {sess:{user},session:()=>({user}),rpc:async(name,args)=>{
  window.fixtureCalls.push([name,args]);
  if(name==='gry_pepegochi_room_state')return {initialized:true,inventory:[]};
  if(name==='gry_pepboy_gift_state')return {any:gifts().length>0,opened:gifts().includes(args.p_life_id)};
  if(name==='gry_pepboy_gift_open'){if(args.p_life_id!==life())throw new Error('not yours');localStorage.setItem('fixture-server-gifts',JSON.stringify([...new Set([...gifts(),args.p_life_id])]));return {opened:true};}
  const r=sim.rpc(name,args||{}); if(!r.ok)throw new Error(r.error);return r.value;
}};}`;
const desktop = fs.readFileSync(path.join(root, 'meme/meme.js'), 'utf8');
const start = desktop.indexOf('  function pepegochiApp() {'), end = desktop.indexOf('  // Read-only PepeGochi companion', start);
assert.ok(start >= 0 && end > start);
const shell = `<!doctype html><meta charset="utf-8"><style>body{margin:0}iframe{width:100%;height:900px;border:0}</style><script>
let GOCHI=true,BASE='/',tvOpens=0,stations=0,unlocks=0,app;function pondTV(){tvOpens++}function pepstationApp(){stations++}function pepboyRefresh(){unlocks++}
function openApp(id,title,icon,build){if(app)return app;const host=document.createElement('div'),body=document.createElement('div');host.append(body);document.body.append(host);app={host,body};build(app);return app;}
${desktop.slice(start, end)}
window.addEventListener('DOMContentLoaded',()=>{pepegochiApp();window.counts=()=>({stations,unlocks});});</script>`;
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
let hide = false;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/') { res.setHeader('Content-Type', 'text/html'); return res.end(shell); }
  if (u.pathname === '/games/js/backend.js') { res.setHeader('Content-Type', 'text/javascript'); return res.end(fixtureBackend); }
  if (hide && u.pathname.startsWith('/pepboy/')) { res.statusCode = 404; return res.end(); }
  const file = path.resolve(root, '.' + u.pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream'); res.end(fs.readFileSync(file));
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: process.env.HAZE_CHROMIUM || undefined, args: ['--no-sandbox'] });
    const page = await browser.newPage({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' });
    const errors = [], external = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => { if (r.request().url().startsWith(base + '/')) return r.continue(); external.push(r.request().url()); return r.abort(); });
    const frame = page.frameLocator('iframe'), present = frame.locator('.ps-present');
    // the season of the room: the tab's preview (?season= in PondOS), so this test means the same in every month
    const go = async s => { await page.evaluate(v => { sessionStorage.setItem('pondos-season', v); }, s); await page.goto(base + '/'); await ready(); };
    const ready = () => frame.locator('[data-room-action="frog"]').waitFor();
    const roomFrame = () => page.frames().find(f => f.url().includes('pepegochi-live.html'));

    // 1. no test link: before GIFT_PUBLIC_AT no tree, no present, no question to the server; after it, tree and present for every owner
    const publicAt = (/GIFT_PUBLIC_AT = '([^']+)'/.exec(fs.readFileSync(path.join(root, 'pepboy/present/release.mjs'), 'utf8')) || [])[1];
    const giftPublic = !!publicAt && Date.now() >= Date.parse(publicAt);
    await page.goto(base + '/'); await go('pepmas');
    if (giftPublic) {
      await present.waitFor();
      assert.equal(await frame.locator('.ps-tree').count(), 1); assert.equal(await frame.locator('.ps-present.ps-open').count(), 0);
    } else {
      await page.waitForTimeout(400);
      assert.equal(await present.count(), 0); assert.equal(await frame.locator('.ps-tree').count(), 0);
      assert.deepEqual(await roomFrame().evaluate(() => window.fixtureCalls.filter(c => c[0].startsWith('gry_pepboy')).length), 0);
    }

    // 2. the test link turned on in this browser: tree and a closed present for the owner
    await page.evaluate(() => localStorage.setItem('pondos-pepboy-test', 'test'));
    await page.goto(base + '/'); await ready(); await present.waitFor();
    assert.equal(await frame.locator('.ps-tree').count(), 1); assert.equal(await frame.locator('.ps-present.ps-open').count(), 0);
    for (const width of [900, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const blocked = await frame.locator('.pgr').evaluate(room => [...room.querySelectorAll('[data-room-action]')].filter(h => {
        const b = h.getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return top && top.closest('.ps-present');
      }).map(h => h.dataset.roomAction));
      assert.deepEqual(blocked, [], 'the present covers no room button at ' + width + 'px');
      const [b, d] = await Promise.all([present.boundingBox(), frame.locator('.pgr-diary').boundingBox().catch(() => null)]);
      if (d) assert.ok(b.y + b.height <= d.y + 6 || b.x > d.x + d.width, 'the present stands above the DIARY button at ' + width + 'px');
    }
    await page.setViewportSize({ width: 900, height: 900 });

    // 3. unwrap: dialog, server write for this frog life, "opened" to PondOS, remembered in the browser
    await present.click(); await frame.locator('dialog.ps-unpack').waitFor();
    await page.waitForFunction(() => counts().unlocks === 1);
    const f = roomFrame();
    const life = await f.evaluate(() => window.fixtureCalls.find(c => c[0] === 'gry_pepboy_gift_open')?.[1]?.p_life_id);
    assert.ok(life, 'the present is saved for the frog life');
    assert.equal(await f.evaluate(() => localStorage.getItem('pondos-pepboy-gift')), 'u1');
    await frame.locator('.ps-replay').click();
    await frame.locator('.ps-play').click(); await page.waitForFunction(() => counts().stations === 1);
    assert.equal(await frame.locator('.ps-present.ps-open').count(), 1);
    await present.click(); await page.waitForFunction(() => counts().stations === 2);
    assert.equal(await frame.locator('dialog.ps-unpack').count(), 0, 'an opened present starts the game at once');
    assert.equal(await f.evaluate(() => window.fixtureCalls.filter(c => c[0] === 'gry_pepboy_gift_open').length), 1);

    // 3b. the mouse over the opened console changes no picture away (it vanished on 27 Dec 2026), in every season; the tree only at Pepmas
    for (const s of ['pepmas', 'nye', 'none']) {
      await go(s); await frame.locator('.ps-present.ps-open').waitFor(); await present.hover();
      const seen = await present.evaluate(b => { const c = b.querySelector('.ps-boy canvas'), box = c.getBoundingClientRect(); return { shown: getComputedStyle(b.querySelector('.ps-boy')).display, w: box.width, h: box.height, ink: c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((v, i) => i % 4 === 3 && v).length }; });
      assert.equal(seen.shown, 'block', s); assert.ok(seen.w > 40 && seen.h > 50 && seen.ink > 1500, s + JSON.stringify(seen));
      assert.equal(await frame.locator('.ps-tree').count(), s === 'pepmas' ? 1 : 0, s);
      assert.equal(await frame.locator('.pgr-nye-decor, .pgr-nye-sky, .pgr-nye-rockets, .pgr-nye-hat').count(), s === 'nye' ? 4 : 0, s);
    }
    await go('nye');
    const inWay = await frame.locator('.pgr').evaluate(room => [...room.querySelectorAll('[data-room-action], .pgr-diary, .pgr-notes')].filter(h => { const b = h.getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return top && top.closest('.pgr-nye'); }).length);
    assert.equal(inWay, 0, 'the decorations are never in the way of a click');
    await page.screenshot({ path: '/tmp/pepegochi-nye.png' });
    await go('pepmas');

    // 4. another device of the same account: nothing in this browser, the server says it is open
    await roomFrame().evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('pond98.pepmas26') || k === 'pondos-pepboy-gift') localStorage.removeItem(k); });
    await page.goto(base + '/'); await ready(); await frame.locator('.ps-present.ps-open').waitFor();

    // 5. guest and a sign-in without Discord: no present, even in test mode
    for (const q of ['guest=1', 'nodiscord=1']) {
      await page.goto(base + '/games/pepegochi-live.html?embed=1&' + q); await page.waitForTimeout(1500);
      assert.equal(await page.locator('.ps-present').count(), 0, q);
    }

    // 6. the present files are missing (failed deploy, rollback): the room works as before, without a present
    hide = true; errors.length = 0;
    await page.goto(base + "/"); await ready(); await page.waitForTimeout(800);
    assert.equal(await present.count(), 0);
    hide = false;

    assert.deepEqual(errors, []); assert.deepEqual(external, []);
    console.log('PASS: present hidden without the test link; owner-only tree and present at 320/390/900px, saved once per frog life, opened on another device, PondOS icon message, PLAY NOW, guest/no Discord, missing files. No external calls.');
  } finally { await browser?.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
