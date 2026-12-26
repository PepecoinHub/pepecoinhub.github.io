// Pepe Bros inside a PondOS window: the console fills the window like every other cartridge (no empty strip under it),
// dark PondOS shows no white sheet behind it, the labels do not lie on each other, the shelf fits without scrolling,
// two fingers run and jump. Local Chromium.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.join(__dirname,'../../docs');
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
  for(const [width,height,dark] of [[1920,1080,false],[1366,768,true],[390,780,true],[360,640,false]]){
   const phone=width<1000,tag=width+'x'+height,errors=[];
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:phone,isMobile:phone,timezoneId:'Europe/Warsaw'});
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(d=>localStorage.setItem('phw-theme',d?'dark':'light'),dark);
   await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await page.clock.install({time:new Date('2026-12-28T12:00:00Z')});
   await page.goto(base+'/meme/?pepboy=all');const icon=page.locator('[data-id="PEP Boy"]');await icon.waitFor({state:'attached'});
   await icon.evaluate(a=>{for(const t of ['click','dblclick'])a.dispatchEvent(new MouseEvent(t,{bubbles:true,cancelable:true}))});
   await page.addStyleTag({content:'.boot,.app-win:not(.pst-win),.balloon,.os-dlg{display:none!important}'});
   const con=page.frameLocator('iframe[src^="/pepboy/"]');await con.locator('#tv').waitFor();await page.waitForTimeout(700);
   const f=page.frames().find(f=>f.url().includes('/pepboy/'));
   const look=()=>f.evaluate(()=>{const c=document.querySelector('.case').getBoundingClientRect();return {w:c.width,left:c.left,right:innerWidth-c.right,bottom:innerHeight-c.bottom}});
   const before=await look();await con.locator('#brosPack')[phone?'tap':'click']();await page.waitForTimeout(200);
   const after=await look(),said=tag+' '+JSON.stringify([before,after]);
   assert(after.w>before.w*.96,'smaller than the other cartridges: '+said);
   assert(after.left>=0&&after.right>=0&&after.bottom>=0&&after.bottom<34,'cut off, or an empty strip: '+said);
   if(dark)assert.equal(await f.evaluate('getComputedStyle(document.documentElement).colorScheme'),'dark');
   assert(await f.evaluate(()=>{const b=document.getElementById('B').getBoundingClientRect(),e=document.querySelector('.edition').getBoundingClientRect();return e.top>=b.bottom+b.height*.25||e.right<=b.left}),'the caption lies on TONGUE: '+tag);
   if(phone){
    await f.evaluate('pbPlay()');const cdp=await ctx.newCDPSession(page);
    const at=async s=>{const r=await con.locator(s).boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
    const R={...await at('[data-k="right"]'),id:1},A={...await at('#A'),id:2};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[R]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[R,A]});
    assert.deepEqual(await f.evaluate('[!!keys.right,!!keys.a]'),[true,true],'run and jump together '+tag);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(60);
    assert.equal(await f.evaluate('Object.values(keys).some(Boolean)'),false,'a button stayed pressed '+tag);await f.evaluate('menu()')
   }
   await con.locator('#showShelf')[phone?'tap':'click']();
   assert.equal(await f.evaluate(()=>{const d=document.querySelector('dialog[open]');return d.scrollHeight-d.clientHeight}),0,'the shelf does not fit '+tag);
   assert.deepEqual(errors,[]);await ctx.close();console.log('PASS Pepe Bros in PondOS',tag)
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
