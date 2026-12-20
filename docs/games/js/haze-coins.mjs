// Haze tips in other Scrypt coins (DOGE, LTC first; owner 2026-12-14). Lives next to the PEP tips in haze-tips.mjs and
// never changes them. Off unless this browser opened a page with ?haze=coins (?haze=nocoins turns it off again) AND the
// server has the coin enabled for this account (games.haze_coin_assets, beta_only = testers only).
// Wire with Haze (v2, proposed by the Hub): capabilities {coinTips:2, coinAssets:[...]}; frame method 'coin-link'
// {challenge} -> {address,publicKey,signature}; review postMessage 'haze:tip-request' v2 -> reply 'haze:tip-submitted' v2.
export const HAZE_COINS_FOR_ALL = false;
export function hazeCoins(win=globalThis.window) {
  if(HAZE_COINS_FOR_ALL)return true;
  try{
    const q=new URLSearchParams(win.location.search).get('haze');
    if(q==='coins')win.localStorage.setItem('pondos-haze-coins','1');
    if(q==='nocoins')win.localStorage.removeItem('pondos-haze-coins');
    return win.localStorage.getItem('pondos-haze-coins')==='1';
  }catch{return false;}
}
const HASH=/^[a-f0-9]{64}$/, UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const ASSET=/^[A-Z]{2,6}$/;
const REACTIONS=Object.freeze({heart:'💚',applause:'👏',rocket:'🚀'});
const REQUEST_KEYS=['type','version','id','asset','network','sender','recipient','amountAtomic','expiresAt','linkId','linkedAt','recipientLinkId','recipientLinkedAt'];

export function coinAmountAtomic(text,asset,minAtomic,maxAtomic){
  const value=String(text||'').trim().replace(',','.');
  if(!/^(0|[1-9][0-9]{0,11})(\.[0-9]{1,8})?$/.test(value))throw Error('Enter an amount in '+asset+' with up to 8 decimal places.');
  const [whole,fraction='']=value.split('.'),n=BigInt(whole)*100000000n+BigInt(fraction.padEnd(8,'0'));
  if(n<BigInt(minAtomic)||n>BigInt(maxAtomic))throw Error('Choose between '+coinFormat(minAtomic)+' and '+coinFormat(maxAtomic)+' '+asset+', plus the network fee.');
  return n.toString();
}
export function coinFormat(value){
  if(typeof value!=='string'||!/^[1-9][0-9]{0,19}$/.test(value))throw Error('Invalid amount.');
  const n=BigInt(value),fraction=(n%100000000n).toString().padStart(8,'0').replace(/0+$/,'');
  return String(n/100000000n)+(fraction?'.'+fraction:'');
}
// "/tip Lemon 5 doge thanks" -> {nick,amount:'5',asset:'DOGE',note}. null when it is not a /tip in one of `assets`.
export function parseCoinTip(text,assets){
  const m=/^\/tip\s+@?(\S+)\s+([0-9]+(?:[.,][0-9]+)?)\s*([a-z]{2,6})(?:\s+([\s\S]*))?$/i.exec(String(text||'').trim());
  if(!m)return null;
  const asset=m[3].toUpperCase();
  if(!assets.includes(asset))return null;
  return {nick:m[1],amount:m[2].replace(',','.'),asset,note:String(m[4]||'').trim().slice(0,160)};
}
// The exact v2 request Haze reviews: only the agreed fields, checked before it leaves the page.
export function coinRequest(intent){
  if(!intent||intent.type!=='haze:tip-request'||intent.version!==2||!UUID.test(intent.id)||!ASSET.test(intent.asset)||
     typeof intent.network!=='string'||typeof intent.sender!=='string'||typeof intent.recipient!=='string'||intent.sender===intent.recipient||
     !/^[1-9][0-9]{0,19}$/.test(intent.amountAtomic)||!Number.isSafeInteger(intent.expiresAt)||!UUID.test(intent.linkId)||!UUID.test(intent.recipientLinkId)||
     typeof intent.linkedAt!=='string'||typeof intent.recipientLinkedAt!=='string')throw Error('The tip details are incomplete.');
  return Object.fromEntries(REQUEST_KEYS.map(key=>[key,intent[key]]));
}
export function coinSubmissionMatches(event,flight,origin){
  const d=event?.data;
  return !!flight&&event.origin===origin&&event.source===flight.source&&d?.type==='haze:tip-submitted'&&d.version===2&&
    d.id===flight.intent.id&&d.asset===flight.intent.asset&&d.network===flight.intent.network&&typeof d.txid==='string'&&HASH.test(d.txid);
}

