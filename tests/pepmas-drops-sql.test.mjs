// Pepmas Drops (update_pepmas_drops.sql on top of update_guest_drops.sql), on a disposable PostgreSQL.
// The first test is the PEP Drop flow from guest-drops-sql.test.mjs, unchanged on the new SQL; the second covers the new parts.
// Runs with HAZE_SQL_DOCKER=<container> like haze-groups-sql.test.mjs, or GDROP_SQL_LOCAL=1 with a local PostgreSQL
// reachable as the postgres user (su postgres). Skipped otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const container=process.env.HAZE_SQL_DOCKER||'',local=process.env.GDROP_SQL_LOCAL==='1';
const q=x=>"'"+String(x).replaceAll("'","''")+"'",uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
function address(n){const data=Buffer.from(n<256?[0x38,...Array(20).fill(n)]:[0x38,n>>8,n&255,...Array(18).fill(7)]),hash=x=>createHash('sha256').update(x).digest(),bytes=Buffer.concat([data,hash(hash(data)).subarray(0,4)]);let value=BigInt('0x'+bytes.toString('hex')),text='';while(value){text='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[Number(value%58n)]+text;value/=58n;}return text;}
const file=name=>readFileSync(new URL('../games/supabase/'+name,import.meta.url),'utf8');
test('Pepmas: the PEP Drop flow still works: guests join with an address, the pool splits equally, one Haze payout, paid on confirmation',{skip:!container&&!local},()=>{
  const db='gdrop_'+Date.now();
  const run=(text,database)=>container
    ?execFileSync('docker',['exec','-i',container,'psql','-U','postgres','-d',database,'-XAtq','-v','ON_ERROR_STOP=1'],{input:text,encoding:'utf8',stdio:['pipe','pipe','pipe']})
    :execFileSync('su',['postgres','-c',`psql -d ${database} -XAtq -v ON_ERROR_STOP=1`],{input:text,encoding:'utf8',stdio:['pipe','pipe','pipe'],cwd:'/tmp'});
  const sql=(text,database=db)=>{try{return run(text,database).trim();}catch(e){throw Error(String(e.stderr));}};
  // ip: the network the request comes from (games.client_ip_hash reads it, like the real one reads request headers)
  const as=(role,user,text,ip='net'+user)=>sql(`begin;set local role ${role};set local request.jwt.claim.sub=${q(user?uid(user):'')};set local test.ip=${q(ip)};${text};commit;`).split('\n').at(-1);
  const rpc=(user,name,args='',ip)=>JSON.parse(as(user?'authenticated':'anon',user,`select public.${name}(${args})`,ip));
  sql('create database '+db,'postgres');
  try{
    sql(readFileSync(new URL('../scripts/haze-preview/bootstrap.sql',import.meta.url),'utf8').replace(/create role (\w+) nologin;/g,(_,role)=>`do $$begin create role ${role} nologin;exception when duplicate_object or unique_violation then null;end$$;`));
    for(const name of ['update_haze_tips.sql','update_haze_groups.sql','update_haze_group_visibility.sql','update_haze_long_airdrops.sql'])sql(file(name));
    sql(`alter table auth.users add column if not exists created_at timestamptz not null default now();create table games.wp_claims(id bigint generated always as identity primary key,user_id uuid not null,address text not null);
      create function games.is_host_user(u uuid) returns boolean language sql stable set search_path='' as $$select u='${uid(1)}'::uuid$$;
      create function games.client_ip_hash() returns text language sql stable set search_path='' as $$select nullif(current_setting('test.ip',true),'')$$;`);
    // the full file, or (GDROP_PARTS=1) the four phone-sized parts in guest_drops_parts/, each run twice
    if(process.env.GDROP_PARTS==='1')for(let i=1;i<=4;i++){const part=file('guest_drops_parts/part'+i+'.sql');sql(part);sql(part);}
    else{const drops=file('update_guest_drops.sql');sql(drops);sql(drops);const pm=file('update_pepmas_drops.sql').replace(/-- ----- the December event[\s\S]*?(?=commit;)/,'');sql(pm);sql(pm);}
    for(let n=1;n<=9;n++){sql(`insert into auth.users values(${q(uid(n))});`);if(n<=3)sql(`insert into games.profiles values(${q(uid(n))},'Fren${n}');insert into auth.identities values(${q(uid(n))},'discord');`);}
    sql(`insert into games.haze_links(user_id,address) values(${q(uid(1))},${q(address(1))});update games.haze_settings set enabled=true,beta_only=false,groups_enabled=true;`);
    for(const t of ['gdrop_settings','gdrops','gdrop_entries'])assert.throws(()=>as('authenticated',2,'select * from games.'+t));
    // off by default: nothing opens, anyone can read the state
    let st=rpc(0,'gry_gdrop_state');assert.equal(st.enabled,false);assert.equal(st.drop,null);assert.equal(st.signed_in,false);
    assert.throws(()=>rpc(2,'gry_gdrop_host'),/Only the host/);assert.throws(()=>rpc(2,'gry_gdrop_host_start','300,60'),/Only the host/);
    // a daily drop that started 10 minutes ago opens by itself on the first visit
    const hm=sql(`select to_char((now() at time zone 'Europe/Warsaw')-interval '10 minutes','HH24:MI')`);
    assert.equal(rpc(1,'gry_gdrop_host_settings',q(JSON.stringify({enabled:true,daily:true,daily_at:hm,pool:10,minutes:60,max_entries:200}))+'::jsonb').saved,true);
    st=rpc(0,'gry_gdrop_state');
    if(hm<'23:00'&&hm>'00:10'){ // skip the midnight edge
      assert.equal(st.drop.phase,'open');assert.equal(Number(st.drop.pool),10);assert.equal(st.drop.max,10,'At least 1 PEP each');assert.ok(st.next_at);
      rpc(0,'gry_gdrop_state');assert.equal(sql('select count(*) from games.gdrops'),'1','One daily drop per day');
      // joining: guests and frens, one per account / network / address; the host does not join
      assert.throws(()=>rpc(0,'gry_gdrop_join',q(address(4))),/Sign in/);
      assert.throws(()=>rpc(1,'gry_gdrop_join',q(address(5))),/host/);
      assert.throws(()=>rpc(4,'gry_gdrop_join',q('Pnope')),/not a PEP address/);
      assert.equal(rpc(4,'gry_gdrop_join',`${q(address(4))},'Kermit'`).joined,true);
      assert.throws(()=>rpc(4,'gry_gdrop_join',q(address(14))),/already in/);
      assert.throws(()=>rpc(5,'gry_gdrop_join',q(address(5)),'net4'),/network/);
      assert.throws(()=>rpc(5,'gry_gdrop_join',q(address(4))),/already in this drop/);
      assert.throws(()=>rpc(5,'gry_gdrop_join',q(address(1))),/host/);
      assert.throws(()=>rpc(5,'gry_gdrop_join',q(address(5)),''),/normal connection/);
      rpc(5,'gry_gdrop_join',q(address(5)));rpc(2,'gry_gdrop_join',q(address(2)));rpc(6,'gry_gdrop_join',q(address(6)));
      st=rpc(4,'gry_gdrop_state');assert.equal(st.drop.entries,4);assert.equal(st.drop.mine.address,address(4));
      assert.equal(rpc(5,'gry_gdrop_state').drop.mine.address,address(5));assert.equal(rpc(0,'gry_gdrop_state').drop.mine,null);
      assert.equal(sql(`select nick||verified from games.gdrop_entries where user_id=${q(uid(4))}`),'Kermitfalse');
      assert.equal(sql(`select nick||verified from games.gdrop_entries where user_id=${q(uid(2))}`),'Fren2true');
      const host=rpc(1,'gry_gdrop_host');const id=host.drops[0].id;assert.equal(host.drops[0].list.length,4);assert.equal(host.haze_linked,true);
      assert.throws(()=>rpc(1,'gry_gdrop_host_payout',String(id)),/still open/);
      assert.throws(()=>rpc(1,'gry_gdrop_host_start','50,30'),/already open/);
      // the host removes a rule breaker; the timer ends
      rpc(1,'gry_gdrop_host_remove',`${id},${q(uid(6))}::uuid`);
      sql(`update games.gdrops set opens_at=now()-interval '2 hours',closes_at=now()-interval '1 second' where id=${id};`);
      assert.throws(()=>rpc(7,'gry_gdrop_join',q(address(7))),/No PEP Drop is open/);
      st=rpc(0,'gry_gdrop_state');assert.equal(st.drop,null);assert.equal(st.last.phase,'waiting');assert.equal(st.last.entries,3);
      // payout: 10 PEP over 3 = 3.33333334 + 3.33333333 + 3.33333333, oldest first
      const made=rpc(1,'gry_gdrop_host_payout',String(id));assert.equal(made.addresses,3);
      const manifest=rpc(1,'gry_haze_group_review',q(made.id)+'::uuid');
      assert.deepEqual(manifest.recipients.map(r=>[r.address,r.amount]),[[address(4),'333333334'],[address(5),'333333333'],[address(2),'333333333']]);
      assert.equal(manifest.total_atomic,'1000000000');assert.equal(manifest.mode,'selected');
      assert.equal(rpc(0,'gry_gdrop_state').last.phase,'paying');
      assert.throws(()=>rpc(1,'gry_gdrop_host_payout',String(id)),/already waiting/);
      assert.throws(()=>rpc(1,'gry_gdrop_host_remove',`${id},${q(uid(5))}::uuid`),/before the payout/);
      // a cancelled Haze payout lets the host prepare it again
      rpc(1,'gry_haze_group_cancel',q(made.id)+'::uuid');assert.equal(rpc(0,'gry_gdrop_state').last.phase,'waiting');
      const again=rpc(1,'gry_gdrop_host_payout',String(id));
      const tx='ab'.repeat(32);sql(`update games.haze_groups set state='confirmed',txid='${tx}' where id=${q(again.id)};`);
      st=rpc(4,'gry_gdrop_state');assert.equal(st.last.phase,'paid');assert.equal(st.last.txid,tx);
      assert.throws(()=>rpc(1,'gry_gdrop_host_cancel',String(id)),/cannot be cancelled/);
      // an address used by another player in an earlier drop is refused for 30 days
      const two=rpc(1,'gry_gdrop_host_start',"5,10,'Test drop'").id;
      assert.throws(()=>rpc(7,'gry_gdrop_join',q(address(4))),/another player/);
      rpc(7,'gry_gdrop_join',q(address(7)));
      for(let n=8;n<=9;n++)rpc(n,'gry_gdrop_join',q(address(n)));
      // under 1 PEP each is refused: pool 5, max 5 entries, but shrink the pool to force it
      sql(`update games.gdrops set pool_pep=2,opens_at=now()-interval '1 hour',closes_at=now()-interval '1 second' where id=${two};`);
      assert.throws(()=>rpc(1,'gry_gdrop_host_payout',String(two)),/under 1 PEP/);
      // cancel works before payment; a drop with nobody in it has nothing to pay
      rpc(1,'gry_gdrop_host_cancel',String(two));assert.equal(sql(`select state from games.gdrops where id=${two}`),'cancelled');
      const three=rpc(1,'gry_gdrop_host_start','3,5').id;sql(`update games.gdrops set opens_at=now()-interval '1 hour',closes_at=now()-interval '1 second' where id=${three};`);
      assert.throws(()=>rpc(1,'gry_gdrop_host_payout',String(three)),/nothing to pay/);
      // a full drop refuses more people
      const four=rpc(1,'gry_gdrop_host_start','2,5').id;rpc(2,'gry_gdrop_join',q(address(2)));rpc(3,'gry_gdrop_join',q(address(3)));
      assert.throws(()=>rpc(5,'gry_gdrop_join',q(address(5))),/full/);
      assert.ok(four);
    }
    // settings guard
    assert.throws(()=>rpc(1,'gry_gdrop_host_settings',q(JSON.stringify({daily_at:'25:00',pool:10,minutes:60,max_entries:10}))+'::jsonb'));
  }finally{sql('drop database '+db+' with(force)','postgres');}
});

test('Pepmas: 24h drops from a schedule, Discord frens on one network, 450 entries paid in 3 Haze batches',{skip:!container&&!local},()=>{
  const db='pepmas_'+Date.now();
  const run=(text,database)=>container
    ?execFileSync('docker',['exec','-i',container,'psql','-U','postgres','-d',database,'-XAtq','-v','ON_ERROR_STOP=1'],{input:text,encoding:'utf8',stdio:['pipe','pipe','pipe']})
    :execFileSync('su',['postgres','-c',`psql -d ${database} -XAtq -v ON_ERROR_STOP=1`],{input:text,encoding:'utf8',stdio:['pipe','pipe','pipe'],cwd:'/tmp'});
  const sql=(text,database=db)=>{try{return run(text,database).trim();}catch(e){throw Error(String(e.stderr));}};
  // ip: the network the request comes from (games.client_ip_hash reads it, like the real one reads request headers)
  const as=(role,user,text,ip='net'+user)=>sql(`begin;set local role ${role};set local request.jwt.claim.sub=${q(user?uid(user):'')};set local test.ip=${q(ip)};${text};commit;`).split('\n').at(-1);
  const rpc=(user,name,args='',ip)=>JSON.parse(as(user?'authenticated':'anon',user,`select public.${name}(${args})`,ip));
  sql('create database '+db,'postgres');
  try{
    sql(readFileSync(new URL('../scripts/haze-preview/bootstrap.sql',import.meta.url),'utf8').replace(/create role (\w+) nologin;/g,(_,role)=>`do $$begin create role ${role} nologin;exception when duplicate_object or unique_violation then null;end$$;`));
    for(const name of ['update_haze_tips.sql','update_haze_groups.sql','update_haze_group_visibility.sql','update_haze_long_airdrops.sql'])sql(file(name));
    sql(`alter table auth.users add column if not exists created_at timestamptz not null default now();create table games.wp_claims(id bigint generated always as identity primary key,user_id uuid not null,address text not null);
      create function games.is_host_user(u uuid) returns boolean language sql stable set search_path='' as $$select u='${uid(1)}'::uuid$$;
      create function games.client_ip_hash() returns text language sql stable set search_path='' as $$select nullif(current_setting('test.ip',true),'')$$;`);
    // the full file, or (GDROP_PARTS=1) the four phone-sized parts in guest_drops_parts/, each run twice
    if(process.env.GDROP_PARTS==='1')for(let i=1;i<=4;i++){const part=file('guest_drops_parts/part'+i+'.sql');sql(part);sql(part);}
    else{const drops=file('update_guest_drops.sql');sql(drops);sql(drops);const pm=file('update_pepmas_drops.sql').replace(/-- ----- the December event[\s\S]*?(?=commit;)/,'');sql(pm);sql(pm);}
    for(let n=1;n<=9;n++){sql(`insert into auth.users values(${q(uid(n))});`);if(n<=3)sql(`insert into games.profiles values(${q(uid(n))},'Fren${n}');insert into auth.identities values(${q(uid(n))},'discord');`);}
    sql(`insert into games.haze_links(user_id,address) values(${q(uid(1))},${q(address(1))});update games.haze_settings set enabled=true,beta_only=false,groups_enabled=true;`);
    const pm=file('update_pepmas_drops.sql');
    // the event block sets the real December dates; this test uses its own schedule for today
    sql(`update games.gdrop_settings set enabled=true,daily=true,daily_at='00:00',minutes=1440,max_entries=10000,until_day=null where id;
      insert into games.gdrop_schedule(slot,pool_pep,title) values ((now() at time zone 'Europe/Warsaw')::date,5000,'Pepmas Drop') on conflict (slot) do update set pool_pep=5000;`);
    let st=rpc(0,'gry_gdrop_state');
    assert.match(st.drop.title,/^Pepmas Drop · /);assert.equal(Number(st.drop.pool),5000);assert.equal(st.drop.max,5000);
    // 450 frens, every second one with Discord, each on their own network
    sql(`do $$declare i int;u uuid;begin for i in 10..459 loop u:=('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid;insert into auth.users(id) values(u);
      if i%2=0 then insert into auth.identities(user_id,provider) values(u,'discord');end if;end loop;end$$;`);
    for(let n=10;n<460;n++)rpc(n,'gry_gdrop_join',q(address(n+300))+",''",'net'+n);
    assert.equal(rpc(0,'gry_gdrop_state').drop.entries,450);
    // a guest on a taken network is refused; a Discord fren may join from it, up to 3 on one network
    sql(`insert into auth.users(id) values(${q(uid(500))}),(${q(uid(501))}),(${q(uid(502))});insert into auth.identities(user_id,provider) values(${q(uid(501))},'discord'),(${q(uid(502))},'discord');`);
    assert.throws(()=>rpc(500,'gry_gdrop_join',q(address(1251))+",''",'net11'),/One guest entry per network/);
    rpc(501,'gry_gdrop_join',q(address(1252))+",''",'net10');rpc(502,'gry_gdrop_join',q(address(1253))+",''",'net10');
    sql(`insert into auth.users(id) values(${q(uid(503))});insert into auth.identities(user_id,provider) values(${q(uid(503))},'discord');`);
    assert.throws(()=>rpc(503,'gry_gdrop_join',q(address(1254))+",''",'net10'),/already has 3 entries/);
    // close it; the host sees the flags and pays in batches of 200
    sql(`update games.gdrops set closes_at=now()-interval '1 second' where state='live';`);
    const id=Number(sql(`select max(id) from games.gdrops`));
    const h=rpc(1,'gry_gdrop_host');const d=h.drops.find(x=>x.id===id);
    assert.equal(d.list.length,452);assert.equal(d.list.filter(e=>e.same_network===2).length,3);
    let r=rpc(1,'gry_gdrop_host_payout',String(id));assert.equal(r.batch,1);assert.equal(r.batches,3);assert.equal(r.addresses,200);
    assert.throws(()=>rpc(1,'gry_gdrop_host_payout',String(id)),/already waiting/);
    assert.throws(()=>rpc(1,'gry_gdrop_host_remove',String(id)+','+q(uid(10))),/before the payout/);
    const confirm=(b,c)=>sql(`update games.haze_groups set submitted_txid='${c.repeat(64)}' where id=(select group_id from games.gdrop_batches where drop_id=${id} and batch=${b});
      update games.haze_groups set state='confirmed',txid='${c.repeat(64)}' where id=(select group_id from games.gdrop_batches where drop_id=${id} and batch=${b});`);
    confirm(1,'a');assert.equal(sql(`select state from games.gdrops where id=${id}`),'live');
    r=rpc(1,'gry_gdrop_host_payout',String(id));assert.equal(r.batch,2);confirm(2,'b');
    r=rpc(1,'gry_gdrop_host_payout',String(id));assert.equal(r.batch,3);assert.equal(r.addresses,52);
    // every address once, the whole pool, nothing more
    assert.equal(sql(`select count(distinct r.address)||'/'||sum(r.amount_atomic) from games.haze_group_recipients r join games.gdrop_batches b on b.group_id=r.group_id where b.drop_id=${id}`),'452/500000000000');
    confirm(3,'c');assert.equal(sql(`select state||' '||txid from games.gdrops where id=${id}`),'paid '+'c'.repeat(64));
    // a drop paid outside Haze is marked by hand; a schedule day after until_day opens nothing
    assert.throws(()=>rpc(1,'gry_gdrop_host_mark_paid',String(id)+",'nope'"),/transaction id/);
    sql(`update games.gdrop_settings set until_day=(now() at time zone 'Europe/Warsaw')::date-1 where id;delete from games.gdrops;`);
    st=rpc(0,'gry_gdrop_state');assert.equal(st.drop,null);assert.equal(st.next_at,null);
    // the event block itself: 30 days, 999 750 PEP
    sql(pm);assert.equal(sql(`select count(*)||' '||sum(pool_pep)::int from games.gdrop_schedule where slot between '2026-12-02' and '2026-12-31'`),'30 999750');
    assert.equal(sql(`select to_char(daily_at,'HH24:MI')||' '||minutes||' '||max_entries||' '||until_day from games.gdrop_settings`),'00:00 1440 10000 2026-12-31');
    // the rules that are live (update_gdrop_human.sql): an address from another guest login is refused, the message says
    // that Discord helps, and it does (owner, 27 Dec 2026, asked in the LAN chat by a fren with a new phone)
    sql(`alter table auth.users add column if not exists is_anonymous boolean not null default false;`);sql(file('update_gdrop_human.sql'));
    sql(`insert into auth.users(id,is_anonymous) values(${q(uid(600))},true),(${q(uid(601))},true),(${q(uid(602))},false);insert into auth.identities(user_id,provider) values(${q(uid(602))},'discord');
      update games.gdrop_settings set enabled=false where id;delete from games.gdrops;
      insert into games.gdrops(slot,title,pool_pep,opens_at,closes_at,max_entries,state) values('2020-01-01','Before',5000,now()-interval '2 days',now()-interval '1 day',5000,'paid');
      insert into games.gdrop_entries(drop_id,user_id,nick,address,verified,ip_hash) values((select max(id) from games.gdrops),${q(uid(600))},'Old phone',${q(address(1300))},false,'old');
      insert into games.gdrops(slot,title,pool_pep,opens_at,closes_at,max_entries,state) values('2020-01-02','Now',5000,now()-interval '1 minute',now()+interval '1 hour',5000,'live');`);
    assert.throws(()=>rpc(601,'gry_gdrop_join',q(address(1300))+",''",'new'),/another guest login.*Log on with Discord to use it here/);
    assert.equal(rpc(602,'gry_gdrop_join',q(address(1300))+",''",'new').joined,true);
    assert.throws(()=>rpc(600,'gry_gdrop_join',q(address(1300))+",''",'old'),/already in this drop/);
  }finally{sql('drop database '+db+' with(force)','postgres');}
});
