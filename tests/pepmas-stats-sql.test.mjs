// Pepmas counter (update_pepmas_stats.sql on top of update_pepmas_drops.sql), on a disposable PostgreSQL.
// Runs with HAZE_SQL_DOCKER=<container> or GDROP_SQL_LOCAL=1 like pepmas-drops-sql.test.mjs. Skipped otherwise.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
const container=process.env.HAZE_SQL_DOCKER||'',local=process.env.GDROP_SQL_LOCAL==='1';
const q=x=>"'"+String(x).replaceAll("'","''")+"'",uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const file=name=>readFileSync(new URL('../games/supabase/'+name,import.meta.url),'utf8');
test('Pepmas counter: public totals, per-day rows and payout transactions, no personal data',{skip:!container&&!local},()=>{
  const db='pmstats_'+Date.now();
  const run=(text,database)=>container
    ?execFileSync('docker',['exec','-i',container,'psql','-U','postgres','-d',database,'-XAtq','-v','ON_ERROR_STOP=1'],{input:text,encoding:'utf8',stdio:['pipe','pipe','pipe']})
    :execFileSync('su',['postgres','-c',`psql -d ${database} -XAtq -v ON_ERROR_STOP=1`],{input:text,encoding:'utf8',stdio:['pipe','pipe','pipe'],cwd:'/tmp'});
  const sql=(text,database=db)=>{try{return run(text,database).trim();}catch(e){throw Error(String(e.stderr));}};
  const anon=()=>JSON.parse(sql(`begin;set local role anon;select public.gry_pepmas_stats();commit;`).split('\n').at(-1));
  sql('create database '+db,'postgres');
  try{
    sql(readFileSync(new URL('../scripts/haze-preview/bootstrap.sql',import.meta.url),'utf8').replace(/create role (\w+) nologin;/g,(_,role)=>`do $$begin create role ${role} nologin;exception when duplicate_object or unique_violation then null;end$$;`));
    for(const name of ['update_haze_tips.sql','update_haze_groups.sql','update_haze_group_visibility.sql','update_haze_long_airdrops.sql'])sql(file(name));
    sql(`alter table auth.users add column if not exists created_at timestamptz not null default now();create table games.wp_claims(id bigint generated always as identity primary key,user_id uuid not null,address text not null);
      create function games.is_host_user(u uuid) returns boolean language sql stable set search_path='' as $$select u='${uid(1)}'::uuid$$;
      create function games.client_ip_hash() returns text language sql stable set search_path='' as $$select nullif(current_setting('test.ip',true),'')$$;`);
    sql(file('update_guest_drops.sql'));sql(file('update_pepmas_drops.sql'));
    const st=file('update_pepmas_stats.sql');sql(st);sql(st);
    // nothing happened yet: the schedule total, nothing sent
    let s=anon();
    assert.equal(Number(s.total),999750);assert.equal(Number(s.sent),0);assert.equal(s.frens,0);assert.equal(s.days.length,30);
    assert.equal(s.days[0].day,'2026-12-02');assert.equal(Number(s.days[0].pool),2150);assert.equal(Number(s.days[29].pool),64500);
    // day 1: 3 frens, paid in 2 Haze batches (one confirmed so far); day 2: 2 frens (one of them again), marked paid by hand
    for(let n=2;n<=5;n++)sql(`insert into auth.users(id) values(${q(uid(n))});`);
    sql(`insert into games.gdrops(id,slot,title,pool_pep,max_entries,opens_at,closes_at,locked_at) overriding system value values
         (101,'2026-12-02','Pepmas Drop · 02 Dec',2150,2150,'2026-12-01 23:00+00','2026-12-02 23:00+00',now()),
         (102,'2026-12-03','Pepmas Drop · 03 Dec',4300,4300,'2026-12-02 23:00+00','2026-12-03 23:00+00',null);
      insert into games.gdrop_entries(drop_id,user_id,nick,address,verified,ip_hash,share_atomic,batch) values
         (101,${q(uid(2))},'A','Paaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',true,'n2',71666666667,1),
         (101,${q(uid(3))},'B','Pbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',false,'n3',71666666667,1),
         (101,${q(uid(4))},'C','Pccccccccccccccccccccccccccccccccc',false,'n4',71666666666,2),
         (102,${q(uid(2))},'A','Paaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',true,'n2',null,null),
         (102,${q(uid(5))},'D','Pddddddddddddddddddddddddddddddddd',false,'n5',null,null);
      insert into games.gdrop_batches(drop_id,batch,txid,confirmed_at) values (101,1,'${'a'.repeat(64)}',now()),(101,2,null,null);
      update games.gdrops set state='paid',txid='${'f'.repeat(64)}',paid_at=now() where id=102;`);
    s=anon();
    assert.equal(s.frens,4,'distinct players');assert.equal(s.entries,5);
    assert.equal(Number(s.days[0].sent),1433.33);assert.deepEqual(s.days[0].txids,['a'.repeat(64)]);assert.equal(s.days[0].frens,3);
    assert.equal(Number(s.days[1].sent),4300);assert.equal(s.days[1].state,'paid');assert.deepEqual(s.days[1].txids,['f'.repeat(64)]);
    assert.equal(Number(s.sent),5733.33);
    // the second batch confirms: day 1 is fully sent
    sql(`update games.gdrop_batches set txid='${'b'.repeat(64)}',confirmed_at=now() where drop_id=101 and batch=2;update games.gdrops set state='paid',txid='${'b'.repeat(64)}' where id=101;`);
    s=anon();assert.equal(Number(s.days[0].sent),2150);assert.deepEqual(s.days[0].txids.sort(),['a'.repeat(64),'b'.repeat(64)]);
    // a cancelled drop counts for nothing; days later in the month are "soon"
    sql(`insert into games.gdrops(id,slot,title,pool_pep,max_entries,opens_at,closes_at,state) overriding system value values (103,'2026-12-04','x',6450,6450,now(),now()+interval '1 hour','cancelled');`);
    s=anon();assert.equal(s.days[2].frens,0);assert.equal(Number(s.days[2].sent),0);assert.equal(s.days[29].state,'soon');
    // only counts and transaction ids leave the database
    assert.doesNotMatch(JSON.stringify(s),/P[a-d]{33}|"nick"|ip_hash|0000-4000/);
  }finally{sql('drop database '+db+' with(force)','postgres');}
});
