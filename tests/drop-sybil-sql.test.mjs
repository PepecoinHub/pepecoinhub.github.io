// PEP Drops: one person, many logins (update_drop_sybil.sql on top of the guest, Pepmas and human-check files),
// on a disposable PostgreSQL. Runs with HAZE_SQL_DOCKER=<container> or GDROP_SQL_LOCAL=1, like pepmas-drops-sql.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const container=process.env.HAZE_SQL_DOCKER||'',local=process.env.GDROP_SQL_LOCAL==='1';
const q=x=>"'"+String(x).replaceAll("'","''")+"'",uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
function address(n){const data=Buffer.from([0x38,...Array(20).fill(n)]),hash=x=>createHash('sha256').update(x).digest(),bytes=Buffer.concat([data,hash(hash(data)).subarray(0,4)]);let value=BigInt('0x'+bytes.toString('hex')),text='';while(value){text='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[Number(value%58n)]+text;value/=58n;}return text;}
const file=name=>readFileSync(new URL('../games/supabase/'+name,import.meta.url),'utf8');
const DEV_A='browserAAAAAAAAAAAAAAAA',DEV_B='browserBBBBBBBBBBBBBBBB',FP='f'.repeat(64);
const TX=n=>String(n).padStart(2,'0').repeat(32);

test('Drops: the same browser, device and network under other logins; links found on the chain',{skip:!container&&!local},()=>{
  const db='sybil_'+Date.now();
  const run=(text,database)=>container
    ?execFileSync('docker',['exec','-i',container,'psql','-U','postgres','-d',database,'-XAtq','-v','ON_ERROR_STOP=1'],{input:text,encoding:'utf8',stdio:['pipe','pipe','pipe']})
    :execFileSync('su',['postgres','-c',`psql -d ${database} -XAtq -v ON_ERROR_STOP=1`],{input:text,encoding:'utf8',stdio:['pipe','pipe','pipe'],cwd:'/tmp'});
  const sql=(text,database=db)=>{try{return run(text,database).trim();}catch(e){throw Error(String(e.stderr));}};
  const as=(role,user,text,ip='net'+user)=>sql(`begin;set local role ${role};set local request.jwt.claim.sub=${q(user?uid(user):'')};set local test.ip=${q(ip)};${text};commit;`).split('\n').at(-1);
  const rpc=(user,name,args='',ip)=>JSON.parse(as(user?'authenticated':'anon',user,`select public.${name}(${args})`,ip));
  const join=(user,addr,dev='',fp='',ip)=>rpc(user,'gry_gdrop_join',`p_address=>${q(addr)},p_nick=>'',p_device=>${q(dev)},p_fp=>${q(fp)}`,ip);
  sql('create database '+db,'postgres');
  try{
    sql(readFileSync(new URL('../scripts/haze-preview/bootstrap.sql',import.meta.url),'utf8').replace(/create role (\w+) nologin;/g,(_,role)=>`do $$begin create role ${role} nologin;exception when duplicate_object or unique_violation then null;end$$;`));
    for(const name of ['update_haze_tips.sql','update_haze_groups.sql','update_haze_group_visibility.sql','update_haze_long_airdrops.sql'])sql(file(name));
    sql(`alter table auth.users add column if not exists created_at timestamptz not null default now();
      alter table auth.users add column if not exists is_anonymous boolean not null default false;
      create table games.wp_claims(id bigint generated always as identity primary key,user_id uuid not null,address text not null);
      create function games.is_host_user(u uuid) returns boolean language sql stable set search_path='' as $$select u='${uid(1)}'::uuid$$;
      create function games.is_owner(u uuid) returns boolean language sql stable set search_path='' as $$select u='${uid(1)}'::uuid$$;
      create function games.client_ip_hash() returns text language sql stable set search_path='' as $$select nullif(current_setting('test.ip',true),'')$$;`);
    sql(file('update_guest_drops.sql'));
    sql(file('update_pepmas_drops.sql').replace(/-- ----- the December event[\s\S]*?(?=commit;)/,''));
    sql(file('update_gdrop_human.sql'));
    const sy=file('update_drop_sybil.sql');sql(sy);sql(sy);   // safe to run twice
    assert.equal(sql(`select count(*) from pg_proc where proname='gry_gdrop_join'`),'1','One join function, the old two-argument one is gone');
    for(let n=1;n<=12;n++){sql(`insert into auth.users(id,is_anonymous) values(${q(uid(n))},${n>3});`);if(n<=3)sql(`insert into games.profiles values(${q(uid(n))},'Fren${n}');insert into auth.identities values(${q(uid(n))},'discord');`);}
    sql(`insert into games.haze_links(user_id,address) values(${q(uid(1))},${q(address(1))});update games.haze_settings set enabled=true,beta_only=false,groups_enabled=true;`);

    // ---- an earlier drop: guest 4 (browser A, device F, network X) and fren 2 ----
    const one=rpc(1,'gry_gdrop_host_start',"10,60,'One'").id;
    assert.equal(join(4,address(4),DEV_A,FP,'netX').joined,true);
    // a page from before this change (two arguments only) still joins
    assert.equal(rpc(2,'gry_gdrop_join',`p_address=>${q(address(2))},p_nick=>''`).joined,true);
    assert.equal(sql(`select device_hash is null from games.gdrop_entries where user_id=${q(uid(2))}`),'t');
    // the table keeps only salted hashes, never the browser id itself
    assert.equal(sql(`select count(*) from games.gdrop_entries where device_hash=${q(DEV_A)} or fp_hash=${q(FP)}`),'0');
    // the same browser under a second guest login is not refused, only flagged
    assert.equal(join(5,address(5),DEV_A,'','netY').joined,true);
    // a Discord fren on a shared computer may, and is flagged
    assert.equal(join(3,address(3),DEV_A,'','netZ').joined,true);
    // junk browser ids are ignored, not stored
    assert.equal(join(6,address(6),'<script>','zz','netW').joined,true);
    assert.equal(sql(`select (device_hash is null and fp_hash is null)::text from games.gdrop_entries where user_id=${q(uid(6))}`),'true');
    let h=rpc(1,'gry_gdrop_host');let L=Object.fromEntries(h.drops[0].list.map(e=>[e.nick==='Guest'?e.address:e.nick,e]));
    assert.equal(L.Fren3.same_browser,2);assert.equal(L[address(4)].same_browser,2);assert.equal(L[address(5)].same_browser,2);assert.equal(L.Fren2.no_browser_id,true);
    assert.equal(h.chain.links,0);assert.equal(h.chain.last_run,null);
    sql(`update games.gdrops set opens_at=now()-interval '2 hours',closes_at=now()-interval '1 second',state='paid',paid_at=now(),txid=${q(TX(1))} where id=${one};`);

    // ---- the next day: the same person comes back as new guests ----
    const two=rpc(1,'gry_gdrop_host_start',"10,60,'Two'").id;
    join(7,address(7),DEV_A,FP,'netQ');            // same browser as guest 4 (new login, new network)
    join(8,address(8),DEV_B,FP,'netX');            // other browser (incognito), same device look, same network as guest 4
    join(9,address(9),'browserCCCCCCCCCCCCCCCC','e'.repeat(64),'netX'.replace('X','V'));   // nothing in common
    join(10,address(10),'browserDDDDDDDDDDDDDDDD','d'.repeat(64),'netZ');   // the network fren 3 used yesterday
    h=rpc(1,'gry_gdrop_host');const cur=h.drops.find(d=>d.id===two);L=Object.fromEntries(cur.list.map(e=>[e.address,e]));
    assert.equal(L[address(7)].same_browser,3,'Browser A: guests 4, 5 and fren 3');
    assert.equal(L[address(8)].same_device_net,1,'Same device look on the same network as guest 4');
    assert.equal(L[address(8)].net_other_players,1);
    assert.equal(L[address(10)].net_other_players,1);
    for(const k of ['same_browser','same_device_net','net_other_players','chain_linked'])assert.equal(L[address(9)][k],0,k);

    // ---- the chain: only the host, and only what a drop paid ----
    assert.throws(()=>rpc(4,'gry_chain_targets'),/Only the host/);
    assert.throws(()=>rpc(4,'gry_chain_report',q('{}')+'::jsonb'),/Only the host/);
    assert.throws(()=>as('anon',0,`select public.gry_chain_targets()`));
    let t=rpc(1,'gry_chain_targets');
    assert.deepEqual(t.addresses.map(x=>x.a).sort(),[address(2),address(3),address(4),address(5),address(6)].sort());
    assert.deepEqual(t.payouts,[TX(1)]);assert.deepEqual(t.host,[address(1)]);
    // guest 4 and fren 2 spend together; guest 6 sends to fren 3; 3 and 4 send to one outside address;
    // five more players send to an exchange (a service: no link); 4 sends change back to itself (no link)
    const OUT='P'+'x'.repeat(33),EXCH='P'+'y'.repeat(33);
    const spends=[
      {txid:TX(11),ins:[address(4),address(2)],outs:[OUT]},
      {txid:TX(12),ins:[address(6)],outs:[address(3),address(6)]},
      {txid:TX(13),ins:[address(3)],outs:[OUT,address(3)]},
      {txid:TX(14),ins:[address(4)],outs:[address(4)]},
      {txid:'nope',ins:[address(4)],outs:[]}];
    for(let n=2;n<=10;n++)spends.push({txid:TX(20+n),ins:[address(n)],outs:[EXCH]});
    let r=rpc(1,'gry_chain_report',q(JSON.stringify({checked:[{a:address(4),sent:'5'},{a:'junk',sent:'1'}],spends,done:true}))+'::jsonb');
    assert.equal(r.spends,13,'The bad txid is skipped');assert.equal(r.checked,1);
        const kinds=sql(`select string_agg(kind,',' order by kind) from games.chain_links`);
    assert.equal(kinds,'same_dest,same_dest,same_dest,sent_to,together','2+4 together, 6→3 sent to, 2, 3 and 4 to OUT; nothing via the exchange');
    assert.equal(sql(`select count(*) from games.chain_links where txid in (${[22,23,24,25,26,27,28,29,30].map(n=>q(TX(n))).join(',')})`),'0');
    // reporting the same again changes nothing
    r=rpc(1,'gry_chain_report',q(JSON.stringify({spends,done:true}))+'::jsonb');assert.equal(r.spends,0);
    const n1=sql('select count(*) from games.chain_links');
    t=rpc(1,'gry_chain_targets');assert.equal(t.addresses.find(x=>x.a===address(4)).sent,'5');assert.ok(t.known.includes(TX(11)));assert.ok(t.last_run);
    // the host list shows it on today's drop: guest 7 used browser A, but the chain flag is about addresses
    h=rpc(1,'gry_gdrop_host');
    const old=Object.fromEntries(h.drops.find(d=>d.id===one).list.map(e=>[e.address,e]));
    assert.equal(old[address(4)].chain_linked,2,'Guest 4: fren 2 (together) and fren 3 (same address out)');
    assert.equal(old[address(6)].chain_linked,1);
    assert.equal(h.chain.links,Number(n1));
    // the host's own address never makes a link
    rpc(1,'gry_chain_report',q(JSON.stringify({spends:[{txid:TX(40),ins:[address(1),address(9)],outs:[]}]}))+'::jsonb');
    assert.equal(sql('select count(*) from games.chain_links'),n1);
  }finally{sql('drop database '+db+' with(force)','postgres');}
});
