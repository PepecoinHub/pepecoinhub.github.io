import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COINS,coinScript,addressFromKey,linkMessage,verifyCoinProof,verifyCoinTip} from '../games/supabase/functions/haze-wallet/coins.mjs';
import {handleHaze} from '../games/supabase/functions/haze-wallet/handler.mjs';

// Haze v2 vectors (2026-12-14): disposable, unfunded test wallets with the test tag and test wallet origin.
const vectors=JSON.parse(readFileSync(new URL('fixtures/haze-coins-vectors.json',import.meta.url)));
const TEST={tag:'HazeWallet/PepecoinHub/test/link-ownership/v2',walletOrigin:'https://test.hazewallet.com'};
const now=vectors.challengeVerificationTimeMs;
const supported=vectors.examples.filter(e=>Object.hasOwn(COINS,e.asset));
const challengeOf=(e,a)=>({asset:e.asset,network:e.network,audience:'https://pepecoinhub.com',account:a.challenge.account,nonce:a.challenge.nonce,expiresAt:a.challenge.expiresAt});
const proofOf=(e,a)=>({asset:e.asset,nonce:a.challenge.nonce,address:a.challenge.address,...a.proof});

test('Hub rebuilds the exact signed bytes of every DOGE and LTC Haze vector and verifies them',()=>{
  assert.deepEqual(supported.map(e=>e.asset),['DOGE','LTC']);
  for(const e of supported)for(const a of e.accounts){
    assert.equal(linkMessage(challengeOf(e,a),a.challenge.address,TEST),a.message);
    assert.equal(verifyCoinProof(proofOf(e,a),challengeOf(e,a),{...TEST,now}),a.challenge.address);
  }
});

test('ownership proofs fail on any substitution, another network, expiry or the production tag',()=>{
  const e=supported[0],a=e.accounts[0],b=e.accounts[1],ch=challengeOf(e,a),pr=proofOf(e,a);
  for(const patch of [{signature:'00'.repeat(64)},{address:b.challenge.address},{publicKey:b.proof.publicKey},{nonce:'0'.repeat(64)},{asset:'LTC'},{extra:1}])
    assert.throws(()=>verifyCoinProof({...pr,...patch},ch,{...TEST,now}));
  for(const patch of [{account:'tester-b'},{network:'litecoin'},{audience:'https://evil.example'},{expiresAt:ch.expiresAt+1}])
    assert.throws(()=>verifyCoinProof(pr,{...ch,...patch},{...TEST,now}));
  assert.throws(()=>verifyCoinProof(pr,ch,{...TEST,now:ch.expiresAt}),/expired/);
  assert.throws(()=>verifyCoinProof(pr,ch,{now}),/could not be verified/);
  // The other coin's key cannot prove a DOGE address.
  const ltc=supported[1].accounts[0];
  assert.throws(()=>verifyCoinProof({...pr,publicKey:ltc.proof.publicKey,signature:ltc.proof.signature},ch,{...TEST,now}));
});

test('address rules: right network and checksum only; BTC and PEP are not coins here',()=>{
  for(const e of supported)for(const a of e.accounts)assert.match(coinScript(e.asset,a.challenge.address),e.asset==='DOGE'?/^76a914[a-f0-9]{40}88ac$/:/^0014[a-f0-9]{40}$/);
  const doge=supported[0].accounts[0].challenge.address,ltc=supported[1].accounts[0].challenge.address;
  assert.throws(()=>coinScript('DOGE',doge.slice(0,-1)+(doge.endsWith('9')?'8':'9')));
  assert.throws(()=>coinScript('LTC',ltc.slice(0,-1)+(ltc.endsWith('q')?'p':'q')));
  assert.throws(()=>coinScript('DOGE',ltc));assert.throws(()=>coinScript('LTC',doge));
  assert.throws(()=>coinScript('BTC','bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq'));
  assert.throws(()=>coinScript('PEP','PprqR9iJCymdgyU7MhGYEJEYTFiF3LLBA3'));
  const key=Uint8Array.from(supported[0].accounts[0].proof.publicKey.match(/../g),x=>parseInt(x,16));
  assert.equal(addressFromKey('DOGE',key),doge);
});

