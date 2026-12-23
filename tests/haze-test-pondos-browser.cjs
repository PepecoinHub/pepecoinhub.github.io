'use strict';
// The tester-only PondOS page with fixture services: sign-in gate, tester check, isolation, and the real link flow.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const docs=path.resolve(__dirname,'../docs'),out=process.env.HAZE_PH_QA_OUTPUT,site='https://pepecoinhub.com',test='jzkljrxhxxddkgchlhxs',live='azbwciqfbsdpwubznncg',haze='https://test.hazewallet.com';
const me='00000000-0000-4000-8000-000000000001',fren='00000000-0000-4000-8000-000000000002',sender='P'+'1'.repeat(33);
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const crypto=require('node:crypto'),sig=t=>'sim-'+crypto.createHash('sha256').update(JSON.stringify(['haze-test-pond-1',t.id,t.sender,t.address,'100000000'])).digest('hex');
const receiver='P'+'2'.repeat(33);
const popup=`addEventListener('message',e=>{if(e.origin==='${site}'&&e.data.type==='haze:test-pair-start')opener.postMessage({type:'haze:test-pair-permit',version:1,id:e.data.id,permit:'d'.repeat(64)},'${site}');});opener.postMessage({type:'haze:test-pair-ready',version:1},'${site}');`;
const wallet=`const p=document.querySelector('p');let q;const send=(d,result)=>parent.postMessage({type:'haze:response',version:1,id:d.id,result},'${site}');
addEventListener('message',e=>{if(e.source!==parent||e.origin!=='${site}')return;const d=e.data;if(d.type==='haze:tip-review'){const f=new URLSearchParams(d.fragment.slice(1));p.textContent='review '+f.get('intent');return;}
if(d.type==='haze:tip-prepared'){p.textContent='quick '+new URLSearchParams(d.fragment.slice(1)).get('intent');return;}
if(d.type==='haze:tip-arm'&&window.armOn){parent.postMessage({type:'haze:tip-armed',version:1,id:d.id},'${site}');p.textContent='armed';window.go=()=>parent.postMessage({type:'haze:tip-prepare',version:1,id:d.id,requestId:'ab'.repeat(16)},'${site}');return;}
if(d.type==='haze:tip-arm'){parent.postMessage({type:'haze:tip-stop',version:1,id:d.id,reason:'fallback'},'${site}');return;}if(d.type!=='haze:request')return;if(d.method==='capabilities')return send(d,{authentication:'haze-auth-v1',chatTipProtocol:1,chatTipInline:1,chatTipQuick:1,protectedApproval:true,transactions:false});if(d.method==='disconnect')return send(d,{disconnected:true});q=d;p.textContent='asked '+d.method;});
document.querySelector('button').onclick=()=>send(q,{proof:{...q.params.challenge,address:'${sender}'}});`;
async function open(browser,{phone,signedIn,enabled=true}){
  const s={tips:[],acks:0,posts:[],errors:[],csp:[],calls:[],bodies:[],liveHits:[],linked:false};
  const context=await browser.newContext({viewport:phone?{width:412,height:860}:{width:1368,height:950},isMobile:phone,hasTouch:phone,reducedMotion:'reduce',serviceWorkers:'block'});
  await context.addInitScript(({test,me,signedIn})=>{if(location.origin!=='https://pepecoinhub.com')return;localStorage.setItem('ph-haze-submitted-v1','LIVE');
    if(signedIn)localStorage.setItem('sb-'+test+'-auth-token',JSON.stringify({access_token:'fixture.not.real',refresh_token:'fixture',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:{id:me,is_anonymous:false,app_metadata:{providers:['discord']},identities:[{provider:'discord',identity_data:{full_name:'Tester'}}]}}));},{test,me,signedIn});
  await context.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin===site){let f=path.join(docs,decodeURIComponent(url.pathname));if(url.pathname.endsWith('/'))f+='index.html';return fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({contentType:types[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)}):route.fulfill({status:404,body:''});}
    if(url.origin===haze&&url.pathname==='/p.js')return route.fulfill({contentType:'text/javascript',body:popup});
    if(url.origin===haze&&url.pathname==='/_haze_test/pond-partner')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Pair fixture</title><script src="/p.js"></script>'});
    if(url.origin===haze&&req.method()==='POST')s.posts.push([url.pathname+url.search,req.postData().length]);
    if(url.origin===haze)return url.pathname==='/w.js'?route.fulfill({contentType:'text/javascript',body:wallet}):route.fulfill({contentType:'text/html',body:'<!doctype html><title>Haze Test fixture</title><p>ready</p><button>Approve fixture</button><script src="/w.js"></script>'});
    if(url.hostname.startsWith(live)||url.hostname==='hazewallet.com')s.liveHits.push(url.href);
    if(url.hostname===test+'.supabase.co'){
      const headers={'Access-Control-Allow-Origin':site,'Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      const name=url.pathname.split('/').at(-1);s.calls.push(name);let v=null;
      if(name==='gry_lobby_poll'||name==='gry_lobby_chat'||name==='gry_lobby_feed')v={messages:[{id:1,user_id:fren,nick:'TestFren',verified:true,body:'gm test',created_at:new Date().toISOString()}],online:2};
      if(name==='gry_lobby_who')v={users:[],online:2};if(name==='gry_my_mentions')v={verified:true,optout:true,items:[]};
      if(name==='gry_haze_status')v={enabled,address:s.linked?sender:null,pending:[]};
      if(name==='gry_haze_chat')v={linked_users:[fren],receipts:[]};if(name==='gry_haze_groups')v={members:[],drops:[]};
      if(name==='gry_haze_link_begin'){const at=Date.now();v={version:'haze-auth-v1',audience:site,network:'pepecoin-mainnet',purpose:'Link Haze Wallet to PepecoinHub',nonce:'ab'.repeat(32),issuedAt:new Date(at).toISOString(),expiresAt:new Date(at+3e5).toISOString()};}
      if(name==='gry_haze_tip_begin'){const b=req.postDataJSON(),t={id:crypto.randomUUID(),sender,address:receiver,recipient:'TestFren',amount_atomic:b.p_amount,reaction:b.p_reaction,note:'',created_at:new Date().toISOString(),expires_at:new Date(Date.now()+18e5).toISOString()};s.tips.unshift({...t,mine:true,message_id:1,recipient_id:fren,sender_nick:'Tester',state:'open',receiptId:null});v=t;}
      if(name==='haze_test_sims')v=s.tips;
      if(name==='gry_haze_tip_cancel'){const t=s.tips.find(t=>t.id===req.postDataJSON().p_id);t.state='cancelled';v={id:t.id,cancelled:true};}
      if(name==='haze_test_sim_ack'){const b=req.postDataJSON(),t=s.tips.find(t=>t.id===b.p_intent);assert.equal(b.p_receipt,sig(t));s.acks++;t.state='simulated';v={simulated:true,intent:t.id,receiptId:b.p_receipt};}
      if(name==='haze-wallet'){s.bodies.push(req.postDataJSON());s.linked=true;v={address:sender};}
      return route.fulfill({headers,contentType:'application/json',body:JSON.stringify(v)});
    }
    return route.abort();
  });
  const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>s.errors.push(e.message));page.on('console',m=>{if(/Content Security Policy/.test(m.text()))s.csp.push(m.text().slice(0,200));});
  await page.goto(site+'/haze-test/pondos.html');return {s,page,context};
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.HAZE_CHROMIUM});
  try{
    let t=await open(browser,{signedIn:false});await t.page.locator('#ht-login').waitFor();assert.equal(await t.page.locator('#lan,.desk').count(),0);await t.context.close();console.log('PASS: signed-out visitors only see the gate');
    t=await open(browser,{signedIn:true,enabled:false});await t.page.getByText('This account is not on the Haze test list.').waitFor();await t.context.close();console.log('PASS: other accounts stop at the gate');
    for(const phone of [false,true]){
      t=await open(browser,{phone,signedIn:true});const {page,s}=t;
      try{
        await page.locator('.lan-haze-tools summary').click();await page.getByText('gm test').first().waitFor();
        assert.equal(new URL(page.url()).pathname,'/haze-test/pondos.html');
        await page.getByRole('button',{name:'◇ Link Haze for tips',exact:true}).click();await page.getByText('Pair Haze Test first.',{exact:true}).waitFor();   // no frame before pairing
        assert.equal(await page.locator('iframe.haze-tip-frame').count(),0);
        await page.locator('#ht-pair').click();await page.getByText('Haze Test: paired ✓').waitFor();
        assert.deepEqual(s.posts,[['/_haze_test/pond-partner/widget.html?haze-chat=1',71]]);
        await page.evaluate(()=>{window.__frame=document.querySelector('iframe.haze-tip-frame');window.__loads=0;window.__frame.addEventListener('load',()=>window.__loads++);});
        await page.locator('#ht-open').click();
        if(!await page.locator('.lan-haze-tools').getAttribute('open').then(x=>x!==null))await page.locator('.lan-haze-tools summary').click();
        await page.getByRole('button',{name:'◇ Link Haze for tips',exact:true}).click();
        await page.getByRole('button',{name:'Continue with Haze Wallet',exact:true}).click();
        const frame=page.frameLocator('iframe.haze-tip-frame');await frame.getByText('asked authenticate').waitFor();await frame.getByRole('button').click();
        await page.getByRole('button',{name:'Done',exact:true}).click();
        const inFrame=()=>page.frames().find(f=>f.url().includes('/pond-partner/widget.html'));
        const tip=async()=>{await page.locator('.lan-haze-tools').evaluate(e=>{e.open=false;});await page.locator('.lan-main input[type=text],.lan-main textarea,input[placeholder^="Say gm"]').first().fill('/tip TestFren 1 pep');await page.getByRole('button',{name:'Send',exact:true}).click();
          const btn=page.getByRole('button',{name:'Review tip in Haze',exact:true});const n=s.tips.length;await btn.click({timeout:15000});for(let i=0;i<100&&s.tips.length===n;i++)await page.waitForTimeout(100);await frame.getByText('review '+s.tips[0].id).waitFor();return (await frame.locator('p').textContent()).slice(7);};
        const submit=id=>inFrame().evaluate(([id,r,o])=>parent.postMessage({type:'haze:test-tip-submitted',version:1,intent:id,receiptId:r},o),[id,sig(s.tips.find(t=>t.id===id)),site]);
        // first tip: recorded once, card in chat, composer closes
        const one=await tip();await submit(one);await page.locator('[data-sim-id="'+one+'"]').waitFor({state:'attached'});await page.locator('dialog.haze-tip-dialog').waitFor({state:'hidden'});await submit(one);
        // second tip with the acknowledgment held, chat closed and reopened, then recovered: still one card each
        await page.locator('#ht-open').click();await page.locator('#ht-hold').check();await page.locator('#ht-open').click();
        const two=await tip();assert.notEqual(two,one);await submit(two);await page.waitForFunction(()=>Object.keys(localStorage).some(k=>k.startsWith('ph-haze-test-sim-v1:')&&localStorage[k].includes('pending')));assert.equal(s.acks,1);
        await page.locator('.haze-tip-close').click();
        await page.locator('.lan-win').evaluate(w=>[...w.querySelectorAll('button')].find(b=>/close/i.test(b.getAttribute('aria-label')||b.title||'')).click());await page.locator('.lan-haze-tools').waitFor({state:'detached'});
        await page.waitForTimeout(3500);assert.equal(await page.locator('#ht-open').textContent(),'Haze Test: paired ✓','closing the chat keeps the pairing');
        if(phone)await page.locator('a[href="#lan"]:visible').first().tap();else await page.getByText('Open LAN Party →').first().click();await page.getByText('gm test').first().waitFor();
        await page.locator('#ht-open').click();await page.locator('#ht-hold').uncheck();await page.locator('[data-sim-id="'+two+'"]').waitFor({state:'attached'});await page.waitForTimeout(3500);
        for(const id of [one,two])assert.equal(await page.locator('[data-sim-id="'+id+'"]').count(),1);
        assert.equal(s.acks,2);assert.equal(await page.evaluate(()=>window.__frame===document.querySelector('iframe.haze-tip-frame')&&window.__loads===0),true,'the wallet frame stays loaded');
        await page.locator('#ht-open').click();
        // third tip: cancelled from the panel
        const three=await tip();await page.locator('.haze-tip-close').click();await page.locator('#ht-open').click();await page.getByRole('button',{name:'Cancel tip',exact:true}).click();await page.getByText('Tip cancelled.',{exact:true}).waitFor();assert.equal(s.tips.find(t=>t.id===three).state,'cancelled');
        // Quick Tip: armed strip, one tap, the intent is registered before the prepared review; the receipt closes the composer
        await page.locator('#ht-open').click();await inFrame().evaluate(()=>{window.armOn=true;});
        await page.locator('input[placeholder^="Say gm"]').first().fill('/tip TestFren 1 pep');await page.getByRole('button',{name:'Send',exact:true}).click();await frame.getByText('armed',{exact:true}).waitFor();
        await inFrame().evaluate(()=>window.go());await frame.getByText(/^quick /).waitFor();const four=s.tips[0].id;await submit(four);await page.locator('[data-sim-id="'+four+'"]').waitFor({state:'attached'});await page.locator('dialog.haze-tip-dialog').waitFor({state:'hidden'});assert.equal(s.acks,3);
        assert.equal(s.calls.includes('check'),false);assert.equal(s.bodies.length,1,'only the link request reaches the wallet function');
        assert.equal(s.bodies[0].action,'link');
        assert.equal(await page.evaluate(()=>localStorage.getItem('ph-haze-submitted-v1')),'LIVE');
        assert.equal(await page.evaluate(()=>localStorage.getItem('phtest:pondos-haze-quick')),'1');
        assert.deepEqual(s.liveHits,[]);assert.deepEqual(s.errors,[]);
        await page.reload();await page.locator('.lan-haze-tools summary').waitFor();
        console.log('PASS: link flow and reload, '+(phone?'phone':'desktop'),[...new Set(s.csp)]);
      }finally{if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,(phone?'phone':'desktop')+'.png')});}if(process.env.DEBUG)console.log(s.acks,JSON.stringify(s.tips.map(t=>[t.id.slice(0,4),t.state])),await page.evaluate(()=>[document.querySelector('#ht-panel').innerText,[...document.querySelectorAll('.lan-log')].map(l=>l.innerText),Object.entries(localStorage).filter(e=>e[0].includes('sim-v1'))]),await page.evaluate(()=>{const d=document.querySelector('.lan-haze-tools');return [!!d,d?.outerHTML.slice(0,400),document.querySelector('.lan-st')?.textContent]}),s.calls.join(' '),s.errors,[...new Set(s.csp)],page.url(),await page.locator('#ht-status').textContent());}
      await t.context.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
