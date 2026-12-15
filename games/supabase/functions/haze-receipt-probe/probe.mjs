// One-off rehearsal for DOGE/LTC receipts (owner + Haze, 2026-12-15). Reads public mainnet transactions through the
// reader it is given and runs the Hub's real verifier (coins.mjs) against synthetic intents built from each
// transaction. Writes nothing anywhere and never moves funds. Delete this function after the rehearsal.
import {COINS,coinScript,scriptAddress,verifyCoinTip} from '../haze-wallet/coins.mjs';
import {blockbookTx,isHash} from '../haze-wallet/core.mjs';
export {scriptAddress};

// A valid address on each chain that is neither side of the probed payment (Haze v2 test vectors, unfunded).
export const OTHERS={DOGE:['D898rcvNJhgiXJdMud5GJCLszGoe55wA7y','DGm91dij7YPH9FFhhWgVPmkp6RgJAxRA69'],
  LTC:['ltc1qgt43v60a8dsl29pxkzgwu9wx7mytagf3p7g5gp','ltc1q6rs264e077l6vxae3q4wkakuzdke3x6rnha5pe']};

const iso=s=>new Date(s*1000).toISOString();
async function expectFail(name,run,report){
  try{await run();report.push({name,pass:false,detail:'accepted, should have been rejected'});}
  catch(error){report.push({name,pass:true,detail:String(error?.message||error).slice(0,120)});}
}

// reader: {readGenesis, readTx}. Returns a list of {name, pass, detail}. Never throws for a single case.
export async function probe(asset,txid,reader){
  const report=[],c=COINS[asset];
  if(!c||!isHash(txid))return [{name:'input',pass:false,detail:'unknown coin or bad txid'}];
  try{
    const genesis=await reader.readGenesis();
    report.push({name:'genesis',pass:genesis===c.genesis,detail:String(genesis).slice(0,16)+'…'});
    const tx=blockbookTx(await reader.readTx(txid));
    if(tx?.txid!==txid)return [...report,{name:'lookup',pass:false,detail:'reader returned another transaction'}];
    const first=tx.vin?.[0];
    const parent=blockbookTx(await reader.readTx(first.txid));
    const senderHex=parent.vout.find(o=>o.n===first.vout)?.hex;
    const sender=senderHex&&scriptAddress(asset,senderHex);
    const pays=(tx.vout||[]).filter(o=>o.hex!==senderHex);
    const recipient=pays.length===1?scriptAddress(asset,pays[0].hex):null;
    report.push({name:'funding input read',pass:!!sender,detail:sender?'sender '+sender:'first input is not a plain '+(c.kind)+' output'});
    if(!sender||!recipient)return [...report,{name:'shape',pass:false,detail:'need exactly one payee plus sender-only change ('+pays.length+' payees)'}];
    const amount=String(pays[0].value),conf=tx.confirmations,time=Number.isSafeInteger(tx.blockTime)?tx.blockTime:Math.floor(Date.now()/1000);
    const intent={asset,network:c.network,txid,sender,address:recipient,amount_atomic:amount,min_atomic:'1',max_atomic:'99999999999999999999',
      confirmations:6,created_at:iso(time-60),expires_at:iso(time+60)};
    const other=OTHERS[asset].find(a=>a!==sender&&a!==recipient);
    report.push({name:'payment',pass:true,detail:amount+' base units to '+recipient+', '+conf+' confirmations'});
    const real=await verifyCoinTip(intent,tx,reader.readTx);
    report.push({name:conf>=6?'confirmed at 6+':'pending below 6',pass:conf>=6?real.state==='confirmed':real.state==='pending',detail:JSON.stringify(real).slice(0,120)});
    if(conf<100){const r=await verifyCoinTip({...intent,confirmations:Math.min(100,conf+1)},tx,reader.readTx);
      report.push({name:'pending when more confirmations are required',pass:r.state==='pending',detail:r.state});}
    await expectFail('wrong amount rejected',()=>verifyCoinTip({...intent,amount_atomic:String(BigInt(amount)+1n)},tx,reader.readTx),report);
    await expectFail('wrong recipient rejected',()=>verifyCoinTip({...intent,address:other},tx,reader.readTx),report);
    await expectFail('wrong sender rejected',()=>verifyCoinTip({...intent,sender:other},tx,reader.readTx),report);
    await expectFail('other chain rejected',()=>verifyCoinTip({...intent,asset:asset==='DOGE'?'LTC':'DOGE',network:asset==='DOGE'?'litecoin':'dogecoin'},tx,reader.readTx),report);
    await expectFail('outside the tip time window rejected',()=>verifyCoinTip({...intent,created_at:iso(time+86400),expires_at:iso(time+86460)},tx,reader.readTx),report);
    // A lookup that fails once: that check errors (tip stays unresolved), the next check succeeds.
    let failed=false;const flaky=async id=>{if(!failed){failed=true;throw Error('simulated 503');}return reader.readTx(id);};
    let first1=null;try{await verifyCoinTip(intent,tx,flaky);}catch(error){first1=String(error.message);}
    const again=await verifyCoinTip(intent,tx,flaky);
    report.push({name:'recovery after a failed lookup',pass:first1==='simulated 503'&&again.state===real.state,detail:'first: '+first1+', then: '+again.state});
    coinScript(asset,recipient);
  }catch(error){report.push({name:'error',pass:false,detail:String(error?.message||error).slice(0,160)});}
  return report;
}
