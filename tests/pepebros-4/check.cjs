// Run from the repository root with Node 22+. No network, writes or dependencies.
const fs=require('node:fs'),vm=require('node:vm');
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const html=fs.readFileSync('docs/pepboy/index.html','utf8');
const room=fs.readFileSync('docs/games/pepboy-shelf.js','utf8');
const js=html.split('<script>')[1].split('</script>')[0];
assert.equal(html.match(/script-src 'sha256-([^']+)'/)[1],createHash('sha256').update(js).digest('base64'));
assert(html.includes("connect-src 'none'"));
assert(html.includes('id="brosPack"'));
for(const data of [room,js]){
 assert(data.includes('const ids=[1,10000,10001,10002,10003]'));
 assert(data.includes("+' OF 5 COLLECTED'"));
 assert(data.includes("const key=id=>'pond98.collection.v1.'+id"));
}
const none=()=>{},store=new Map(),posts=[];
const paths=require('./runs.cjs');
function boot(season){
 const nodes={},handlers={},pen=new Proxy({canvas:{id:'tv'},createLinearGradient:()=>({addColorStop:none})},{get:(t,k)=>t[k]??none});
 function make(id){
  const flags=new Set();
  return {id,dataset:{},style:{setProperty:none},children:[],classList:{add:k=>flags.add(k),remove:k=>flags.delete(k),contains:k=>flags.has(k),toggle:(k,on)=>on?flags.add(k):flags.delete(k)},
   setPointerCapture:none,getBoundingClientRect:()=>id==='tv'?{left:0,top:0,width:320,height:240}:{left:id==='A'?100:0,top:0,width:60,height:60},
   getContext:()=>pen,append(...x){this.children.push(...x);this.firstChild??=x[0]},replaceChildren(...a){this.children=a},
   setAttribute(k,v){this[k]=v},removeAttribute:none,addEventListener:none,contains:()=>false,querySelector:()=>make(),querySelectorAll:()=>[],
   focus:none,blur:none,remove:none,showModal(){this.open=true},close(){this.open=false}}
 }
 for(const m of html.matchAll(/\bid="([^"]+)"/g))nodes[m[1]]=make(m[1]);
 const ab=[nodes.A,nodes.B];ab.forEach(b=>b.dataset.k=b.id.toLowerCase());
 const env={console,assert,paths,URL,URLSearchParams,performance,navigator:{},matchMedia:()=>({matches:false}),addEventListener:none,requestAnimationFrame:none,setTimeout:none,clearTimeout:none,setInterval:none,
   location:{search:'?season='+season,origin:'https://test.invalid'},store,posts,
   localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))},sessionStorage:{getItem:()=>null},
   document:{documentElement:make(),body:make(),createElement:()=>make(),addEventListener:(k,v)=>handlers[k]=v,querySelectorAll:s=>s==='[data-k]'?ab:[],querySelector:s=>s==='dialog[open]'?null:make(),getElementById:id=>nodes[id]||null},
   handlers,window:{addEventListener:none,parent:{Meme:{},postMessage:m=>posts.push(m)}}};
 vm.createContext(env);vm.runInContext(js,env,{filename:'PEP-Boy.js'});
 return s=>vm.runInContext(s,env,{filename:'integration.cjs'})
}
boot('pepmas')("assert.equal(n,1);assert(!inCatalog(10003));assert($('brosPack').disabled)");
boot('none')("assert.equal(n,1);assert(inCatalog(10003))");
const run=boot('nye');
run(`
function key(k){press(k);release(k)}
function tap(x,y){tv.onclick({clientX:x,clientY:y})}
function finish(i){
 assert.equal(n,10003+i);assert.equal(scene,'play');
 for(let [j,m] of paths[i].entries()){
  q.step(1/120,{right:!!(m&1),left:!!(m&2),a:!!(m&4),b:!!(m&8)},!!(m&16),!!(m&32));
  if(j%260===0)gameplay()
 }
 for(let a=0;a<140;a++)q.step(1/120,{});
 assert.equal(q.result,'won');assert.equal(q.downs,0);
 assert.equal(replayScore(n,q.tape).score,q.score);
 if(i<15){assert.equal(q.bros,3);assert.equal(q.awards,7)}
 wrapRun();gameplay();assert.equal(scene,'result');delay=0;
}
assert.equal(n,10000);assert.equal(extraIds.join(','),'10000,10001,10002');
assert.equal(navigateCart(10002,'right'),10000);assert.equal(navigateCart(10000,'left'),10002);
assert.equal(parseDuel('PEP-10003-30'),null);assert.equal(parseDuel('10018'),null);
assert.equal(parseDuel('PEP-10001-30').target,30);
for(let id=10003;id<=10022;id++)assert(!AllTime.has(id));
assert(AllTime.has(1)&&AllTime.has(10002));
$('brosPack').onclick();drawMenu();assert.equal(n,10003);loop(100);
tap(253,12);assert.equal(n,10022);key('right');assert.equal(n,10018);key('b');info();key('b');key('a');
let before=JSON.stringify([...store]);
for(let i=15;i<20;i++){finish(i);if(i<19)key('a');else menu()}
assert.equal(JSON.stringify([...store]),before);assert(!CartShelf.has(10003));
key('up');assert.equal(n,10003);key('down');assert.equal(scene,'map');loop(200);key('up');assert.equal(n,10013);key('down');key('a');
for(let i=0;i<15;i++){finish(i);assert(CartShelf.has(10003));key('a')}
assert.equal(scene,'menu');assert.equal(PB.totalStars(pbStars),45);
assert.equal(CartShelf.count(),2);assert.equal(store.get('pond98.collection.v1.10003'),'1');
assert(![...store.keys()].some(k=>k.includes('alltime')||k.includes('daily.')));
assert(!posts.some(p=>p.open==='pepboy-score'||p.open==='pepboy-post'));
assert(pbRaces.every(z=>z.path.length>0));
tap(117,10);assert.equal(scene,'map');tap(159,222);assert(!pbGhost);tap(159,222);key('a');assert(q.race);assert.equal(q.owned,45);
key('start');gameplay();tap(136,142);assert(!q.race);key('a');assert.equal(scene,'play');
let ev={button:0,pointerId:1,preventDefault:()=>{},clientX:30,clientY:30};
$('A').onpointerdown(ev);assert(keys.a);$('A').onpointermove(ev);assert(!keys.a&&keys.b);
releasePads();assert(!keys.b);$('A').onpointerdown(ev);assert(keys.a);$('A').onpointerup(ev);assert(!keys.a);
document.hidden=true;handlers.visibilitychange();assert.equal(scene,'paused');key('start');
let old=pbRaces[0];q.elapsed=old.seconds+2;q.awards=0;q.path=[0];pbProgress();assert.equal(pbRaces[0],old);assert.equal(pbStars[0],7);
menu();$('basePack').onclick();assert.equal(n,1);drawMenu();key('a');info();key('a');gameplay();menu();$('nyePack').onclick();assert.equal(n,10000);drawMenu();
`);
boot('none')("assert.equal(PB.totalStars(pbStars),45);assert(pbRaces.every(Boolean));assert(!pbGhost);assert(CartShelf.has(10003));$('brosPack').onclick();pbPlay();assert(!q.race);pbToggle();assert(q.race)");
console.log('PASS integrated console, CSP, seasonal gates, 15 stages, 5 practices, 45 stars, shelf, local-only scores, pause, touch simulation, ghost and reload');
