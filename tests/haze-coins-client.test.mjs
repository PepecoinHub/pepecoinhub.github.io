import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hazeCoins,coinAmountAtomic,coinFormat,parseCoinTip,coinRequest,coinSubmissionMatches,createHazeCoins,HAZE_COINS_FOR_ALL} from '../docs/games/js/haze-coins.mjs';

const vectors=JSON.parse(readFileSync(new URL('fixtures/haze-coins-vectors.json',import.meta.url)));
const fakeWin=(search,store=new Map())=>({location:{search},localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});

test('switch: off by default, ?haze=coins remembers it in this browser, ?haze=nocoins turns it off',()=>{
  assert.equal(HAZE_COINS_FOR_ALL,false);
  const store=new Map();
  assert.equal(hazeCoins(fakeWin('',store)),false);
  assert.equal(hazeCoins(fakeWin('?haze=coins',store)),true);
  assert.equal(hazeCoins(fakeWin('',store)),true);
  assert.equal(hazeCoins(fakeWin('?haze=nocoins',store)),false);
  assert.equal(hazeCoins({}),false);
  // Off means no module at all: the PEP tip code gets null and never calls it.
  assert.equal(createHazeCoins({win:fakeWin(''),enabled:false}),null);
});

test('amounts: exact base units, per-coin limits, comma decimals',()=>{
  assert.equal(coinAmountAtomic('5','DOGE','100000000','100000000000000'),'500000000');
  assert.equal(coinAmountAtomic('0,001','LTC','100000','10000000000'),'100000');
  assert.equal(coinAmountAtomic('1.23456789','DOGE','100000000','100000000000000'),'123456789');
  for(const bad of ['0.5','abc','1.123456789','-1','1e3',''])assert.throws(()=>coinAmountAtomic(bad,'DOGE','100000000','100000000000000'));
  assert.throws(()=>coinAmountAtomic('101','LTC','100000','10000000000'),/between 0.001 and 100 LTC/);
  assert.equal(coinFormat('123456789'),'1.23456789');assert.equal(coinFormat('100000000'),'1');
});

test('/tip with a coin: only coins enabled for this account; PEP and unknown coins stay with the PEP parser',()=>{
  assert.deepEqual(parseCoinTip('/tip Lemon 5 doge thanks!',['DOGE','LTC']),{nick:'Lemon',amount:'5',asset:'DOGE',note:'thanks!'});
  assert.deepEqual(parseCoinTip('/tip @lewisbong 0,01 LTC',['DOGE','LTC']),{nick:'lewisbong',amount:'0.01',asset:'LTC',note:''});
  assert.deepEqual(parseCoinTip('/tip Lemon 5doge',['DOGE']),{nick:'Lemon',amount:'5',asset:'DOGE',note:''});
  assert.equal(parseCoinTip('/tip Lemon 500 pepe',['DOGE','LTC']),null);
  assert.equal(parseCoinTip('/tip Lemon 1 btc',['DOGE','LTC']),null);
  assert.equal(parseCoinTip('/tip Lemon 5 doge',[]),null);
  assert.equal(parseCoinTip('hello',['DOGE']),null);
});

test('only the agreed v2 request fields leave the page, matching the Haze vector shape',()=>{
  const v=vectors.examples[0].request;
  assert.deepEqual(coinRequest({...v,recipient_nick:'Lemon',note:'gm',message_id:5}),v);
  for(const patch of [{version:1},{type:'haze:tip-review'},{id:'x'},{amountAtomic:'1.5'},{expiresAt:'soon'},{linkId:null},{recipient:v.sender},{asset:'doge'}])
    assert.throws(()=>coinRequest({...v,...patch}));
});

test('a submission counts only from the Haze frame, for this intent, coin and network',()=>{
  const v=vectors.examples[0],source={},flight={source,intent:v.request};
  const event=data=>({origin:'https://hazewallet.com',source,data});
  assert.equal(coinSubmissionMatches(event(v.reply),flight,'https://hazewallet.com'),true);
  assert.equal(coinSubmissionMatches({...event(v.reply),origin:'https://evil.example'},flight,'https://hazewallet.com'),false);
  assert.equal(coinSubmissionMatches({...event(v.reply),source:{}},flight,'https://hazewallet.com'),false);
  for(const patch of [{version:1},{asset:'LTC'},{network:'litecoin'},{id:'00000000-0000-4000-8000-000000000000'},{txid:'xyz'}])
    assert.equal(coinSubmissionMatches(event({...v.reply,...patch}),flight,'https://hazewallet.com'),false);
});

for(const asset of ['DOGE','LTC'])test(asset+' link button starts a coin-link and registers the proof once',async()=>{
  const calls=[],proof={address:'example',publicKey:'fixture',signature:'fixture'};
  const challenge={asset,nonce:'mock-nonce'},frame={};
  const win={...fakeWin('?haze=coins'),addEventListener(){},removeEventListener(){}};
  const doc={addEventListener(){},removeEventListener(){}};
  const node=(tag,attrs,...children)=>({tag,children,append(...el){children.push(...el);}});
  const status={};
  const coins=createHazeCoins({node,win,doc,currentUser:()=>'tester',ensureWallet:async()=>frame,
    capabilities:()=>({coinTips:2,coinAssets:['DOGE','LTC']}),
    rpc:async(name,args)=>{
      if(name==='gry_coin_status')return {assets:[{asset,name:asset}],links:{}};
      calls.push([name,args]);return challenge;
    },
    frameRequest:async(f,method,args)=>{calls.push([f,method,args]);return proof;},
    invoke:async data=>{calls.push(data);return proof;}});
  try{
    await coins.refresh();
    const section=coins.linkSection({status,active:()=>true});
    const button=section.children[1].children.find(child=>child.tag==='button');
    button.onclick();
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(calls,[['gry_coin_link_begin',{p_asset:asset}],[frame,'coin-link',{challenge}],
      {action:'coin-link',proof:{asset,nonce:challenge.nonce,...proof}}]);
    assert.equal(button.disabled,false);
    assert.match(status.textContent,/linked/);
  }finally{coins.destroy();}
});
