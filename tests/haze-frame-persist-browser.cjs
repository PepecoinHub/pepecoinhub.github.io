'use strict';
// Closing and reopening a chat window keeps the page's single Haze wallet frame loaded (owner, 2026-12-15): Haze's
// Quick Tips window lives in that frame, so a reload there asked for the password again on the next tip.
// Simulated services and a fake Haze page only.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.join(__dirname,'..','docs');let server,browser;
(async()=>{
  const html=`<!doctype html><meta charset="utf-8"><body><div id="wallet"></div><div id="log"></div><script type="module">
  import {createHazeTips} from '/games/js/haze-tips.mjs';
  const me='00000000-0000-4000-8000-000000000001',jules='00000000-0000-4000-8000-000000000002';
  const rpc=async name=>{if(name==='gry_haze_status')return {enabled:true,address:'PAvt4R4pWiqwStNNSb4ZjUQXJN3mZCLqtX',pending:[]};
    if(name==='gry_haze_chat')return {linked_users:[jules],receipts:[]};return {};};
  window.make=()=>{
    document.getElementById('wallet').replaceChildren();document.getElementById('log').replaceChildren();
    const api=createHazeTips({rpc,invoke:async()=>({}),session:()=>({user:{id:me,is_anonymous:false}}),login:()=>{},notify:()=>{},enabled:true});
    api.mount(document.getElementById('wallet'));
    const row=document.createElement('p');row.textContent='Jules: gm';document.getElementById('log').append(row);
    api.bindMessage(row,{id:1,user_id:jules,nick:'Jules',verified:true});
    return api;};
  window.t={a:window.make()};
  </script>`;
  // Fake Haze: answers capabilities (no one-tap support, so the composer falls back to the normal review).
  const haze=`<!doctype html><script>window.addEventListener('message',e=>{const d=e.data;
    if(d&&d.type==='haze:request')e.source.postMessage({type:'haze:response',version:1,id:d.id,result:d.method==='capabilities'?{authentication:'haze-auth-v1',chatTipProtocol:1,chatTipInline:1}:{}},e.origin);});</script>`;
  let loads=0;
  server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end(html);return;}
    const file=path.join(root,url.pathname);
    if(!file.startsWith(root)||!/\.(mjs|css)$/.test(file)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':file.endsWith('.css')?'text/css':'text/javascript'});res.end(fs.readFileSync(file));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.HAZE_CHROMIUM});
  const page=await browser.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();
    if(u.origin==='https://hazewallet.com'&&u.pathname==='/widget.html'){loads++;return route.fulfill({status:200,contentType:'text/html',body:haze});}
    external.push(u.href);return route.abort();});
  await page.goto(base+'/?haze=quick');await page.waitForFunction(()=>window.t);
  await page.evaluate(async()=>{window.t.a.invalidate();await window.t.a.sync();});
  // With ?haze=quick a linked player's page loads Haze in the background before any tip, so the first tip can arm
  // the one-tap strip in time (a cold load on a phone used to miss the 3.5 s window and ask for the password).
  await page.waitForFunction(()=>document.querySelectorAll('iframe.haze-tip-frame').length===1);
  assert.equal(loads,1,'Haze preloads when the chat opens');
  assert.equal(await page.evaluate(()=>document.querySelector('dialog.haze-tip-dialog').open),false,'nothing pops up');
  // First chat window: the tip reuses the preloaded wallet frame.
  assert.equal(await page.evaluate(()=>window.t.a.command('/tip Jules 5')),'opened');
  await page.getByRole('button',{name:'Review tip in Haze'}).waitFor();
  await page.waitForFunction(()=>document.querySelectorAll('iframe.haze-tip-frame').length===1);
  await page.evaluate(()=>{window.t.frame=document.querySelector('iframe.haze-tip-frame');});
  assert.equal(loads,1);
  await page.getByRole('button',{name:'Close Haze dialog'}).click();
  // Close the chat window and open a new one, as when LAN Party is closed and reopened.
  await page.evaluate(()=>{window.t.a.destroy();window.t.b=window.make();});
  await page.evaluate(async()=>{window.t.b.invalidate();await window.t.b.sync();});
  assert.equal(await page.evaluate(()=>window.t.frame.isConnected),true,'the wallet frame survives closing the chat window');
  assert.equal(await page.evaluate(()=>window.t.b.command('/tip Jules 7')),'opened');
  await page.getByRole('button',{name:'Review tip in Haze'}).waitFor();
  assert.equal(await page.getByLabel('Tip amount in native PEP').inputValue(),'7');
  assert.equal(await page.evaluate(()=>document.querySelectorAll('iframe.haze-tip-frame').length),1);
  assert.equal(await page.evaluate(()=>document.querySelector('iframe.haze-tip-frame')===window.t.frame),true,'same frame, not a new one');
  assert.equal(loads,1,'Haze was not loaded again');
  assert.equal(await page.evaluate(()=>document.querySelectorAll('dialog.haze-tip-dialog').length),1);
  // The close button belongs to the new chat window now.
  await page.getByRole('button',{name:'Close Haze dialog'}).click();
  assert.equal(await page.evaluate(()=>document.querySelector('dialog.haze-tip-dialog').open),false);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS: closing and reopening a chat window keeps the one Haze wallet frame loaded (no reload), so Haze keeps its Quick Tips window; the new window reuses the dialog and its close button. Simulated services only.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
