// New Year's night of the PepeGochi (owner, 27 Dec 2026), the whole night on a fake clock: the real room page and the real
// taskbar frog, local fixture services only. 23:59 at home, 00:00 gone from both, 06:00 back and tired in a mess, 2 January normal.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.join(__dirname, '../docs');
const fixtureBackend = `import { LocalPepegochi } from './pepegochi-model.mjs';
const sim=new LocalPepegochi({start:Date.now()});
sim.rpc('gry_pepegochi_adopt',{p_name:'Test Fren'});
sim.world.lives[0].care_days=40;
// a 30-day-old frog, so every room item is unlocked (pepegochi-room.mjs UNLOCK_DAY); the need clocks keep their own times
{const l=sim.world.lives[0];for(const k of ['hunger_due_at','hygiene_due_at','mood_due_at','energy_due_at'])l[k]??=l.adopted_at;l.adopted_at-=30*86400e6;}
const q=new URLSearchParams(location.search);
const ids=q.has('empty')?[]:['p_poster','crt_tv','lava_lamp','potted_plant','rubber_duck','mug','moon_rock','paper_crown'];
window.fixtureCalls=[];
// ?notes=1: a signed-in owner whose frog left two notes on the table (pepegochi-notes.mjs)
if(q.has('notes'))localStorage.setItem('pepegochi:notes:v1:u1:'+sim.world.lives[0].life_id,JSON.stringify({notes:[
  {kind:'trust',text:'I trust you now, fren.',day:50,at:1},{kind:'clue',secret:'nerd_alert',title:'Nerds Only',text:'A gentle clue.',day:50,at:2}]}));
export function userHasDiscord(u){return !!u&&!u.is_anonymous;}
export async function getBackend(){return {sess:{user:{id:'u1',is_anonymous:q.has('guest')}},session:()=>({user:{id:'u1',is_anonymous:q.has('guest')}}),rpc:async(name,args)=>{
  window.fixtureCalls.push([name,args]);
  if(name==='gry_pepegochi_room_state')return {initialized:true,inventory:ids.map(item_id=>({item_id}))};
  const r=sim.rpc(name,args||{}); if(!r.ok)throw new Error(r.error);return r.value;
}};}`;
const bar = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/meme/meme.css">
<body class="pondos"><input id="work" aria-label="Work"><header style="position:fixed;bottom:0;width:100%"><div class="bar"><button class="start">Start</button></div></header>
<script type="module">
import { mountTaskbarFrog } from '/meme/pepegochi-taskbar.mjs';
window.t = { get time() { return Date.now(); }, owner: 'owner-a', opened: 0, apps: [], passportOpened: 0, calls: [], passport: {signed_in:true,secrets:[]}, pet: { life_id:'frog-a', name:'Pickle', stage:'adult', status:'healthy', care_days:12, needs:{hunger:90,hygiene:90,mood:90,energy:90} } };
t.refresh = () => window.dispatchEvent(new Event('pondos:auth-changed'));
// today's "not yet" roll is already used: the secret talk has its own tests (pepegochi-notes); these scenarios cover the rest
for (const o of ['owner-a','owner-b','owner-c']) { const k='pepegochi:notes:v1:'+o+':frog-a'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ teaseDay: Math.floor(Date.now()/86400000) })); }
t.dispose = mountTaskbarFrog({bar:document.querySelector('.bar'),base:'/',open:()=>t.opened++,openPassport:()=>t.passportOpened++,commands:Object.fromEntries(['games','news','passport','tv'].map(name=>[name,()=>t.apps.push(name)])),session:()=>({discord:true,userId:t.owner}),now:()=>t.time,random:()=>0,getQuote:()=>({time:new Date(t.time).toISOString(),change_24h:6}),rpc:async (name,args)=>{t.calls.push(name);if(name==='gry_passport_state'){if(t.deferPassport)return new Promise(r=>t.passportResolve=r);return structuredClone(t.passport)}if(name==='gry_quiz_answer')return new Promise(r=>t.answer=r);if(name==='gry_pepegochi_action'){const need={feed:'hunger',clean:'hygiene',play:'mood',rest:'energy'}[args.p_action];t.pet.needs[need]=Math.min(100,t.pet.needs[need]+35);return {pet:structuredClone(t.pet),action_result:'accepted'};}return name==='gry_pepegochi_state'?{pet:structuredClone(t.pet)}:{day:new Date().toISOString().slice(0,10),question:'Pond question?',answers:['Yes','No'],answered:false};}});
</script>`;
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/bar') { res.setHeader('Content-Type', 'text/html'); return res.end(bar); }
  if (u.pathname === '/games/js/backend.js') { res.setHeader('Content-Type', 'text/javascript'); return res.end(fixtureBackend); }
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
    const open = async (url, time) => {
      const ctx = await browser.newContext({ viewport: { width: 900, height: 900 }, timezoneId: 'Europe/Warsaw', reducedMotion: 'reduce' }), page = await ctx.newPage();
      page.errors = []; page.on('pageerror', e => page.errors.push(e.message));
      await page.route('**/*', r => r.request().url().startsWith(base + '/') ? r.continue() : r.abort());
      await page.clock.install({ time: new Date(time) }); await page.goto(base + url);
      return page;
    };
    const to = async (page, time) => { await page.clock.fastForward(Math.max(0, Date.parse(time) - await page.evaluate(() => Date.now()))); await page.clock.runFor(1500); };

    // 1. the room, left open the whole night
    const room = await open('/games/pepegochi-live.html?embed=1', '2026-12-31T23:58:00+01:00');
    await room.locator('[data-room-action="frog"]').waitFor();
    const seen = () => room.evaluate(() => ({ frog: document.querySelectorAll('.pgr-pet').length, sprite: document.querySelector('.pgr-pet')?.dataset.sprite || '', hat: document.querySelectorAll('.pgr-nye-hat').length,
      mess: document.querySelectorAll('.pgr-nye-mess').length, sky: document.querySelectorAll('.pgr-nye-sky').length, decor: document.querySelectorAll('.pgr-nye').length, say: document.querySelector('.pgr-nye-say')?.textContent || '',
      care: document.querySelectorAll('[data-act]').length, calls: window.fixtureCalls.length }));
    let s = await seen();
    assert.deepEqual([s.frog, s.hat, s.mess, s.sky], [1, 1, 0, 1], 'New Year\'s Eve: at home, in a party hat');
    await to(room, '2027-01-01T00:02:00+01:00'); s = await seen();
    assert.deepEqual([s.frog, s.hat, s.mess, s.sky], [0, 0, 0, 1], 'midnight: nowhere to be found');
    assert.equal(s.care, 4, 'care stays open while it is out: nobody loses a good care day');
    assert.match(await room.locator('#pgb-body').textContent(), /is out\..*counts as always/s);
    assert.match(await room.locator('.pgr-response').textContent(), /Nobody home/);
    await room.locator('[data-room-action="bed"]').focus(); await room.keyboard.press('Enter'); assert.match(await room.locator('.pgr-response').textContent(), /do not wait up/);
    await to(room, '2027-01-01T05:58:30+01:00'); assert.equal((await seen()).frog, 0, 'still out just before six');
    await to(room, '2027-01-01T06:02:00+01:00'); s = await seen();
    assert.deepEqual([s.frog, s.sprite, s.hat, s.mess, s.sky, s.say], [1, 'adult_tired', 0, 1, 0, 'Shhhhh…'], 'six in the morning');
    const said = [];
    for (let i = 0; i < 2; i++) { await room.locator('[data-room-action="frog"]').click(); said.push(await room.locator('.pgr-joke-bubble').textContent()); await room.clock.runFor(4000); }
    assert.match(said[0], /Shhhhh/); assert.equal(said[1], "I'll clean up tomorrow.");
    for (const width of [900, 390, 320]) {
      await room.setViewportSize({ width, height: 900 });
      const under = await room.evaluate(() => [...document.querySelectorAll('[data-room-action], .pgr-diary, .pgr-notes')].filter(h => { const b = h.getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return top?.closest('.pgr-nye'); }).length);
      assert.equal(under, 0, 'the mess is never in the way of a click at ' + width + 'px');
      const [d, m] = await room.evaluate(() => ['.pgr-diary', '.pgr-nye-mess'].map(q => +getComputedStyle(document.querySelector(q) || document.body).zIndex || 60)); assert.ok(m < d, 'the mess lies under the DIARY button');
    }
    await room.setViewportSize({ width: 900, height: 900 });
    if (process.env.PEPEGOCHI_QA_SCREENSHOTS) await room.locator('.pgr-frame').screenshot({ path: path.join(process.env.PEPEGOCHI_QA_SCREENSHOTS, 'party-after.png') });
    await to(room, '2027-01-02T00:02:00+01:00'); s = await seen();
    assert.deepEqual([s.frog, s.mess, s.decor, s.say], [1, 0, 0, ''], '2 January: clean, no decorations'); assert.notEqual(s.sprite, 'adult_tired');
    assert.deepEqual(room.errors, []);

    // 2. the frog on the taskbar, the same night, without asking the server again
    const page = await open('/bar', '2026-12-31T23:58:00+01:00'), frog = page.locator('.pg-companion-button');
    await page.waitForFunction(() => document.querySelector('.pg-companion-button')?.title.startsWith('Pickle'));
    const look = () => frog.evaluate(b => ({ title: b.title, src: b.querySelector('img').src.split('/').pop().split('?')[0], seen: b.querySelector('img').style.opacity !== '0', calls: window.t.calls.filter(c => c === 'gry_pepegochi_state').length }));
    const calls = (await look()).calls;
    await to(page, '2027-01-01T00:00:30+01:00'); let l = await look();
    assert.equal(l.seen, false); assert.match(l.title, /Nobody here/); assert.equal(l.calls, calls);
    await frog.click(); assert.equal(await page.evaluate(() => t.opened), 1, 'a click on the empty place opens the room'); assert.equal(await page.locator('.pg-conversation').count(), 0);
    await to(page, '2027-01-01T06:00:30+01:00'); l = await look();
    assert.deepEqual([l.seen, l.src, l.calls], [true, 'tb_adult_sleepy.png', calls]); assert.match(l.title, /came home at six/);
    await frog.focus(); await page.keyboard.press('Enter'); await page.locator('.pg-conversation').waitFor(); assert.match(await page.locator('.pg-conversation').textContent(), /Shhhhh/);
    await page.keyboard.press('Escape');
    await to(page, '2027-01-02T00:00:30+01:00'); l = await look();
    assert.deepEqual([l.seen, l.src], [true, 'tb_adult_sit.png']); assert.deepEqual(page.errors, []);
    console.log('PASS: New Year night: gone at midnight from the room and the taskbar, back at six, tired in a mess, clean on 2 January; care open all night, no extra server questions, 320/390/900px.');
  } finally { await browser?.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
