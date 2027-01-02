// Owner-reviewed rollout switch. No Haze network requests or UI when disabled.
// Open for everyone since 2026-11-19 (owner: "zdejmij betę"). Access is still decided on the server:
// games.haze_settings (enabled, beta_only=false) in SQL and HAZE_ACCESS=all in the haze-wallet Edge Function.
// Every action needs a Discord sign-in, and every tip is confirmed on chain by the server.
import {createHazeGroups,HAZE_GROUPS_ENABLED} from './haze-groups.mjs?v=20270102gone';
import {createHazeCoins} from './haze-coins.mjs?v=20261220link';
export const HAZE_TIPS_ENABLED = true;
// Owner diagnostics: a browser that opened any page with ?haze=check shows the "Server check" button
// (?haze=off hides it). Visibility only; the check itself needs a signed-in account the server allows.
export function hazeCheck(win=globalThis.window) {
  try{
    const q=new URLSearchParams(win.location.search).get('haze');
    if(q==='check')win.localStorage.setItem('pondos-haze-check','1');
    if(q==='off')win.localStorage.removeItem('pondos-haze-check');
    return win.localStorage.getItem('pondos-haze-check')==='1';
  }catch{return false;}
}
export const HAZE_ORIGIN = 'https://hazewallet.com';
const REACTIONS = Object.freeze({heart:'💚',applause:'👏',rocket:'🚀'});
const HASH=/^[a-f0-9]{64}$/, UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export function amountAtomic(text) {
  if(typeof text!=='string'||!/^(0|[1-9][0-9]{0,5})(\.[0-9]{1,8})?$/.test(text))throw Error('Enter a native PEP amount with up to 8 decimal places.');
  const [whole,fraction='']=text.split('.'), value=BigInt(whole)*100000000n+BigInt(fraction.padEnd(8,'0'));
  if(value<100000000n||value>10000000000000n)throw Error('Choose between 1 and 100000 PEP, plus the network fee.');
  return value.toString();
}
export function formatAtomic(value) {
  if(typeof value!=='string'||!/^[1-9][0-9]{0,19}$/.test(value))throw Error('Invalid tip amount.');
  const n=BigInt(value),fraction=(n%100000000n).toString().padStart(8,'0').replace(/0+$/,'');
  return String(n/100000000n)+(fraction?'.'+fraction:'');
}
export function tipURL(intent) {
  if(!intent||!UUID.test(intent.id)||!/^P[1-9A-HJ-NP-Za-km-z]{33}$/.test(intent.sender)||
      !/^P[1-9A-HJ-NP-Za-km-z]{33}$/.test(intent.address)||intent.sender===intent.address||!Object.hasOwn(REACTIONS,intent.reaction))throw Error('The tip details are incomplete.');
  const amount=formatAtomic(intent.amount_atomic);amountAtomic(amount);
  const url=new URL('/assets/tip.html',HAZE_ORIGIN);
  url.hash=new URLSearchParams({'haze-tip':'1',asset:'PEP',address:intent.address,amount,
    recipient:String(intent.recipient||'Fren').slice(0,60),platform:'PepecoinHub',note:String(intent.note||'').slice(0,160),
    reaction:intent.reaction,intent:intent.id,sender:intent.sender,expires:new Date(intent.expires_at).toISOString()}).toString();
  return url.href;
}
// "/tip Lemon 500 pepe", "/tip @Jurek 2,5 pep thanks!" -> {nick, amount, note}. null when the text is not a /tip command.
// names: nicks that are here now, so a nick with spaces ("/tip @Slightly Stoopid 10") or digits is read whole.
export const TIP_USAGE='Usage: /tip @nick amount [pepe] [note], e.g. /tip @Lemon 500 pepe';
export function parseTipCommand(text,names=[]) {
  const match=/^\/tip(?:\s+([\s\S]*))?$/i.exec(String(text||'').trim());
  if(!match)return null;
  const said=(match[1]||'').trim().replace(/^@\s*/,''),low=said.toLowerCase();
  const name=names.map(x=>String(x||'')).filter(x=>x&&low.startsWith(x.toLowerCase()+' ')).sort((a,b)=>b.length-a.length)[0];
  const parts=name?[name,...said.slice(name.length).trim().split(/\s+/).filter(Boolean)]:said.split(/\s+/).filter(Boolean);
  if(parts.length<2)throw Error(TIP_USAGE);
  const nick=parts[0],amountText=parts[1].replace(/pepe?$/i,'').replace(',','.');
  let rest=parts.slice(2);if(rest[0]&&/^pepe?$/i.test(rest[0]))rest=rest.slice(1);
  if(!nick||!amountText)throw Error(TIP_USAGE);
  return {nick,amount:formatAtomic(amountAtomic(amountText)),note:rest.join(' ').slice(0,160)};
}
export function submissionMatches(event,flight) {
  const data=event?.data;
  return !!flight&&event.origin===HAZE_ORIGIN&&event.source===(flight.source||flight.popup)&&data?.type==='haze:tip-submitted'&&
    data.version===1&&data.intent===flight.intent.id&&typeof data.txid==='string'&&HASH.test(data.txid);
}

