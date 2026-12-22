// Fictional test doubles only. No browser, server, account or wallet required.
import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {preparePondFrame, openSimulatedReceipts, HAZE_TEST} from '../docs/haze-test/pond-test.mjs';

const base='https://test.hazewallet.com/_haze_test/pond-partner';
const uuid=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0');
const sim=i=>'sim-'+String(i).padStart(64,'0');
const ready={type:'haze:test-pair-ready',version:1};
const caps={authentication:'haze-auth-v1',chatTipInline:1,chatTipProtocol:1,protectedApproval:true,chatTipQuick:1};
const submitted=i=>({type:'haze:test-tip-submitted',version:1,intent:uuid(i),receiptId:sim(i)});
class Events {
  events=new Map();
  addEventListener(k,fn){if(!this.events.has(k))this.events.set(k,new Set());this.events.get(k).add(fn);}
  removeEventListener(k,fn){this.events.get(k)?.delete(fn);}
  fire(k,e){for(const fn of [...(this.events.get(k)||[])])fn(e);}
}
class Click { type='click';isTrusted=true;view=window; }
class Message {
  constructor(source,data,edit={}){Object.assign(this,{source,data,origin:HAZE_TEST,isTrusted:true},edit);}
}
class Frame extends Events {
  ownerDocument=window.document;isConnected=true;attrs=new Set();contentDocument={URL:'about:blank'};
  hasAttribute(n){return this.attrs.has(n);}
}
function fixture(t){
  const before=Object.getOwnPropertyDescriptor(globalThis,'window');
  t.after(()=>{if(before)Object.defineProperty(globalThis,'window',before);else delete globalThis.window;});
  const timers=new Set(),values=new Map(),forms=[],posts=[],opens=[];
  const target=()=>({closed:false,log:[],postMessage(data,origin){this.log.push({data,origin});},close(){this.closed=true;}});
  const popup=target(),child=target(),win=new Events();
  const doc={hidden:false,body:{append(form){forms.push(form);}},createElement(tag){
    if(tag==='input')return {};
    assert.equal(tag,'form');
    return {append(el){this.field=el;},remove(){this.removed=true;},submit(){
      posts.push([this.action,this.method,this.enctype,this.target,this.field.type,this.field.name,this.field.value.length]);
    }};
  }};
  let chain=Promise.resolve();
  Object.assign(win,{top:win,isSecureContext:true,location:{origin:'https://pepecoinhub.com'},document:doc,crypto:webcrypto,
    frames:{},HTMLIFrameElement:Frame,MouseEvent:Click,MessageEvent:Message,
    open(...args){opens.push(args);return popup;},
    localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)},
    navigator:{userActivation:{isActive:true},locks:{request(key,fn){
      const work=chain.then(fn);chain=work.catch(()=>{});return work;
    }}},
    setTimeout(fn){timers.add(fn);return fn;},clearTimeout(fn){timers.delete(fn);}
  });
  Object.defineProperty(child,'name',{set(name){win.frames[name]=child;}});
  globalThis.window=win;
  const config={userId:uuid(81),projectOrigin:'https://jzkljrxhxxddkgchlhxs.supabase.co',
    simulatedReceipts:true,isCurrentTester:id=>id===uuid(81)};
  const frame=new Frame(),click=new Click();
  frame.contentWindow=child;
  const send=(source,data,edit)=>win.fire('message',new Message(source,data,edit));
  const start=()=>preparePondFrame(click,frame,config);
  const begin=()=>send(popup,ready);
  const approve=edit=>send(popup,{type:'haze:test-pair-permit',version:1,id:popup.log[0].data.id,permit:'d'.repeat(64),...edit});
  const load=()=>{frame.contentDocument=null;frame.fire('load',{isTrusted:true});};
  const answer=(result=caps,edit={})=>send(child,{type:'haze:response',version:1,id:child.log[0].data.id,result,...edit});
  async function pair(){
    const pending=start();begin();approve();load();answer();await pending;
  }
  const event=(i,edit)=>new Message(child,submitted(i),edit);
  const queue=()=>openSimulatedReceipts(config);
  return {start,begin,approve,load,answer,pair,send,child,popup,click,frame,config,event,queue,win,values,posts,forms,opens,timers};
}

