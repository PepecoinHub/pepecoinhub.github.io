// Airdrops for guests too (owner, 2 Jan 2027). Needs a disposable PostgreSQL: GUEST_SQL_URL=postgres://... (never the live one).
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const url=process.env.GUEST_SQL_URL||'',q=x=>"'"+String(x).replaceAll("'","''")+"'",uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const file=n=>readFileSync(new URL('../games/supabase/'+n,import.meta.url),'utf8');
function address(n){const data=Buffer.from([0x38,...Array(20).fill(n)]),hash=x=>createHash('sha256').update(x).digest(),bytes=Buffer.concat([data,hash(hash(data)).subarray(0,4)]);let value=BigInt('0x'+bytes.toString('hex')),text='';while(value){text='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[Number(value%58n)]+text;value/=58n;}return text;}
test('guest airdrops: who may join, limits, one payout per address, lists and permissions',{skip:!url||/supabase/.test(url)},()=>{
  const sql=text=>{try{return execFileSync('psql',[url,'-XAtq','-v','ON_ERROR_STOP=1'],{input:text,encoding:'utf8',stdio:['pipe','pipe','pipe']}).trim();}catch(e){throw Error(String(e.stderr));}};
  const as=(role,user,ip,text)=>sql(`begin;set local role ${role};set local request.jwt.claim.sub=${q(user?uid(user):'')};set local test.ip=${q(ip)};${text};commit;`).split('\n').at(-1);
  const rpc=(user,name,args='',ip='ip'+user)=>JSON.parse(as('authenticated',user,ip,`select public.${name}(${args})`));
  sql(readFileSync(new URL('../scripts/haze-preview/bootstrap.sql',import.meta.url),'utf8').replace(/create role (\w+) nologin;/g,(_,r)=>`do $$begin create role ${r} nologin;exception when duplicate_object then null;end$$;`));
  sql(`alter table auth.users add column is_anonymous boolean;
    create function games.client_ip_hash() returns text language sql stable as $$select nullif(current_setting('test.ip',true),'')$$;
    create table games.gdrop_entries(drop_id bigint,user_id uuid,nick text,address text,verified boolean,ip_hash text,created_at timestamptz default now());
    create table games.human_passes(user_id uuid primary key,expires_at timestamptz);
    create table games.gdrop_human(id boolean primary key,mode text);insert into games.gdrop_human values(true,'off');
    create function games.gdrop_human_needed(u uuid) returns boolean language sql stable security definer as $$select case (select mode from games.gdrop_human) when 'guests' then games.discord_identity(u) is null else false end$$;`);
  for(const f of ['update_haze_tips.sql','update_haze_groups.sql','update_haze_group_visibility.sql','update_haze_long_airdrops.sql','update_haze_word_rounds.sql','update_haze_group_modes.sql'])sql(file(f));
  const mine=file('update_haze_guest_airdrops.sql');sql(mine);sql(mine);
  // 1 host, 2 and 3 linked frens, 4 Discord without Haze, 11+ guests
  for(const n of [1,2,3,4,11,12,13,14,15]){sql(`insert into auth.users(id,is_anonymous) values(${q(uid(n))},${n>10});`);if(n<10)sql(`insert into auth.identities values(${q(uid(n))},'discord');insert into games.profiles values(${q(uid(n))},'Fren${n}');`);if(n<4)sql(`insert into games.haze_links(user_id,address) values(${q(uid(n))},${q(address(n))});`);}
  sql('update games.haze_settings set enabled=true,beta_only=false,groups_enabled=true;');
  assert.equal(sql(`select games.pep_address_ok(${q(address(7))})`),'t');
  const a7=address(7),typo=a7.slice(0,-1)+(a7.endsWith('a')?'b':'a');assert.equal(sql(`select games.pep_address_ok(${q(typo)})`),'f');
  const create=o=>{sql(`update games.haze_groups set created_at=created_at-interval '11 seconds';`);return rpc(1,'gry_haze_group_create',q(JSON.stringify({mode:'airdrop',total_atomic:'1000000000',seconds:600,...o}))+'::jsonb').id;};
  const join=(user,id,addr,ip)=>rpc(user,'gry_haze_group_join_address',`${q(id)}::uuid,${q(addr)},'Lily'`,ip);
  const linked=user=>id=>rpc(user,'gry_haze_group_join',q(id)+'::uuid');
  assert.throws(()=>create({mode:'word',answer:'gm',guests:true}),/Only a timed airdrop/);
  const closed=create({});assert.throws(()=>join(11,closed,address(21)),/for frens with Discord/,'default stays closed to guests');
  assert.equal(linked(2)(closed).joined,true,'linked frens join as before');
  const id=create({guests:true});
  assert.equal(join(11,id,address(21)).joined,true);assert.equal(join(11,id,address(21)).joined,true,'twice is still one entry');
  assert.throws(()=>join(12,id,address(22),'ip11'),/One guest per network/);
  assert.throws(()=>join(12,id,address(21)),/already in this airdrop/);
  assert.throws(()=>join(12,id,typo),/not a valid PEP address/);
  assert.throws(()=>join(12,id,address(1)),/host/);assert.throws(()=>join(12,id,address(3)),/linked to a Haze wallet/);
  assert.throws(()=>join(1,id,address(23)),/your own airdrop/);
  assert.equal(join(4,id,address(24)).joined,true,'Discord without Haze');
  sql(`update games.gdrop_human set mode='guests';`);assert.throws(()=>join(13,id,address(25)),/HUMAN_CHECK/);
  sql(`insert into games.human_passes values(${q(uid(13))},now()+interval '5 minutes');`);assert.equal(join(13,id,address(25)).joined,true);assert.equal(sql('select count(*) from games.human_passes'),'0','one pass, one join');sql(`update games.gdrop_human set mode='off';`);
  sql(`insert into games.gdrop_entries values(1,${q(uid(4))},'x',${q(address(26))},true,'z'),(1,${q(uid(15))},'x',${q(address(27))},false,'z');`);
  assert.throws(()=>join(14,id,address(26)),/belongs to a Discord account/);assert.throws(()=>join(14,id,address(27)),/another guest login/);
  assert.equal(linked(2)(id).joined,true);
  // fren 3 re-links the wallet that guest 11 used: both are in, the address is paid once, to the linked fren
  sql(`update games.haze_links set address=${q(address(21))} where user_id=${q(uid(3))};`);assert.equal(linked(3)(id).joined,true);
  const pub=JSON.parse(as('authenticated',11,'ip11','select public.gry_haze_groups_public()')).drops.find(d=>d.id===id);
  assert.equal(pub.guests,true);assert.equal(pub.joined,true);assert.equal(JSON.stringify(pub).includes(address(21)),false,'no addresses in the list');
  assert.equal(JSON.parse(as('anon',0,'x','select public.gry_haze_groups_public()')).drops.find(d=>d.id===id).joined,false);
  assert.equal(rpc(4,'gry_haze_groups').drops.find(d=>d.id===id).guests,true);
  sql(`update games.haze_groups set closes_at=clock_timestamp() where id=${q(id)};`);rpc(1,'gry_haze_groups');
  const pay=rpc(1,'gry_haze_group_review',q(id)+'::uuid');
  assert.deepEqual(pay.recipients.map(r=>r.nick).sort(),['Fren2','Fren3','Fren4','Lily (guest)']);assert.equal(new Set(pay.recipients.map(r=>r.address)).size,4);
  assert.equal(pay.recipients.reduce((s,r)=>s+BigInt(r.amount),0n),1000000000n);
  assert.throws(()=>join(14,id,address(28)),/closed/);
  assert.throws(()=>as('anon',0,'x',`select public.gry_haze_group_join_address(${q(id)}::uuid,${q(address(28))},'')`),/permission denied/);
  assert.throws(()=>as('authenticated',11,'x','select * from games.haze_group_entries'),/permission denied/);
  // up to 12 hours; 5 minutes and longer give the host 12 hours to approve
  assert.ok(create({seconds:43200}));assert.throws(()=>create({seconds:43201}),/12 hours/);
  const five=create({seconds:300});linked(2)(five);sql(`update games.haze_groups set created_at=clock_timestamp()-interval '5 minutes',closes_at=clock_timestamp() where id=${q(five)};`);rpc(1,'gry_haze_groups');
  assert.equal(sql(`select expires_at>clock_timestamp()+interval '11 hours' from games.haze_groups where id=${q(five)}`),'t');
  // full before the time is up: closes at once
  const small=create({guests:true,total_atomic:'200000000'});join(11,small,address(31));join(12,small,address(32));
  assert.equal(JSON.parse(as('anon',0,'x','select public.gry_haze_groups_public()')).drops.find(d=>d.id===small).state,'ready');
});
