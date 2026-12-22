// Real cancel for single PEP tips (update_haze_tip_cancel.sql), through the real Community handler and a disposable
// PostgreSQL, never Supabase. HAZE_SQL_DOCKER=haze-ph-qa-... (CI) or HAZE_SQL_URI=postgres://... (local psql).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createCommunityHandler} from '../games/supabase/functions/haze-community/handler.mjs';
import {hash,secret} from '../games/supabase/functions/haze-community/contract.mjs';
import {chatFixture} from './fixtures/community-chat-fixture.mjs';
const container=process.env.HAZE_SQL_DOCKER||'',uri=process.env.HAZE_SQL_URI||'',root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const q=x=>"'"+String(x).replaceAll("'","''")+"'",uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),HZ='https://hazewallet.com';
function address(n){const data=Buffer.from([0x38,...Array(20).fill(n)]),h=x=>createHash('sha256').update(x).digest(),bytes=Buffer.concat([data,h(h(data)).subarray(0,4)]);let v=BigInt('0x'+bytes.toString('hex')),text='';while(v){text='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[Number(v%58n)]+text;v/=58n;}return text;}
test('tip cancel: owner only, idempotent, never after submission, and exactly one of cancel/submit wins',{skip:!container&&!uri&&'set HAZE_SQL_DOCKER or HAZE_SQL_URI',timeout:240000},async()=>{
  if(container)assert.match(container,/^haze-ph-qa-[a-z0-9-]+$/);
  const db='haze_cancel_'+process.pid+'_'+Date.now();
  const sql=(text,database=db)=>new Promise((ok,no)=>{
    const flags=['-XAtq','-v','ON_ERROR_STOP=1'],url=uri&&new URL(uri);if(url)url.pathname='/'+database;
    const child=container?spawn('docker',['exec','-i',container,'psql','-U','postgres','-d',database,...flags]):spawn('psql',[url.toString(),...flags]);
    let out='',err='';child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>err+=x);child.on('error',no);child.on('close',code=>code?no(Error(err)):ok(out.trim()));child.stdin.end(text);
  });
  const file=name=>readFileSync(path.join(root,name),'utf8');
  await sql('create database '+db,'postgres');
  try{
    await sql(file('scripts/haze-preview/bootstrap.sql').replace(/create role (\w+) nologin;/g,(_,role)=>`do $$begin create role ${role} nologin;exception when duplicate_object or unique_violation then null;end$$;`));
    for(const name of ['update_haze_tips.sql','update_haze_groups.sql'])await sql(file('games/supabase/'+name));
    await sql(chatFixture(root));
    for(const name of ['update_haze_group_visibility.sql','update_haze_long_airdrops.sql','update_haze_community_v1.sql'])await sql(file('games/supabase/'+name));
    const migration=file('games/supabase/update_haze_tip_cancel.sql');
    await sql(migration);const first=await sql("select md5(string_agg(pg_get_functiondef(oid),'' order by oid)) from pg_proc where proname in ('haze_tip_context','haze_tip_confirm','community_v1_rpc','gry_haze_tip_cancel');");
    await sql(migration);assert.equal(await sql("select md5(string_agg(pg_get_functiondef(oid),'' order by oid)) from pg_proc where proname in ('haze_tip_context','haze_tip_confirm','community_v1_rpc','gry_haze_tip_cancel');"),first,'running it twice changes nothing');
    for(const n of [1,2])await sql(`insert into auth.users values(${q(uid(n))});insert into auth.identities values(${q(uid(n))},'discord');insert into games.profiles(user_id,nick) values(${q(uid(n))},'Fren${n}');insert into games.haze_testers(user_id,label) values(${q(uid(n))},'Fren${n}');insert into games.haze_links(user_id,address) values(${q(uid(n))},${q(address(n))});`);
    await sql(`update games.haze_settings set enabled=true;update games.community_settings set enabled=true;
      insert into games.community_clients(id,label,redirect_uri,origins,scopes,enabled) values('haze-web','Haze',${q(HZ+'/community-auth.html')},array[${q(HZ)}],array['tips:read','tips:write'],true)
      on conflict(id) do update set enabled=true,origins=excluded.origins,scopes=excluded.scopes;`);
    const tokens={};
    const session=async(user,scopes)=>{const access=secret('phc1_');await sql(`insert into games.community_sessions(user_id,client_id,scopes,access_hash,refresh_hash) values(${q(uid(user))},'haze-web',array[${scopes.map(q)}],${q(await hash(access))},${q(await hash(secret('phr1_')))});`);return access;};
    tokens[1]=await session(1,['tips:read','tips:write']);tokens[2]=await session(2,['tips:read','tips:write']);tokens.reader=await session(1,['tips:read']);
    const rpc=async(name,args)=>JSON.parse(await sql(`begin;set local role service_role;select to_jsonb(public.${name}(${q(JSON.stringify(args))}::jsonb));commit;`));
    let onChain=false;const PEP='g';
    const verification={PEP_GENESIS:PEP,readGenesis:async()=>PEP,readTx:async()=>{if(!onChain)throw Error('Transaction not found by the payment reader.');return {};},verifyTipTransaction:async()=>({state:'confirmed',vout:0,block:'b'.repeat(64),time:Math.floor(Date.now()/1000)})};
    const handler=createCommunityHandler({rpc,authenticate:async()=>null,verification});
    const call=async(body,token=tokens[1])=>{const res=await handler(new Request('https://ph.example/functions/v1/haze-community',{method:'POST',headers:{Origin:HZ,'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({version:1,...body})}));return {status:res.status,...await res.json()};};
    const cancel=(id,token)=>call({action:'rpc',method:'gry_haze_tip_cancel',args:{p_id:id}},token);
    const submit=(id,txid)=>call({action:'verify',request:{action:'check',intent:id,txid}});
    const make=async()=>await sql(`insert into games.haze_tips(sender,recipient,sender_address,recipient_address,sender_nick,recipient_nick,amount_atomic,reaction) values(${q(uid(1))},${q(uid(2))},${q(address(1))},${q(address(2))},'Fren1','Fren2',100000000,'heart') returning id;`);
    const row=async id=>JSON.parse(await sql(`select jsonb_build_object('cancelled',cancelled_at is not null,'submitted',submitted_txid,'confirmed',confirmed_at is not null) from games.haze_tips where id=${q(id)};`));

    // only the sender, only with tips:write, and only a real UUID
    const a=await make();
    assert.equal((await cancel(a,tokens[2])).error,'Tip not found.');assert.equal((await cancel(a,tokens.reader)).status,401);assert.equal((await cancel('nope')).status,400);assert.deepEqual(await row(a),{cancelled:false,submitted:null,confirmed:false});
    await assert.rejects(sql(`set role anon;select public.gry_haze_tip_cancel(${q(a)});`),/permission denied/);
    // cancelling, and repeating it, gives the same answer
    const one=await cancel(a),two=await cancel(a);assert.equal(one.status,200,one.error);assert.deepEqual(one,{status:200,id:a,cancelled:true});assert.deepEqual(two,one);
    // a cancelled tip accepts no transaction, not even a verified one
    assert.match((await submit(a,'1'.repeat(64))).error,/was cancelled\. Do not send/);assert.equal((await row(a)).submitted,null);
    await assert.rejects(sql(`select public.haze_tip_confirm(${q(uid(1))},${q(a)},${q('1'.repeat(64))},0,${q('b'.repeat(64))},extract(epoch from now())::bigint);`),/does not match/);
    // registering the txid before broadcast blocks cancel even though the network does not know it yet
    const b=await make();assert.equal((await submit(b,'2'.repeat(64))).status,400);assert.equal((await row(b)).submitted,'2'.repeat(64));
    assert.equal((await call({action:'rpc',method:'gry_haze_status',args:{}})).pending.find(x=>x.id===b).txid,'2'.repeat(64));
    assert.match((await cancel(b)).error,/already submitted/);
    onChain=true;await sql(`update games.haze_tips set last_checked_at=null where id=${q(b)};`);assert.equal((await submit(b,'2'.repeat(64))).state,'confirmed');
    assert.match((await cancel(b)).error,/already completed/);onChain=false;
    // expired, group and relinked requests are rejected; a cancel that already succeeded keeps its answer
    const age=id=>sql(`update games.haze_tips set created_at=created_at-interval '1 hour',expires_at=expires_at-interval '1 hour' where id=${q(id)};`);
    const c=await make();await age(c);assert.match((await cancel(c)).error,/has expired/);assert.equal((await row(c)).cancelled,false);
    await age(a);assert.deepEqual(await cancel(a),one);
    assert.equal((await cancel(uid(9))).error,'Tip not found.');
    for(const n of [1,2]){
      const id=await make();await sql(`update games.haze_links set address=${q(address(n+10))},linked_at=clock_timestamp() where user_id=${q(uid(n))};`);assert.match((await cancel(id)).error,/wallet link changed/);assert.deepEqual(await cancel(a),one);
      await sql(`update games.haze_links set address=${q(address(n))},linked_at=clock_timestamp() where user_id=${q(uid(n))};`);assert.match((await cancel(id)).error,/wallet link changed/,'relinking the same address does not reopen it');assert.equal((await row(id)).cancelled,false);
    }
    // simultaneous cancel and submit: always exactly one winner
    const wins={cancel:0,submit:0};
    for(let n=0;n<24;n++){
      const id=await make(),tx=(n+16).toString(16).padStart(64,'0'),jobs=[()=>cancel(id),()=>submit(id,tx)];if(n%2)jobs.reverse();
      const answers=await Promise.all(jobs.map(job=>job()));if(n%2)answers.reverse();const [x,y]=answers,r=await row(id);
      assert.notEqual(r.cancelled,r.submitted===tx,'one winner, round '+n);
      if(r.cancelled){wins.cancel++;assert.equal(x.cancelled,true);assert.match(y.error,/was cancelled/);}else{wins.submit++;assert.match(x.error,/already submitted/);}
      await sql('delete from games.community_budgets;');
    }
    // forced overlap: the second one waits for the first one's row lock, then sees its result
    for(const firstOne of ['cancel','submit']){
      const id=await make(),tx=(firstOne==='cancel'?'c':'d').repeat(64);
      const statement=firstOne==='cancel'?`select set_config('request.jwt.claim.sub',${q(uid(1))},true);select public.gry_haze_tip_cancel(${q(id)});`:`select public.haze_tip_context(${q(uid(1))},${q(id)},${q(tx)});`;
      const held=sql(`begin;${statement}select pg_sleep(1.2);commit;`);await new Promise(r=>setTimeout(r,500));
      const started=Date.now(),late=firstOne==='cancel'?await submit(id,tx):await cancel(id);await held;
      assert.ok(Date.now()-started>300,'waited for the lock');assert.match(late.error,firstOne==='cancel'?/was cancelled/:/already submitted/);
    }
    await assert.rejects(sql(`update games.haze_tips set submitted_txid=${q('e'.repeat(64))} where id=${q(a)};`),/haze_tips_cancelled_unpaid/);
    console.log('race winners',JSON.stringify(wins));
  }finally{await sql(`drop database if exists ${db} with (force)`,'postgres');}
});
