// Draws the preview pictures of shared links: games/share-cards/cards.html -> docs/assets/share/<card>.jpg (1200 x 630).
// Run it after a change of the cards: PLAYWRIGHT_MODULE=... HAZE_CHROMIUM=... node scripts/share_cards.cjs [card ...]
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.join(__dirname,'..'),out=path.join(root,'docs/assets/share'),only=process.argv.slice(2);
const mime={'.html':'text/html','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  const p=decodeURIComponent(new URL(req.url,'http://x').pathname),f=path.join(root,p.startsWith('/share-cards/')?'games'+p:'docs'+p);
  if(!f.startsWith(root)||!fs.existsSync(f)||!fs.statSync(f).isFile()){console.error('missing',p);process.exitCode=1;res.statusCode=404;return res.end()}
  res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));
});
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:process.env.HAZE_CHROMIUM||undefined,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:1200,height:700}});
    await page.goto('http://127.0.0.1:'+server.address().port+'/share-cards/cards.html',{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
    fs.mkdirSync(out,{recursive:true});
    for(const card of await page.locator('.c').all()){
      const id=await card.getAttribute('id');if(only.length&&!only.includes(id))continue;
      await card.screenshot({path:path.join(out,id+'.jpg'),type:'jpeg',quality:86});console.log(id,Math.round(fs.statSync(path.join(out,id+'.jpg')).size/1024)+' KB');
    }
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
