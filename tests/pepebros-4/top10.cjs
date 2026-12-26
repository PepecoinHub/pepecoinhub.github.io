// Pepe Bros TOP 10 in PondOS: a run with all 3 bros goes in by itself (Discord) or after a nickname (guest, asked once),
// a run without them stays out, the refused nickname says why, 16 tables to turn through, the window fits the screen, a time
// waits when the server is silent. Local Chromium, a stand-in server. SHOTS=<folder> keeps pictures.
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
  for(const [width,height,dark,discord] of [[1366,768,true,true],[1366,768,false,false],[390,780,true,false],[360,640,false,true]]){
   const phone=width<1000,tag=width+(dark?'d':'l'),errors=[],sent=[];let down=false;
   const names=['Slightly Stoopid','Naux','Lemon','Psilocybe','BeebleBoxn','Lily','jkam2807','Lewy','A very long nickname here'];
   const board=Object.fromEntries(Array.from({length:15},(_,s)=>[s+1,s===4?[]:names.map((nick,i)=>({nick,ms:15000+s*4000+i*1730,verified:i%3!==2,mine:false}))]));
   const all=names.map((nick,i)=>({nick,stages:15-i,ms:812340-i*41000,verified:i%3!==2,mine:false}));
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:phone,isMobile:phone,timezoneId:'Europe/Warsaw',deviceScaleFactor:phone?2:1});
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));const at=new Date('2026-12-28T12:00:00Z');
   await page.addInitScript(([d,disc,exp])=>{
    localStorage.setItem('phw-theme',d?'dark':'light');
    if(disc)localStorage.setItem('sb-azbwciqfbsdpwubznncg-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',expires_at:exp,user:{id:'00000000-0000-4000-8000-000000000001',identities:[{provider:'discord'}],app_metadata:{providers:['discord']}}}))
   },[dark,discord,Math.floor(at/1000)+86400]);
   await page.route('**/*',r=>{
    const u=r.request().url();if(u.startsWith(base))return r.continue();
    const json=(x,status=200)=>r.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:JSON.stringify(x)});
    if(r.request().method()==='OPTIONS')return json({});
    if(u.includes('/rpc/gry_pepbros_')&&down)return json({message:'no'},503);
    if(u.includes('/rpc/gry_pepbros_top'))return json({stages:board,all,me:discord&&sent.length?{stages:{1:{ms:sent.at(-1).p_ms,place:1}},all:{stages:1,ms:sent.at(-1).p_ms,place:10}}:{stages:{},all:null}});
    if(u.includes('/rpc/gry_pepbros_submit')){
     const b=JSON.parse(r.request().postData());sent.push(b);
     if(!discord&&/^naux$/i.test(b.p_nick))return json({message:'That nickname belongs to a Discord player. Pick another'},400);
     const nick=discord?'Byl':b.p_nick,rows=board[b.p_stage];rows.push({nick,ms:b.p_ms,verified:discord,mine:discord});rows.sort((x,y)=>x.ms-y.ms);
     return json({stage:b.p_stage,nick,verified:discord,best:b.p_ms,place:1+rows.findIndex(x=>x.nick===nick)})
    }
    return r.abort()
   });
   await page.clock.install({time:at});await page.goto(base+'/meme/?pepboy=all');const icon=page.locator('[data-id="PEP Boy"]');await icon.waitFor({state:'attached'});
   await icon.evaluate(a=>{for(const t of ['click','dblclick'])a.dispatchEvent(new MouseEvent(t,{bubbles:true,cancelable:true}))});
   await page.addStyleTag({content:'.boot,.app-win:not(.pst-win),.balloon,.os-dlg{display:none!important}'});
   const con=page.frameLocator('iframe[src^="/pepboy/"]');await con.locator('#tv').waitFor();await page.waitForTimeout(700);
   const f=page.frames().find(f=>f.url().includes('/pepboy/')),hit=(s,o)=>con.locator(s)[phone?'tap':'click'](o);
   const shot=async n=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/top-'+tag+'-'+n+'.png'})};
   const tv=async(x,y)=>{const b=await con.locator('#tv').boundingBox();await hit('#tv',{position:{x:x*b.width/320,y:y*b.height/240}})};
   const text=id=>f.evaluate(id=>document.getElementById(id).textContent,id);
   const fits=async what=>assert.deepEqual(await f.evaluate(()=>{const d=document.querySelector('dialog[open]'),b=d.getBoundingClientRect();return [b.left>=0,b.top>=0,b.right<=innerWidth,b.bottom<=innerHeight,d.scrollWidth<=d.clientWidth,[...d.querySelectorAll('button')].every(x=>{const r=x.getBoundingClientRect();return r.bottom<=innerHeight})]}),[true,true,true,true,true,true],what+' '+tag);
   const play=(i,lost)=>f.evaluate(([i,masks,lost])=>{menu();n=pbLast=10003+i;pbPlay();for(const m of masks)q.step(1/120,{right:!!(m&1),left:!!(m&2),a:!!(m&4),b:!!(m&8)},!!(m&16),!!(m&32));if(lost)q.bros=2;for(let k=0;k<140;k++)q.step(1/120,{})},[i,tape[i],lost]);
   // the tables: from the tab on the console's screen
   await hit('#brosPack');await page.waitForTimeout(200);await shot('menu');await tv(175,12);assert.equal(await f.evaluate("document.getElementById('brosWin').open"),true);
   await until(f,"document.querySelectorAll('#btList .gold').length===1");
   assert.equal(await text('btName'),'Lily Landing');assert.match(await text('btList'),/1\.Slightly Stoopid15\.00 s/);assert.equal(await con.locator('#btList li').count(),10);await fits('table');await page.waitForTimeout(200);await shot('stage');
   await hit('#btPrev');assert.equal(await text('btName'),'Adventure');assert.match(await text('btList'),/1\.Slightly Stoopid15\/15 · 13:32\.34/);await fits('overall');await page.waitForTimeout(200);await shot('all');
   const seen=new Set();for(let i=0;i<16;i++){seen.add(await text('btName'));await hit('#btNext')}assert.equal(seen.size,16);
   for(let i=0;i<5;i++)await hit('#btNext');assert.match(await text('btNote'),/Be the first/);await hit('#btPlay');assert.deepEqual(await f.evaluate('[scene,n]'),['play',10007]);
   if(!phone){await f.evaluate('menu()');await page.keyboard.press('t');assert.equal(await text('btSub'),'Stage 5');await page.keyboard.press('ArrowRight');assert.equal(await text('btSub'),'Stage 6');await hit('#closeBros')}
   // without all three bros nothing is sent
   await play(1,true);await until(f,"scene==='result'&&delay<=0");await page.waitForTimeout(1200);assert.equal(sent.length,0);assert.match(await text('hint'),/Save all 3 bros/);
   await play(0,false);await until(f,"scene==='result'&&delay<=0");
   if(!discord){
    await until(f,"document.getElementById('sign').open");assert.match(await text('signText'),/#1 of all time in Lily Landing with 14\.\d\d s/);await fits('sign');await shot('sign');
    await con.locator('#nick').fill('Naux');await hit('#signSave');await until(f,"/belongs to a Discord/.test(document.getElementById('signNote').textContent)");
    await con.locator('#nick').fill('Frog Guest');await hit('#signSave')
   }
   await until(f,"/#1 of all time on this stage/.test(document.getElementById('legend').textContent)");
   assert.equal(await f.evaluate("document.getElementById('sign').open"),false);assert.deepEqual([sent.at(-1).p_stage,sent.at(-1).p_nick.length>0||discord],[1,true]);assert(Math.abs(sent.at(-1).p_ms-14560)<30);
   await page.waitForTimeout(300);await shot('result');await tv(276,22);await until(f,"document.querySelectorAll('#btList .mine').length===1");assert.match(await text('btNote'),/You: #1 with 14\.\d\d s/);await shot('mine');await hit('#closeBros');
   // the same run again is no news; a time the server did not take waits and goes in later
   const before=sent.length;await play(0,false);await until(f,"scene==='result'&&delay<=0");await page.waitForTimeout(600);assert.equal(sent.length,before);
   down=true;await play(1,false);await until(f,"scene==='result'&&delay<=0");await page.waitForTimeout(700);assert(await f.evaluate("read('pb5.wait',{})[2]>13000"));
   down=false;await f.evaluate('BrosTop.flush()');await until(f,"!read('pb5.wait',{})[2]");assert.equal(sent.at(-1).p_stage,2);
   // ALL TIME of the other games is as it was
   await hit('#home').catch(()=>{});await f.evaluate('menu();switchPack(1)');await hit('#allTime');assert.equal(await text('atName'),'LILY LEAP');assert.equal(await text('atPage'),'1 / 9');
   assert.deepEqual(errors,[]);await ctx.close();console.log('PASS Pepe Bros top 10',tag,discord?'Discord':'guest')
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
