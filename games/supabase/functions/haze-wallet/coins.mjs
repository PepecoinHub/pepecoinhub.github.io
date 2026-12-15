// Haze tips in other Scrypt coins (owner 2026-12-14). Separate from core.mjs: PEP tips keep their own code path.
// Ownership proof and request shapes follow the Haze v2 contract (vectors.json, 2026-12-14).
import {secp256k1} from '@noble/curves/secp256k1.js';
import {sha256} from '@noble/hashes/sha2.js';
import {ripemd160} from '@noble/hashes/legacy.js';
import {base58check,bech32} from '@scure/base';
import {isHash,isUUID,exact,blockbookTx} from './core.mjs';

const coinFail=message=>{throw new Error(message);};
const coinHex=bytes=>[...bytes].map(byte=>byte.toString(16).padStart(2,'0')).join('');
const coinUnhex=text=>Uint8Array.from(text.match(/../g),byte=>parseInt(byte,16));
const coinBase58=base58check(sha256);
const coinHash160=publicKey=>ripemd160(sha256(publicKey));

// One entry per coin. A new Scrypt coin needs: its network name, mainnet genesis hash and address rule here,
// a row in games.haze_coin_assets, its line in games.haze_coin_address_ok and a <ASSET>_BLOCKBOOK_URL secret.
export const COINS=Object.freeze({
  DOGE:Object.freeze({network:'dogecoin',genesis:'1a91e3dace36e2be3bf030a65679fe821aa1d6ef92e7c9902eb318182c355691',kind:'p2pkh',version:0x1e,shape:/^D[1-9A-HJ-NP-Za-km-z]{33}$/}),
  LTC:Object.freeze({network:'litecoin',genesis:'12a765e31ffd4059bada1e25190f6e98c99d9714d334efa41a195a7e7e04bfe2',kind:'p2wpkh',hrp:'ltc',shape:/^ltc1q[02-9ac-hj-np-z]{38}$/}),
});
export const coin=asset=>Object.hasOwn(COINS,asset)?COINS[asset]:coinFail('Unsupported coin.');

// Address -> output script (hex), checksum included. Blockbook gives each output's script as vout[].hex.
export function coinScript(asset,address){
  const c=coin(asset);
  if(typeof address!=='string'||!c.shape.test(address))coinFail('Invalid '+asset+' address.');
  if(c.kind==='p2pkh'){
    const decoded=coinBase58.decode(address);
    if(decoded.length!==21||decoded[0]!==c.version)coinFail('Wrong receiving network.');
    return '76a914'+coinHex(decoded.slice(1))+'88ac';
  }
  const {prefix,words}=bech32.decode(address);
  if(prefix!==c.hrp||words[0]!==0)coinFail('Wrong receiving network.');
  const program=bech32.fromWords(words.slice(1));
  if(program.length!==20)coinFail('Only native P2WPKH addresses are supported.');
  return '0014'+coinHex(program);
}
// Output script -> address (the inverse of coinScript), for plain P2PKH (DOGE) / P2WPKH (LTC) outputs only; null otherwise.
export function scriptAddress(asset,hex){
  const c=coin(asset);
  if(typeof hex!=='string')return null;
  if(c.kind==='p2pkh'&&/^76a914[a-f0-9]{40}88ac$/.test(hex))return coinBase58.encode(Uint8Array.from([c.version,...coinUnhex(hex.slice(6,46))]));
  if(c.kind==='p2wpkh'&&/^0014[a-f0-9]{40}$/.test(hex))return bech32.encode(c.hrp,[0,...bech32.toWords(coinUnhex(hex.slice(4)))]);
  return null;
}
export function addressFromKey(asset,publicKey){
  const c=coin(asset),h=coinHash160(publicKey);
  return c.kind==='p2pkh'?coinBase58.encode(Uint8Array.from([c.version,...h])):bech32.encode(c.hrp,[0,...bech32.toWords(h)]);
}

// Production wire values. The vectors use the test tag and https://test.hazewallet.com; tests pass those in.
export const LINK_TAG='HazeWallet/PepecoinHub/link-ownership/v2';
export const LINK_WALLET_ORIGIN='https://hazewallet.com';
export const HUB_AUDIENCE='https://pepecoinhub.com';
export function linkMessage(challenge,address,{tag=LINK_TAG,walletOrigin=LINK_WALLET_ORIGIN}={}){
  return JSON.stringify([tag,walletOrigin,HUB_AUDIENCE,challenge.asset,challenge.network,address,challenge.account,challenge.nonce,challenge.expiresAt]);
}

