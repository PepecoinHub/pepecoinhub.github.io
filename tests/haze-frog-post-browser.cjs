'use strict';
// Frog Post (frogPost:true): a fren with no chat message can be tipped; the intent comes from gry_haze_tip_to with
// the fren's account, never a message id. Without frogPost (the Games lobby, PondOS without PepeGochi) nothing changes.
// Simulated services only: no Haze page, Supabase, chain or payment is contacted.
//   PLAYWRIGHT_MODULE=/path/to/playwright HAZE_CHROMIUM=/usr/bin/google-chrome node tests/haze-frog-post-browser.cjs
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.join(__dirname,'..','docs');let server,browser;
(async()=>{
  const html=`<!doctype html><html class="pondos"><meta charset="utf-8"><link rel="stylesheet" href="/meme/meme.css"><body style="padding:20px"><div id="log"></div><script type="module">
  import {createHazeTips} from '/games/js/haze-tips.mjs';
  const me='00000000-0000-4000-8000-000000000001',jules='00000000-0000-4000-8000-000000000002',mika='00000000-0000-4000-8000-000000000003';
  const calls=[],notes=[];
  const rpcFor=tag=>async(name,args)=>{calls.push([name,args,tag]);
    if(name==='gry_haze_status')return {enabled:true,address:'PAvt4R4pWiqwStNNSb4ZjUQXJN3mZCLqtX',pending:[]};
    if(name==='gry_haze_chat')return {linked_users:[jules],receipts:[]};
    if(name==='gry_haze_tip_spotted'||name==='gry_haze_tip_game')return {id:'00000000-0000-4000-8000-0000000000cc',sender:'PAvt4R4pWiqwStNNSb4ZjUQXJN3mZCLqtX',address:'PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3t',recipient:'Guest-9',
      amount_atomic:args.p_amount,reaction:args.p_reaction,note:args.p_note,created_at:new Date().toISOString(),expires_at:new Date(Date.now()+1800000).toISOString()};
    if(name==='gry_haze_tip_to')return {id:'00000000-0000-4000-8000-0000000000bb',sender:'PAvt4R4pWiqwStNNSb4ZjUQXJN3mZCLqtX',address:'PBvt4R4pWiqwStNNSb4ZjUQXJN3mZCLqtX',recipient:'Mika',
      amount_atomic:args.p_amount,reaction:args.p_reaction,note:args.p_note,created_at:new Date().toISOString(),expires_at:new Date(Date.now()+1800000).toISOString()};
    return {};};
  const make=frogPost=>createHazeTips({rpc:rpcFor(frogPost?'post':'plain'),invoke:async()=>({}),session:()=>({user:{id:me,is_anonymous:false}}),login:()=>{},notify:t=>notes.push(t),chatLog:document.getElementById('log'),messageTips:false,frogPost,withGroups:!frogPost,enabled:true});
  const post=make(true),plain=make(false);
  const row=document.createElement('p');row.textContent='Jules: gm';document.getElementById('log').append(row);
  post.bindMessage(row,{id:1,user_id:jules,nick:'Jules',verified:true});plain.bindMessage(row,{id:1,user_id:jules,nick:'Jules',verified:true});
  window.t={post,plain,calls,notes,me,jules,mika};
  </script>`;
  server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end(html);return;}
    const file=path.join(root,url.pathname);
    if(!file.startsWith(root)||!/\.(mjs|css|svg)$/.test(file)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':file.endsWith('.css')?'text/css':file.endsWith('.svg')?'image/svg+xml':'text/javascript'});res.end(fs.readFileSync(file));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.HAZE_CHROMIUM});
  const page=await browser.newPage({viewport:{width:390,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  await page.goto(base+'/');await page.waitForFunction(()=>window.t);
  // the states: a fren with no message is 'post' only with Frog Post on
  assert.deepEqual(await page.evaluate(()=>[t.post.tipFor(t.mika,'Mika').state,t.plain.tipFor(t.mika,'Mika').state,t.post.tipFor(t.me,'Byl').state,t.post.tipFor('not-a-uuid','X').state]),['post','none','self','none']);
  assert.equal(await page.evaluate(()=>t.plain.tipUser(t.mika,'Mika')),false,'no Frog Post without the switch');
  assert.equal(await page.evaluate(()=>t.post.tipUser(t.me,'Byl')),false,'never to yourself');
  // open it from the Passport / fren card path
  await page.evaluate(()=>t.post.tipFor(t.mika,'Mika').open());
  await page.getByRole('heading',{name:'🐸 Frog Post for Mika'}).waitFor();
  assert.match(await page.locator('.haze-tip-body p').first().textContent(),/Your PepeGochi carries it to Mika/);
  await page.screenshot({path:'/tmp/haze-frog-post-dialog.png'});
  await page.getByLabel('Tip amount in native PEP').fill('250');
  await page.getByLabel('Optional tip note').fill('for the chess lesson');
  await page.getByRole('button',{name:'Review tip in Haze'}).click();
  await page.waitForFunction(()=>t.calls.some(c=>c[0]==='gry_haze_tip_to'));
  assert.deepEqual(await page.evaluate(()=>t.calls.find(c=>c[0]==='gry_haze_tip_to')[1]),
    {p_to:'00000000-0000-4000-8000-000000000003',p_amount:'25000000000',p_reaction:'heart',p_note:'for the chess lesson'});
  assert.equal(await page.evaluate(()=>t.calls.filter(c=>c[0]==='gry_haze_tip_begin').length),0,'no chat message involved');
  assert.equal(await page.evaluate(()=>t.calls.filter(c=>c[0]==='gry_haze_groups'&&c[2]==='post').length),0,'withGroups:false polls no drop feed');
  assert.ok(await page.evaluate(()=>t.calls.some(c=>c[0]==='gry_haze_groups'&&c[2]==='plain')),'the normal chat client still has its drops');
  // a fren with a message still goes through the normal chat tip
  await page.getByRole('button',{name:'Close Haze dialog'}).click();
  await page.evaluate(async()=>{t.post.invalidate();await t.post.sync();});
  assert.equal(await page.evaluate(()=>t.post.tipFor(t.jules,'Jules').state),'linked');
  // PEP Spotted (2 Dec 2026): a guest's find is tipped by its id; the server reads the address, the page never sends one
  assert.equal(await page.evaluate(()=>t.plain.tipSpot('8','Guest-9')),false,'only a numeric find id');
  await page.getByRole('button',{name:'Close Haze dialog'}).click().catch(()=>{});
  assert.equal(await page.evaluate(()=>t.plain.tipSpot(8,'Guest-9')),true,'works without Frog Post');
  await page.getByRole('heading',{name:'💚 Tip Guest-9 for this find'}).waitFor();
  assert.match(await page.locator('dialog[open] .haze-tip-body p').first().textContent(),/PEP address Guest-9 left with this find/);
  const open=page.locator('dialog[open]');
  await open.getByLabel('Tip amount in native PEP').fill('100');
  await open.getByRole('button',{name:'Review tip in Haze'}).click();
  await page.waitForFunction(()=>t.calls.some(c=>c[0]==='gry_haze_tip_spotted'));
  assert.deepEqual(await page.evaluate(()=>t.calls.find(c=>c[0]==='gry_haze_tip_spotted')[1]),{p_spot:8,p_amount:'10000000000',p_reaction:'heart',p_note:''});
  // PEPSTATION (27 Dec 2026): the creator of a game is tipped by the id of the game, and no address leaves the page
  await page.reload();await page.waitForFunction(()=>window.t);
  assert.equal(await page.evaluate(()=>t.plain.tipGame('5','Maker')),false,'only a numeric game id');
  assert.equal(await page.evaluate(()=>t.plain.tipGame(5,'Maker')),true);
  await page.getByRole('heading',{name:'💚 Tip Maker for this game'}).waitFor();
  assert.match(await open.locator('.haze-tip-body p').first().textContent(),/Maker, who made this game/);
  await open.getByLabel('Tip amount in native PEP').fill('100');
  await open.getByRole('button',{name:'Review tip in Haze'}).click();
  await page.waitForFunction(()=>t.calls.some(c=>c[0]==='gry_haze_tip_game'));
  assert.deepEqual(await page.evaluate(()=>t.calls.filter(c=>/^gry_haze_tip_/.test(c[0])).map(c=>[c[0],c[1]])),[['gry_haze_tip_game',{p_game:5,p_amount:'10000000000',p_reaction:'heart',p_note:''}]]);
  assert.deepEqual(errors,[]);
  console.log('PASS: Frog Post states, the gry_haze_tip_to intent (fren id, amount, note), no message, no drop polling, chat tips unchanged; PEP Spotted guest find tips by find id.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server?.close();});