export function createHazeCoins({node,doc,win,rpc,invoke,ensureWallet,frameRequest,capabilities,currentUser,notify,origin,messages,enabled=hazeCoins(win)}){
  if(!enabled)return null;
  let state={assets:[],links:{},pending:[]},owner=null,destroyed=false;
  const receivers=new Map(),flights=new Map(),rendered=new Map(),timers=new Set(),queueKey='ph-haze-coin-submitted-v1';
  const assetInfo=asset=>state.assets.find(a=>a.asset===asset)||null;
  async function refresh(){
    const user=currentUser();owner=user;
    if(!user){state={assets:[],links:{},pending:[]};return state;}
    try{const value=await rpc('gry_coin_status',{});if(owner===user&&!destroyed){state=value;restoreQueue();}}catch{}
    return state;
  }
  const assets=()=>state.assets.map(a=>a.asset);
  const walletSupports=asset=>{const c=capabilities();return c?.coinTips===2&&Array.isArray(c.coinAssets)&&c.coinAssets.includes(asset);};

  // Link section inside the PEP "Link Haze Wallet" dialog.
  function linkSection(view,afterChange){
    if(!state.assets.length)return null;
    const box=node('div',{class:'haze-coin-links'},node('strong',{},'Other Scrypt coins (beta)'));
    for(const a of state.assets){
      const link=state.links?.[a.asset],row=node('div',{class:'haze-coin-link'});
      if(link?.address){
        row.append(node('span',{},a.name+' ✓ '),node('code',{class:'haze-tip-address'},link.address),
          node('button',{type:'button',class:'haze-tip-secondary',onclick:async()=>{
            try{await rpc('gry_coin_unlink',{p_asset:a.asset});await refresh();afterChange?.();}catch(error){view.status.textContent=error.message;}}},'Unlink '+a.asset));
      }else{
        const go=node('button',{type:'button',class:'haze-tip-secondary'},'Link '+a.asset+' in Haze');
        go.onclick=()=>void linkCoin(a.asset,view,go,afterChange);
        row.append(node('span',{},a.name+' '),go);
      }
      box.append(row);
    }
    return box;
  }
  async function linkCoin(asset,view,button,afterChange){
    const user=currentUser();if(!user)return;
    button.disabled=true;view.status.textContent='Preparing the '+asset+' wallet link…';
    try{
      const challenge=await rpc('gry_coin_link_begin',{p_asset:asset});
      if(currentUser()!==user||!view.active())return;
      const frame=await ensureWallet(view);
      if(!walletSupports(asset))throw Error('This Haze build cannot link '+asset+' yet. Open the updated Haze web wallet and try again.');
      view.status.textContent='Approve the '+asset+' public-address connection inside Haze.';
      const result=await frameRequest(frame,'coin-link',{challenge},300000,view.signal);
      if(currentUser()!==user||!view.active())return;
      if(!result||typeof result.address!=='string'||typeof result.publicKey!=='string'||typeof result.signature!=='string')throw Error('Haze did not return an ownership proof.');
      const linked=await invoke({action:'coin-link',proof:{asset,nonce:challenge.nonce,address:result.address,publicKey:result.publicKey,signature:result.signature}});
      await refresh();
      view.status.textContent='✅ '+asset+' linked: '+linked.address;afterChange?.();
    }catch(error){if(view.active())view.status.textContent=error.message;}
    finally{button.disabled=false;}
  }

  // Coin picker for the tip form. Returns null when no other coin can be tipped to this fren.
  function picker(message,preset){
    const mine=Object.keys(state.links||{}),theirs=receivers.get(message.user_id)||[];
    const usable=state.assets.filter(a=>mine.includes(a.asset)&&theirs.includes(a.asset));
    if(!usable.length)return null;
    const select=node('select',{'aria-label':'Coin'},node('option',{value:'PEP'},'PEP · Pepecoin'));
    for(const a of usable)select.append(node('option',{value:a.asset},a.asset+' · '+a.name));
    if(preset?.asset&&usable.some(a=>a.asset===preset.asset))select.value=preset.asset;
    return select;
  }
  // Starts a coin tip from the open tip form (amount text, reaction, note); the review happens in Haze.
  async function start({view,message,asset,amountText,reaction,note,user,setBusy}){
    const a=assetInfo(asset);if(!a)throw Error('Tips in '+asset+' are not available.');
    if(flights.size>=20)throw Error('Too many open tip checks. Finish your pending tips first.');
    const amount=coinAmountAtomic(amountText,asset,a.min_atomic,a.max_atomic);
    setBusy('Checking the tip details…');
    const intent=await rpc('gry_coin_tip_begin',{p_asset:asset,p_message:message.id,p_amount:amount,p_reaction:reaction,p_note:note});
    if(currentUser()!==user||!view.active())return false;
    const request=coinRequest(intent);
    if(request.asset!==asset||request.amountAtomic!==amount)throw Error('Your tip details changed. Start a new tip.');
    setBusy('Opening your secure Haze review…');
    const frame=await ensureWallet(view);
    if(!walletSupports(asset))throw Error('This Haze build cannot send '+asset+' tips yet. Open the updated Haze web wallet and try again.');
    if(currentUser()!==user||!view.active())return false;
    const flight={source:frame.contentWindow,intent:{...request,message_id:message.id,recipient_nick:intent.recipient_nick,reaction:intent.reaction},user,view,txid:null,attempts:0,checking:false};
    flights.set(request.id,flight);
    frame.contentWindow.postMessage(request,origin);
    view.d.querySelector('h2').textContent='Review '+coinFormat(request.amountAtomic)+' '+asset+' for '+intent.recipient_nick;
    view.status.textContent='Review the recipient and network fee in Haze. Chat will follow confirmation automatically.';
    return true;
  }
  const receive=event=>{for(const flight of flights.values())if(!flight.txid&&coinSubmissionMatches(event,flight,origin)){
    flight.txid=event.data.txid;saveQueue();paintPending(flight,'Submitted · checking the '+flight.intent.asset+' network…');
    if(flight.view?.active())flight.view.close();void check(flight);
  }};
  win.addEventListener('message',receive);
  async function check(flight){
    if(destroyed||flight.checking||currentUser()!==flight.user||!flight.txid||doc.hidden)return;
    if(flight.timer){clearTimeout(flight.timer);timers.delete(flight.timer);flight.timer=null;}
    if(Date.now()>flight.intent.expiresAt+7200000||flight.attempts>=120)return;
    flight.checking=true;flight.attempts++;
    try{
      const result=await invoke({action:'coin-check',asset:flight.intent.asset,intent:flight.intent.id,txid:flight.txid});
      if(result.state==='confirmed'){flight.card?.remove();flights.delete(flight.intent.id);saveQueue();void sync(true);}
      else paintPending(flight,'On its way · '+(Number.isSafeInteger(result.confirmations)?result.confirmations+'/'+result.needed+' confirmations':'confirming on the network')+'…');
    }catch{paintPending(flight,'Submitted · reconnecting to confirmation checks. No need to send again.');}
    finally{
      flight.checking=false;
      if(flights.has(flight.intent.id)&&!destroyed){const t=setTimeout(()=>{timers.delete(t);flight.timer=null;void check(flight);},flight.attempts<6?30000:60000);flight.timer=t;timers.add(t);}
    }
  }
  function paintPending(flight,text){
    const row=messages.get(String(flight.intent.message_id))?.row;if(!row)return;
    if(!flight.card?.isConnected){flight.card=node('div',{class:'haze-pending-tip',role:'status'},'');row.append(flight.card);}
    flight.card.textContent=(REACTIONS[flight.intent.reaction]||'💚')+' '+coinFormat(flight.intent.amountAtomic)+' '+flight.intent.asset+' to '+flight.intent.recipient_nick+' · '+text;
  }
  function saveQueue(){
    try{win.localStorage.setItem(queueKey,JSON.stringify([...flights.values()].filter(f=>f.txid).map(({user,intent,txid,attempts})=>({user,intent,txid,attempts})).slice(-20)));}catch{}
  }
  function restoreQueue(){
    let cached=[];try{const raw=win.localStorage.getItem(queueKey);if(raw&&raw.length<=65536){const v=JSON.parse(raw);if(Array.isArray(v))cached=v.slice(-20);}}catch{}
    const server=(Array.isArray(state.pending)?state.pending:[]).slice(-20).map(p=>({user:currentUser(),txid:p.txid,
      intent:{...coinRequestSafe(p),message_id:p.message_id,recipient_nick:p.recipient_nick,reaction:p.reaction}}));
    for(const entry of [...cached,...server]){
      if(entry.user!==currentUser()||!HASH.test(entry.txid||'')||!entry.intent?.id||flights.has(entry.intent.id)||Date.now()>entry.intent.expiresAt+7200000)continue;
      const flight={...entry,attempts:Number.isSafeInteger(entry.attempts)?entry.attempts:0,checking:false};flights.set(entry.intent.id,flight);void check(flight);
    }
  }
  function coinRequestSafe(p){try{return coinRequest(p);}catch{return {};}}

  let syncing=false,syncAt=0;
  async function sync(force=false){
    if(destroyed||syncing||doc.hidden||(!force&&Date.now()-syncAt<60000))return;
    const ids=[...messages.keys()].slice(-120);if(!ids.length)return;
    syncing=true;syncAt=Date.now();
    try{
      const result=await rpc('gry_coin_chat',{p_messages:ids});if(destroyed)return;
      receivers.clear();for(const [user,list]of Object.entries(result.receivers||{}))if(Array.isArray(list))receivers.set(user,list.filter(x=>ASSET.test(x)));
      for(const r of result.receipts||[]){
        if(r.state!=='confirmed'||!UUID.test(r.id)||!HASH.test(r.txid)||!ASSET.test(r.asset)||!Object.hasOwn(REACTIONS,r.reaction)||rendered.get(r.id)?.isConnected)continue;
        const message=messages.get(String(r.message_id));if(!message)continue;
        let href=null;try{const u=new URL(r.explorer);if(u.protocol==='https:'&&u.pathname.endsWith(r.txid))href=u.href;}catch{}
        const card=node('div',{class:'haze-chat-receipt haze-coin-receipt','data-tip-id':r.id},
          node('strong',{},REACTIONS[r.reaction]+' '+r.sender+' tipped '+r.recipient+' '+coinFormat(r.amount_atomic)+' '+r.asset),
          r.note?node('span',{},r.note):null,
          href?node('a',{href,target:'_blank',rel:'noopener noreferrer'},'Confirmed · View transaction ↗'):node('span',{},'Confirmed'),
          node('small',{},'Powered by Haze Wallet'));
        message.row.append(card);rendered.set(r.id,card);
      }
      for(const [id,card]of rendered)if(!card.isConnected)rendered.delete(id);
      for(const flight of flights.values())if(flight.txid)paintPending(flight,'On its way · checking confirmation automatically…');
    }catch{/* missing migration or a temporary failure must not break the chat */}
    finally{syncing=false;}
  }
  const resume=()=>{if(!doc.hidden)for(const f of flights.values())if(f.txid&&!f.checking)void check(f);};
  doc.addEventListener('visibilitychange',resume);
  return {refresh,assets,linkSection,picker,start,sync,
    receives:userId=>(receivers.get(userId)||[]).length>0,
    command:text=>parseCoinTip(text,assets()),
    destroy(){destroyed=true;win.removeEventListener('message',receive);doc.removeEventListener('visibilitychange',resume);saveQueue();for(const t of timers)clearTimeout(t);timers.clear();flights.clear();}};
}