// challenge: from the server (haze_coin_link_context), never from the caller. proof: {asset,nonce,address,publicKey,signature}.
export function verifyCoinProof(proof,challenge,{now=Date.now(),tag,walletOrigin}={}){
  if(!exact(proof,['asset','nonce','address','publicKey','signature'])||typeof proof.publicKey!=='string'||!/^(02|03)[a-f0-9]{64}$/.test(proof.publicKey)||
     typeof proof.signature!=='string'||!/^[a-f0-9]{128}$/.test(proof.signature))coinFail('Invalid wallet ownership proof.');
  const c=coin(proof.asset);
  if(!challenge||challenge.asset!==proof.asset||challenge.network!==c.network||challenge.audience!==HUB_AUDIENCE||challenge.nonce!==proof.nonce||
     !/^[a-f0-9]{64}$/.test(challenge.nonce)||!isUUID(challenge.account)&&!/^[a-z0-9-]{1,64}$/.test(challenge.account)||!Number.isSafeInteger(challenge.expiresAt))coinFail('Invalid wallet-link request.');
  if(challenge.expiresAt<=now)coinFail('This wallet-link request expired. Start again.');
  coinScript(proof.asset,proof.address);
  const publicKey=coinUnhex(proof.publicKey);
  if(addressFromKey(proof.asset,publicKey)!==proof.address)coinFail('Wallet ownership could not be verified.');
  const digest=sha256(new TextEncoder().encode(linkMessage(challenge,proof.address,{tag,walletOrigin})));
  let ok=false;try{ok=secp256k1.verify(coinUnhex(proof.signature),digest,publicKey,{prehash:false,lowS:true});}catch{}
  if(!ok)coinFail('Wallet ownership could not be verified.');
  return proof.address;
}

function coinAtomic(value){
  if(typeof value!=='string'||!/^(0|[1-9][0-9]{0,19})$/.test(value))coinFail('Indexer amount must use exact integer base units.');
  return BigInt(value);
}
function coinOutputs(tx,limit=32){
  if(!Array.isArray(tx?.vout)||!tx.vout.length||tx.vout.length>limit)coinFail('Unsupported transaction outputs.');
  const seen=new Set();
  for(const output of tx.vout){
    if(!Number.isSafeInteger(output?.n)||output.n<0||seen.has(output.n)||typeof output.hex!=='string'||!/^[a-f0-9]{2,10000}$/.test(output.hex))coinFail('Invalid transaction output.');
    seen.add(output.n);coinAtomic(output.value);
  }
  return tx.vout;
}

// intent: from haze_coin_tip_context (server data). Same rules as PEP tips: exactly one output to the recipient with the
// exact amount, any other output is change back to the sender, every input spends from the sender's linked address,
// enough confirmations for this coin, block time inside the tip window.
export async function verifyCoinTip(intent,tx,readTx){
  tx=blockbookTx(tx);const read=async id=>blockbookTx(await readTx(id));
  const c=coin(intent?.asset);
  if(intent.network!==c.network||!isHash(intent.txid)||tx?.txid!==intent.txid)coinFail('Transaction ID mismatch.');
  const destination=coinScript(intent.asset,intent.address),sender=coinScript(intent.asset,intent.sender),wanted=coinAtomic(intent.amount_atomic);
  if(destination===sender||wanted<coinAtomic(intent.min_atomic)||wanted>coinAtomic(intent.max_atomic))coinFail('Unsupported tip amount.');
  const needed=intent.confirmations;
  if(!Number.isSafeInteger(needed)||needed<1||needed>100)coinFail('Invalid confirmation rule.');
  const out=coinOutputs(tx),matches=out.filter(value=>value.hex===destination);
  if(matches.length!==1||coinAtomic(matches[0].value)!==wanted||out.some(value=>value.hex!==destination&&value.hex!==sender))coinFail('The payment destination or amount does not match this tip.');
  if(!Number.isSafeInteger(tx.confirmations)||tx.confirmations<0)coinFail('Invalid confirmation state.');
  if(tx.confirmations<needed)return {state:'pending',confirmations:tx.confirmations,needed};
  const from=Date.parse(intent.created_at)/1000-30,until=Date.parse(intent.expires_at)/1000+7200;
  if(!Number.isFinite(from)||!Number.isFinite(until)||!isHash(tx.blockHash)||!Number.isSafeInteger(tx.blockTime)||tx.blockTime<from||tx.blockTime>until)coinFail('This transaction is outside the tip time window.');
  if(!Array.isArray(tx.vin)||!tx.vin.length||tx.vin.length>20)coinFail('Unsupported transaction inputs.');
  const seen=new Set(),cache=new Map();let totalIn=0n;
  for(const input of tx.vin){
    if(!isHash(input?.txid)||!Number.isSafeInteger(input.vout)||input.vout<0||input.vout>0xffffffff||seen.has(input.txid+':'+input.vout))coinFail('Invalid or repeated funding input.');
    seen.add(input.txid+':'+input.vout);
    if(!cache.has(input.txid))cache.set(input.txid,await read(input.txid));
    const parent=cache.get(input.txid);
    if(parent?.txid!==input.txid)coinFail('Funding transaction mismatch.');
    const previous=coinOutputs(parent,10000).find(value=>value.n===input.vout);
    if(!previous||previous.hex!==sender)coinFail('This payment did not spend from your linked Haze address.');
    totalIn+=coinAtomic(previous.value);
  }
  if(totalIn<=out.reduce((sum,value)=>sum+coinAtomic(value.value),0n))coinFail('Invalid payment totals.');
  return {state:'confirmed',vout:matches[0].n,block:tx.blockHash,time:tx.blockTime};
}