const txid='ab'.repeat(32),parentid='cd'.repeat(32),block='ef'.repeat(32);
function setup(asset){
  const e=supported.find(x=>x.asset===asset),sender=e.accounts[0].challenge.address,recipient=e.accounts[1].challenge.address;
  const created=Date.parse('2026-12-14T18:00:00.000Z');
  const intent={id:'00000000-0000-4000-8000-000000000001',asset,network:e.network,sender,address:recipient,amount_atomic:asset==='DOGE'?'100000000':'100000',
    min_atomic:asset==='DOGE'?'100000000':'100000',max_atomic:'100000000000000',confirmations:6,txid,created_at:new Date(created).toISOString(),
    expires_at:new Date(created+1800000).toISOString(),confirmed:false};
  const tx=()=>({txid,confirmations:6,blockHash:block,blockTime:Math.floor(created/1000)+60,vin:[{txid:parentid,vout:0}],
    vout:[{n:0,value:intent.amount_atomic,hex:coinScript(asset,recipient)},{n:1,value:'5000000',hex:coinScript(asset,sender)}]});
  const readTx=async id=>({txid:id,vout:[{n:0,value:asset==='DOGE'?'200000000':'6000000',hex:coinScript(asset,sender)}]});
  return {intent,tx,readTx,sender,recipient};
}

test('DOGE and LTC tips: exact amount to the linked recipient, change to sender, funded by sender, per-coin confirmations',async()=>{
  for(const asset of ['DOGE','LTC']){
    const {intent,tx,readTx,recipient}=setup(asset);
    assert.deepEqual(await verifyCoinTip(intent,tx(),readTx),{state:'confirmed',vout:0,block,time:tx().blockTime});
    assert.deepEqual(await verifyCoinTip(intent,{...tx(),confirmations:5},readTx),{state:'pending',confirmations:5,needed:6});
    for(const patch of [{txid:'00'.repeat(32)},{blockHash:'bad'},{blockTime:tx().blockTime-100000},{vin:[{txid:parentid,vout:0},{txid:parentid,vout:0}]},
      {vout:[{n:0,value:'1',hex:coinScript(asset,recipient)}]},
      {vout:[{n:0,value:intent.amount_atomic,hex:coinScript(asset,recipient)},{n:1,value:'1',hex:'76a914'+'11'.repeat(20)+'88ac'}]},
      {vout:[{n:0,value:intent.amount_atomic,hex:coinScript(asset,recipient)},{n:1,value:intent.amount_atomic,hex:coinScript(asset,recipient)}]}])
      await assert.rejects(verifyCoinTip(intent,{...tx(),...patch},readTx));
    await assert.rejects(verifyCoinTip(intent,tx(),async id=>({txid:id,vout:[{n:0,value:'900000000',hex:coinScript(asset,recipient)}]})),/did not spend from your linked/);
    await assert.rejects(verifyCoinTip({...intent,network:'bitcoin'},tx(),readTx));
    await assert.rejects(verifyCoinTip({...intent,amount_atomic:'1'},tx(),readTx),/Unsupported tip amount/);
  }
  // A DOGE intent cannot be paid with an LTC-shaped transaction and vice versa.
  const d=setup('DOGE'),l=setup('LTC');
  await assert.rejects(verifyCoinTip(d.intent,l.tx(),l.readTx));
});

function request(body){
  return new Request('https://x.supabase.co/functions/v1/haze-wallet',{method:'POST',headers:{origin:'https://pepecoinhub.com',authorization:'Bearer '+'t'.repeat(20),'content-type':'application/json'},body:JSON.stringify(body)});
}
const user={id:'11111111-1111-4111-8111-111111111111',identities:[{provider:'discord'}]};
const authenticate=async()=>user;

