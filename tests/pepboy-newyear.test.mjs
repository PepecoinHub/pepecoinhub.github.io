// PEP Boy 98 · New Year (owner, 2026-12-22): everything comes out by itself on 27 December, the three games can be won
// by a careful player and lost by an idle one, and a recorded run replays to the same score.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const html = readFileSync(new URL('../docs/pepboy/index.html', import.meta.url), 'utf8');
const shelf = readFileSync(new URL('../docs/games/pepboy-shelf.js', import.meta.url), 'utf8');
const js = html.split('<script>')[1].split('</script>')[0];
const none = () => {};
const pen = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'createLinearGradient' ? () => ({ addColorStop: none }) : none, set: (t, k, v) => (t[k] = v, true) });
function boot({ now, search = '', session = '' }) {
  const store = new Map(), nodes = {}, classes = new Set();
  const make = () => ({ classList: { add: none, remove: none, toggle: none, contains: () => false }, dataset: {}, style: { setProperty: none }, children: [],
    getContext: () => pen, append(...x) { this.children.push(...x); this.firstChild ??= x[0]; }, replaceChildren: none, setAttribute: none, removeAttribute: none, addEventListener: none,
    querySelector: () => make(), querySelectorAll: () => [], focus: none, blur: none, remove: none, showModal: none, close: none });
  const root = make(); root.classList.add = c => classes.add(c);
  class Clock extends Date { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }
  const timers = []; let reloads = 0;
  const env = { console, Date: Clock, URL, URLSearchParams, navigator: {}, matchMedia: () => ({ matches: false }), addEventListener: none, requestAnimationFrame: none, setTimeout: none, clearTimeout: none,
    setInterval: f => timers.push(f), location: { search, reload: () => reloads++ },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, sessionStorage: { getItem: () => session || null },
    document: { documentElement: root, body: make(), addEventListener: none, querySelectorAll: () => [], querySelector: s => s === 'dialog[open]' ? null : make(), getElementById: id => id === 'roomDemo' || id === 'pgb-scene' ? null : nodes[id] ??= make(), createElement: make } };
  env.window = { addEventListener: none }; env.window.parent = env.window;
  vm.createContext(env); vm.runInContext(js, env);
  return { run: s => vm.runInContext(s, env), classes, root, timers, reloads: () => reloads, store };
}
const at = (...a) => { const t = new Date(...a).getTime(); return () => t; };
const ny = () => boot({ now: at(2026, 11, 28, 12) });

test('the page may run its own script (CSP hash) ', () => {
  assert.ok(html.includes('sha256-' + createHash('sha256').update(js).digest('base64')));
});

test('until 26 December nothing gives the surprise away; on the 27th it opens by itself and stays', () => {
  let g = boot({ now: at(2026, 11, 26, 23, 59) });
  assert.equal(g.run('season'), 'pepmas'); assert.equal(g.run('n'), 1); assert.equal(g.classes.has('packs'), false);
  assert.equal(g.run('inCatalog(10000)'), false); assert.equal(g.run("parseDuel('PEP-10000-500')"), null); assert.equal(g.root.dataset.ratio, undefined);
  g = boot({ now: at(2026, 11, 27) });
  assert.equal(g.run('season'), 'nye'); assert.equal(g.run('n'), 10000); assert.equal(g.classes.has('packs'), true); assert.equal(g.root.dataset.ratio, '0.685');
  g = boot({ now: at(2027, 0, 1, 23, 59) }); assert.equal(g.run('season'), 'nye');
  g = boot({ now: at(2027, 0, 2) }); assert.equal(g.run('season'), ''); assert.equal(g.run('n'), 1); assert.equal(g.run('inCatalog(10002)'), true);
  g = boot({ now: at(2026, 11, 22), session: 'nye' }); assert.equal(g.run('season'), 'nye'); assert.equal(g.run('n'), 10000);
  g = boot({ now: at(2026, 11, 28), search: '?season=pepmas' }); assert.equal(g.run('inCatalog(10000)'), false);
});

test('a console left open over midnight reloads from the menu, never in the middle of a game', () => {
  let t = new Date(2026, 11, 26, 23, 59).getTime(); const g = boot({ now: () => t });
  g.timers.forEach(f => f()); assert.equal(g.reloads(), 0);
  t += 120000; g.run('load(1);start()'); g.timers.forEach(f => f()); assert.equal(g.reloads(), 0);
  g.run('menu()'); g.timers.forEach(f => f()); assert.equal(g.reloads(), 1);
});

