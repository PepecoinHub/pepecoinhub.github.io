'use strict';
// The tester-only PondOS page with fixture services: sign-in gate, tester check, isolation, and the real link flow.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const docs=path.resolve(__dirname,'../docs'),out=process.env.HAZE_PH_QA_OUTPUT,site='https://pepecoinhub.com',test='jzkljrxhxxddkgchlhxs',live='azbwciqfbsdpwubznncg',haze='https://test.hazewallet.com';
const me='00000000-0000-4000-8000-000000000001',fren='00000000-0000-4000-8000-000000000002',sender='P'+'1'.repeat(33);
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const wallet=`const p=document.querySelector('p');let q;const send=(d,result)=>parent.postMessage({type:'haze:response',version:1,id:d.id,result},'${site}');
addEventListener('message',e=>{if(e.source!==parent||e.origin!=='${site}')return;const d=e.data;if(d.type!=='haze:request')return;if(d.method==='capabilities')return send(d,{authentication:'haze-auth-v1',chatTipProtocol:1,chatTipInline:1,chatGroupTips:1,transactions:false});if(d.method==='disconnect')return send(d,{disconnected:true});q=d;p.textContent='asked '+d.method;});
document.querySelector('button').onclick=()=>send(q,{proof:{...q.params.challenge,address:'${sender}'}});`;
async function open(browser,{phone,signedIn,enabled=true}){
  const s={errors:[],csp:[],calls:[],bodies:[],liveHits:[],linked:false};
  const context=await browser.newContext({viewport:phone?{width:412,height:860}:{width:1368,height:950},isMobile:phone,hasTouch:phone,reducedMotion:'reduce',serviceWorkers:'block'});
  await context.addInitScript(({test,me,signedIn})=>{if(location.origin!=='https://pepecoinhub.com')return;localStorage.setItem('ph-haze-submitted-v1','LIVE');
    if(signedIn)localStorage.setItem('sb-'+test+'-auth-token',JSON.stringify({access_token:'fixture.not.real',refresh_token:'fixture',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:{id:me,is_anonymous:false,app_metadata:{providers:['discord']},identities:[{provider:'discord',identity_data:{full_name:'Tester'}}]}}));},{test,me,signedIn});
  await context.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin===site){let f=path.join(docs,decodeURIComponent(url.pathname));if(url.pathname.endsWith('/'))f+='index.html';return fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({contentType:types[path.extname(f)]||'application/octet-stream',body:fs.readFileSync(f)}):route.fulfill({status:404,body:''});}
    if(url.origin===haze)return url.pathname==='/w.js'?route.fulfill({contentType:'text/javascript',body:wallet}):route.fulfill({contentType:'text/html',body:'<!doctype html><title>Haze Test fixture</title><p>ready</p><button>Approve fixture</button><script src="/w.js"></script>'});
    if(url.hostname.startsWith(live)||url.hostname==='hazewallet.com')s.liveHits.push(url.href);
    if(url.hostname===test+'.supabase.co'){
      const headers={'Access-Control-Allow-Origin':site,'Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'};if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      const name=url.pathname.split('/').at(-1);s.calls.push(name);let v=null;
      if(name==='gry_lobby_poll'||name==='gry_lobby_chat')v={messages:[{id:1,user_id:fren,nick:'TestFren',verified:true,body:'gm test',created_at:new Date().toISOString()}],online:2};
      if(name==='gry_lobby_who')v={users:[],online:2};if(name==='gry_my_mentions')v={verified:true,optout:true,items:[]};
      if(name==='gry_haze_status')v={enabled,address:s.linked?sender:null,pending:[]};
      if(name==='gry_haze_chat')v={linked_users:[fren],receipts:[]};if(name==='gry_haze_groups')v={members:[],drops:[]};
      if(name==='gry_haze_link_begin'){const at=Date.now();v={version:'haze-auth-v1',audience:site,network:'pepecoin-mainnet',purpose:'Link Haze Wallet to PepecoinHub',nonce:'ab'.repeat(32),issuedAt:new Date(at).toISOString(),expiresAt:new Date(at+3e5).toISOString()};}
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
        await page.getByRole('button',{name:'◇ Link Haze for tips',exact:true}).click();
        await page.getByRole('button',{name:'Continue with Haze Wallet',exact:true}).click();
        const src=await page.locator('iframe.haze-tip-frame').getAttribute('src');assert.equal(new URL(src).origin,haze);
        const frame=page.frameLocator('iframe.haze-tip-frame');await frame.getByText('asked authenticate').waitFor();await frame.getByRole('button').click();
        await page.waitForFunction(()=>!document.querySelector('.lan-haze-tools')?.textContent.includes('Link Haze for tips'));
        assert.equal(s.bodies[0].action,'link');
        assert.equal(await page.evaluate(()=>localStorage.getItem('ph-haze-submitted-v1')),'LIVE');
        assert.equal(await page.evaluate(()=>localStorage.getItem('phtest:pondos-haze-quick')),'1');
        assert.deepEqual(s.liveHits,[]);assert.deepEqual(s.errors,[]);
        await page.reload();await page.locator('.lan-haze-tools summary').waitFor();
        console.log('PASS: link flow and reload, '+(phone?'phone':'desktop'),[...new Set(s.csp)]);
      }finally{if(out){fs.mkdirSync(out,{recursive:true});await page.screenshot({path:path.join(out,(phone?'phone':'desktop')+'.png')});}if(process.env.DEBUG)console.log(await page.evaluate(()=>{const d=document.querySelector('.lan-haze-tools');return [!!d,d?.outerHTML.slice(0,400),document.querySelector('.lan-st')?.textContent]}),s.calls.join(' '),s.errors,[...new Set(s.csp)],page.url(),await page.locator('#ht-status').textContent());}
      await t.context.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
