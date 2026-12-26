// Run from the repository root. Serve the checked-out HTML from memory in an isolated browser context.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('docs/pepboy/index.html','utf8');
const tape=require('./runs.cjs')[0];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.HAZE_CHROMIUM||undefined});
 try{
  for(const [width,height] of [[1366,768],[390,780],[780,390]]){
   const phone=width<1000;
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:phone,isMobile:phone,timezoneId:'Europe/Warsaw'});
   const page=await ctx.newPage(),errors=[];
   page.setDefaultTimeout(5000);
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
   await page.route('**/*',route=>{
    let url=new URL(route.request().url());
    if(url.origin==='https://cartridge.invalid'&&url.pathname==='/pepboy/')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
    if(url.pathname==='/favicon.ico')return route.fulfill({status:204});
    errors.push('Unexpected request: '+url.pathname);return route.abort()
   });
   await page.goto('https://cartridge.invalid/pepboy/?season=nye');
   const hit=(s,position)=>page.locator(s)[phone?'tap':'click']({position});
   const tv=async(x,y)=>{const b=await page.locator('#tv').boundingBox();await hit('#tv',{x:x*b.width/320,y:y*b.height/240})};
   const state=async s=>assert.equal(await page.evaluate('scene'),s);
   await hit('#brosPack');await state('menu');assert.equal(await page.evaluate('n'),10003);
   for(const selector of ['#brosPack','#tv','#A','#B','#dpad','#home']){
    const b=await page.locator(selector).boundingBox();
    assert(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,selector+' outside '+width+'x'+height+' '+JSON.stringify(b))
   }
   await tv(117,12);await state('map');await tv(160,220);
   assert.equal(await page.evaluate('pbGhost'),false);await tv(160,220);await hit('#A');await state('play');
   await hit('[data-k="start"]');await state('paused');await hit('#A');await state('play');
   await page.evaluate(masks=>{
    start();
    for(let m of masks)q.step(1/120,{right:!!(m&1),left:!!(m&2),a:!!(m&4),b:!!(m&8)},!!(m&16),!!(m&32));
    for(let i=0;i<140;i++)q.step(1/120,{});
    if(q.result!=='won')throw Error('stage one failed')
   },tape);
   // The page's CSP forbids eval, so waitForFunction cannot run here: poll through evaluate instead.
   for(let i=0;i<100&&!await page.evaluate('scene==="result"&&delay<=0');i++)await page.waitForTimeout(50);
   assert(await page.evaluate('scene==="result"&&delay<=0'),'no result screen');
   assert(await page.evaluate('CartShelf.has(10003)&&pbStars[0]===7'));
   await page.reload();await hit('#brosPack');await tv(117,12);await tv(36,51);await hit('#A');await state('play');assert(await page.evaluate('q.race?.path.length>0'));
   await hit('#home');await page.locator('#leave').click();await state('menu');await hit('#nyePack');assert.equal(await page.evaluate('n'),10000);
   await hit('#basePack');assert.equal(await page.evaluate('n'),1);
   assert.deepEqual(errors,[]);await ctx.close();console.log('PASS browser',width,height)
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
