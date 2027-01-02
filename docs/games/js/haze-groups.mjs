export const HAZE_GROUPS_ENABLED=true;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/,HASH=/^[a-f0-9]{64}$/;
// The Group tips window offers two kinds (owner, 30 Nov 2026): games, where any linked fren who shows up during the round can play,
// and gifts paid at once. "Away / offline frens" was retired; its old drops keep their label in the history.
const MODE_GROUPS=[['Games: frens join during the round',[['airdrop','🎁 Timed airdrop'],['trivia','❓ Trivia round'],['word','💬 Say the word']]],
  ['Give now: paid at once',[['online','🌧 Everyone here now'],['all','🐸 Whole pond'],['random','🎲 Random frens'],['selected','✋ Choose frens']]]];
const MODES={all:'Whole pond',online:'Everyone here now',offline:'Away / offline frens',random:'Random frens',selected:'Choose frens',airdrop:'Timed airdrop',trivia:'Trivia round',word:'Say the word'};
// Airdrop lengths in the Group tips window (minutes). /airdrop takes any whole number of minutes up to 720 (12 hours, owner, 2 Jan 2027).
export const AIRDROP_MINUTES=[5,15,30,60,180,360,720];
export const AIRDROP_USAGE='Usage: /airdrop amount pepe time [title], e.g. /airdrop 500 pepe 12h';
// "/airdrop 500 pepe 600m", "/airdrop 500pepe 2h gm frens" -> {amount:'500',minutes:600,title:''}. null when not /airdrop.
export function parseAirdropCommand(text){
  const match=/^\/airdrop(?:\s+([\s\S]*))?$/i.exec(String(text||'').trim());
  if(!match)return null;
  let parts=(match[1]||'').trim().split(/\s+/).filter(Boolean);
  if(!parts.length)throw Error(AIRDROP_USAGE);
  const amount=parts[0].replace(/pepe?$/i,'').replace(',','.');parts=parts.slice(1);
  if(parts[0]&&/^pepe?$/i.test(parts[0]))parts=parts.slice(1);
  if(!/^[0-9]+(\.[0-9]+)?$/.test(amount))throw Error(AIRDROP_USAGE);
  let minutes=15;
  const time=parts[0]&&/^([0-9]{1,4})(m|min|mins|minutes?|h|hr|hrs|hours?)?$/i.exec(parts[0]);
  if(time){minutes=Number(time[1])*(/^h/i.test(time[2]||'')?60:1);parts=parts.slice(1);}
  if(!Number.isInteger(minutes)||minutes<1||minutes>720)throw Error('Airdrops last 1 minute to 12 hours. '+AIRDROP_USAGE);
  return {amount,minutes,title:parts.join(' ').slice(0,120)};
}
// Say-the-word lengths in the Group tips window (seconds); /word takes 10 s to 6 h (owner, 2026-11-22).
export const WORD_SECONDS=[60,300,900,1800,3600,10800,21600];
export const WORD_USAGE='Usage: /word word amount pepe [time] [winners], e.g. /word ribbit 500 pepe 2h 5';
// "/word ribbit 500 pepe 2h 5" -> {word:'ribbit',amount:'500',seconds:7200,winners:5}. null when not /word.
export function parseWordCommand(text){
  const match=/^\/word(?:\s+([\s\S]*))?$/i.exec(String(text||'').trim());
  if(!match)return null;
  let parts=(match[1]||'').trim().split(/\s+/).filter(Boolean);
  if(parts.length<2)throw Error(WORD_USAGE);
  const word=parts[0];parts=parts.slice(1);
  if(word.length>40)throw Error('Choose a word of up to 40 characters. '+WORD_USAGE);
  const amount=parts[0].replace(/pepe?$/i,'').replace(',','.');parts=parts.slice(1);
  if(parts[0]&&/^pepe?$/i.test(parts[0]))parts=parts.slice(1);
  if(!/^[0-9]+(\.[0-9]+)?$/.test(amount))throw Error(WORD_USAGE);
  let seconds=900,winners=1;
  const time=parts[0]&&/^([0-9]{1,5})(s|sec|secs|seconds?|m|min|mins|minutes?|h|hr|hrs|hours?)?$/i.exec(parts[0]);
  if(time&&(time[2]||parts.length>1)){const unit=(time[2]||'m').toLowerCase();seconds=Number(time[1])*(unit[0]==='h'?3600:unit[0]==='s'?1:60);parts=parts.slice(1);}
  if(parts[0]){if(!/^[0-9]{1,3}$/.test(parts[0])||parts.length>1)throw Error(WORD_USAGE);winners=Number(parts[0]);}
  if(!Number.isInteger(seconds)||seconds<10||seconds>21600)throw Error('Say-the-word rounds last 10 seconds to 6 hours. '+WORD_USAGE);
  if(winners<1||winners>200)throw Error('Choose 1 to 200 winners. '+WORD_USAGE);
  return {word,amount,seconds,winners};
}
const shortLength=s=>s<60?s+' sec':s<3600?(s/60)+' min':(s/3600)+' h';
// The three rounds as big buttons: icon, name, what happens.
const KINDS={airdrop:['🎁','Airdrop','Everyone who joins gets a share'],trivia:['❓','Trivia','First right answers win'],word:['💬','Say the word','First to type it win']};
const lengthLabel=s=>s<60?s+' seconds':s<3600?(s/60)+(s===60?' minute':' minutes'):(s/3600)+(s===3600?' hour':' hours');
export function timeLeft(ms){
  const s=Math.max(0,Math.ceil(ms/1000));
  if(s<60)return s+'s left';
  if(s<3600)return Math.floor(s/60)+'m '+String(s%60).padStart(2,'0')+'s left';
  return Math.floor(s/3600)+'h '+String(Math.floor(s%3600/60)).padStart(2,'0')+'m left';
}
// Open rounds you can still act on come first, then other live rounds, payouts in progress, finished cards.
const rank=(drop,me)=>drop.state==='open'?(!drop.joined&&drop.owner!==me&&drop.eligible?0:1):drop.state==='ready'?2:3;
export function groupVisible(drop, now=Date.now()){
  if(drop.state==='open')return true;
  if(drop.state==='cancelled')return false;   // gone at once (owner, 2 Jan 2027): the word of a cancelled "Say …" round stood there for half an hour
  const end=Date.parse(drop.ended_at||'');
  return !Number.isFinite(end)||now<end+30*60*1000;
}
export function createHazeGroups(ctx,{enabled=HAZE_GROUPS_ENABLED}={}){
  if(!enabled)return null;
  const {node:n,doc,win,rpc,invoke,modal,ensureWallet,currentUser,formatAtomic,amountAtomic,origin}=ctx;
  const cacheKey='ph-haze-group-submitted-v1',flights=new Map(),completed=new Set(),clocks=[],seenOpen=new Set(),guestForms=new Map();let stopped=false,chip=null,firstRender=true,data=null,feed=null,panel=null,help=null,button=null,give=null,timer=null,expiryTimer=null,ticker=null,clockOffset=0,busy=null,keepTop=0,keepOpen=new Set();
  const signed=()=>{if(!currentUser()){ctx.login?.();throw Error('Sign in with Discord first.');}};
  const save=()=>{try{win.localStorage.setItem(cacheKey,JSON.stringify([...flights.values()].map(({id,txid,user})=>({id,txid,user})).slice(-20)));}catch{}};
  function resume(){
    for(const drop of data?.drops||[])if(['confirmed','cancelled','empty'].includes(drop.state)){completed.add(drop.id);flights.delete(drop.id);}
    try{const raw=win.localStorage.getItem(cacheKey);if(raw&&raw.length<10000)for(const f of JSON.parse(raw).slice(-20))if(f.user===currentUser()&&UUID.test(f.id)&&HASH.test(f.txid)&&!completed.has(f.id)&&!flights.has(f.id))flights.set(f.id,{...f,attempts:0,next:0});}catch{}
    for(const drop of data?.drops||[])if(drop.state==='ready'&&drop.owner===currentUser()&&HASH.test(drop.submitted_txid||'')&&!completed.has(drop.id)&&!flights.has(drop.id))flights.set(drop.id,{id:drop.id,txid:drop.submitted_txid,user:currentUser(),attempts:0,next:0});
    save();
    for(const flight of flights.values())void check(flight);
  }
  async function check(flight){
    if(stopped||doc.hidden||!HASH.test(flight.txid||'')||flight.checking||flight.user!==currentUser()||Date.now()<(flight.next||0)||flight.attempts>=120)return;
    flight.checking=true;flight.attempts++;flight.next=Date.now()+20000;
    try{const result=await invoke({action:'group-check',intent:flight.id,txid:flight.txid});if(result.state==='confirmed'){completed.add(flight.id);flights.delete(flight.id);save();void sync(true);}}
    catch{/* A submitted payment is checked again, never sent again. */}
    finally{flight.checking=false;}
  }
  function sync(force=false){
    if(stopped||doc.hidden)return Promise.resolve();if(busy)return busy;
    // Guests (and frens without Haze) watch the same drops through a read-only public feed (owner, 2026-11-20).
    const me=currentUser();
    busy=(async()=>{
      try{const value=await rpc(me?'gry_haze_groups':'gry_haze_groups_public',{});if(currentUser()!==me)return;data=value;const serverNow=Date.parse(data?.now);clockOffset=Number.isFinite(serverNow)?serverNow-Date.now():0;if(!stopped){render();if(me)resume();}}catch{}
      finally{busy=null;clearTimeout(timer);if(!stopped)timer=setTimeout(()=>void sync(),globalThis.document?.hidden?90000:soon()?6000:45000);}
    })();return busy;
  }
  // Ask every 5 s only while a round ends within 90 s; a 10-hour airdrop is checked every 20 s.
  const soon=()=>data?.drops?.some(d=>d.state==='open'&&Date.parse(d.closes_at)-(Date.now()+clockOffset)<90000);
  // The last 5 minutes turn the card orange: "ending soon".
  function paintClock(clock,now){
    const ms=Date.parse(clock.drop.closes_at)-now,ending=ms>0&&ms<=300000;
    clock.el.textContent=clock.drop.entries+' entered · '+timeLeft(ms)+(ending?' · ending soon':'')+' · max '+clock.drop.max_winners+' winners';
    clock.card?.classList?.toggle('is-ending',ending);return ms;
  }
  function tick(){
    const now=Date.now()+clockOffset;let ended=false;
    for(const clock of clocks)if(paintClock(clock,now)<=0)ended=true;
    if(ended){clocks.length=0;void sync(true);}
    if(!clocks.length){clearInterval(ticker);ticker=null;}
  }
  // One card fits in the panel (plus a peek of the next one); the rest scroll, so drops never cover the chat (Lemon, phone).
  function fit(){
    const first=feed?.firstElementChild;if(!feed?.style||!first)return;
    feed.style.maxHeight=feed.children.length>1&&first.offsetHeight?(first.offsetHeight+26)+'px':'';
  }
  // an airdrop that takes a pasted address: for guests, and for frens without a linked wallet
  const byAddress=(d,me)=>!!(ctx.guestJoin&&d.guests&&d.mode==='airdrop'&&d.state==='open'&&!d.joined&&(!me||(d.owner!==me&&!d.eligible&&!ctx.wallet()?.address)));
  const canJoin=(d,me)=>d.state==='open'&&(byAddress(d,me)||(me?d.owner!==me&&!d.joined&&d.eligible:!d.joined));
  function render(){
    if(!data)return;
    const typing=doc.activeElement?.classList?.contains?.('haze-guest-addr')?doc.activeElement:null;
    const log=ctx.chatLog?.()||doc.getElementById('lchat');
    if(log){if(!feed)feed=n('section',{class:'haze-group-feed','aria-label':'Community tips and rounds'});if(!panel){panel=n('details',{class:'haze-drop-panel',open:true},n('summary',{},'Community drops'),feed);panel.addEventListener?.('toggle',fit);}
      // Under the message box, so the conversation keeps the top of the window (Byl, 2026-11-20).
      if(!panel.isConnected){const form=ctx.chatInput?.()?.form;(form||log.closest('.lan-main')||log).after(panel);}
      // A refresh keeps where the frog scrolled and which Recipients lists were open (Byl, 2026-12-10).
      keepTop=feed.scrollTop||0;keepOpen=new Set([...(feed.querySelectorAll?.('.haze-drop-card')||[])].filter(c=>c.querySelector('.haze-group-details')?.open).map(c=>c.dataset?.groupId));feed.replaceChildren();}
    const now=Date.now()+clockOffset,me=currentUser();
    const drops=(data.drops||[]).filter(d=>groupVisible(d,now)).slice(0,30).map((d,i)=>[d,i]).sort((a,b)=>rank(a[0],me)-rank(b[0],me)||a[1]-b[1]).map(x=>x[0]);
    clocks.length=0;
    clearTimeout(expiryTimer);
    const deadlines=drops.map(d=>Date.parse(d.ended_at||'')+30*60*1000).filter(t=>Number.isFinite(t)&&t>now);
    if(deadlines.length)expiryTimer=setTimeout(()=>{if(!stopped)render();},Math.min(...deadlines)-now);
    if(button)button.textContent='🎉 Group tips'+(drops.some(d=>d.state==='open')?' · round live':'');
    paintChip(drops,me);
    if(!feed)return;panel.hidden=!drops.length;const live=drops.filter(d=>d.state==='open').length;
    panel.querySelector('summary').textContent='Community drops ('+drops.length+')'+(live?' · '+live+' live':'')+(drops.length>1?' · scroll for more':'');
    for(const drop of drops){
      const joinable=canJoin(drop,me);
      const card=n('article',{class:'haze-drop-card '+(drop.state==='confirmed'?'is-confirmed':drop.state==='open'?'is-open':'')+(joinable?' is-joinable':''),'data-group-id':drop.id});
      card.append(n('strong',{},drop.title),n('span',{class:'haze-drop-meta'},drop.creator+' · '+formatAtomic(drop.total_atomic)+' PEP · '+(MODES[drop.mode]||drop.mode)+(drop.guests?' · guests welcome':'')));
      const status=n('p',{role:'status'});card.append(status);
      if(drop.state==='open'){
        clocks.push({el:status,drop,card});paintClock(clocks.at(-1),now);
        if(byAddress(drop,me)){
          card.append(guestForm(drop),n('small',{},me?'No linked Haze wallet needed for this one.':'Open to guests. Free, one join per person and network.'));
        }else if(!me&&drop.joined){
          const done=n('button',{type:'button',class:'haze-tip-secondary'},'✓ You’re in');done.disabled=true;card.append(done);
        }else if(!me){
          const join=n('button',{type:'button',class:'haze-tip-secondary'},'Log on with Discord to join');join.onclick=()=>ctx.login?.();card.append(join);
          card.append(n('small',{},'Watching as a guest. Joining needs a Discord sign-in and a linked Haze wallet.'));
        }else if(drop.owner!==currentUser()){
          if(drop.mode==='airdrop'){
            const join=n('button',{type:'button',class:'haze-tip-secondary'},drop.joined?'✓ You’re in':!drop.eligible?(drop.why_not||'Not eligible for this round'):'🎁 Join airdrop');join.disabled=drop.joined||!drop.eligible||!ctx.wallet()?.address;
            join.onclick=async()=>{join.disabled=true;try{await rpc('gry_haze_group_join',{p_id:drop.id});await sync(true);}catch(e){status.textContent=e.message;join.disabled=false;}};card.append(join);
          }else{
            const answer=n('button',{type:'button',class:'haze-tip-secondary'},drop.joined?'Answer received ✓':!drop.eligible&&drop.why_not?drop.why_not:drop.mode==='trivia'?'Answer in chat':'Say the word in chat');
            answer.disabled=drop.joined||!drop.eligible||!ctx.wallet()?.address;
            answer.onclick=()=>{const input=ctx.chatInput?.()||doc.getElementById('chatin');if(input){input.value=drop.mode==='trivia'?'/answer ':drop.title.slice(5,-1);input.focus();}};card.append(answer);
            card.append(n('small',{},drop.mode==='trivia'?'Use /answer followed by your answer. One attempt per person.':'Type the displayed word in chat. Each person can win once.'));
          }
          if(!ctx.wallet()?.address)card.append(n('small',{},'Link your receiving wallet to join.'));
        }
      }else if(drop.state==='ready'){
        const pending=HASH.test(flights.get(drop.id)?.txid||'')||!!drop.submitted_txid||drop.payment_pending===true,expired=Date.parse(drop.expires_at)<=Date.now();
        status.textContent=pending?'Payment sent · confirming…':expired?'Review expired · no payment':drop.count+' selected · '+(drop.owner===currentUser()?'Review payout':'Awaiting host approval');
        if(drop.owner===currentUser()&&!pending&&!expired){const review=n('button',{type:'button',class:'haze-tip-primary'},'Review payout');review.onclick=()=>void reviewPayout(drop.id);card.append(review);}
      }else if(drop.state==='confirmed'){
        status.textContent='Confirmed · '+drop.count+(drop.count===1?' fren paid':' frens paid');
        if(/^[1-9][0-9]{0,19}$/.test(drop.won||'')){card.classList?.add('is-won');status.textContent+=' · you got '+formatAtomic(drop.won)+' PEP 💚';ctx.celebrate?.('drop:'+drop.id,{amount:formatAtomic(drop.won),from:drop.creator,anchor:card});}
        if(HASH.test(drop.txid||''))card.append(n('a',{href:'https://pepeblocks.com/tx/'+drop.txid,target:'_blank',rel:'noopener noreferrer'},'View group transaction ↗'));
      }else status.textContent=drop.state==='cancelled'?'Cancelled · no payment':'No eligible winners · no payment made';
      if(drop.recipients?.length){
        const names=drop.recipients.map(r=>r.nick+' '+formatAtomic(r.amount)+' PEP').join(' · ')+(drop.count>12?' · +'+(drop.count-12)+' more':'');
        if(drop.recipients.length>3)card.append(n('details',{class:'haze-group-details',...(keepOpen.has(drop.id)?{open:true}:{})},n('summary',{},'Recipients ('+drop.count+')'),n('p',{class:'haze-group-names'},names)));
        else card.append(n('p',{class:'haze-group-names'},names));
      }
      if(drop.owner===currentUser()&&['open','ready','empty'].includes(drop.state)&&!drop.submitted_txid&&!flights.has(drop.id)){const cancel=n('button',{type:'button',class:'haze-group-cancel'},'Cancel event');cancel.onclick=async()=>{try{await rpc('gry_haze_group_cancel',{p_id:drop.id});await sync(true);}catch(e){status.textContent=e.message;}};card.append(cancel);}
      if(!(drop.state==='open'&&drop.joined))card.append(n('small',{class:'haze-drop-foot'},'Haze Wallet · no entry fee'));feed.append(card);
    }
    for(const id of guestForms.keys())if(!drops.some(d=>d.id===id&&byAddress(d,me)))guestForms.delete(id);
    fit();if(feed&&keepTop)feed.scrollTop=keepTop;if(typing?.isConnected)typing.focus({preventScroll:true});
    if(clocks.length&&!ticker)ticker=setInterval(tick,1000);else if(!clocks.length){clearInterval(ticker);ticker=null;}
  }
  // "🎁 1 live · Join" beside the chat title: drops are visible without scrolling. A new drop makes it pulse
  // and posts a short notice ("Byl started a 1000 PEP airdrop"). Tapping opens the panel at the first live card.
  function paintChip(drops,me){
    const open=drops.filter(d=>d.state==='open'),joinable=open.filter(d=>canJoin(d,me));
    const fresh=open.filter(d=>!seenOpen.has(d.id));for(const d of open)seenOpen.add(d.id);
    if(!firstRender)for(const d of fresh)if(d.owner!==me)ctx.notify?.('🎁 '+d.creator+' started '+(d.mode==='airdrop'?'a '+formatAtomic(d.total_atomic)+' PEP airdrop':d.mode==='trivia'?'a '+formatAtomic(d.total_atomic)+' PEP trivia round':'“'+d.title+'” for '+formatAtomic(d.total_atomic)+' PEP')+' · see Community drops under the chat',true);
    firstRender=false;
    if(!chip)return;chip.hidden=!open.length;
    chip.textContent='🎁 '+open.length+' live';if(joinable.length)chip.append?.(n('span',{},' · Join'));
    chip.classList?.toggle('is-joinable',joinable.length>0);
    if(fresh.length&&chip.classList){chip.classList.remove('is-new');void chip.offsetWidth;chip.classList.add('is-new');}
  }
  function showLive(){
    if(!panel)return;panel.open=true;panel.hidden=false;
    const card=feed?.querySelector('.is-joinable')||feed?.querySelector('.is-open');
    if(card){card.scrollIntoView?.({block:'nearest',behavior:'smooth'});card.classList.remove('haze-for-me');void card.offsetWidth;card.classList.add('haze-for-me');}
  }
  // Bug reports from the chat (owner, 2026-11-22): a short form saved on the server, and an inbox for the team.
  const AREAS=[['chat','Chat'],['haze','Haze Wallet, tips or drops'],['games','A game'],['pondos','PondOS desktop or windows'],['other','Something else']];
  let inboxCount=null,inboxTimer=null;
  async function pollInbox(){
    clearTimeout(inboxTimer);if(stopped||!currentUser())return;
    try{const count=await rpc('gry_reports_new',{});inboxCount=typeof count==='number'?count:null;}catch{inboxCount=null;}
    if(help)help.textContent=inboxCount?'? · '+inboxCount:'?';
    if(inboxCount!=null&&!stopped)inboxTimer=setTimeout(()=>void pollInbox(),120000);
  }
  function reportButton(view){
    const b=n('button',{type:'button',class:'haze-tip-primary'},'🐞 Report a problem');
    b.onclick=()=>{
      if(!currentUser()){view.status.textContent='Sign in (Discord or guest) to send a report.';ctx.login?.();return;}
      retitle(view,'Report a problem');
      const area=n('select',{'aria-label':'What is it about?'});for(const [v,l]of AREAS)area.append(n('option',{value:v},l));
      const body=n('textarea',{rows:'5',maxlength:'1500','aria-label':'What happened?',placeholder:'What happened, and what did you expect? Which phone or computer?'});
      const send=n('button',{type:'submit',class:'haze-tip-primary'},'Send report'),form=n('form',{},n('label',{},'What is it about?',area),n('label',{},'What happened?',body),send);
      view.body.replaceChildren(form,n('small',{},'Your nick, this page and your browser type are attached. Never include wallet passwords, seed phrases or private keys.'));
      form.onsubmit=async e=>{e.preventDefault();send.disabled=true;view.status.textContent='Sending…';
        try{const page=(win.location?.pathname||'')+(win.location?.hash||''),client=String(win.navigator?.userAgent||'').slice(0,240)+' · '+(win.innerWidth||0)+'×'+(win.innerHeight||0)+(ctx.capabilities?.()?' · Haze ok':'');
          await rpc('gry_report_bug',{p_area:area.value,p_body:body.value,p_page:page,p_client:client});
          view.body.replaceChildren(n('p',{},'✅ Thanks! Your report reached the team.'));view.status.textContent='';}
        catch(err){view.status.textContent=err.message;send.disabled=false;}};
      body.focus?.();
    };
    return b;
  }
  function inboxButton(view){
    const b=n('button',{type:'button',class:'haze-wallet-link'},'📥 Reports inbox'+(inboxCount?' ('+inboxCount+' new)':''));
    b.onclick=()=>void showInbox(view,true);return b;
  }
  const retitle=(view,text)=>{const h=view.d?.querySelector?.('h2');if(h)h.textContent=text;};
  async function showInbox(view,open){
    retitle(view,'Reports inbox');view.status.textContent='Loading reports…';
    try{
      const d=await rpc('gry_reports',{p_open:open});view.status.textContent='';
      const list=n('div',{class:'haze-report-list'});
      const toggle=n('button',{type:'button',class:'haze-wallet-link'},open?'Show all, including closed':'Show open only');toggle.onclick=()=>void showInbox(view,!open);
      view.body.replaceChildren(n('p',{},d.new+' new · '+d.reports.length+(open?' open':' recent')+' reports'),toggle,list);
      if(!d.reports.length)list.append(n('p',{},'Nothing here. 🐸'));
      for(const r of d.reports){
        const card=n('article',{class:'haze-report is-'+r.status});
        card.append(n('strong',{},'#'+r.id+' · '+r.area+' · '+r.nick+(r.verified?' ✓':' (guest)')+' · '+new Date(r.at).toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})),
          n('p',{class:'haze-report-body'},r.body),n('small',{},(r.page||'')+(r.client?' · '+r.client:'')),
          n('small',{},'Status: '+r.status+(r.handled_by?' (by '+r.handled_by+')':'')));
        const row=n('div',{class:'haze-report-actions'});
        for(const [st,label]of [['seen','👀 Seen'],['fixed','✅ Fixed'],['wontfix','✖ Won’t fix'],['duplicate','≡ Duplicate']]){
          if(r.status===st)continue;const btn=n('button',{type:'button',class:'haze-wallet-link'},label);
          btn.onclick=async()=>{btn.disabled=true;try{await rpc('gry_report_set',{p_id:r.id,p_status:st});await showInbox(view,open);void pollInbox();}catch(e){view.status.textContent=e.message;btn.disabled=false;}};row.append(btn);}
        card.append(row);list.append(card);
      }
    }catch(e){view.status.textContent=e.message;}
  }
  async function reviewPayout(id,previous){
    const view=previous?.active()?previous:modal('Review the group payout');
    try{
      const request=await rpc('gry_haze_group_review',{p_id:id});if(!view.active())return;
      view.d.querySelector('h2').textContent='Review the group payout';
      const normalized={...request,created_at:new Date(request.created_at).toISOString(),expires_at:new Date(request.expires_at).toISOString()};
      view.body.replaceChildren(n('strong',{},request.title),n('p',{},request.recipients.length+' recipients · '+formatAtomic(request.total_atomic)+' PEP total'));
      const list=n('div',{class:'haze-group-preview'});request.recipients.forEach(r=>list.append(n('div',{},n('strong',{},r.nick+' · '+formatAtomic(r.amount)+' PEP'),n('code',{},r.address))));view.body.append(list);
      const approve=n('button',{type:'button',class:'haze-tip-primary'},'Review group in Haze');view.body.append(approve,n('small',{},'This recipient list is fixed. Review the network fee and approve inside Haze.'));
      approve.onclick=async()=>{
        approve.disabled=true;view.status.textContent='Opening the secure group review…';
        try{
          const frame=await ensureWallet(view);if(!view.active())return;
          if(ctx.capabilities()?.chatGroupTips!==1)throw Error('Update Haze Wallet to a build that supports group tips.');
          flights.set(id,{id,user:currentUser(),source:frame.contentWindow,view,attempts:0,next:0});
          view.signal.addEventListener('abort',()=>render(),{once:true});
          frame.contentWindow.postMessage({type:'haze:group-tip-review',version:1,request:normalized},origin);
          view.body.replaceChildren();view.status.textContent='Check every recipient and the network fee in Haze. Nothing is sent until you approve.';
        }catch(e){view.status.textContent=e.message;approve.disabled=false;ctx.hideWallet();}
      };
    }catch(e){if(view.active())view.status.textContent=e.message;}
  }
  async function open(){
    try{signed();}catch{return;}
    if(!ctx.wallet()?.address)await ctx.refreshWallet();
    if(!ctx.wallet()?.address){await ctx.connect(()=>open());return;}
    const view=modal('Share PEP with the pond');view.status.textContent='Loading eligible members…';
    await sync(true);if(!view.active())return;if(!data){view.status.textContent='Community tips could not be loaded. Close this dialog and try again.';return;}view.status.textContent='';
    // One big window for every kind of drop (owner, 2 Jan 2027): pick a kind, how much, how long and who may join.
    const form=n('form',{class:'haze-give'});let mode='airdrop',secs=900,guests=false;
    const press=(b,on)=>{b.setAttribute?.('aria-pressed',String(on));};
    const pick=(label,fn,cls='')=>n('button',{type:'button',class:('haze-tip-secondary '+cls).trim(),'aria-pressed':'false',onclick:fn},...[].concat(label));
    const row=(cls,label,...kids)=>n('div',{class:cls,role:'group','aria-label':label},...kids);
    const kinds=Object.entries(KINDS).map(([key,[icon,name,text]])=>[key,pick([n('i',{'aria-hidden':'true'},icon),n('b',{},name),n('span',{},text)],()=>setMode(key))]);
    const now=MODE_GROUPS[1][1].map(([key,label])=>[key,pick(label,()=>setMode(key))]);
    const total=n('input',{type:'text',inputmode:'decimal',autocomplete:'off',value:'1000',class:'haze-give-sum','aria-label':'Group PEP total'});
    const sums=[500,1000,5000,10000].map(v=>[v,pick(v.toLocaleString('en-US'),()=>{total.value=String(v);update();})]);
    const times=n('div',{class:'haze-give-opts',role:'group','aria-label':'Round duration'});
    const who=[[false,pick([n('b',{},'Logged-on frens'),n('span',{},'Discord and a linked Haze wallet')],()=>{guests=false;update();})],[true,pick([n('b',{},'Guests too'),n('span',{},'Anyone with a PEP address')],()=>{guests=true;update();})]];
    const title=n('input',{type:'text',maxlength:'120','aria-label':'Round question or title'}),answer=n('input',{type:'text',maxlength:'120','aria-label':'Round answer or word',autocomplete:'off'});
    const winners=n('input',{type:'number',min:'1',max:'200',value:'1','aria-label':'Maximum winners'}),count=n('input',{type:'number',min:'1',max:'200',value:'2','aria-label':'Random recipient count'});
    const audience=n('select',{'aria-label':'Recipient audience'});for(const [key,label]of [['all','Any linked fren'],['online','Only frens here now']])audience.append(n('option',{value:key},label));
    const selected=n('div',{class:'haze-group-selection'});for(const member of data?.members||[])selected.append(n('label',{},n('input',{type:'checkbox',value:member.id}),member.nick+' · '+(member.online?'online':'away')));
    const titleText=n('span',{}),answerText=n('span',{}),fast=n('b',{}),hint=n('p',{class:'haze-group-hint'},'Faster, right in the chat:',fast,n('b',{},'/tip @nick 10 pepe')),submit=n('button',{type:'submit',class:'haze-tip-primary'},'Start');
    const fields={times:n('div',{},n('b',{class:'haze-give-h'},'How long?'),times),who:n('div',{},n('b',{class:'haze-give-h'},'Who can join?'),row('haze-give-two','Who can join?',...who.map(x=>x[1]))),
      title:n('label',{},titleText,title),answer:n('label',{},answerText,answer),winners:n('label',{},'Winners',winners),audience:n('label',{},'Pick from',audience),count:n('label',{},'How many random frens?',count),selected};
    const LENGTHS={airdrop:AIRDROP_MINUTES.map(m=>m*60),trivia:[15,60,300],word:WORD_SECONDS},FIRST={airdrop:900,trivia:60,word:300};
    function setMode(key){mode=key;if(FIRST[key])secs=FIRST[key];update();}
    function update(){
      const timed=!!LENGTHS[mode],game=mode==='trivia'||mode==='word',sum=Number(String(total.value).replace(/[\s,]/g,''));
      for(const [key,b]of [...kinds,...now])press(b,key===mode);for(const [v,b]of sums)press(b,v===sum);for(const [v,b]of who)press(b,v===guests);
      times.replaceChildren();if(timed)for(const v of LENGTHS[mode]){const b=pick(shortLength(v),()=>{secs=v;update();});press(b,v===secs);times.append(b);}
      fields.times.hidden=!timed;fields.who.hidden=mode!=='airdrop';fields.title.hidden=mode==='word';fields.answer.hidden=fields.winners.hidden=!game;
      fields.audience.hidden=fields.count.hidden=mode!=='random';selected.hidden=mode!=='selected';
      titleText.textContent=mode==='trivia'?'Your question':'Say something (optional)';answerText.textContent=mode==='word'?'The word':'Right answer';
      submit.textContent=timed?'Start':'Preview recipients';
      fast.textContent=mode==='word'?'/word ribbit 500 pepe 2h 5':'/airdrop 500 pepe 12h';
      form.querySelectorAll?.('input,select').forEach?.(input=>{const box=Object.values(fields).find(f=>f.contains?.(input));input.disabled=!!box?.hidden;});
    }
    const more=n('details',{class:'haze-give-more'},n('summary',{},'Pay at once, without a round'),row('haze-give-opts','Pay at once',...now.map(x=>x[1])));
    form.append(row('haze-give-kinds','What kind of drop?',...kinds.map(x=>x[1])),n('label',{},'How much PEP, for everyone together?',total),row('haze-give-opts','Quick amounts',...sums.map(x=>x[1])),
      fields.times,fields.who,fields.title,n('div',{class:'haze-give-ans'},fields.answer,fields.winners),fields.audience,fields.count,selected,more,n('div',{class:'haze-give-foot'},hint,submit));
    total.oninput=update;update();view.body.append(form);
    form.onsubmit=async event=>{
      event.preventDefault();if(submit.disabled)return;submit.disabled=true;view.status.textContent='Preparing the drop…';
      try{
        const timed=!!LENGTHS[mode],options={mode,total_atomic:amountAtomic(String(total.value).replace(/[\s,]/g,'')),title:mode==='word'?'':title.value,note:''};
        if(mode==='random'){options.audience=audience.value;options.count=Number(count.value);}
        if(timed)options.seconds=secs;
        // only sent when switched on, so a drop for logged-on frens works the same with any server version
        if(mode==='airdrop'&&guests)options.guests=true;
        if(mode==='trivia'||mode==='word'){options.winners=Number(winners.value);options.answer=answer.value;}
        if(mode==='selected')options.selected=[...selected.querySelectorAll('input:checked')].map(input=>input.value);
        const result=await rpc('gry_haze_group_create',{p_options:options});
        if(!view.active())return;
        if(result.state==='open'){view.close();ctx.notify?.('🎉 Your drop is live. Nothing has left your wallet: you approve the payout in Haze when the time is up.',true);await sync(true);showLive();}else{view.status.textContent='';await reviewPayout(result.id,view);await sync(true);}
      }catch(e){if(view.active()){view.status.textContent=e.message;submit.disabled=false;}}
    };
  }
  // The address form on an airdrop that is open to guests. Kept between refreshes, so typing is never lost.
  function guestForm(drop){
    let f=guestForms.get(drop.id);if(f)return f;
    const input=n('input',{type:'text',class:'haze-guest-addr',spellcheck:'false',autocomplete:'off',autocapitalize:'off',maxlength:'60','aria-label':'Your PEP address',placeholder:'Your PEP address (P…)'});
    try{input.value=win.localStorage.getItem('pondos-wp-addr')||'';}catch{}
    const go=n('button',{type:'submit',class:'haze-tip-secondary'},currentUser()?'Join':'Join as guest'),msg=n('small',{role:'status'});
    f=n('form',{class:'haze-guest-join'},n('div',{},input,go),msg);
    f.onsubmit=async event=>{
      event.preventDefault();if(go.disabled)return;go.disabled=true;
      try{await ctx.guestJoin(drop.id,input.value.replace(/\s+/g,''),t=>{msg.textContent=t;});guestForms.delete(drop.id);await sync(true);}
      catch(e){msg.textContent=String(e.message||e).replace(/^HUMAN_CHECK:\s*/,'');go.disabled=false;}
    };
    guestForms.set(drop.id,f);return f;
  }
  const receive=event=>{
    if(event.origin!==origin)return;const body=event.data,flight=flights.get(body?.intent);
    if(!flight||event.source!==flight.source||body?.version!==1)return;
    if(body.type==='haze:tip-review-closed'&&!flight.txid){flights.delete(flight.id);render();return;}
    if(body.type==='haze:group-tip-error'){if(flight.view?.active())flight.view.status.textContent=body.message;return;}
    if(body.type!=='haze:tip-submitted'||!HASH.test(body.txid||'')||flight.txid)return;
    flight.txid=body.txid;save();if(flight.view?.active())flight.view.close();render();void check(flight);void sync(true);
  };
  // /airdrop 500 pepe 12h: starts a timed airdrop for all linked frens at once. Nothing is paid now; the host
  // reviews and approves the payout in Haze when the time is up. Returns false (not /airdrop), 'opened' or 'error'.
  function command(text){
    let word;try{word=parseWordCommand(text);}catch(e){ctx.notify?.(e.message);return 'error';}
    if(word)return wordCommand(word);
    let parsed;try{parsed=parseAirdropCommand(text);}catch(e){ctx.notify?.(e.message);return 'error';}
    if(!parsed)return false;
    let total;try{total=amountAtomic(parsed.amount);}catch(e){ctx.notify?.(e.message);return 'error';}
    try{signed();}catch{return 'error';}
    const start=async()=>{
      try{
        if(!ctx.wallet()?.address)await ctx.refreshWallet();
        if(!ctx.wallet()?.address){await ctx.connect(()=>start());return;}
        await rpc('gry_haze_group_create',{p_options:{mode:'airdrop',audience:'all',total_atomic:total,seconds:parsed.minutes*60,title:parsed.title,note:''}});
        ctx.notify?.('🎉 Airdrop live: '+formatAtomic(total)+' PEP for '+(parsed.minutes>=60&&parsed.minutes%60===0?parsed.minutes/60+(parsed.minutes===60?' hour':' hours'):parsed.minutes+' min')+'. Frens press Join airdrop under the chat; you approve the payout in Haze when it ends.',true);
        await sync(true);
      }catch(e){ctx.notify?.(e.message);}
    };
    void start();return 'opened';
  }
  // /word ribbit 500 pepe 2h 5: a say-the-word round for all linked frens; the first 5 to type "ribbit" win.
  function wordCommand(parsed){
    let total;try{total=amountAtomic(parsed.amount);}catch(e){ctx.notify?.(e.message);return 'error';}
    try{signed();}catch{return 'error';}
    const start=async()=>{
      try{
        if(!ctx.wallet()?.address)await ctx.refreshWallet();
        if(!ctx.wallet()?.address){await ctx.connect(()=>start());return;}
        await rpc('gry_haze_group_create',{p_options:{mode:'word',audience:'all',total_atomic:total,seconds:parsed.seconds,winners:parsed.winners,answer:parsed.word,title:'',note:''}});
        ctx.notify?.('🎉 Say “'+parsed.word+'”: '+formatAtomic(total)+' PEP for the first '+(parsed.winners===1?'fren':parsed.winners+' frens')+', '+lengthLabel(parsed.seconds)+'. You approve the payout in Haze when it ends.',true);
        await sync(true);
      }catch(e){ctx.notify?.(e.message);}
    };
    void start();return 'opened';
  }
  win.addEventListener('message',receive);const visible=()=>{if(!doc.hidden)void sync(true);};doc.addEventListener('visibilitychange',visible);
  return {setWalletLoading(value){if(button)button.disabled=value;},mount(parent){button=n('button',{type:'button',class:'haze-wallet-link',onclick:()=>void open()},'🎉 Group tips');button.disabled=!!currentUser();parent.append(' ',button);
      help=n('button',{type:'button',class:'haze-wallet-link','aria-label':'Chat help',title:'Commands, drops and bug reports'},'?');
      help.onclick=()=>{const view=modal('Chat help');view.body.append(
        n('p',{},'Link your receiving wallet through Haze to receive PEP. '+(ctx.messageTips===false?'Tap a fren’s name and use 💚 Tip on their card to tip them.':'Use Tip beside a message to tip that fren.')),
        n('p',{},'/tip @nick amount [pepe] [note] opens a tip review, e.g. /tip @Lemon 500 pepe. It finds frens who wrote here lately or are online. /answer your answer enters a trivia round. For Say the word, type the displayed word.'),
        n('p',{},'/airdrop amount pepe time [title] starts a timed airdrop for logged-on frens with Haze, e.g. /airdrop 500 pepe 12h (1 minute to 12 hours). For guests too, use the 🎁 Drop window.'),
        n('p',{},'/word word amount pepe [time] [winners] starts Say the word, e.g. /word ribbit 500 pepe 2h 5: the first 5 frens to type ribbit win (10 seconds to 6 hours, 1 winner by default). It can run alongside a trivia round (up to 5 minutes).'),
        n('p',{},'🎁 N live beside the chat title shows drops you can still join; tap it to jump to them. Cards you can join glow, and they turn orange in the last 5 minutes.'),
        n('p',{},'Timed airdrop: press 🎁 Join airdrop before the timer ends. Any fren with Discord and a linked Haze wallet can join while it runs, even if they arrive late. Entry is free; winner limits apply.'),
        n('p',{},'Guests can join the airdrops marked “guests welcome” with a PEP address: one guest per network, after a quick human check. All other drops need Discord (one fren, one account) and a receiving wallet linked through Haze.'),
        n('p',{},'The host approves payment in Haze after the round. Joining does not guarantee payment. Finished drops disappear from this panel after 30 minutes, cancelled ones at once. Messages are up to 200 characters.'),
        ...(ctx.howto?[n('button',{type:'button',class:'haze-tip-secondary',onclick:()=>{view.close();ctx.howto();}},'◇ How to link Haze')]:[]),
        reportButton(view),
        ...(inboxCount!=null?[inboxButton(view)]:[]),
        n('small',{},'Reports go straight to the PepecoinHub team (Haze problems also to the Haze team). Never include wallet passwords, seed phrases or private keys.'));
      };
      void pollInbox();
      chip=n('button',{type:'button',class:'haze-live-chip',hidden:true,title:'Live drops you can join'});chip.onclick=showLive;
      const log=ctx.chatLog?.();(log?.closest('.lan-win')?.querySelector('.lan-top')||parent).append(...(ctx.howto?[give=n('button',{type:'button',class:'haze-wallet-link haze-give-b',title:'Give PEP to the frens in the chat',onclick:()=>void open()},'🎁 ',n('span',{},'Drop'))]:[]),chip,help);void sync(true);void pollInbox();},sync,open,command,review:id=>reviewPayout(id),destroy(){stopped=true;save();clearTimeout(timer);clearTimeout(expiryTimer);clearTimeout(inboxTimer);clearInterval(ticker);win.removeEventListener('message',receive);doc.removeEventListener('visibilitychange',visible);panel?.remove();help?.remove();give?.remove();chip?.remove();button?.remove();}};
}