test('one popup, one POST, then capabilities on the exact frame',async t=>{
  const f=fixture(t),p=f.start();
  assert.equal(f.opens.length,1);
  const [url,target,features]=f.opens[0];
  assert.equal(url,base);assert.equal(target,'_blank');assert.doesNotMatch(features,/noopener|noreferrer/);
  f.send({},ready);assert.equal(f.popup.log.length,0);
  f.begin();
  const id=f.popup.log[0].data.id;
  assert.match(id,/^[0-9a-f]{32}$/);
  assert.deepEqual(f.popup.log,[{data:{type:'haze:test-pair-start',version:1,id},origin:HAZE_TEST}]);
  assert.equal(f.posts.length,0);
  f.approve();
  assert.deepEqual(f.posts,[[base+'/widget.html?haze-chat=1','post','application/x-www-form-urlencoded',f.frame.name,'hidden','permit',64]]);
  assert.equal(f.forms[0].field.value,'');assert.ok(f.forms[0].removed);assert.equal(f.values.size,0);
  f.frame.fire('load',{isTrusted:true});assert.equal(f.child.log.length,0);
  f.load();
  const q=f.child.log[0].data;
  assert.notEqual(q.id,id);
  assert.deepEqual(f.child.log,[{origin:HAZE_TEST,data:{type:'haze:request',version:1,id:q.id,method:'capabilities',params:{}}}]);
  f.answer();assert.equal(await p,f.frame);
  assert.equal(f.win.events.get('message').size,0);assert.equal(f.timers.size,0);
  await assert.rejects(f.start());
});

for(const [label,change] of Object.entries({
  'wrong project':f=>f.config.projectOrigin='https://production.invalid',
  disabled:f=>f.config.simulatedReceipts=false,unlisted:f=>f.config.isCurrentTester=()=>false,
  anonymous:f=>f.config.userId=null,host:f=>f.win.location.origin='https://www.pepecoinhub.com',
  nested:f=>f.win.top={},inactive:f=>f.win.navigator.userActivation.isActive=false,
  synthetic:f=>f.click.isTrusted=false,hidden:f=>f.win.document.hidden=true,
  detached:f=>f.frame.isConnected=false,src:f=>f.frame.attrs.add('src'),
  srcdoc:f=>f.frame.attrs.add('srcdoc'),sandbox:f=>f.frame.attrs.add('sandbox'),
  reused:f=>f.frame.contentDocument=null
}))test('pairing refuses '+label+' before opening a window',async t=>{
  const f=fixture(t);change(f);await assert.rejects(f.start());assert.equal(f.opens.length,0);
});

test('blocked popup never posts',async t=>{
  const f=fixture(t);f.win.open=()=>null;await assert.rejects(f.start());assert.equal(f.posts.length,0);
});
for(const [label,act] of Object.entries({
  'untrusted event':f=>f.send(f.popup,ready,{isTrusted:false}),
  'wrong origin':f=>f.send(f.popup,ready,{origin:'https://hazewallet.com'}),
  'wrong sender':f=>f.send(f.child,ready),
  'wrong version':f=>f.send(f.popup,{...ready,version:2}),
  'extra data':f=>f.send(f.popup,{...ready,extra:1}),
  'late approval':f=>{f.begin();f.config.isCurrentTester=()=>false;f.approve();},
  'mismatched id':f=>{f.begin();f.approve({id:'x'});},
  'malformed grant':f=>{f.begin();f.approve({permit:'HI'});},
  'frame replaced':f=>{f.begin();f.frame.contentWindow={};f.approve();},
  'target changed':f=>{f.begin();f.win.frames={};f.approve();},
  'timeout':f=>[...f.timers][0](),
  'page exit':f=>f.win.fire('pagehide',{})
}))test('pairing stops on '+label,async t=>{
  const f=fixture(t),p=f.start();act(f);await assert.rejects(p);
  assert.equal(f.posts.length,0);assert.equal(f.timers.size,0);assert.equal(f.win.events.get('message').size,0);
});
for(const [label,action] of Object.entries({
  'missing Quick Tips':f=>f.answer({...caps,chatTipQuick:0}),
  'mismatched request':f=>f.answer(caps,{id:'wrong'}),
  'duplicate approval':f=>f.approve(),
  'capability timeout':f=>[...f.timers][0]()
}))test('no usable frame after '+label,async t=>{
  const f=fixture(t),p=f.start();f.begin();f.approve();f.load();action(f);await assert.rejects(p);
  assert.equal(f.posts.length,1);assert.equal(await (await f.queue()).expect(f.frame,uuid(5)),false);
});

