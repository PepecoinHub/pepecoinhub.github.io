import {HAZE_TEST,preparePondFrame,openSimulatedReceipts} from './pond-test.mjs?v=20261223pair';
// PH-HAZE-TEST: runs the real, current PondOS (/meme/) against the isolated test project and Haze Test.
// Nothing is copied: the live files are fetched and only their addresses are changed in memory, so this page always
// tests what players get. Every replacement is checked; if the live code changes shape, the page stops and says so.
const TEST_REF='jzkljrxhxxddkgchlhxs',LIVE_REF='azbwciqfbsdpwubznncg',LIVE_KEY='sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX';
const LIVE_HAZE="'https://hazewallet.com'",TEST_HAZE="'https://test.hazewallet.com'";
export const STORE='__phHazeTestStore';
export function swap(text,from,to,count){
  const found=text.split(from).length-1;
  if(count===undefined?found<1:found!==count)throw Error('PondOS changed: expected '+(count??'at least 1')+' × "'+String(from).slice(0,60)+'", found '+found+'.');
  return text.split(from).join(to);
}
// Only the addresses, the sign-in link and the storage change. origin: https://pepecoinhub.com
export function testMeme(text,{origin,key,src,tips}){
  text=swap(text,LIVE_REF,TEST_REF);text=swap(text,LIVE_KEY,key);
  text=swap(text,'document.currentScript.src',JSON.stringify(src),1);
  text=swap(text,"import('./","import('"+origin+'/meme/');
  text=text.split("import('/").join("import('"+origin+'/');
  text=text.replace(/import\(BASE \+ 'games\/js\/haze-tips\.mjs\?v=[^']*'\)/g,'import('+JSON.stringify(tips)+')');
  if(!text.includes('import('+JSON.stringify(tips)+')')||/import\(BASE \+/.test(text))throw Error('PondOS changed: the Haze module import was not found.');
  text=swap(text,"function signInHref() { return ","function signInHref() { return '/haze-test/pondos.html'; ",1);
  text=text.split('Object.keys(localStorage)').join('Object.keys(window.localStorage)');
  return '(function(localStorage){\n'+text+'\n})(window.'+STORE+');';
}
// Simulated tips only: the paired Haze Test frame is the only wallet, every review is registered with the simulated
// receipt queue first, and the live payment listener, queue, coins and group tips are off.
export function testTips(text){
  const T='win.__phHazeTest',frame=/if\(!walletFrame\)\{\s*walletFrame=node\('iframe'[\s\S]*?Object\.assign\(shared,\{walletFrame,walletLoaded,walletCaps:null\}\);\s*\}/;
  if(!frame.test(text))throw Error('PondOS changed: the Haze frame setup was not found.');
  text=text.replace(frame,()=>"adopt();if(!walletFrame)throw Error('Pair Haze Test first (TEST bar at the top).');");
  text=swap(text,'const me={endView:()=>endView()};','const me={endView:()=>endView()};'+T+'.attach({alive:()=>!destroyed,shared,rows:()=>messages,'+
    'host(){adopt();ensureDialog();return shared.walletHost;},refresh:()=>void refresh(),openTip:(...a)=>void openTip(...a),'+
    'settle(id){const f=flights.get(id);if(f?.view?.active())f.view.close();flights.delete(id);}});',1);
  text=swap(text,'async function connect(afterLinked) {','async function connect(afterLinked) {\n    if(!'+T+'.ready())return;',1);
  text=swap(text,'async function openTip(message,preset={},prepared=null) {','async function openTip(message,preset={},prepared=null) {\n    if(!'+T+'.ready())return;',1);
  text=swap(text,'const flight={source:frame.contentWindow,intent:','if(!await '+T+".expect(frame,intent))throw Error('The test receipt queue refused this tip. Only 1 PEP simulated tips work here.');\n"+
    '        if(currentUser()!==user||!view.active()||q&&(q!==quick||!validLink(q))){'+T+".forget(intent.id);if(view.active())throw Error('Your linked wallet changed. Start a new tip.');return;}\n"+
    '        const flight={source:frame.contentWindow,intent:',1);
  text=swap(text,"win.addEventListener('message',receive);\n  const resume=","const resume=",1);
  text=swap(text,'function restoreQueue(){','function restoreQueue(){return;',1);
  text=swap(text,'async function checkFlight(flight) {','async function checkFlight(flight) {return;',1);
  text=swap(text,'const coins=createHazeCoins(','const coins=null&&createHazeCoins(',1);
  return swap(text,'{enabled:withGroups&&HAZE_GROUPS_ENABLED}','{enabled:false}',1);
}
export function testHaze(text,{origin,name,imports={}}){
  text=text.replaceAll('win.localStorage','win.'+STORE).replaceAll('import.meta.url',JSON.stringify(origin+'/games/js/'+name));
  for(const [file,url]of Object.entries(imports)){
    const re=new RegExp("'\\./"+file.replaceAll('.','\\.')+"\\?v=[^']*'");if(!re.test(text))throw Error('PondOS changed: '+file+' import was not found.');
    text=text.replace(re,()=>JSON.stringify(url));
  }
  return name==='haze-tips.mjs'?testTips(swap(text,LIVE_HAZE,TEST_HAZE,1)):text;
}
// The test page shares pepecoinhub.com with the live site. Its settings, tip queue and Quick Tips scope get their own
// names, so a test receipt never lands in the live queue. Sign-in keys already carry the project's own name.
export function testStorage(real){
  const name=k=>/^sb-/.test(k)?String(k):'phtest:'+k,own=()=>Object.keys(real).filter(k=>k.startsWith('phtest:'));
  return {getItem:k=>real.getItem(name(k)),setItem:(k,v)=>real.setItem(name(k),v),removeItem:k=>real.removeItem(name(k)),
    key:n=>own()[n]?.slice(7)??null,get length(){return own().length;}};
}

// Pairing, simulated receipts and the TEST panel (Haze partner package 68).
async function startTools(sb,user,page){
  const $=id=>document.getElementById(id),note=t=>{$('ht-note').textContent=t;},storeKey='sb-'+TEST_REF+'-auth-token';
  let approved=true,frame=null,busy=false,tips=[],pending=[],loading=false;const instances=[],recovering=new Set();
  const stored=()=>{try{return JSON.parse(localStorage.getItem(storeKey)||'null')?.user?.id||null;}catch{return null;}};
  const test={projectOrigin:new URL(window.PEP_GRY.supabaseUrl).origin,userId:user,simulatedReceipts:true,isCurrentTester:id=>id===user&&stored()===user&&approved===true};
  let shared=null;   // one per page; it outlives every chat window
  const receipts=await openSimulatedReceipts(test);
  const rpc=async(name,args)=>{const {data,error}=await sb.rpc(name,args);if(error)throw Error(error.message);return data;};
  const live=()=>instances.filter(x=>x.alive()),paired=()=>!!frame?.isConnected&&shared?.walletFrame===frame;
  const show=on=>{$('ht-panel').hidden=!on;$('ht-open').setAttribute('aria-expanded',String(on));};
  window.__phHazeTest={
    attach:x=>{shared=x.shared;for(let i=instances.length;i--;)if(!instances[i].alive())instances.splice(i,1);instances.push(x);},
    ready(){if(paired())return true;show(true);note('Pair Haze Test first.');return false;},
    async expect(f,intent){if(f!==frame||intent.amount_atomic!=='100000000')return false;receipts.forget(intent.id);return receipts.expect(f,intent.id);},
    forget:id=>receipts.forget(id)
  };
  function drop(text){const old=frame;frame=null;if(shared?.walletFrame===old)Object.assign(shared,{walletFrame:null,walletLoaded:null,walletCaps:null});old?.remove();note(text);paint();}
  function paint(){
    const on=paired();$('ht-open').textContent='Haze Test: '+(on?'paired ✓':'not paired');$('ht-pair').disabled=on||busy;$('ht-pair').textContent=on?'Paired ✓':'Pair Haze Test';
    const list=$('ht-list');list.replaceChildren();
    for(const t of tips){
      const li=document.createElement('li'),wait=pending.some(p=>p.intent===t.id);
      li.textContent=(t.mine?'To '+t.recipient:'From '+t.sender_nick)+' · 1 PEP · '+(t.state==='simulated'?'Simulated · no funds moved':wait?'receipt saved, waiting for the test server':t.state);
      if(t.mine&&t.state==='open'&&!wait){
        li.append(document.createElement('br'));
        for(const [label,run]of [['Reopen review',()=>reopen(t)],['Cancel tip',()=>cancel(t)]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=run;li.append(b);}
      }
      list.append(li);
    }
    if(!tips.length)list.textContent='None yet.';
    // One card per tip under its chat message, also after LAN Party was closed and opened again.
    for(const x of live())for(const t of tips){
      const row=t.state==='simulated'&&x.rows().get(String(t.message_id))?.row;if(!row||row.querySelector('[data-sim-id="'+t.id+'"]'))continue;
      const card=document.createElement('div');card.className='haze-chat-receipt';card.dataset.simId=t.id;card.textContent=t.sender_nick+' → '+t.recipient+' · 1 PEP · Simulated · no funds moved';row.append(card);
    }
  }
  async function load(){if(loading)return;loading=true;try{tips=await rpc('haze_test_sims',{})||[];pending=await receipts.pending();}catch(e){note(e.message);}finally{loading=false;}paint();}
  function reopen(t){
    if(!window.__phHazeTest.ready())return;
    const x=live().at(-1);if(!x){note('Open LAN Party first.');return;}
    const direct=t.message_id==null,message=direct?{direct:true,user_id:t.recipient_id,nick:t.recipient}:{id:t.message_id,user_id:t.recipient_id,nick:t.recipient,verified:true};
    const draft={...(direct?{p_to:t.recipient_id}:{p_message:t.message_id}),p_amount:t.amount_atomic,p_reaction:t.reaction,p_note:t.note};
    show(false);x.openTip(message,{amount:'1',reaction:t.reaction,note:t.note},{intent:t,draft});
  }
  async function cancel(t){try{await rpc('gry_haze_tip_cancel',{p_id:t.id});receipts.forget(t.id);note('Tip cancelled.');}catch(e){note(e.message);}await load();}
  async function recover(row){
    if(recovering.has(row.intent)||$('ht-hold').checked)return;recovering.add(row.intent);
    try{
      const m=await rpc('haze_test_sim_ack',{p_intent:row.intent,p_receipt:row.receiptId});
      if(m?.simulated===true&&m.intent===row.intent&&m.receiptId===row.receiptId){await receipts.markSynced(row.intent,row.receiptId);for(const x of live())x.settle(row.intent);note('Simulated tip recorded. No funds moved.');}
    }catch(e){note('Receipt kept. Do not tip again. '+e.message);}
    finally{recovering.delete(row.intent);}
  }
  async function recoverAll(){try{for(const row of await receipts.pending())await recover(row);}catch(e){note(e.message);}await load();}
  addEventListener('message',async event=>{
    if(event.origin!==HAZE_TEST)return;
    try{const row=await receipts.receive(event);if(row){if($('ht-hold').checked)note('Receipt saved and held. Untick "Hold receipts" to recover it.');await recover(row);await load();}}
    catch(e){note('Check the existing simulation before retrying. '+e.message);}
  });
  $('ht-hold').onchange=()=>{if(!$('ht-hold').checked)void recoverAll();};
  $('ht-open').hidden=false;$('ht-open').onclick=()=>{show($('ht-panel').hidden);void load();};
  $('ht-pair').onclick=async event=>{
    if(busy||paired())return;
    const x=live().at(-1);if(!x){note('Open LAN Party first.');return;}
    if(frame)drop('');
    busy=true;const panel=document.createElement('iframe');panel.title='Haze Test · simulated tips';panel.className='haze-tip-frame';
    panel.allow='clipboard-write; publickey-credentials-create '+HAZE_TEST+'; publickey-credentials-get '+HAZE_TEST;
    x.host().append(panel);
    try{
      const pairing=preparePondFrame(event,panel,test);note('Approve the pairing in the Haze Test window (within 2 minutes).');paint();
      frame=await pairing;Object.assign(shared,{walletFrame:frame,walletLoaded:Promise.resolve(),walletCaps:null});
      note('Paired. Close this panel and link your test wallet in LAN Party.');for(const y of live())y.refresh();
    }catch(e){if(frame===panel)frame=null;panel.remove();note('Pairing stopped. '+e.message+' Check your Haze Test login and allow the popup.');}
    busy=false;paint();
  };
  setInterval(()=>{if(stored()!==user){location.replace(page);return;}if(frame&&!paired())drop('The wallet frame was reloaded. Pair again.');else if(!$('ht-panel').contains(document.activeElement))paint();},3000);
  setInterval(async()=>{
    if(document.hidden)return;void recoverAll();
    const {data,error}=await sb.rpc('gry_haze_status');if(!error&&data&&!data.enabled){approved=false;drop('Test access ended.');}
  },20000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void recoverAll();});
  void recoverAll();
}

async function main(){
  const cfg=window.PEP_GRY,$=id=>document.getElementById(id),gate=$('ht-gate'),status=$('ht-status'),login=$('ht-login'),out=$('ht-out');
  const origin=location.origin,page='/haze-test/pondos.html';
  try{
    if(new URL(cfg.supabaseUrl).hostname!==TEST_REF+'.supabase.co')throw Error('This page must use the test project.');
    window[STORE]=testStorage(window.localStorage);
    window[STORE].setItem('pondos-haze-quick','1');   // Quick Tips on, for this test page only
    const sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
    const problem=new URLSearchParams(location.search).get('error_description');
    const session=(await sb.auth.getSession()).data.session;
    out.onclick=async()=>{out.disabled=true;await sb.auth.signOut({scope:'local'});location.replace(page);};
    if(!session||session.user.is_anonymous){
      status.textContent=problem||'Private test page. Sign in with the Discord account you use for the Haze test.';
      login.hidden=false;
      login.onclick=async()=>{login.disabled=true;const {error}=await sb.auth.signInWithOAuth({provider:'discord',options:{redirectTo:origin+page}});if(error){status.textContent=error.message;login.disabled=false;}};
      return;
    }
    out.hidden=false;
    // Testers only. The database enforces it as well; this only gives a clear message.
    const {data,error}=await sb.rpc('gry_haze_status');
    if(error)throw Error(error.message);
    if(!data?.enabled){status.textContent='This account is not on the Haze test list.';return;}
    await sb.auth.stopAutoRefresh();   // PondOS refreshes the session itself
    status.textContent='Starting PondOS…';
    history.replaceState(null,'',page+(location.hash||'#lan'));

    await startTools(sb,session.user.id,page);

    const text=async url=>{const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw Error('Could not load '+url);return r.text();};
    const blob=code=>URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    const html=new DOMParser().parseFromString(await text('/meme/index.html'),'text/html');
    const memeSrc=html.querySelector('script[src^="meme.js"]')?.getAttribute('src'),bootSrc=html.querySelector('script[src^="boot.js"]')?.getAttribute('src'),css=html.querySelector('link[rel=stylesheet][href^="meme.css"]')?.getAttribute('href');
    const pricesSrc=html.querySelector('script[src^="../prices.js"]')?.getAttribute('src');
    if(!memeSrc||!bootSrc||!css||!pricesSrc)throw Error('PondOS changed: its files were not found.');
    const meme=await text('/meme/'+memeSrc),tipsPath=/games\/js\/haze-tips\.mjs\?v=[^']*/.exec(meme)?.[0];
    if(!tipsPath)throw Error('PondOS changed: the Haze module was not found.');
    const tips=await text('/'+tipsPath),part=async file=>{
      const path=new RegExp("'\\./("+file.replaceAll('.','\\.')+"\\?v=[^']*)'").exec(tips)?.[1];if(!path)throw Error('PondOS changed: '+file+' was not found.');
      return blob(testHaze(await text('/games/js/'+path),{origin,name:file}));
    };
    const tipsURL=blob(testHaze(tips,{origin,name:'haze-tips.mjs',imports:{'haze-groups.mjs':await part('haze-groups.mjs'),'haze-coins.mjs':await part('haze-coins.mjs')}}));

    // <base> makes the live relative paths work, but "#lan" must stay on this page.
    for(const name of ['replaceState','pushState']){const real=history[name].bind(history);history[name]=(state,title,url)=>real(state,title,typeof url==='string'&&url.startsWith('#')?location.pathname+location.search+url:url);}
    addEventListener('click',event=>{
      const a=event.target.closest?.('a[href]');if(!a||event.defaultPrevented||a.target==='_blank')return;
      const href=a.getAttribute('href');event.preventDefault();
      if(href.startsWith('#'))location.hash=href;else if(new URL(a.href).pathname===page)location.assign(page);
    });
    // An inert service worker: no live push or notifications from here (PondOS still opens #lan by itself).
    Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{controller:null,ready:new Promise(()=>{}),addEventListener(){},removeEventListener(){},startMessages(){},
      getRegistration:async()=>undefined,getRegistrations:async()=>[],register:()=>Promise.reject(Error('Notifications are off on the test page.'))}});

    const style=document.createElement('link');style.rel='stylesheet';style.href=css;
    await new Promise((ok,no)=>{style.onload=ok;style.onerror=()=>no(Error('PondOS styles did not load.'));document.head.append(style);});
    html.querySelectorAll('script,noscript').forEach(x=>x.remove());
    gate.before(...[...html.body.childNodes].map(x=>document.importNode(x,true)));
    const run=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(Error('PondOS did not start.'));document.head.append(s);});
    await run(blob('(function(localStorage){\n'+await text('/meme/'+bootSrc)+'\n})(window.'+STORE+');'));
    await run(pricesSrc);
    await run(blob(testMeme(meme,{origin,key:cfg.supabaseKey,src:origin+'/meme/'+memeSrc,tips:tipsURL})));
    gate.hidden=true;
  }catch(error){gate.hidden=false;status.textContent='Test page stopped: '+error.message;}
}
if(globalThis.document?.getElementById('ht-gate'))main();
