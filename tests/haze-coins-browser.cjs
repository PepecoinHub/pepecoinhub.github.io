'use strict';
// DOGE tip in PondOS chat with ?haze=coins: coin picker, v2 request to Haze, submission, server check, receipt; /tip 5 doge;
// link section. Without the switch nothing of it appears and no coin RPC runs. Simulated services and a fake Haze frame only.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.join(__dirname,'..','docs');let server,browser;
const vectors=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','haze-coins-vectors.json'),'utf8'));
const doge=vectors.examples.find(e=>e.asset==='DOGE');
(async()=>{
  const request={...doge.request,expiresAt:Date.now()+1800000};
  const html=`<!doctype html><html class="pondos"><meta charset="utf-8"><body><div id="wallet"></div><div id="log"></div><form><input id="chatin"></form><script type="module">
  import {createHazeTips} from '/games/js/haze-tips.mjs';
  const me='00000000-0000-4000-8000-000000000001',jules='00000000-0000-4000-8000-000000000002';
  const notes=[],calls=[],invokes=[];let coinReceipts=[];
  const request=${JSON.stringify(request)};
  const rpc=async(name,args)=>{calls.push([name,args]);
    if(name==='gry_haze_status')return {enabled:true,address:'PAvt4R4pWiqwStNNSb4ZjUQXJN3mZCLqtX',pending:[]};
    if(name==='gry_haze_chat')return {linked_users:[jules],receipts:[]};
    if(name==='gry_coin_status')return {assets:[{asset:'DOGE',network:'dogecoin',name:'Dogecoin',min_atomic:'100000000',max_atomic:'100000000000000',explorer_tx:'https://dogechain.info/tx/'}],
      links:{DOGE:{address:request.sender,link_id:request.linkId,linked_at:request.linkedAt}},pending:[]};
    if(name==='gry_coin_chat')return {receivers:{[jules]:['DOGE']},receipts:coinReceipts};
    if(name==='gry_coin_tip_begin')return {...request,amountAtomic:args.p_amount,recipient_nick:'Jules',reaction:args.p_reaction,note:args.p_note,message_id:args.p_message};
    return {};};
  const invoke=async body=>{invokes.push(body);return body.action==='coin-check'?{id:body.intent,asset:'DOGE',state:'confirmed',txid:body.txid}:{};};
  const api=createHazeTips({rpc,invoke,session:()=>({user:{id:me,is_anonymous:false}}),login:()=>{},notify:t=>notes.push(t),chatLog:document.getElementById('log'),chatInput:document.getElementById('chatin'),messageTips:false,enabled:true});
  api.mount(document.getElementById('wallet'));
  const add=(id,user_id,nick)=>{const row=document.createElement('p');row.textContent=nick+': gm';document.getElementById('log').append(row);api.bindMessage(row,{id,user_id,nick,verified:true});};
  add(1,jules,'Jules');add(2,me,'Byl');
  window.t={api,notes,calls,invokes,jules,setCoinReceipts:r=>{coinReceipts=r;}};
  </script>`;
  // Fake Haze: answers capabilities, and returns a submission for a v2 tip request (records what it received).
  const haze=`<!doctype html><script>
  window.addEventListener('message',e=>{const d=e.data;
    if(d&&d.type==='haze:request'){const result=d.method==='capabilities'?{authentication:'haze-auth-v1',chatTipProtocol:1,chatTipInline:1,coinTips:2,coinAssets:['DOGE','LTC']}:{};
      e.source.postMessage({type:'haze:response',version:1,id:d.id,result},e.origin);}
    if(d&&d.type==='haze:tip-request'&&d.version===2){window.parent.postMessage({type:'haze:tip-submitted',version:2,asset:d.asset,network:d.network,id:d.id,txid:'ab'.repeat(32)},e.origin);
      window.parent.postMessage({type:'test:got',request:d},e.origin);}
  });</script>`;
  server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end(html);return;}
    const file=path.join(root,url.pathname);
    if(!file.startsWith(root)||!/\.(mjs|css|svg)$/.test(file)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':file.endsWith('.css')?'text/css':'text/javascript'});res.end(fs.readFileSync(file));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.HAZE_CHROMIUM});
  const context=await browser.newContext({viewport:{width:420,height:820}});
  const page=await context.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();
    if(u.origin==='https://hazewallet.com'&&u.pathname==='/widget.html')return route.fulfill({status:200,contentType:'text/html',body:haze});
    external.push(u.href);return route.abort();});
  await page.goto(base+'/?haze=coins');await page.waitForFunction(()=>window.t);
  await page.evaluate(()=>window.addEventListener('message',e=>{if(e.data?.type==='test:got')window.t.got=e.data.request;}));
  await page.evaluate(async()=>{window.t.api.invalidate();await window.t.api.sync();});
  await page.waitForFunction(()=>window.t.calls.some(c=>c[0]==='gry_coin_chat'));
  // Tip Jules in DOGE from the fren card
  await page.evaluate(()=>window.t.api.tipFor(window.t.jules).open());
  await page.getByLabel('Coin').selectOption('DOGE');
  await page.getByLabel('Tip amount in DOGE').fill('1,5');
  await page.screenshot({path:'/tmp/haze-coin-tip-dialog.png'});
  await page.getByRole('button',{name:'Review tip in Haze'}).click();
  await page.waitForFunction(()=>window.t.got);
  const begin=await page.evaluate(()=>window.t.calls.find(c=>c[0]==='gry_coin_tip_begin')[1]);
  assert.deepEqual(begin,{p_asset:'DOGE',p_message:1,p_amount:'150000000',p_reaction:'heart',p_note:''});
  const got=await page.evaluate(()=>window.t.got);
  assert.deepEqual(Object.keys(got).sort(),['amountAtomic','asset','expiresAt','id','linkId','linkedAt','network','recipient','recipientLinkId','recipientLinkedAt','sender','type','version'].sort());
  assert.equal(got.amountAtomic,'150000000');assert.equal(got.version,2);assert.equal(got.asset,'DOGE');
  await page.waitForFunction(()=>window.t.invokes.some(b=>b.action==='coin-check'));
  assert.deepEqual(await page.evaluate(()=>window.t.invokes.find(b=>b.action==='coin-check')),{action:'coin-check',asset:'DOGE',intent:request.id,txid:'ab'.repeat(32)});
  // The confirmed receipt shows in chat under Jules's message
  await page.evaluate(id=>window.t.setCoinReceipts([{id,asset:'DOGE',message_id:1,sender:'Byl',recipient:'Jules',amount_atomic:'150000000',reaction:'heart',note:'',txid:'ab'.repeat(32),
    explorer:'https://dogechain.info/tx/'+'ab'.repeat(32),state:'confirmed'}]),request.id);
  await page.evaluate(async()=>{window.t.api.invalidate();await window.t.api.sync();});
  await page.getByText('💚 Byl tipped Jules 1.5 DOGE').waitFor();
  assert.equal(await page.locator('.haze-coin-receipt a').getAttribute('href'),'https://dogechain.info/tx/'+'ab'.repeat(32));
  // /tip with a coin opens the same dialog, DOGE preselected
  assert.equal(await page.evaluate(()=>window.t.api.command('/tip jules 5 doge thanks')),'opened');
  assert.equal(await page.getByLabel('Coin').inputValue(),'DOGE');
  assert.equal(await page.getByLabel('Tip amount in DOGE').inputValue(),'5');
  assert.equal(await page.getByLabel('Optional tip note').inputValue(),'thanks');
  await page.getByRole('button',{name:'Close Haze dialog'}).click();
  // Link dialog lists the other coins
  await page.getByRole('button',{name:/Haze linked/}).click();
  await page.getByText('Other Scrypt coins (beta)').waitFor();
  await page.getByRole('button',{name:'Unlink DOGE'}).waitFor();
  await page.screenshot({path:'/tmp/haze-coin-link-dialog.png'});
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  // Without the switch (a fresh browser): no coin picker and no coin RPC at all.
  const plain=await (await browser.newContext()).newPage();const plainErrors=[];plain.on('pageerror',e=>plainErrors.push(e.message));
  await plain.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();return route.abort();});
  await plain.goto(base+'/');await plain.waitForFunction(()=>window.t);
  await plain.evaluate(async()=>{window.t.api.invalidate();await window.t.api.sync();});
  await plain.evaluate(()=>window.t.api.tipFor(window.t.jules).open());
  await plain.getByLabel('Tip amount in native PEP').waitFor();
  assert.equal(await plain.getByLabel('Coin').count(),0);
  assert.equal(await plain.evaluate(()=>window.t.calls.filter(c=>c[0].startsWith('gry_coin')).length),0);
  assert.equal(await plain.evaluate(()=>window.t.api.command('/tip jules 5 doge')),'opened');
  assert.equal(await plain.getByLabel('Tip amount in native PEP').inputValue(),'5');
  assert.deepEqual(plainErrors,[]);
  console.log('PASS: with ?haze=coins a DOGE tip goes from the coin picker to an exact v2 request in Haze, is checked as coin-check and shows a DOGE receipt; /tip 5 doge preselects DOGE; the link dialog lists other coins. Without the switch nothing changes and no coin RPC runs. Simulated services only.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
