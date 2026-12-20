// haze-receipt-probe: one-off DOGE/LTC receipt rehearsal with Haze's test readers (2026-12-15). Reads only, writes
// nothing, moves no funds. Callable only with the caller token whose SHA-256 is below; reads only the two documented Haze test locations with
// HAZE_TEST_RECEIPT_KEY (never logged, never returned). JWT verification OFF (the token is the gate). Delete after use.
import {probe} from './probe.mjs';

// Gate: SHA-256 of a random caller token kept outside the repo (only the hash is here).
const TOKEN_SHA256='ed04b91e13f554424b05d10c5f2248a443f56cff1f3f8d039277934850f5d683';
const sha256hex=async(text: string)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const KEY=Deno.env.get('HAZE_TEST_RECEIPT_KEY')||'';
const BASES: Record<string,string>={
  DOGE:'https://test.hazewallet.com/_haze_test/receipts/doge/',
  LTC:'https://test.hazewallet.com/_haze_test/receipts/ltc/',
};
const HEX=/^[0-9a-f]{64}$/;
const json=(status: number,value: unknown)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});

async function read(url: string,signal: AbortSignal){
  const response=await fetch(url,{headers:{Authorization:'Bearer '+KEY},redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});
  if(!response.ok){
    console.error('haze-receipt-probe upstream',response.status,new URL(url).host);   // host only: no path, no headers
    throw Object.assign(Error('Reader HTTP '+response.status+(response.headers.get('retry-after')?' (retry after '+response.headers.get('retry-after')+' s)':'')),{status:response.status});
  }
  const text=await response.text();
  if(text.length>2000000)throw Error('Reader response too large.');
  return JSON.parse(text);
}

Deno.serve(async (req: Request)=>{
  if(req.method!=='POST'||await sha256hex(req.headers.get('x-probe-token')||'')!==TOKEN_SHA256)return json(403,{error:'forbidden'});
  if(!/^[A-Za-z0-9_-]{43}$/.test(KEY))return json(503,{error:'HAZE_TEST_RECEIPT_KEY is missing or not 43 characters.'});
  const body=await req.json().catch(()=>null);
  const cases=Array.isArray(body?.cases)?body.cases.slice(0,6):[];
  const results=[];
  for(const c of cases){
    const base=BASES[c?.asset];
    if(!base||typeof c.txid!=='string'||!HEX.test(c.txid)){results.push({asset:c?.asset,txid:c?.txid,checks:[{name:'input',pass:false,detail:'DOGE or LTC and a 64-hex txid'}]});continue;}
    const signal=AbortSignal.timeout(60000);
    const reader={
      readGenesis:async()=>(await read(base+'api/v2/block/0',signal)).hash,
      readTx:async(txid: string)=>{if(typeof txid!=='string'||!HEX.test(txid))throw Error('Invalid transaction ID.');return read(base+'api/v2/tx/'+txid,signal);},
    };
    results.push({asset:c.asset,txid:c.txid,at:new Date().toISOString(),checks:await probe(c.asset,c.txid,reader)});
  }
  return json(200,{results});
});