test('coin-link: the challenge comes from the server, then the link is finished with the verified address only',async()=>{
  const e=supported[0],a=e.accounts[0],calls=[];
  const rpc=async(name,args)=>{calls.push([name,args]);if(name==='haze_coin_link_context')return challengeOf(e,a);
    if(name==='haze_coin_link_finish')return {asset:e.asset,address:args.p_address,link_id:'5e72dd90-99fd-4f43-95b4-890d6d466c8e',linked_at:'2026-12-14T18:00:01.000001Z'};throw Error(name);};
  const res=await handleHaze(request({action:'coin-link',proof:proofOf(e,a)}),{authenticate,rpc,allowed:()=>true,now:()=>now,proofOptions:TEST});
  assert.equal(res.status,200);assert.equal((await res.json()).address,a.challenge.address);
  assert.deepEqual(calls.map(c=>c[0]),['haze_coin_link_context','haze_coin_link_finish']);
  assert.deepEqual(calls[1][1],{p_user:user.id,p_asset:'DOGE',p_nonce:a.challenge.nonce,p_address:a.challenge.address});
  const bad=await handleHaze(request({action:'coin-link',proof:{...proofOf(e,a),signature:'00'.repeat(64)}}),{authenticate,rpc,allowed:()=>true,now:()=>now,proofOptions:TEST});
  assert.equal(bad.status,400);
  const btc=await handleHaze(request({action:'coin-link',proof:{...proofOf(e,a),asset:'BTC'}}),{authenticate,rpc,allowed:()=>true,now:()=>now,proofOptions:TEST});
  assert.equal(btc.status,400);
});

test('coin-check: genesis pinned per coin, verified result confirmed via the server; missing reader keeps the txid',async()=>{
  const {intent,tx,readTx}=setup('DOGE'),calls=[];
  const rpc=async(name,args)=>{calls.push([name,args]);if(name==='haze_coin_tip_context')return intent;if(name==='haze_coin_tip_confirm')return {id:intent.id,asset:'DOGE',state:'confirmed',txid};throw Error(name);};
  const body={action:'coin-check',asset:'DOGE',intent:intent.id,txid};
  const ok=await handleHaze(request(body),{authenticate,rpc,allowed:()=>true,coins:{DOGE:{readGenesis:async()=>COINS.DOGE.genesis,readTx:async id=>id===txid?tx():readTx(id)}}});
  assert.equal(ok.status,200);assert.equal((await ok.json()).state,'confirmed');
  assert.deepEqual(calls.at(-1),['haze_coin_tip_confirm',{p_user:user.id,p_intent:intent.id,p_asset:'DOGE',p_txid:txid,p_vout:0,p_block:block,p_time:tx().blockTime}]);
  const wrongChain=await handleHaze(request(body),{authenticate,rpc,allowed:()=>true,coins:{DOGE:{readGenesis:async()=>COINS.LTC.genesis,readTx:async()=>tx()}}});
  assert.equal(wrongChain.status,400);assert.match((await wrongChain.json()).error,/not DOGE mainnet/);
  const none=await handleHaze(request(body),{authenticate,rpc,allowed:()=>true,coins:{}});
  assert.equal(none.status,400);assert.match((await none.json()).error,/not configured/);
  const pending=await handleHaze(request(body),{authenticate,rpc:async n=>n==='haze_coin_tip_context'?intent:assert.fail(n),allowed:()=>true,
    coins:{DOGE:{readGenesis:async()=>COINS.DOGE.genesis,readTx:async id=>id===txid?{...tx(),confirmations:2}:readTx(id)}}});
  assert.deepEqual(await pending.json(),{id:intent.id,asset:'DOGE',txid,state:'pending',confirmations:2,needed:6});
});
