import {handleHaze,boundedJSON,accessList} from './handler.mjs';
import {pickSpendingTxid} from './core.mjs';

const sb=Deno.env.get('SUPABASE_URL')||'';
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
const configured=Deno.env.get('PEP_BLOCKBOOK_URL')||'';
const allowed=accessList(Deno.env.get('HAZE_ACCESS'));
let indexer: URL|null=null;
const pinned=(value: string): URL|null=>{try{const url=new URL(value);if(url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname==='/')return url;}catch{}return null;};
indexer=pinned(configured);
// Other Scrypt coins: one Blockbook per coin, set as a secret (e.g. DOGE_BLOCKBOOK_URL). A coin without one cannot be checked.
const coinIndexers: Record<string,URL>={};
for(const asset of ['DOGE','LTC']){const url=pinned(Deno.env.get(asset+'_BLOCKBOOK_URL')||'');if(url)coinIndexers[asset]=url;}

async function read(url: string,init: RequestInit={}) {
  const response=await fetch(url,{...init,redirect:'error',signal:AbortSignal.any([init.signal||AbortSignal.timeout(25000),AbortSignal.timeout(10000)])});
  if(!response.ok){
    // Host and path only (never headers): visible in Supabase -> Edge Functions -> haze-wallet -> Logs.
    const where=new URL(url);console.error('haze-wallet upstream',response.status,where.host+where.pathname);
    throw Object.assign(Error('The payment reader or account service is unavailable. Keep your transaction ID and try again later.'),{status:response.status,host:where.host});
  }
  return boundedJSON(response.body,2000000);
}
Deno.serve((req:Request)=>{
  if(!service||!sb||!indexer)return new Response(JSON.stringify({error:'Haze tipping is not configured yet.'}),{status:503,headers:{'Content-Type':'application/json'}});
  const budget=AbortSignal.timeout(25000);
  const requestRead=(url:string,init:RequestInit={})=>read(url,{...init,signal:budget});
  const rpc=(name:string,args:Record<string,unknown>)=>requestRead(sb+'/rest/v1/rpc/'+name,{
    method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify(args)});
  const coins=Object.fromEntries(Object.entries(coinIndexers).map(([asset,url])=>[asset,{
    readGenesis:async()=>{const block=await requestRead(url.href+'api/v2/block/0');return block.hash;},
    readTx:(txid:string)=>requestRead(url.href+'api/v2/tx/'+txid),
  }]));
  return handleHaze(req,{
    allowed,coins,
    authenticate:(token:string)=>requestRead(sb+'/auth/v1/user',{headers:{apikey:service,Authorization:'Bearer '+token}}),rpc,
    readGenesis:async()=>{const block=await requestRead(indexer!.href+'api/v2/block/0');return block.hash;},
    readTx:(txid:string)=>requestRead(indexer!.href+'api/v2/tx/'+txid),
    // Preflight only: walk back at most 10 blocks from the indexer's best height to find an ordinary transaction.
    findRecentTx:async()=>{
      let status;try{status=await requestRead(indexer!.href+'api/v2/');}catch{status=await requestRead(indexer!.href+'api/');}
      const best=status?.blockbook?.bestHeight;
      if(!Number.isSafeInteger(best)||best<1)throw Error('The indexer did not report its best height.');
      for(let height=best;height>Math.max(0,best-10);height--){const txid=pickSpendingTxid(await requestRead(indexer!.href+'api/v2/block/'+height));if(txid)return txid;}
      return null;
    },
  });
});
