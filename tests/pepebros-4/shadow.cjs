// Pepe Bros shadow race in PondOS: a finished stage becomes a link (Discord at once, a guest signs first) and a post in LAN Party;
// the link opens the race card, the shadow runs along with its name, first to the bell wins with at least as many bros, the
// answer goes back by name; a shadow that is gone and a silent server say so. Local Chromium, a stand-in server. SHOTS=<folder>.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.join(__dirname,'../../docs'),tape=require('./runs.cjs');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json'};
const server=http.createServer((req,res)=>{
 let f=path.join(root,decodeURIComponent(new URL(req.url,'http://x').pathname));if(f.endsWith('/'))f+='index.html';
 if(!f.startsWith(root)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f))
});
const until=async(f,expr)=>{for(let i=0;i<100;i++){if(await f.evaluate(expr))return;await new Promise(r=>setTimeout(r,100))}throw Error('timeout: '+expr)};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.HAZE_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const kept={};   // the shadows of this run, shared by all players below
  for(const [width,height,dark,discord,day] of [[1366,768,false,true,'28'],[411,823,true,false,'28'],[360,640,false,true,'26']]){
   const phone=width<1000,tag=width+(dark?'d':'l'),errors=[],said=[],saved=[];let down=false;
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:phone,isMobile:phone,timezoneId:'Europe/Warsaw',deviceScaleFactor:phone?2:1,permissions:['clipboard-read','clipboard-write']});
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));const at=new Date('2026-12-'+day+'T12:00:00Z');
   await page.addInitScript(([d,disc,exp])=>{
    localStorage.setItem('phw-theme',d?'dark':'light');
    if(disc)localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',expires_at:exp,user:{id:'00000000-0000-4000-8000-000000000001',identities:[{provider:'discord'}],app_metadata:{providers:['discord']}}}))
   },[dark,discord,Math.floor(at/1000)+86400]);
   await page.route('**/*',r=>{
    const u=r.request().url();if(u.startsWith(base))return r.continue();
    const json=(x,status=200)=>r.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:JSON.stringify(x)});
    if(r.request().method()==='OPTIONS')return json({});
    const body=()=>JSON.parse(r.request().postData());
    if(u.includes('/rpc/gry_pepbros_shadow_save')){
     const b=body();saved.push(b);if(!discord&&/^naux$/i.test(b.p_nick))return json({message:'That nickname belongs to a Discord player. Pick another'},400);
     const id=('abcdef00000'+(Object.keys(kept).length+1)).slice(-12);kept[id]={id,stage:b.p_stage,nick:discord?'Byl':b.p_nick,verified:discord,score:b.p_score,ms:b.p_ms,bros:b.p_bros,path:b.p_path,mine:false};return json(kept[id])
    }
    if(u.includes('/rpc/gry_pepbros_shadow'))return down?json({message:'no'},503):json(kept[body().p_id]||null);
    if(u.includes('/rpc/gry_pepbros_top'))return json({stages:{},all:[],me:{stages:{},all:null}});
    if(u.includes('/rpc/gry_pepbros_submit')){const b=body();return json({stage:b.p_stage,nick:'x',verified:discord,score:b.p_score,ms:b.p_ms,place:1})}
    if(u.includes('/rpc/gry_lobby_say')){said.push(body());return json({id:said.length,nick:'x',body:said.at(-1).p_text,at:at.toISOString()})}
    return r.abort()
   });
   await page.clock.install({time:at});
   const boot=async hash=>{
    await page.goto(base+'/pepboy/');await page.goto(base+'/meme/?pepboy=all'+(hash||''));await page.addStyleTag({content:'.boot,.app-win:not(.pst-win),.balloon,.os-dlg{display:none!important}'});
    if(!hash){const icon=page.locator('[data-id="PEP Boy"]');await icon.waitFor({state:'attached'});await icon.evaluate(a=>{for(const t of ['click','dblclick'])a.dispatchEvent(new MouseEvent(t,{bubbles:true,cancelable:true}))})}
    await page.locator('iframe[src^="/pepboy/'+(hash?'?':'')+'"]').waitFor({state:'attached'});await page.frameLocator('iframe[src^="/pepboy/"]').locator('#tv').waitFor();await page.waitForTimeout(800);
    return page.frames().find(f=>f.url().includes('/pepboy/'))
   };
   const con=page.frameLocator('iframe[src^="/pepboy/"]'),hit=s=>con.locator(s)[phone?'tap':'click']();
   const shot=async n=>{if(process.env.SHOTS){await page.waitForTimeout(200);await page.screenshot({path:process.env.SHOTS+'/sh-'+tag+'-'+n+'.png'})}};
   const text=(f,id)=>f.evaluate(id=>document.getElementById(id).textContent,id);
   // the tape starts with the run itself: a frame played before it would change the path
   const run=(f,part=1,late=0,bros=null)=>f.evaluate(([m,part,late,bros])=>{start();q.elapsed+=late;if(bros!==null)Object.defineProperty(q,'bros',{get:()=>bros,set:()=>{}});for(const v of m.slice(0,Math.floor(m.length*part)))q.step(1/120,{right:!!(v&1),left:!!(v&2),a:!!(v&4),b:!!(v&8)},!!(v&16),!!(v&32));if(part===1)for(let k=0;k<140;k++)q.step(1/120,{})},[tape[0],part,late,bros]);
   const done=f=>until(f,"scene==='result'&&delay<=0");
   const fits=async f=>assert.deepEqual(await f.evaluate(()=>{const d=document.querySelector('dialog[open]'),b=d.getBoundingClientRect();return [b.top>=0,b.bottom<=innerHeight,b.left>=0,b.right<=innerWidth,d.scrollWidth<=d.clientWidth]}),[true,true,true,true,true],tag);
   let f;
   if(day!=='26'){
    // a finished stage becomes a link
    f=await boot();await f.evaluate('switchPack(10003);pbPlay()');await run(f);await done(f);await shot('result');
    if(!discord){await until(f,"document.getElementById('sign').open");assert.equal(await text(f,'signTitle'),'You made the top 10');await hit('#signSkip')}   // the TOP 10 asks a guest first
    await hit('#send');
    if(!discord){
     assert.equal(await text(f,'signTitle'),'Sign your shadow');await fits(f);await shot('sign');await con.locator('#nick').fill('Naux');await hit('#signSave');
     await until(f,"document.getElementById('sign').open&&/belongs to a Discord/.test(document.getElementById('signNote').textContent)");await con.locator('#nick').fill('Frog Guest');await hit('#signSave')
    }
    await until(f,"/^https:\\/\\/pepecoinhub\\.com\\/play\\/pepe-bros\\/\\?[0-9a-f]{12}$/.test(document.getElementById('msg').value)");await fits(f);await shot('send');
    const b=saved.at(-1);assert.deepEqual([b.p_stage,b.p_score,b.p_bros],[1,3649,3]);assert(Math.abs(b.p_path.length-b.p_ms*15/1000)<=2);
    await hit('#copy');await until(f,"document.getElementById('copy').textContent==='COPIED!'");assert.match(await page.evaluate('navigator.clipboard.readText()'),/play\/pepe-bros\/\?[0-9a-f]{12}$/);
    await hit('#post');await until(f,"document.getElementById('post').textContent==='POSTED'");assert.match(said.at(-1).p_text,/^👻 Race my shadow! Pepe Bros stage 1 in 14\.5\d s, 3 bros saved\. \[bros:[0-9a-f]{12}\]$/);
    // the same run again is not saved twice
    await hit('#closeShare');const n=saved.length;await hit('#send');await until(f,"document.getElementById('msg').value.length>20");assert.equal(saved.length,n);await hit('#closeShare')
   }
   // the link: a slow shadow (20 s, 2 bros) to beat
   const fast=Object.values(kept)[0],slow='5510a0000001';kept[slow]={...fast,id:slow,nick:'Łemon 🐸 Pie',ms:20000,bros:2,path:Array.from({length:300},(_,i)=>fast.path[Math.min(fast.path.length-1,Math.floor(i*fast.path.length/300))])};
   f=await boot('#bros='+slow);if(day==='26')assert.match(f.url(),/season=nye&shadow=/);await until(f,'ShadowRace.ready()');assert.deepEqual(await f.evaluate('[scene,n]'),['info',10003]);await shot('card');
   await hit('#A');await until(f,"scene==='play'");assert.equal(await f.evaluate('q.race.name'),'LEMON PIE');await run(f,.4);await shot('race');await run(f,.17,1.35);await shot('close');await run(f,.4,8);await shot('ahead');
   await hit('[data-k="start"]');await shot('pause');await f.evaluate("setMode('play')");
   await f.evaluate("menu();ShadowRace.card()");assert.equal(await f.evaluate('ShadowRace.card()'),false,'the menu ends the race');
   f=await boot('#bros='+slow);await until(f,'ShadowRace.ready()');await hit('#A');await run(f);await done(f);await shot('won');
   assert.deepEqual(await f.evaluate('[q.verdict.won,q.verdict.text]'),[true,'YOU BEAT LEMON PIE BY 5.44S!']);
   assert.equal(await f.evaluate("getComputedStyle(document.getElementById('legend')).display"),'none','nothing lies on the two buttons');
   await hit('#send');await until(f,"document.getElementById('msg').value.length>20");await fits(f);await hit('#post');await until(f,"document.getElementById('post').textContent==='POSTED'");
   assert.match(said.at(-1).p_text,/^@Łemon 🐸 Pie 👻 I beat your shadow on Pepe Bros stage 1 by 5\.44 s\. Your move, fren! \[bros:[0-9a-f]{12}\]$/);await hit('#closeShare');
   // the desktop has the keyboard: one press on A or START starts the race and brings the keys along, no pause on the way
   if(!phone)for(const button of ['#A','[data-k="start"]']){
    f=await boot('#bros='+slow);await until(f,'ShadowRace.ready()');await page.evaluate(()=>{document.activeElement.blur();window.focus()});assert.equal(await f.evaluate('document.hasFocus()'),false);
    await hit(button);await until(f,"scene==='play'");await page.keyboard.down('ArrowRight');await until(f,'keys.right===true');await page.keyboard.up('ArrowRight');assert.equal(await f.evaluate('scene'),'play',button)
   }
   f=await boot('#bros='+slow);await until(f,'ShadowRace.ready()');await hit('#A');await run(f);await done(f);
   // again keeps the shadow; fewer bros or a slower run loses
   assert.equal(await text(f,'again'),'RACE AGAIN');await hit('#again');assert.equal(await f.evaluate('q.race.name'),'LEMON PIE');
   await run(f,1,8);await done(f);assert.match(await f.evaluate('q.verdict.text'),/^LEMON PIE WAS 2\.56S FASTER$/);await shot('lost');
   await run(f,.4,16);await until(f,"q.late===true&&/rang the bell/.test(document.getElementById('legend').textContent)");await shot('late');await run(f,1,8);await done(f);
   await hit('#again');await run(f,1,0,1);await done(f);assert.equal(await f.evaluate('q.verdict.text'),'LEMON PIE SAVED 2 BROS. YOU SAVED 1');
   // the next stage is an ordinary run
   await hit('#A');await until(f,"scene==='play'");assert.deepEqual(await f.evaluate('[n,!!q.race?.name]'),[10004,false]);
   // the duel switches off and on (owner, 2026-12-28): on the card (tap or G) and in the pause panel; a run that turns it off
   // on the way does not count and sends no result; the next run has the shadow again
   // each part runs in one go, so the page's own frames never step the run in between
   const tapeRun=(f,from,to,before='',after='')=>f.evaluate(([m,from,to,before,after])=>{eval(before);const s=m.slice(Math.floor(m.length*from),Math.floor(m.length*to));
    s.forEach((v,i)=>{if(i===5&&from===0)pbToggle();q.step(1/120,{right:!!(v&1),left:!!(v&2),a:!!(v&4),b:!!(v&8)},!!(v&16),!!(v&32))});if(to===1)for(let k=0;k<140;k++)q.step(1/120,{});eval(after)},[tape[0],from,to,before,after]);
   f=await boot('#bros='+slow);await until(f,'ShadowRace.ready()');
   await f.evaluate('pbToggle()');assert.equal(await f.evaluate('ShadowRace.isOff()'),true);await shot('card-off');
   await f.evaluate('pbToggle()');assert.equal(await f.evaluate('ShadowRace.isOff()'),false);
   await tapeRun(f,0,.3,'start()',"setMode('paused')");assert.deepEqual(await f.evaluate('[!!q.race?.name,q.duelOff,q.duelName]'),[false,true,'LEMON PIE']);await shot('pause-off');
   await f.evaluate('pbToggle()');assert.equal(await f.evaluate('q.race.name'),'LEMON PIE','back on in the same run');
   await tapeRun(f,.3,1,"setMode('play')");await done(f);assert.equal(await f.evaluate('!!q.verdict'),false,'a run with the duel off does not count');
   await hit('#again');assert.deepEqual(await f.evaluate('[q.race.name,!!q.duelOff]'),['LEMON PIE',false],'the next run races the shadow again');
   await f.evaluate("menu()");
   // gone, silent
   f=await boot('#bros=ffffffffffff');await page.waitForTimeout(400);assert.equal(await f.evaluate('ShadowRace.card()&&!ShadowRace.ready()'),true);await shot('gone');await hit('#A');assert.equal(await f.evaluate('scene'),'menu');
   down=true;f=await boot('#bros='+slow);await page.waitForTimeout(400);assert.equal(await f.evaluate('ShadowRace.ready()'),false);await hit('#B');assert.equal(await f.evaluate('scene'),'menu');
   assert.deepEqual(errors,[]);await ctx.close();console.log('PASS Pepe Bros shadow race',tag,discord?'Discord':'guest','Dec '+day)
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
