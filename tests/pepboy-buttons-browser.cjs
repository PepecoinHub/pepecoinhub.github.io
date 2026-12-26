// A, B and START have one place (owner, 26 Dec 2026): the same spot and size in every game, menu, pause and result of PEP Boy,
// so a thumb never has to look for them again. Pond Rush keeps its own driving pads. A tap on the ring of A counts, and the
// spots of A and B never meet each other, START or the pad. Local Chromium. SHOTS=<folder> keeps pictures.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.join(__dirname,'../docs');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json'};
const server=http.createServer((req,res)=>{
 let f=path.join(root,decodeURIComponent(new URL(req.url,'http://x').pathname));if(f.endsWith('/'))f+='index.html';
 if(!f.startsWith(root)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.HAZE_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  for(const [width,height,dark] of [[411,823,true],[390,780,false],[360,640,false],[844,390,true],[1366,768,true],[1920,1080,false]]){
   const phone=width<1000,tag=width+'x'+height,errors=[];
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:phone,isMobile:phone,timezoneId:'Europe/Warsaw',deviceScaleFactor:phone?2:1});
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(d=>localStorage.setItem('phw-theme',d?'dark':'light'),dark);
   await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await page.clock.install({time:new Date('2026-12-28T12:00:00Z')});
   await page.goto(base+'/meme/?pepboy=all');const icon=page.locator('[data-id="PEP Boy"]');await icon.waitFor({state:'attached'});
   await icon.evaluate(a=>{for(const t of ['click','dblclick'])a.dispatchEvent(new MouseEvent(t,{bubbles:true,cancelable:true}))});
   await page.addStyleTag({content:'.boot,.app-win:not(.pst-win),.balloon,.os-dlg{display:none!important}'});
   const con=page.frameLocator('iframe[src^="/pepboy/"]');await con.locator('#tv').waitFor();await page.waitForTimeout(700);
   const f=page.frames().find(f=>f.url().includes('/pepboy/'));
   const steps=[['menu','switchPack(1)'],...[1,2,3,4,5,6,10000,10001,10002].flatMap(n=>[['info '+n,`load(${n})`],['play '+n,'start()'],['paused '+n,"setMode('paused')"],['result '+n,"setMode('play');q.score=500;wrapRun()"],['back '+n,'menu()']]),
    ['New Year menu','switchPack(10000)'],['Bros menu','switchPack(10003)'],['Bros map','pbMap()'],['Bros help',"menu();setMode('info')"],['Bros play','pbPlay()'],['Bros paused',"setMode('paused')"],['Bros result',"setMode('play');q.elapsed=20;q.bros=3;q.awards=7;q.result='won';wrapRun()"],['Boss training','menu();pbMode(true)']];
   let first=null;
   for(const [name,code] of steps){
    await f.evaluate(code);
    const got=await f.evaluate(()=>{
     const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(x=>Math.round(x*2)/2)};
     const c=document.querySelector('.case').getBoundingClientRect(),row=document.getElementById('shortcuts');
     return {race:document.getElementById('control').classList.contains('race'),A:box('#A'),B:box('#B'),START:box('[data-k=start]'),screen:box('#tv'),case:[Math.round(c.width),Math.round(c.height)],room:innerHeight-c.bottom,cut:[...row.querySelectorAll('button')].some(b=>b.offsetWidth&&(b.scrollHeight>b.clientHeight+1||b.scrollWidth>b.clientWidth+1))}
    });
    if(process.env.SHOTS&&['menu','play 1','result 1','play 4','play 5','Bros menu','Bros play','Bros result'].includes(name)){await page.waitForTimeout(150);await page.screenshot({path:process.env.SHOTS+'/btn-'+tag+'-'+name.replace(/ /g,'')+'.png'})}
    assert(got.room>=0,'cut at the bottom: '+tag+' '+name);assert(!got.cut,'text cut above the buttons: '+tag+' '+name);
    if(got.race){assert.equal(name.includes('4'),true,'only Pond Rush has its own pads: '+name);continue}
    const {race,cut,room,...place}=got;first??=place;assert.deepEqual(place,first,'moved: '+tag+' '+name)
   }
   // the spots: A and B with their rings apart from each other, START and the arrows
   await f.evaluate('switchPack(1);switchPack(10003);pbPlay()');
   assert.deepEqual(await f.evaluate(()=>{
    const c=id=>{const r=document.getElementById(id).getBoundingClientRect(),m=parseFloat(getComputedStyle(document.getElementById(id),':before').top);return {x:r.left+r.width/2,y:r.top+r.height/2,r:r.width/2-m}};
    const A=c('A'),B=c('B'),at=(x,y)=>document.elementFromPoint(x,y)?.closest('button')?.dataset.k,start=document.querySelector('[data-k=start]').getBoundingClientRect(),right=document.querySelector('[data-k=right]').getBoundingClientRect();
    return [Math.hypot(A.x-B.x,A.y-B.y)>A.r+B.r,at(A.x-A.r+1.5,A.y),at(A.x,A.y+A.r-1.5),at(B.x,B.y-B.r+1.5),at((start.left+start.right)/2,(start.top+start.bottom)/2),at(right.right-2,(right.top+right.bottom)/2)]
   }),[true,'a','a','b','start','right'],tag);
   assert.deepEqual(errors,[]);await ctx.close();console.log('PASS the buttons stay put',tag,steps.length,'screens')
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