test('only paired and expected test submissions can enqueue, never a real txid',async t=>{
  const f=fixture(t),q=await f.queue();
  assert.equal(await q.expect(f.frame,uuid(1)),false);
  await f.pair();assert.equal(await q.receive(f.event(1)),null);
  assert.ok(await q.expect(f.frame,uuid(1)));
  for(const edit of [{source:{}},{origin:'https://hazewallet.com'},{isTrusted:false},{data:submitted(2)},
    {data:{...submitted(1),receiptId:'a'.repeat(64)}},{data:{...submitted(1),version:2}},
    {data:{...submitted(1),txid:'b'.repeat(64)}},{data:{...submitted(1),type:'haze:tip-submitted'}}]){
    assert.equal(await q.receive(f.event(1,edit)),null);
  }
  assert.deepEqual(await q.pending(),[]);
  const got=await Promise.all([q.receive(f.event(1)),q.receive(f.event(1))]);
  assert.equal(got.filter(Boolean).length,1);assert.equal(await q.expect(f.frame,uuid(1)),false);
  assert.ok(await q.expect(f.frame,uuid(2)));
  assert.equal(await q.receive(f.event(2,{data:{...submitted(2),receiptId:sim(1)}})),null);
  q.forget(uuid(2));assert.equal(await q.receive(f.event(2)),null);
});

test('reopening recovers only this tester’s pending simulation, without user or wallet details',async t=>{
  const f=fixture(t);await f.pair();
  const a=await f.queue(),b=await f.queue();
  assert.ok(await a.expect(f.frame,uuid(1)));assert.ok(await b.expect(f.frame,uuid(1)));
  const results=await Promise.all([a.receive(f.event(1)),b.receive(f.event(1))]);
  assert.equal(results.filter(Boolean).length,1);
  const q=await f.queue(),row={intent:uuid(1),receiptId:sim(1),state:'pending'};
  assert.deepEqual(await q.pending(),[row]);assert.equal(f.values.size,1);
  const [key,body]=[...f.values][0];
  assert.match(key,/^ph-haze-test-sim-v1:[0-9a-f]{64}$/);
  assert.ok(!body.includes(f.config.userId));assert.deepEqual(JSON.parse(body),[row]);
  const other=await openSimulatedReceipts({...f.config,userId:uuid(82),isCurrentTester:id=>id===uuid(82)});
  assert.deepEqual(await other.pending(),[]);assert.equal(await other.expect(f.frame,uuid(2)),false);
  assert.equal(await q.markSynced(row.intent,sim(2)),false);
  assert.ok(await q.markSynced(row.intent,row.receiptId));assert.deepEqual(await (await f.queue()).pending(),[]);
  assert.equal(await q.expect(f.frame,row.intent),false);
});

test('frame navigation, sign-out and corrupt history fail closed',async t=>{
  const f=fixture(t);await f.pair();
  const q=await f.queue();assert.ok(await q.expect(f.frame,uuid(5)));
  f.frame.fire('load',{isTrusted:true});assert.equal(await q.receive(f.event(5)),null);
  assert.equal(await q.expect(f.frame,uuid(7)),false);
  f.config.isCurrentTester=()=>false;await assert.rejects(q.pending());await assert.rejects(f.queue());
  f.config.isCurrentTester=()=>true;
  f.win.localStorage.getItem=()=>JSON.stringify([{intent:uuid(1),receiptId:sim(1),state:'pending',txid:sim(1)}]);
  await assert.rejects(q.pending(),/Invalid/);
});

test('twenty pending receipts stop new requests. Only synced history can make room',async t=>{
  const f=fixture(t);await f.pair();
  const q=await f.queue();
  for(let i=1;i<=20;i++){assert.ok(await q.expect(f.frame,uuid(i)));assert.ok(await q.receive(f.event(i)));}
  assert.equal(await q.expect(f.frame,uuid(21)),false);assert.equal((await q.pending()).length,20);
  assert.ok(await q.markSynced(uuid(1),sim(1)));
  assert.ok(await q.expect(f.frame,uuid(21)));assert.ok(await q.receive(f.event(21)));
  assert.equal((await q.pending()).length,20);assert.equal(JSON.parse([...f.values.values()][0]).length,20);
});