test('the shelf in the PepeGochi room waits for the same day', () => {
  const see = (now, session = '') => {
    let shown = 0;
    const art = { querySelector: () => null, append: () => shown++ };
    const node = () => ({ style: {}, dataset: {}, append: none, setAttribute: none, getContext: () => pen });
    class Clock extends Date { static now() { return now; } }
    vm.runInNewContext(shelf, { Date: Clock, Math, localStorage: { getItem: () => null }, sessionStorage: { getItem: () => session || null }, addEventListener: none, setTimeout: none,
      MutationObserver: class { observe() {} }, document: { addEventListener: none, querySelectorAll: () => [], createElement: node, getElementById: () => ({ querySelector: () => art }) } });
    return shown;
  };
  const day = new Date(2026, 11, 27).getTime();
  assert.equal(see(day - 1), 0); assert.equal(see(day), 1); assert.equal(see(day - 1, 'nye'), 1); assert.equal(see(day, 'pepmas'), 0);
});

// The players: they see the game `lag` seconds late, like people do.
const players = `
function player(id,lag,skill){
 const q=traceGame(id),past=[];let k={},a=false,b=false,once=0;
 for(let i=0;i<40000&&!q.result;i++){
  past.push(id===10000?{balls:q.balls.map(z=>({x:z.x,y:z.y,vx:z.vx,vy:z.vy})),drops:[],ready:q.ready}:id===10001?{r:q.rockets.map(z=>({...z})),s:q.selected}:{dist:q.dist,x:q.x,items:q.items,t:q.t,stage:q.stage});
  const o=past[Math.max(0,past.length-1-Math.round(lag*120))];k={};a=false;b=false;
  if(id===10000){
   a=q.ready&&i%60===0||q.bricks.length<5&&!q.ready&&q.bricks.some(b=>Math.abs(b.x+15-q.pad)<11)&&i%40===0;
   const z=o.balls.filter(z=>z.vy>0).sort((x,y)=>y.y-x.y)[0];
   if(z){let x=z.x+z.vx*Math.min(.9,(204-z.y)/z.vy);while(x<14||x>306)x=x<14?28-x:612-x;const d=x+Math.sin(i/300)*14*(1-skill)*2-q.pad;k.left=d<-5;k.right=d>5}
  }
  if(id===10001){
   // people aim ahead: they know the speed, and miss by a few hundredths of a second (more when less skilled)
   const z=q.rockets.slice().sort((a,b)=>Math.abs(a.y-q.line0)-Math.abs(b.y-q.line0))[0];
   if(z&&!z.dud&&once!==z.id){z.err??=(Math.sin(z.id*12.9898)*43758.5453%1)*(.03+(1-skill)*.16);const v=z.v*(z.slow&&z.y<=135?1.45:1);if((z.y-q.line0)/v<=z.err){a=true;once=z.id}}
  }
  if(id===10002){
   const y=j=>j.d-q.dist,rows=q.items.filter(j=>!j.hit&&['tall','low','roll'].includes(j.type)&&y(j)>-14&&y(j)<125);
   const first=Math.min(...rows.map(y),999),row=rows.filter(j=>y(j)<first+8),free=x=>row.every(j=>Math.abs(j.x-x)>25);
   let goal=q.x;const want=q.items.find(j=>!j.hit&&['item','water','coffee'].includes(j.type)&&y(j)>0&&y(j)<110);
   if(row.length&&row[0].type!=='roll'){let best=1e9;for(let x=40;x<281;x+=4)if(free(x)&&Math.abs(x-q.x)<best){best=Math.abs(x-q.x);goal=x}}
   if(want&&free(want.x))goal=want.x;
   if(row.some(j=>j.type!=='tall'&&y(j)<26&&Math.abs(j.x-q.x)<34))a=true;
   if(Math.abs(goal-q.x)>5)k[goal<q.x?'left':'right']=true;k.b=first<45&&skill>.8&&q.brace>.5;if(!q.awake)a=true;
  }
  q.step(1/120,k,a,b)
 }
 return q
}`;
test('a careful player wins every game, an idle one never scores, and the replay gives the same result', () => {
  const g = ny(); g.run(players);
  for (const id of [10000, 10001, 10002]) {
    const r = g.run(`(()=>{const q=player(${id},.12,1),e=replayScore(${id},q.tape);return {score:q.score,result:q.result,stage:q.stage,t:+q.t.toFixed(1),life:q.life,hits:q.hits,again:e.score,same:e.result===q.result}})()`);
    console.log(id, JSON.stringify(r));
    assert.equal(r.result, 'won', id + ' ' + JSON.stringify(r)); assert.equal(r.again, r.score); assert.equal(r.same, true);
    const idle = g.run(`(()=>{const q=play(${id});for(let i=0;i<20000&&!q.result;i++)q.step(1/120,{});return [q.result,q.score]+''})()`);
    assert.equal(idle, 'lost,0');
  }
});

test('Morning After: the phone, the keys and the wallet are really on the way', () => {
  const g = ny(); g.run(players);
  assert.equal(g.run("player(10002,.05,1).stuff"), 7);
});

test('texts use only letters the console can draw', () => {
  const g = ny();
  const bad = g.run("extraIds.flatMap(id=>[cart(id).name,cart(id).label,...cart(id).addon.help]).join('').split('').filter(ch=>ch!==' '&&!glyphs[ch]).join('')");
  assert.equal(bad, '');
});