// messageTips:false (PondOS) moves the 💚 Tip button from every message to the fren card (tipFor), so the
// conversation stays readable (Lemon, 2026-11-20). The Games lobby has no fren card and keeps the buttons.
// frogPost:true (PondOS with PepeGochi) also tips a chosen fren with no chat message: gry_haze_tip_to
// (update_pepegochi_post.sql). The payment is checked and confirmed exactly like a chat tip.
// withGroups:false (a Frog Post sender outside LAN Party) skips group tips and their drop feed polling.
// Haze Quick Tips (one-tap review from the composer). Off for everyone until the joint test with Haze passes:
// a browser that opened any page with ?haze=quick uses it (?haze=noquick turns it off again). Flip
// HAZE_QUICK_FOR_ALL to true to release it. Without it the composer works exactly as before (no Haze preload).
export const HAZE_QUICK_FOR_ALL = false;
export function hazeQuick(win=globalThis.window) {
  if(HAZE_QUICK_FOR_ALL)return true;
  try{
    const q=new URLSearchParams(win.location.search).get('haze');
    if(q==='quick')win.localStorage.setItem('pondos-haze-quick','1');
    if(q==='noquick')win.localStorage.removeItem('pondos-haze-quick');
    return win.localStorage.getItem('pondos-haze-quick')==='1';
  }catch{return false;}
}
// One Haze dialog and wallet frame per page, shared by every chat window (owner, 2026-12-15): closing LAN Party
// used to remove the frame, and with it Haze's Quick Tips window (a second tip a minute later asked for the
// password again). The frame now stays loaded for the whole page; each chat window only borrows the dialog.
const SHARED=new WeakMap();
function sharedWallet(doc){let s=SHARED.get(doc);if(!s){s={dialog:null,walletHost:null,walletFrame:null,walletLoaded:null,walletCaps:null,owner:null};SHARED.set(doc,s);}return s;}
export function createHazeTips({rpc,invoke,session,login,notify,chatLog=null,chatInput=null,messageTips=true,frogPost=false,withGroups=true,guestJoin=null,howto=null,people=null,enabled=HAZE_TIPS_ENABLED,document:doc=globalThis.document,window:win=globalThis.window}={}) {
  if(!enabled)return null;
  const node=(tag,attrs={},...children)=>{
    const value=doc.createElement(tag);
    for(const [key,content]of Object.entries(attrs)){if(key.startsWith('on'))value.addEventListener(key.slice(2),content);else if(content!=null)value.setAttribute(key,String(content));}
    for(const child of children.flat())if(child!=null)value.append(typeof child==='string'?doc.createTextNode(child):child);
    return value;
  };
  if(!doc.querySelector('[data-haze-tip-style]'))doc.head.append(node('link',{rel:'stylesheet',href:new URL('../haze-tips.css?v=20270102gone',import.meta.url).href,'data-haze-tip-style':'1'}));
  let destroyed=false,dialog=null,wallet=null,owner=null,syncAt=0,syncing=false,initial=true,linkButton=null;
  let activeView=null,walletHost=null,walletFrame=null,walletLoaded=null,walletCaps=null;
  const shared=sharedWallet(doc);
  // Adopt the page's dialog and wallet frame if an earlier chat window already opened them.
  function adopt(){
    if(shared.dialog&&!shared.dialog.isConnected)Object.assign(shared,{dialog:null,walletHost:null,walletFrame:null,walletLoaded:null,walletCaps:null,owner:null});
    dialog=shared.dialog;walletHost=shared.walletHost;walletFrame=shared.walletFrame;walletLoaded=shared.walletLoaded;walletCaps=shared.walletCaps;
  }
  adopt();
  const me={endView:()=>endView()};
  let linkChallenge=null,linkChallengeFlight=null,authView=null;
  const walletBase=HAZE_ORIGIN+'/widget.html?haze-chat=1',queueKey='ph-haze-submitted-v1';
  const messages=new Map(),receivers=new Map(),flights=new Map(),rendered=new Map(),seenReceipts=new Set(),timers=new Set();
  const currentUser=()=>{const user=session()?.user;return user&&!user.is_anonymous?user.id:null;};
  hazeQuick(win); // remember ?haze=quick / ?haze=noquick as soon as the chat loads, not only when a tip opens
  // The identifier scopes a user's Haze preference. It grants no authority.
  // Keep raw account and wallet identifiers out of the preference record.
  const scopeKey='ph-haze-tip-scope-v1',scopeEvent='ph-haze-tip-scope-changed';
  const isId=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
  const randomId=()=>Array.from(win.crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  let activeLink=null;
  function linkRecord(){
    try{return JSON.parse(win.localStorage.getItem(scopeKey)||'null');}catch{return null;}
  }
  function invalidateLink(){
    const old=activeLink;activeLink=null;
    if(old)walletFrame?.contentWindow?.postMessage({type:'haze:tip-unlink',version:1,linkId:old.id},HAZE_ORIGIN);
    if(activeView?.quickId)activeView.close();
  }
  function rotateLink(){
    invalidateLink();
    try{win.localStorage.removeItem(scopeKey);win.dispatchEvent(new Event(scopeEvent));}catch{}
  }
  function checkLink(){
    if(activeLink&&linkRecord()?.id!==activeLink.id)invalidateLink();
  }
  win.addEventListener('storage',checkLink);
  win.addEventListener(scopeEvent,checkLink);
  async function linkScope(user,sender,view){
    const epoch=wallet?.link_id??wallet?.linked_at??null;
    const payload=new TextEncoder().encode(JSON.stringify([user,sender,epoch]));
    const scope=Array.from(new Uint8Array(await win.crypto.subtle.digest('SHA-256',payload)),v=>v.toString(16).padStart(2,'0')).join('');
    if(!view.active()||currentUser()!==user||owner!==user||wallet?.address!==sender)return null;
    let record=linkRecord();
    if(record?.scope!==scope||!isId(record.id)){
      record={scope,id:randomId()};
      win.localStorage.setItem(scopeKey,JSON.stringify(record));
      win.dispatchEvent(new Event(scopeEvent));
    }
    if(!view.active()||linkRecord()?.id!==record.id)return null;
    activeLink={id:record.id,user,sender,epoch};
    return record.id;
  }
  const signed=()=>{if(!currentUser()){login?.();throw Error('Sign in with Discord first.');}};
  // A little party for the fren who just got PEP (a direct tip or a confirmed drop): a banner over the chat and
  // PEP coins and hearts floating up. Once per tip or drop in this browser; reduced motion keeps only the banner.
  const partyKey='ph-haze-celebrated-v1';
  const partied=new Set((()=>{try{const v=JSON.parse(win.localStorage.getItem(partyKey)||'[]');return Array.isArray(v)?v.slice(-200):[];}catch{return [];}})());
  function celebrate(key,{amount,from,anchor}={}){
    if(destroyed||partied.has(key))return;partied.add(key);
    try{win.localStorage.setItem(partyKey,JSON.stringify([...partied].slice(-200)));}catch{}
    anchor?.classList?.add('haze-for-me');
    const box=chatLog?.getBoundingClientRect?.();if(!box||!box.width||!doc.body)return;
    const calm=win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const layer=node('div',{class:'haze-party','aria-hidden':'true'});
    layer.style.cssText='left:'+box.left+'px;top:'+box.top+'px;width:'+box.width+'px;height:'+box.height+'px';
    const banner=node('div',{class:'haze-party-banner'},
      node('span',{class:'haze-party-title'},'PEP RECEIVED'),
      node('b',{},'+'+amount+' PEP'),node('span',{class:'haze-party-from'},from?'from '+from:'for you'));
    layer.append(banner);
    if(!calm)for(let i=0;i<18;i++){
      const bit=node('i',{class:i%3?'haze-party-coin':'haze-party-heart'},i%3?'':'♥');
      bit.style.cssText='left:'+(4+Math.random()*92)+'%;animation-delay:'+(Math.random()*0.9).toFixed(2)+'s;--drift:'+Math.round(Math.random()*60-30)+'px';
      layer.append(bit);
    }
    doc.body.append(layer);
    const said=node('p',{role:'status',class:'haze-sr'},'You received '+amount+' PEP'+(from?' from '+from:''));layer.after(said);
    const t=setTimeout(()=>{timers.delete(t);layer.remove();said.remove();},calm?3200:3600);timers.add(t);
  }
  const groups=createHazeGroups({node,doc,win,rpc,invoke,modal,ensureWallet,currentUser,formatAtomic,amountAtomic,chatLog:()=>chatLog,chatInput:()=>chatInput,origin:HAZE_ORIGIN,wallet:()=>wallet,refreshWallet:refresh,capabilities:()=>walletCaps,hideWallet:()=>{if(walletHost)walletHost.hidden=true;},login,connect,notify,messageTips,celebrate,guestJoin,howto},{enabled:withGroups&&HAZE_GROUPS_ENABLED});
  // Other Scrypt coins (DOGE, LTC): null unless this browser opened ?haze=coins. PEP tips below never depend on it.
  const coins=createHazeCoins({node,doc,win,rpc,invoke,ensureWallet,frameRequest,capabilities:()=>walletCaps,currentUser,notify,origin:HAZE_ORIGIN,messages});
  function endView(){
    const view=activeView;activeView=null;view?.controller.abort();if(walletHost)walletHost.hidden=true;
    const target=walletFrame?.contentWindow;
    if(view && authView===view){
      authView=null;
      if(target)void frameRequest(walletFrame,'disconnect',{},1500).catch(()=>{});
    }
    if(target){target.postMessage({type:'haze:tip-cancel',version:1},HAZE_ORIGIN);target.postMessage({type:'haze:hidden'},HAZE_ORIGIN);}
    if(view?.oldFocus?.isConnected)view.oldFocus.focus();
  }
  function modal(title) {
    if(activeView)endView();
    if(shared.owner&&shared.owner!==me)shared.owner.endView();
    shared.owner=me;adopt();
    ensureDialog();
    const controller=new AbortController(),d=dialog,body=d.querySelector('.haze-tip-body'),status=d.querySelector('.haze-tip-status');
    body.replaceChildren();status.textContent='';d.querySelector('h2').textContent=title;d.setAttribute('aria-label',title);walletHost.hidden=true;
    const view={d,body,status,controller,signal:controller.signal,oldFocus:doc.activeElement,active:()=>!destroyed&&activeView===view&&!controller.signal.aborted};
    view.close=()=>{if(view.active()){endView();d.close();}};
    activeView=view;if(!d.open)d.showModal();return view;
  }
  function ensureDialog(){
    if(!dialog){
      dialog=node('dialog',{class:'haze-tip-dialog'});
      const close=node('button',{type:'button',class:'haze-tip-close','aria-label':'Close Haze dialog',onclick:()=>{shared.owner?.endView();shared.dialog?.close();}},'×');
      walletHost=node('div',{class:'haze-tip-wallet',hidden:''});
      dialog.append(node('header',{},node('strong',{},'◇ Haze Wallet'),close),node('h2'),node('div',{class:'haze-tip-body'}),walletHost,node('p',{role:'status',class:'haze-tip-status'}));
      // Keep the wallet's browsing context alive, respecting its normal lock
      // policy. A later tip can reuse the wallet; no key reaches this page.
      const own=dialog;own.addEventListener('close',()=>{if(!own.open)shared.owner?.endView();});doc.body.append(dialog);
      Object.assign(shared,{dialog,walletHost});
    }
  }
  // Quick Tips (owner, 2026-12-15): the composer gives Haze 3.5 s to arm the one-tap strip. A phone loading Haze cold
  // for the first tip took longer, fell back to the normal review in a new Haze tab and asked for the password, while
  // later tips (Haze already loaded) went through with one tap. So the page loads Haze in the background as soon as
  // a linked player opens the chat with ?haze=quick, and the first tip finds it ready.
  let warming=false;
  function warmWallet(){
    if(warming||destroyed||!wallet?.address||!hazeQuick(win)||(walletFrame&&walletCaps))return;
    warming=true;adopt();ensureDialog();
    const view={active:()=>!destroyed,signal:new AbortController().signal};
    void ensureWallet(view,true).catch(()=>{}).finally(()=>{warming=false;});
  }
  async function ensureWallet(view,background=false){
    if(!walletFrame){
      walletFrame=node('iframe',{title:'Secure Haze Wallet',class:'haze-tip-frame',referrerpolicy:'no-referrer',allow:`clipboard-write; publickey-credentials-create ${HAZE_ORIGIN}; publickey-credentials-get ${HAZE_ORIGIN}`});
      walletLoaded=new Promise((resolve,reject)=>{walletFrame.onload=resolve;walletFrame.onerror=()=>reject(Error('Haze could not be loaded.'));});
      walletFrame.src=walletBase;walletHost.append(walletFrame);
      Object.assign(shared,{walletFrame,walletLoaded,walletCaps:null});
    }
    if(!background)walletHost.hidden=false;
    await walletLoaded;
    if(!view.active())throw Error('Wallet review canceled.');
    if(!walletCaps){
      for(let i=0;i<12&&view.active();i++){
        try{walletCaps=await frameRequest(walletFrame,'capabilities',{},1500,view.signal);if(shared.walletFrame===walletFrame)shared.walletCaps=walletCaps;break;}catch{}
      }
    }
    if(walletCaps?.authentication!=='haze-auth-v1'||walletCaps.chatTipProtocol!==1||walletCaps.chatTipInline!==1)throw Error('This Haze build does not support chat tips yet. Open the updated Haze web wallet and try again.');
    if(!view.active())throw Error('Wallet review canceled.');
    walletFrame.contentWindow.postMessage({type:'haze:open'},HAZE_ORIGIN);
    return walletFrame;
  }
  function paintButton(){if(linkButton)linkButton.textContent=wallet?.address?'◇ Haze linked ✓':'◇ Link Haze for tips';}
  async function refresh() {
    const user=currentUser();
    if(owner&&owner!==user)rotateLink();
    owner=user;wallet=null;paintButton();groups?.setWalletLoading(!!user);
    if(!user||destroyed)return;
    try{
      const value=await rpc('gry_haze_status',{});
      if(owner===user&&currentUser()===user&&!destroyed){
        if(!value?.address||activeLink&&(value.address!==activeLink.sender||activeLink.epoch!==(value.link_id??value.linked_at??null)))rotateLink();
        wallet=value;paintButton();restoreQueue();void groups?.sync(true);warmWallet();void coins?.refresh();
      }
    }catch{}finally{groups?.setWalletLoading(false);}
  }
  async function frameRequest(frame,method,params,timeout=10000,signal) {
    return new Promise((resolve,reject)=>{
      const id=win.crypto.randomUUID().replaceAll('-','');
      const cleanup=()=>{clearTimeout(timer);win.removeEventListener('message',receive);signal?.removeEventListener('abort',abort);};
      const abort=()=>{cleanup();reject(Error('Wallet connection canceled.'));};
      const receive=event=>{
        if(event.origin!==HAZE_ORIGIN||event.source!==frame.contentWindow||event.data?.type!=='haze:response'||event.data.version!==1||event.data.id!==id)return;
        cleanup();event.data.error?reject(Object.assign(Error(event.data.error.message||'Haze declined the request.'),{code:event.data.error.code})):resolve(event.data.result);
      };
      const timer=setTimeout(()=>{cleanup();reject(Error('Haze did not answer in time. Please try again.'));},timeout);
      win.addEventListener('message',receive);
      if(signal?.aborted){abort();return;}signal?.addEventListener('abort',abort,{once:true});
      frame.contentWindow.postMessage({type:'haze:request',version:1,id,method,params},HAZE_ORIGIN);
    });
  }
  function getLinkChallenge(user){
    // Reuse a cached request only while at least 2 minutes remain: an older one could expire in Haze before the
    // person unlocks the wallet and approves ("This sign-in challenge is invalid or expired", HRRB 2026-12-09).
    if(linkChallenge?.user===user && Date.parse(linkChallenge.value.expiresAt)>Date.now()+120000)return Promise.resolve(linkChallenge.value);
    if(linkChallengeFlight?.user===user)return linkChallengeFlight.promise;
    const flight={user};
    flight.promise=rpc('gry_haze_link_begin',{}).then(value=>{
      if(!destroyed && currentUser()===user && linkChallengeFlight===flight)linkChallenge={user,value};
      return value;
    }).finally(()=>{if(linkChallengeFlight===flight)linkChallengeFlight=null;});
    linkChallengeFlight=flight;
    return flight.promise;
  }
  async function connect(afterLinked) {
    try{signed();}catch{return;}
    const user=currentUser(),view=modal(wallet?.address?'Your linked Haze wallet':'Link Haze Wallet');
    view.body.append(node('p',{},'Link your public native PEP address so frens can tip you. PepecoinHub never receives your password or private keys. Linking cannot spend your funds.'));
    if(wallet?.address){
      view.body.append(node('code',{class:'haze-tip-address'},wallet.address),node('p',{},'Haze Linked ✓ · Your public address is available for message tips.'),
        node('button',{type:'button',class:'haze-tip-secondary',onclick:async()=>{try{rotateLink();await rpc('gry_haze_unlink',{});await refresh();view.close();}catch(error){view.status.textContent=error.message;}}},'Unlink wallet'));
    }
    const approve=node('button',{type:'button',class:'haze-tip-primary'},wallet?.address?'Link a different wallet':'Continue with Haze Wallet');
    view.body.append(approve,node('a',{href:HAZE_ORIGIN+'/widget.html?standalone=1',target:'_blank',rel:'noopener noreferrer',class:'haze-tip-secondary'},'Open Haze Wallet ↗'));
    if(coins&&wallet?.address)void coins.refresh().then(()=>{if(view.active()){const box=coins.linkSection(view,()=>void connect(afterLinked));if(box)view.body.append(box);}});
    approve.onclick=async()=>{
      approve.disabled=true;
      view.status.textContent='Checking your wallet-link request…';
      let challenge;
      try{
        challenge=await getLinkChallenge(user);
        if(currentUser()!==user||!view.active())return;
        const frame=await ensureWallet(view);
        if(currentUser()!==user||!view.active())return;
        await frameRequest(frame,'disconnect',{},1500,view.signal);
        if(currentUser()!==user||!view.active())return;
        view.status.textContent='Approve the public-address connection inside Haze.';
        authView=view;
        let result;
        try{result=await frameRequest(frame,'authenticate',{challenge},300000,view.signal);}
        finally{if(authView===view)authView=null;}
        if(currentUser()!==user||!view.active())return;
        // Submission may consume the proof even if the server response is lost.
        if(linkChallenge?.value===challenge)linkChallenge=null;
        rotateLink();
        const linked=await invoke({action:'link',proof:result.proof});
        if(currentUser()!==user||!view.active())return;
        wallet={address:linked.address,link_id:linked.link_id,linked_at:linked.linked_at};paintButton();invalidate();void sync();
        // Stay open with a clear result: closing at once looked like a flashing dialog to testers (2026-11-16).
        if(typeof afterLinked==='function')void afterLinked();
        else{walletHost.hidden=true;view.status.textContent='';
          view.body.replaceChildren(node('p',{},'✅ Haze Linked! Frens can now tip this public address. Your passport gets the Haze Linked stamp.'),
            node('code',{class:'haze-tip-address'},linked.address),node('button',{type:'button',class:'haze-tip-primary',onclick:()=>view.close()},'Done'));}
      }catch(error){
        if(['EXPIRED','INVALID_CHALLENGE'].includes(error.code)&&linkChallenge?.value===challenge)linkChallenge=null;
        if(!view.active())return;
        // Keep the Haze window visible once it has loaded: a missing or locked wallet is created, restored or
        // unlocked right there, then Continue is pressed again (tester on iPhone, 2026-11-16).
        if(!walletCaps)walletHost.hidden=true;
        view.status.textContent=error.message+(walletCaps?' If Haze shows Create, Restore or Unlock below, do that in this window (not in a separate tab), then press Continue again.':'');
        approve.disabled=false;}
    };
  }
  // Owner diagnostics: a phone-friendly check that the haze-wallet Edge Function can read the configured indexer.
  async function serverCheck() {
    try{signed();}catch{return;}
    const view=modal('Haze server check');
    // Optional txid: some indexers (e.g. a proxy without Blockbook's status page) cannot find a recent block
    // themselves. Tips only need genesis + transaction + funding output, which a pasted txid checks exactly.
    const txid=node('input',{type:'text',maxlength:'64',inputmode:'text',autocapitalize:'off',spellcheck:'false',
      placeholder:'Optional: any transaction ID from pepeblocks.com','aria-label':'Transaction ID for the server check'});
    const run=node('button',{type:'button',class:'haze-tip-primary'},'Run check');
    const out=node('div');
    view.body.append(node('p',{},'Checks that the PepecoinHub server can read the Pepecoin indexer. Leave the field empty, or paste the ID (64 characters) of any ordinary transaction, e.g. from pepeblocks.com.'),txid,run,out);
    run.onclick=async()=>{
      const value=txid.value.trim().toLowerCase();
      if(value&&!HASH.test(value)){view.status.textContent='A transaction ID has exactly 64 characters (0-9, a-f).';return;}
      run.disabled=true;out.textContent='';view.status.textContent='Asking the PepecoinHub server to read the Pepecoin indexer…';
      try{
        const r=await invoke(value?{action:'preflight',txid:value}:{action:'preflight'});
        const ok=r.genesis_ok===true&&r.outputs>0&&r.block_ok===true&&typeof r.prevout?.value==='string';
        out.append(node('p',{},ok?'✅ Indexer OK: mainnet genesis, a transaction and its funding output were read from the server.':'⚠️ The server answered, but something is missing. Do not test payments yet.'),
          node('code',{class:'haze-tip-address'},JSON.stringify(r,null,1)));
        view.status.textContent='';
      }catch(error){if(view.d.isConnected)view.status.textContent='❌ '+error.message+(value?'':' · Tip: paste a transaction ID and run again.');}
      finally{run.disabled=false;}
    };
  }

  function mount(parent){linkButton=node('button',{type:'button',class:'haze-wallet-link',onclick:connect},'◇ Link Haze for tips');parent.append(linkButton);
    if(hazeCheck(win))parent.append(node('button',{type:'button',class:'haze-wallet-link',onclick:()=>void serverCheck()},'◇ Server check'));
    groups?.mount(parent);void refresh();}
  function paintReceiver(value){
    const available=receivers.get(value.message.user_id);
    value.badge.hidden=available!==true;value.action.disabled=available!==true&&!coins?.receives(value.message.user_id);
    value.action.textContent=available===true?'💚 Tip':available===false?'Wallet not linked':'Checking wallet…';
    value.action.setAttribute('aria-label',available===true?'Tip '+value.message.nick+' with Haze':available===false?value.message.nick+' has not linked a receiving wallet':'Checking '+value.message.nick+'’s receiving wallet');
    value.action.title=available===false?value.message.nick+' needs to link a receiving wallet before they can receive tips.':available===true?'Send a native PEP tip with Haze':'Checking whether this fren can receive tips.';
  }
  function bindMessage(row,message) {
    if(!message.verified||!UUID.test(message.user_id||'')||!Number.isSafeInteger(Number(message.id)))return;
    const id=String(message.id);if(messages.get(id)?.row===row)return;
    const badge=node('span',{class:'haze-linked-badge',title:'Receiving wallet linked with Haze',hidden:''},'◇');
    const action=node('button',{type:'button',class:'haze-message-tip','aria-label':'Tip '+message.nick+' with Haze',onclick:()=>void openTip(message)},'💚 Tip');
    row.append(badge);if(messageTips&&message.user_id!==currentUser())row.append(action);
    const value={row,message,badge,action};messages.set(id,value);paintReceiver(value);
    if(!receivers.has(message.user_id))invalidate();
  }
  // /tip in the chat box: the recipient is the newest visible message by that nick, so the server checks it
  // exactly like the Tip button. Returns false (not /tip), 'opened' or 'error' (the text stays in the box).
  function command(text) {
    const drop=groups?.command(text);if(drop)return drop;
    const coinTip=coins?.command(text);
    if(coinTip){
      const key=coinTip.nick.toLowerCase(),found=[];
      for(const value of messages.values())if(value.row.isConnected&&String(value.message.nick||'').toLowerCase()===key)found.push(value.message);
      if(!found.length||new Set(found.map(m=>m.user_id)).size>1){notify?.('Tap '+coinTip.nick+'’s name and use 💚 Tip to send '+coinTip.asset+'.');return 'error';}
      if(found[0].user_id===currentUser()){notify?.('You cannot tip yourself.');return 'error';}
      void openTip(found.reduce((a,b)=>Number(b.id)>Number(a.id)?b:a),{amount:coinTip.amount,note:coinTip.note,asset:coinTip.asset});
      return 'opened';
    }
    let parsed;
    // frens on screen first, then frens who are online but have not written lately (owner, 2 Jan 2027)
    const online=(people?.()||[]).filter(p=>p&&UUID.test(p.user_id||'')&&p.nick),near=[...new Set([...[...messages.values()].filter(v=>v.row.isConnected).map(v=>String(v.message.nick||'')),...online.map(p=>String(p.nick))].filter(Boolean))];
    try{parsed=parseTipCommand(text,near);}catch(error){notify?.(error.message);return 'error';}
    if(!parsed)return false;
    const key=parsed.nick.toLowerCase(),found=[];
    for(const value of messages.values())if(value.row.isConnected&&String(value.message.nick||'').toLowerCase()===key)found.push(value.message);
    const who=new Set(found.map(message=>message.user_id)),idle=found.length?[]:online.filter(p=>String(p.nick).toLowerCase()===key);
    if(idle.length===1&&idle[0].user_id===currentUser()){notify?.('You cannot tip yourself.');return 'error';}
    if(idle.length===1&&frogPost){tipUser(idle[0].user_id,idle[0].nick,parsed);return 'opened';}
    // a short name never picks somebody by itself (money): it only asks back
    const like=found.length||key.length<3?[]:near.filter(x=>x.toLowerCase().startsWith(key)).slice(0,3);
    if(like.length){notify?.('No '+parsed.nick+' here. Did you mean '+like.map(x=>'@'+x).join(' or ')+'?');return 'error';}
    const where=messageTips?'use 💚 Tip on their message':'tap their name and use 💚 Tip';
    if(!found.length){notify?.('No recent verified message from '+parsed.nick+' here. Tip them after they write, or '+where+'.');return 'error';}
    if(who.size>1){notify?.('Several frens use the name '+parsed.nick+'. Tap the right name and use 💚 Tip.');return 'error';}
    if(found[0].user_id===currentUser()){notify?.('You cannot tip yourself.');return 'error';}
    void openTip(found.reduce((a,b)=>Number(b.id)>Number(a.id)?b:a),parsed);
    return 'opened';
  }
  // The fren card's Tip button. A tip is tied to one chat message on the server, so it uses that fren's newest
  // message on screen. state: 'self', 'none' (no message here yet), 'unlinked', 'checking' or 'linked'.
  // With frogPost a fren with no message here can still be tipped ('post'): the server checks their wallet.
  function tipFor(userId,nick=''){
    let message=null;
    for(const value of messages.values())if(value.row.isConnected&&value.message.user_id===userId&&(!message||Number(value.message.id)>Number(message.id)))message=value.message;
    const state=userId===currentUser()?'self':!message?(frogPost&&UUID.test(userId||'')?'post':'none'):receivers.get(userId)===true?'linked':receivers.get(userId)===false?'unlinked':'checking';
    return {state,open:()=>{if(state==='post')void tipUser(userId,nick);else if(message&&state!=='self')void openTip(message);}};
  }
  // Frog Post: a tip for a chosen Discord fren (a Passport, a fren card), not tied to a chat message.
  function tipUser(userId,nick,preset={}){
    if(!frogPost||!UUID.test(userId||'')||userId===currentUser())return false;
    void openTip({direct:true,user_id:userId,nick:String(nick||'Fren').slice(0,40)},preset);return true;
  }
  // PEP Spotted (owner, 2 Dec 2026): a guest's live find carries the PEP address the guest left for tips. A guest has
  // no Haze link, so the intent comes from gry_haze_tip_spotted with the find's id: the server reads the address from
  // the find itself (never from this page) and the payment is checked and confirmed exactly like any other tip.
  function tipSpot(spotId,nick){
    if(!Number.isSafeInteger(spotId)||spotId<1)return false;
    void openTip({direct:true,spot:spotId,nick:String(nick||'Fren').slice(0,40)});return true;
  }
  // PEPSTATION (owner, 27 Dec 2026): a tip for the creator of a game, by the id of the game. Same road as tipSpot:
  // gry_haze_tip_game reads the address on the server.
  function tipGame(gameId,nick){
    if(!Number.isSafeInteger(gameId)||gameId<1)return false;
    void openTip({direct:true,game:gameId,nick:String(nick||'Fren').slice(0,40)});return true;
  }
  async function openTip(message,preset={},prepared=null) {
    try{signed();}catch{return;}
    if(owner!==currentUser()||!wallet?.address)await refresh();
    if(!wallet?.address){await connect(()=>openTip(message,preset));return;}
    const game=Number.isSafeInteger(message.game)?message.game:null,spot=game||(Number.isSafeInteger(message.spot)?message.spot:null);
    const user=currentUser(),direct=message.direct===true,view=modal(spot?'💚 Tip '+message.nick+(game?' for this game':' for this find'):direct?'🐸 Frog Post for '+message.nick:'Make '+message.nick+'’s day');
    const form=node('form'),amount=node('input',{type:'text',inputmode:'decimal',value:preset.amount||'10','aria-label':'Tip amount in native PEP',maxlength:'15'});
    const presets=node('div',{class:'haze-tip-presets'});
    for(const value of ['1','10','100','1000'])presets.append(node('button',{type:'button',onclick:()=>{amount.value=value;}},value+' PEP'));
    const reactions=node('select',{'aria-label':'Tip reaction'});
    for(const [value,label]of Object.entries(REACTIONS))reactions.append(node('option',{value},label+' '+({heart:'Much love',applause:'Well played',rocket:'Let’s go'})[value]));
    if(Object.hasOwn(REACTIONS,preset.reaction))reactions.value=preset.reaction;
    const note=node('input',{type:'text',maxlength:'160',placeholder:'Thanks for the help!','aria-label':'Optional tip note',value:preset.note||''});
    const submit=node('button',{type:'submit',class:'haze-tip-primary'},'Review tip in Haze');
    const coinSelect=!spot&&!direct&&coins?coins.picker(message,preset):null;
    form.append(node('p',{},game?'Straight from your linked Haze wallet to '+message.nick+', who made this game. You approve the payment and network fee in Haze.':spot?'Straight from your linked Haze wallet to the PEP address '+message.nick+' left with this find. You approve the payment and network fee in Haze.':direct?'Your PepeGochi carries it to '+message.nick+'. The PEP goes straight from your linked Haze wallet to theirs; you approve the payment and network fee in Haze.':'A direct tip from your linked Haze wallet. You approve the payment and network fee in Haze.'),presets,
      ...(coinSelect?[node('label',{},'Coin',coinSelect)]:[]),
      node('label',{},'Native Pepecoin (PEP)',amount),node('label',{},'Make it a moment',reactions),node('label',{},'A little note (optional)',note),submit);
    view.body.append(form,node('small',{},'Powered by Haze Wallet · No site balance or deposit.'));
    view.restoreTip=()=>{
      if(currentUser()===user)void openTip(message,{amount:amount.value,note:note.value,reaction:reactions.value},prepared);
    };
    const quickOn=hazeQuick(win);
    let quick=null,arming=quickOn;
    if(quickOn){submit.disabled=true;submit.textContent='Preparing Haze…';}
    const timer=quickOn?setTimeout(()=>{if(arming&&view.active())fallback('');},walletCaps?3500:8000):null;  // a cold Haze gets longer
    view.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
    function fallback(detail){
      if(!view.active())return;
      clearTimeout(timer);arming=false;quick=null;view.quickId=null;
      walletFrame?.contentWindow?.postMessage({type:'haze:tip-cancel',version:1},HAZE_ORIGIN);
      walletFrame?.style?.removeProperty('height');
      walletHost.hidden=true;
      submit.textContent='Review tip in Haze';submit.hidden=false;submit.disabled=false;
      if(!form.isConnected)view.body.prepend(form);
      view.status.textContent=detail;
    }
    function validLink(q){
      return view.active()&&quick===q&&user===currentUser()&&owner===user&&wallet?.address===q.sender&&
        activeLink?.id===q.linkId&&linkRecord()?.id===q.linkId;
    }
    async function start(q){
      if(!view.active()||submit.disabled)return;
      view.status.textContent='';
      try{
        if(currentUser()!==user)throw Error('Your account changed. Start this tip again.');
        if(q&&!validLink(q))throw Error('Your linked wallet changed. Start a new tip.');
        const draft=spot?{[game?'p_game':'p_spot']:spot,p_amount:amountAtomic(amount.value),p_reaction:reactions.value,p_note:note.value}
          :direct?{p_to:message.user_id,p_amount:amountAtomic(amount.value),p_reaction:reactions.value,p_note:note.value}
          :{p_message:message.id,p_amount:amountAtomic(amount.value),p_reaction:reactions.value,p_note:note.value};
        const unchanged=prepared&&Object.keys(draft).every(key=>draft[key]===prepared.draft[key]);
        const reuse=unchanged&&Date.parse(prepared.intent.expires_at)>Date.now();
        if(!reuse&&flights.size>=20)throw Error('Too many open tip checks. Finish your pending tips first.');
        submit.disabled=true;
        view.status.textContent='Checking the tip details…';
        const intent=reuse?prepared.intent:await rpc(game?'gry_haze_tip_game':spot?'gry_haze_tip_spotted':direct?'gry_haze_tip_to':'gry_haze_tip_begin',draft);
        if(flights.get(intent.id)?.txid)throw Error('This tip was already submitted. Check its confirmation in chat.');
        if(currentUser()!==user||!view.active())return;
        if(q&&q!==quick)return;
        if(q&&(!validLink(q)||intent.sender!==q.sender||intent.amount_atomic!==draft.p_amount))
          throw Error('Your tip details changed. Start a new tip.');
        const url=new URL(tipURL(intent));prepared={intent,draft};
        view.status.textContent='Opening your secure Haze review…';
        const frame=q?q.frame:await ensureWallet(view);
        if(currentUser()!==user||!view.active())return;
        const flight={source:frame.contentWindow,intent:{...intent,message_id:direct?null:message.id,direct,spot:!!spot,game:!!game},user,view,txid:null,attempts:0,checking:false};
        flights.set(intent.id,flight);
        frame.contentWindow.postMessage(q?{type:'haze:tip-prepared',version:1,id:q.id,requestId:q.requestId,fragment:url.hash}:
          {type:'haze:tip-review',version:1,fragment:url.hash},HAZE_ORIGIN);
        form.remove();
        view.d.querySelector('h2').textContent='Review '+formatAtomic(intent.amount_atomic)+' PEP for '+intent.recipient;
        view.status.textContent=spot?'Review the recipient and network fee in Haze. We confirm it on the network for you.':direct?'Review the recipient and network fee in Haze. Your frog delivers it once the network confirms.':'Review the recipient and network fee in Haze. Chat will follow confirmation automatically.';
      }catch(error){if(!q||quick===q)fallback(error.message);}
    }
    // The original two-step submit remains usable on older Haze releases.
    // No intent is created while typing, arming, or handling denied popups.
    if(coinSelect){
      const amountLabel=amount.parentNode;
      coinSelect.onchange=()=>{
        const other=coinSelect.value!=='PEP';
        amountLabel.firstChild.textContent=other?coinSelect.value+' amount':'Native Pepecoin (PEP)';
        presets.hidden=other;amount.setAttribute('aria-label',other?'Tip amount in '+coinSelect.value:'Tip amount in native PEP');
        if(other&&(arming||quick))fallback('');
      };
      coinSelect.onchange();
    }
    async function startCoin(){
      submit.disabled=true;view.status.textContent='';
      try{if(await coins.start({view,message,asset:coinSelect.value,amountText:amount.value,reaction:reactions.value,note:note.value,user,setBusy:text=>{view.status.textContent=text;}}))form.remove();}
      catch(error){if(view.active()){view.status.textContent=error.message;submit.disabled=false;}}
    }
    form.onsubmit=event=>{
      event.preventDefault();
      if(coinSelect&&coinSelect.value!=='PEP'){void startCoin();return;}
      if(arming)return;
      if(quick?.armed){quick.frame.focus();return;}
      if(quick)fallback('');
      void start(null);
    };
    async function arm(){
      const sender=wallet.address;
      const frame=await ensureWallet(view,true);
      if(!view.active()||!arming)return;
      if(walletCaps?.chatTipQuick!==1)return fallback('');
      const linkId=await linkScope(user,sender,view);
      if(!view.active()||!arming)return;
      if(!linkId)return fallback('');
      const id=randomId();
      const q=quick={id,frame,sender,linkId,requestId:null,armed:false};
      view.quickId=id;
      const receiveQuick=event=>{
        const data=event.data;
        if(!event.isTrusted||event.origin!==HAZE_ORIGIN||event.source!==frame.contentWindow||
           data?.version!==1||data.id!==id||!view.active()||quick!==q)return;
        if(!validLink(q)){invalidateLink();return;}
        if(data.type==='haze:tip-armed'&&Object.keys(data).length===3&&!q.armed&&arming){
          clearTimeout(timer);arming=false;
          q.armed=true;submit.hidden=true;submit.disabled=false;
          frame.style.height='48px';walletHost.hidden=false;
        }else if(data.type==='haze:tip-prepare'&&Object.keys(data).length===4&&q.armed&&!q.requestId&&isId(data.requestId)){
          q.requestId=data.requestId;void start(q);
        }else if(data.type==='haze:tip-stop'&&Object.keys(data).length===4){
          if(['closed','duplicate','busy','unlinked'].includes(data.reason)){
            view.close();notify?.('Check your last tip in Haze before starting another.');return;
          }
          fallback(data.reason==='blocked'?'Allow the Haze review window and try again.':'Review interrupted. No payment was sent.');
        }
      };
      win.addEventListener('message',receiveQuick);
      view.signal.addEventListener('abort',()=>{
        win.removeEventListener('message',receiveQuick);frame.style.removeProperty('height');
      },{once:true});
      frame.contentWindow.postMessage({type:'haze:tip-arm',version:1,id,linkId,sender},HAZE_ORIGIN);
    }
    if(quickOn)void arm().catch(()=>{if(view.active()&&arming)fallback('');});
  }
  async function checkFlight(flight) {
    if(destroyed||flight.checking||currentUser()!==flight.user||!flight.txid||doc.hidden)return;
    if(flight.timer){clearTimeout(flight.timer);timers.delete(flight.timer);flight.timer=null;}
    if(Date.now()>Date.parse(flight.intent.expires_at)+7200000||flight.attempts>=120)return;
    flight.checking=true;flight.attempts++;
    paintPending(flight,'Submitted · checking the network…');
    try{
      const result=await invoke({action:'check',intent:flight.intent.id,txid:flight.txid});
      if(currentUser()!==flight.user)return;
      if(result.state==='confirmed'){
        if(flight.intent.spot)notify?.('💚 Delivered! '+flight.intent.recipient+' got '+formatAtomic(flight.intent.amount_atomic)+' PEP for the '+(flight.intent.game?'game.':'find.'));
        else if(flight.intent.direct)notify?.('🐸 Delivered! '+flight.intent.recipient+' got '+formatAtomic(flight.intent.amount_atomic)+' PEP from you.');
        flight.card?.remove();flights.delete(flight.intent.id);saveQueue();invalidate();void sync();
      }else{
        paintPending(flight,'On its way · confirming on the Pepecoin network…');
      }
    }catch{paintPending(flight,'Submitted · reconnecting to confirmation checks. No need to send again.');}
    finally{
      flight.checking=false;
      if(flights.has(flight.intent.id)&&!destroyed){const timer=setTimeout(()=>{timers.delete(timer);flight.timer=null;void checkFlight(flight);},flight.attempts<6?20000:60000);flight.timer=timer;timers.add(timer);}
    }
  }
  function paintPending(flight,text){
    const row=messages.get(String(flight.intent.message_id))?.row;if(!row)return;
    if(!flight.card?.isConnected){flight.card=node('div',{class:'haze-pending-tip',role:'status'},'');row.append(flight.card);}
    flight.card.textContent=REACTIONS[flight.intent.reaction]+' '+formatAtomic(flight.intent.amount_atomic)+' PEP to '+flight.intent.recipient+' · '+text;
  }
  function saveQueue(){
    try{win.localStorage.setItem(queueKey,JSON.stringify([...flights.values()].filter(f=>f.txid).map(({user,intent,txid,attempts})=>({user,intent,txid,attempts})).slice(-20)));}catch{}
  }
  function restoreQueue(){
    try{
      let cached=[];try{const raw=win.localStorage.getItem(queueKey);if(raw&&raw.length<=65536){const parsed=JSON.parse(raw);if(Array.isArray(parsed))cached=parsed.slice(-20);}}catch{}
      const server=Array.isArray(wallet?.pending)?wallet.pending.slice(-20).map(({txid,...intent})=>({user:currentUser(),intent,txid})):[];
      for(const entry of [...cached,...server]){
        if(entry.user!==currentUser()||!HASH.test(entry.txid)||!entry.intent||flights.has(entry.intent.id)||Date.now()>Date.parse(entry.intent.expires_at)+7200000)continue;
        tipURL({...entry.intent,expires_at:new Date(Math.max(Date.now()+1,Date.parse(entry.intent.expires_at))).toISOString()});
        const flight={...entry,attempts:Number.isSafeInteger(entry.attempts)?entry.attempts:0,checking:false};flights.set(entry.intent.id,flight);void checkFlight(flight);
      }
    }catch{}
  }
  const receive=event=>{for(const flight of flights.values())if(submissionMatches(event,flight)&&!flight.txid){
    flight.txid=event.data.txid;saveQueue();paintPending(flight,'Submitted · checking the network…');
    if(flight.intent.spot)notify?.('💚 Tip on its way to '+flight.intent.recipient+' · confirming on the Pepecoin network. No need to send again.');
    else if(flight.intent.direct)notify?.('🐸 Frog Post on its way to '+flight.intent.recipient+' · confirming on the Pepecoin network. No need to send again.');
    if(flight.view?.active())flight.view.close();void checkFlight(flight);
  }};
  win.addEventListener('message',receive);
  const resume=()=>{checkLink();if(activeLink&&activeLink.user!==currentUser())rotateLink();if(!doc.hidden)for(const flight of flights.values())if(flight.txid&&!flight.checking)void checkFlight(flight);};
  doc.addEventListener('visibilitychange',resume);
  function restoreFromHistory(event){
    if(!event.persisted)return;
    // Safari can restore a live PondOS document with a disabled review
    // form and a wallet frame that is still rehydrating. Open a fresh frame
    // on the next click and restore the form without reloading PondOS.
    const restore=activeView?.restoreTip;
    if(restore){
      activeView.close();
      walletFrame?.remove();walletFrame=null;walletLoaded=null;walletCaps=null;Object.assign(shared,{walletFrame:null,walletLoaded:null,walletCaps:null});
      restore();
    }
    resume();
  }
  win.addEventListener('pageshow',restoreFromHistory);
  function invalidate(){syncAt=0;void groups?.sync(true);}
  async function sync() {
    if(destroyed||syncing||doc.hidden||Date.now()-syncAt<60000)return;
    for(const [id,value]of messages)if(!value.row.isConnected)messages.delete(id);
    const ids=[...messages.keys()].slice(-120);if(!ids.length)return;
    syncing=true;syncAt=Date.now();
    try{
      const result=await rpc('gry_haze_chat',{p_messages:ids});if(destroyed)return;
      const linked=new Set(result.linked_users||[]);
      for(const id of ids){const value=messages.get(id);if(value)receivers.set(value.message.user_id,linked.has(value.message.user_id));}
      for(const value of messages.values())paintReceiver(value);
      if(receivers.size>500){const visible=new Set([...messages.values()].map(value=>value.message.user_id));for(const id of receivers.keys())if(!visible.has(id))receivers.delete(id);}
      for(const receipt of result.receipts||[]){
        if(receipt.state!=='confirmed'||!UUID.test(receipt.id)||!HASH.test(receipt.txid)||!Object.hasOwn(REACTIONS,receipt.reaction)||rendered.get(receipt.id)?.isConnected)continue;
        const message=messages.get(String(receipt.message_id));if(!message)continue;
        const card=node('div',{class:'haze-chat-receipt'+(initial||seenReceipts.has(receipt.id)?'':' haze-tip-celebrate'),'data-tip-id':receipt.id},
          node('strong',{},REACTIONS[receipt.reaction]+' '+receipt.sender+' tipped '+receipt.recipient+' '+formatAtomic(receipt.amount_atomic)+' PEP'),
          receipt.note?node('span',{},receipt.note):null,
          node('a',{href:'https://pepeblocks.com/tx/'+receipt.txid,target:'_blank',rel:'noopener noreferrer'},'Confirmed · View transaction ↗'),node('small',{},'Powered by Haze Wallet'));
        message.row.append(card);rendered.set(receipt.id,card);
        if(message.message.user_id===currentUser()){if(initial)partied.add('tip:'+receipt.id);else if(!seenReceipts.has(receipt.id))celebrate('tip:'+receipt.id,{amount:formatAtomic(receipt.amount_atomic),from:receipt.sender,anchor:card});}
        seenReceipts.add(receipt.id);
      }
      for(const [id,card]of rendered)if(!card.isConnected)rendered.delete(id);
      while(seenReceipts.size>500)seenReceipts.delete(seenReceipts.values().next().value);
      initial=false;
      for(const flight of flights.values())if(flight.txid)paintPending(flight,'On its way · checking confirmation automatically…');
      void coins?.sync(true);
    }catch{/* Missing migration or temporary failure must not break ordinary chat. */}
    finally{syncing=false;}
  }
  return {mount,bindMessage,command,tipFor,tipUser,tipSpot,tipGame,refresh,invalidate,sync,connect,reviewGroup:id=>groups?.review(id),destroy(){destroyed=true;coins?.destroy();win.removeEventListener('storage',checkLink);win.removeEventListener(scopeEvent,checkLink);endView();linkChallenge=null;linkChallengeFlight=null;groups?.destroy();saveQueue();if(shared.owner===me){shared.owner=null;dialog?.close();}/* the dialog and wallet frame stay for the next chat window */win.removeEventListener('message',receive);win.removeEventListener('pageshow',restoreFromHistory);doc.removeEventListener('visibilitychange',resume);for(const timer of timers)clearTimeout(timer);timers.clear();messages.clear();receivers.clear();flights.clear();linkButton?.remove();}};
}
