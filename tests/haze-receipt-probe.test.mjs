import test from 'node:test';
import assert from 'node:assert/strict';
import {probe,scriptAddress} from '../games/supabase/functions/haze-receipt-probe/probe.mjs';
import {COINS,coinScript} from '../games/supabase/functions/haze-wallet/coins.mjs';

// The rehearsal probe itself, on synthetic Blockbook data (no network).
function chain(asset,{conf=6,payees=1}={}){
  const [a,b]=asset==='DOGE'?['DGm91dij7YPH9FFhhWgVPmkp6RgJAxRA69','D898rcvNJhgiXJdMud5GJCLszGoe55wA7y']
    :['ltc1q6rs264e077l6vxae3q4wkakuzdke3x6rnha5pe','ltc1qgt43v60a8dsl29pxkzgwu9wx7mytagf3p7g5gp'];
  const txid='ab'.repeat(32),parent='cd'.repeat(32);
  const vout=[{n:0,value:'150000000',hex:coinScript(asset,b)},{n:1,value:'40000000',hex:coinScript(asset,a)}];
  if(payees===2)vout.push({n:2,value:'5',hex:'76a914'+'11'.repeat(20)+'88ac'});
  const txs={[txid]:{txid,confirmations:conf,blockHash:'ef'.repeat(32),blockTime:1797300000,vin:[{txid:parent,vout:0}],vout},
    [parent]:{txid:parent,confirmations:99,vout:[{n:0,value:'200000000',hex:coinScript(asset,a)}]}};
  return {txid,a,b,reader:{readGenesis:async()=>COINS[asset].genesis,readTx:async id=>structuredClone(txs[id])}};
}
test('probe: DOGE and LTC confirmed, all negatives rejected, pending below 6, recovery after a failed lookup',async()=>{
  for(const asset of ['DOGE','LTC']){
    const {txid,a,b,reader}=chain(asset);
    const r=await probe(asset,txid,reader);
    assert.ok(r.every(x=>x.pass),asset+' '+JSON.stringify(r.filter(x=>!x.pass)));
    assert.deepEqual(r.map(x=>x.name),['genesis','funding input read','payment','confirmed at 6+','pending when more confirmations are required',
      'wrong amount rejected','wrong recipient rejected','wrong sender rejected','other chain rejected','outside the tip time window rejected','recovery after a failed lookup']);
    assert.match(r.find(x=>x.name==='payment').detail,new RegExp(b));
    const low=await probe(asset,chain(asset,{conf:3}).txid,chain(asset,{conf:3}).reader);
    assert.ok(low.find(x=>x.name==='pending below 6').pass);
  }
  assert.equal(scriptAddress('DOGE','0014'+'11'.repeat(20)),null);
});
test('probe: wrong genesis and unsupported shapes are reported, not hidden',async()=>{
  const {txid,reader}=chain('DOGE');
  const r=await probe('DOGE',txid,{...reader,readGenesis:async()=>COINS.LTC.genesis});
  assert.equal(r.find(x=>x.name==='genesis').pass,false);
  const two=chain('DOGE',{payees:2});
  assert.equal((await probe('DOGE',two.txid,two.reader)).at(-1).pass,false);
  assert.equal((await probe('BTC',txid,reader))[0].pass,false);
});