test('Morning After cannot be won by jumping all the time or by walking straight', () => {
  const g = ny();
  for (const keys of ['{}', '{left:true}', '{right:true}']) {
    const r = g.run(`(()=>{const q=play(10002);for(let i=0;i<20000&&!q.result;i++)q.step(1/120,${keys},i%30===0);return [q.result,q.stage]+''})()`);
    console.log(keys, r); assert.match(r, /^lost/);
  }
});

test('Firework Fren: every rocket is faster than the one before it, without a top speed, and the run always ends', () => {
  const g = ny(); g.run(players);
  const v = g.run(`(()=>{const q=play(10001),v=new Map();for(let i=0;i<60000&&v.size<150;i++){q.life=3;q.step(1/120,{});for(const z of q.rockets)v.set(z.id,z.v)}return [...v.values()]})()`);
  assert.ok(v.length >= 150); for (let i = 1; i < v.length; i++) assert.ok(v[i] > v[i - 1], 'rocket ' + i);
  const r = [1, .8, .5, .2].map(skill => g.run(`(()=>{const q=player(10001,0,${skill});return [q.stage,q.hits,q.result,q.t]})()`));
  console.log('skill 1, .8, .5, .2:', JSON.stringify(r));
  r.forEach(x => assert.ok(x[2]));   // nobody plays for ever
  assert.ok(r[0][1] > r[3][1] * 2);
});

test('Firework Fren: with a red one and a proper rocket on the line together, A takes the proper one; the red one counts only alone', () => {
  const g = ny();
  const go = list => g.run(`(()=>{const q=play(10001);q.step(1/120,{});q.next=9;q.rockets=${list}.map((z,i)=>({x:47+i*75,v:120,kind:i,id:i+1,...z}));q.step(1/120,{},true);return [q.life,q.hits,q.rockets.map(z=>!!z.dud)+'']+''})()`);
  assert.equal(go('[{y:81,dud:true},{y:88,dud:false}]'), '3,1,true');    // red exactly on the line, the proper one a bit off
  assert.equal(go('[{y:88,dud:false},{y:81,dud:true}]'), '3,1,true');
  assert.equal(go('[{y:81,dud:true},{y:190,dud:false}]'), '2,0,false');  // only the red one is there
});

test('every frame of a whole run can be drawn, also between walls and waves and on the result screen', () => {
  // 22 Dec 2026: the console stopped after the first wall, because the games were tested without drawing them
  const g = ny(); g.run(players.replace('q.step(1/120,k,a,b)', 'q.step(1/120,k,a,b);if(i%6===0){globalThis.setQ(q);gameplay()}'));
  g.run('globalThis.setQ=x=>{q=x}');
  for (const id of [10000, 10001, 10002]) {
    const stage = g.run(`load(${id});start();q=player(${id},.05,1);wrapRun();gameplay();q.stage`);
    assert.ok(stage >= 2, id + ' reached stage ' + stage);
  }
});

test('Brick Party: the paddle moves in the first step and stops in the step after the button is let go', () => {
  const r = ny().run(`(()=>{const q=play(10000),x=[q.pad];q.step(1/120,{right:true});x.push(q.pad);for(let i=0;i<30;i++)q.step(1/120,{right:true});const a=q.pad;q.step(1/120,{});return {first:x[1]-x[0],after:q.pad-a,quarter:a-160}})()`);
  assert.ok(r.first > 1); assert.equal(r.after, 0); assert.ok(r.quarter > 70);
});

test('the look follows the cartridge from 27 Dec to 1 Jan, then the PEPmas overlay comes off by itself', () => {
  const look = g => g.run('[pepmas, nye].join()');
  let g = boot({ now: at(2026, 11, 28) });
  g.run('dressCart(true)'); assert.equal(look(g), 'false,true', 'New Year cartridge: fireworks');
  g.run('dressCart(false)'); assert.equal(look(g), 'true,false', 'PEPmas cartridge: snow and Santa hats');
  g = boot({ now: at(2026, 11, 25) }); g.run('dressCart(false)'); assert.equal(look(g), 'true,false');
  g = boot({ now: at(2027, 0, 2) });
  for (const special of [true, false]) { g.run('dressCart(' + special + ')'); assert.equal(look(g), 'false,false', 'after New Year both are plain'); }
});

test("Frog Year's Eve look of the Pepmas pieces: only from boot.js / scene.js, and every override stays inside the season", () => {
  const css = readFileSync(new URL('../docs/meme/nye.css', import.meta.url), 'utf8');
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => l.includes('{') && !l.startsWith('@'));
  assert.ok(rules.length > 60);
  for (const l of rules) for (const s of l.split('{')[0].split(/,(?![^(]*\))/)) assert.match(s.trim(), /^\.season-nye/, l.slice(0, 120));
  assert.match(readFileSync(new URL('../docs/meme/boot.js', import.meta.url), 'utf8'), /season === 'nye'\) \{[\s\S]*nye\.css/);
});
