// The 36-hour New Year's Eve drop (update_nye_drop_36h.sql on top of the Pepmas drops), on a disposable PostgreSQL.
// Runs like pepmas-drops-sql.test.mjs: HAZE_SQL_DOCKER=<container> or GDROP_SQL_LOCAL=1. Skipped otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const container=process.env.HAZE_SQL_DOCKER||'',local=process.env.GDROP_SQL_LOCAL==='1';
const q=x=>"'"+String(x).replaceAll("'","''")+"'",uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
function address(n){const data=Buffer.from(n<256?[0x38,...Array(20).fill(n)]:[0x38,n>>8,n&255,...Array(18).fill(7)]),hash=x=>createHash('sha256').update(x).digest(),bytes=Buffer.concat([data,hash(hash(data)).subarray(0,4)]);let value=BigInt('0x'+bytes.toString('hex')),text='';while(value){text='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[Number(value%58n)]+text;value/=58n;}return text;}
const file=name=>readFileSync(new URL('../games/supabase/'+name,import.meta.url),'utf8');
test('New Year drop: 36 hours, still open the day after the last day, 171,600 PEP to 330 frens in Haze batches that fit',{skip:!container&&!local},()=>{
  const db='nyedrop_'+Date.now();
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
    sql(file('update_haze_batches_1420.sql'));sql(file('update_crowd_cache.sql').replace(/create index if not exists lobby_seen[^;]*;/,'').split('-- volatile: it may write')[0].replace(/^begin;/m,''));sql('alter table games.gdrop_schedule drop constraint gdrop_schedule_pool_pep_check;alter table games.gdrop_schedule add constraint gdrop_schedule_pool_pep_check check (pool_pep between 1 and 500000);');   // both live since December
    sql(`update games.gdrop_settings set enabled=true,daily=true,daily_at='00:00',minutes=1440,max_entries=10000,until_day=(now() at time zone 'Europe/Warsaw')::date where id;
      insert into games.gdrop_schedule(slot,pool_pep,title) values (date '2026-12-31',71600,'Pepmas Drop'),((now() at time zone 'Europe/Warsaw')::date,71600,'Pepmas Drop') on conflict (slot) do nothing;`);
    const nye=file('update_nye_drop_36h.sql');sql(nye);sql(nye);
    assert.equal(sql(`select minutes||' '||pool_pep::int||' '||shown_pool::int from games.gdrop_schedule where slot='2026-12-31'`),'2160 171600 171600');
    // the same row, for today: it opens at midnight and stays open for 36 hours
    sql(`update games.gdrop_schedule set minutes=2160,pool_pep=171600 where slot=(now() at time zone 'Europe/Warsaw')::date;`);
    let st=rpc(0,'gry_gdrop_state');const id=st.drop.id;
    assert.equal((Date.parse(st.drop.closes_at)-Date.parse(st.drop.opens_at))/36e5,36);assert.equal(Number(st.drop.pool),171600);assert.equal(st.next_at,null);
    sql(`do $$declare i int;u uuid;begin for i in 10..339 loop u:=('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid;insert into auth.users(id) values(u);end loop;end$$;`);
    for(let n=10;n<339;n++)rpc(n,'gry_gdrop_join',q(address(n+300))+",''",'net'+n);
    // the next day, 30 hours in: the last day is over, no new drop opens, this one still takes frens, one join each
    sql(`update games.gdrop_settings set until_day=until_day-1 where id;update games.gdrops set slot=slot-1,opens_at=now()-interval '30 hours',closes_at=now()+interval '6 hours' where id=${id};`);
    st=rpc(10,'gry_gdrop_state');assert.equal(st.drop.id,id);assert.ok(st.drop.mine);assert.equal(sql('select count(*) from games.gdrops'),'1');
    assert.throws(()=>rpc(10,'gry_gdrop_join',q(address(310))),/already in/);rpc(339,'gry_gdrop_join',q(address(639))+",''",'net339');
    assert.throws(()=>rpc(1,'gry_gdrop_host_payout',String(id)),/still open/);
    // the payout: every fren once, the same share, the whole pool, no batch over the 100,000 PEP of one Haze payment
    sql(`update games.gdrops set opens_at=now()-interval '36 hours',closes_at=now()-interval '1 second' where id=${id};`);
    const seen=[];
    for(let b=1;b<=2;b++){const m=rpc(1,'gry_gdrop_host_payout',String(id));assert.equal(m.batch,b);assert.equal(m.batches,2);assert.ok(Number(m.pep)<=100000);seen.push(m);
      sql(`update games.haze_groups set state='confirmed',txid='${String(b).repeat(64)}' where id=${q(m.id)};`);}
    assert.equal(seen[0].addresses+seen[1].addresses,330);assert.equal(seen[0].each,520);
    assert.equal(sql(`select sum(amount_atomic)::text||' '||count(distinct address)||' '||count(*) from games.haze_group_recipients`),'17160000000000 330 330');
    assert.equal(rpc(0,'gry_gdrop_state').last.phase,'paid');
    // an ordinary day is as before: 24 hours, one payment
    sql(`delete from games.gdrop_schedule where slot=(now() at time zone 'Europe/Warsaw')::date;update games.gdrop_settings set until_day=null where id;`);
    st=rpc(0,'gry_gdrop_state');assert.equal((Date.parse(st.drop.closes_at)-Date.parse(st.drop.opens_at))/36e5,24);
  }finally{sql('drop database '+db+' with(force)','postgres');}
});
