// PepeGochi Frog Post + morning note (games/supabase/update_pepegochi_post.sql) on a disposable local PostgreSQL,
// on top of the real update_haze_tips.sql. The other tables it reads (drops, tables, lilies, Pepe Guesser, Gazette,
// PEP Spotted) are minimal stand-ins with the production columns it uses.
//   PEPEGOCHI_POST_PG='postgresql:///postgres?host=/tmp/pg&port=5433&user=postgres' node --test tests/pepegochi-post-sql.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const URI = process.env.PEPEGOCHI_POST_PG || '';
const read = p => readFileSync(new URL('../games/supabase/' + p, import.meta.url), 'utf8');

test('Frog Post: direct tips, parcels, recent post and the morning note', { skip: !URI && 'set PEPEGOCHI_POST_PG' }, () => {
  const name = 'pepegochi_post_' + process.pid + '_' + Date.now();
  const at = db => URI.replace(/^(postgres(?:ql)?:\/\/[^/]*\/)[^?]*/, '$1' + db);
  const psql = (sql, db = name) => execFileSync('psql', [at(db), '-XAtq', '-v', 'ON_ERROR_STOP=1'], { input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  const q = v => "'" + String(v).replaceAll("'", "''") + "'";
  const uid = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
  const as = (role, user, sql) => psql(`begin;set local role ${role};select set_config('request.jwt.claim.sub',${q(user || '')},true);${sql};commit;`).split('\n').at(-1);
  const rpc = (user, sql) => JSON.parse(as('authenticated', uid(user), sql));
  const addr = n => 'P' + 'abcdefghijkmnopqrstuvwxyzABCDEFGH'.slice(0, 32) + String.fromCharCode(64 + n);
  psql('create database ' + name, 'postgres');
  try {
    psql(`do $$ begin create role anon nologin;exception when duplicate_object or unique_violation then null;end $$;
      do $$ begin create role authenticated nologin;exception when duplicate_object or unique_violation then null;end $$;
      do $$ begin create role service_role nologin;exception when duplicate_object or unique_violation then null;end $$;
      create schema auth;create schema games;create schema realtime;
      create table auth.users(id uuid primary key);create table auth.identities(user_id uuid,provider text);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function games.discord_identity(u uuid) returns jsonb language sql stable security definer as $$select '{}'::jsonb from auth.identities where user_id=u and provider='discord'$$;
      create function games.is_profane(t text) returns boolean language sql as $$select t like '%badword%'$$;
      create function games.is_blocked(t text) returns boolean language sql as $$select t like '%blockedword%'$$;
      create table games.profiles(user_id uuid primary key,nick text);
      create table games.lobby_chat(id bigint primary key,user_id uuid,nick text,verified boolean,created_at timestamptz default now(),hidden_at timestamptz);
      create table games.lobby_mutes(user_id uuid primary key,until timestamptz);
      create table games.passport_badges(user_id uuid,badge_id text,primary key(user_id,badge_id));
      create function realtime.send(jsonb,text,text,boolean) returns void language sql as $$select null$$;
      create table games.haze_groups(id uuid primary key,creator text,title text,state text,txid text,confirmed_at timestamptz);
      create table games.haze_group_recipients(group_id uuid,user_id uuid,nick text,address text,amount_atomic numeric,ordinal integer);
      create table games.tables(code text primary key,game text,status text,p1 uuid,p2 uuid,turn smallint,updated_at timestamptz default now(),move_at timestamptz);
      create table games.lily_challenges(id uuid primary key default gen_random_uuid(),creator_nick text,invitee uuid,status text,created_at timestamptz default now(),expires_at timestamptz);
      create table games.wp_puzzles(id bigint primary key,day date,num integer);
      create table games.wp_plays(puzzle_id bigint,user_id uuid,guessed_at timestamptz);
      create table games.gazette_issues(num integer primary key,title text,published_at timestamptz);
      create table games.pep_spotted(id bigserial primary key,user_id uuid,created_at timestamptz default now(),hidden_at timestamptz);
      grant usage on schema public,auth,games to anon,authenticated,service_role;`);
    psql(read('update_haze_tips.sql'));
    const post = read('update_pepegochi_post.sql');
    psql(post); psql(post);   // safe to run again
    psql('update games.haze_settings set enabled=true,beta_only=false;');
    for (const i of [1, 2, 3, 4]) psql(`insert into auth.users values(${q(uid(i))});insert into games.profiles values(${q(uid(i))},'Fren${i}');`);
    for (const i of [1, 2, 3]) psql(`insert into auth.identities values(${q(uid(i))},'discord');`);
    for (const i of [1, 2]) psql(`insert into games.haze_links(user_id,address) values(${q(uid(i))},${q(addr(i))});`);

    // ---------- Frog Post: a direct tip ----------
    const tipTo = (from, to, note = 'gm fren', amount = '500000000000') => rpc(from, `select public.gry_haze_tip_to(${q(uid(to))},${q(amount)},'heart',${q(note)})`);
    assert.throws(() => as('anon', null, `select public.gry_haze_tip_to(${q(uid(2))},'100000000','heart','')`), /permission denied/);
    assert.throws(() => tipTo(1, 1), /another Discord fren/, 'no tips to yourself');
    assert.throws(() => tipTo(1, 4), /another Discord fren/, 'only Discord frens');
    assert.throws(() => tipTo(1, 3), /not linked a receiving wallet/);
    assert.throws(() => tipTo(3, 1), /Link your Haze wallet first/);
    assert.throws(() => tipTo(1, 2, 'see https://x.com'), /plain-text note/);
    assert.throws(() => tipTo(1, 2, 'blockedword'), /different note/);
    assert.throws(() => tipTo(1, 2, 'hi', '1e9'), /between 1 and 100000/);
    psql(`insert into games.lobby_mutes values(${q(uid(1))},now()+interval '1 hour');`);
    assert.throws(() => tipTo(1, 2), /muted/); psql('delete from games.lobby_mutes;');
    psql('update games.haze_settings set enabled=false;');
    assert.throws(() => tipTo(1, 2), /not enabled/); psql('update games.haze_settings set enabled=true;');
    const intent = tipTo(1, 2);
    assert.equal(intent.address, addr(2), 'the address comes from the verified link');
    assert.equal(intent.sender, addr(1));
    assert.equal(intent.recipient, 'Fren2');
    assert.equal(intent.amount_atomic, '500000000000');
    assert.equal(psql(`select message_id is null from games.haze_tips where id=${q(intent.id)}`), 't');
    assert.throws(() => tipTo(1, 2), /Wait 10 seconds/, 'shares the chat tip limits');

    // the unchanged Edge Function path confirms it like any chat tip
    const hash = 'ab'.repeat(32), block = 'cd'.repeat(32), time = Math.floor(Date.parse(intent.created_at) / 1000) + 20;

    // ---------- parcels: only payments confirmed after the frog first looked ----------
    const first = rpc(2, 'select public.gry_pepegochi_post()');
    assert.equal(first.unopened, 0);
    assert.deepEqual(first.parcels, []);
    assert.throws(() => as('anon', null, 'select public.gry_pepegochi_post()'), /permission denied/);
    assert.throws(() => as('authenticated', uid(4), 'select public.gry_pepegochi_post()'), /Discord sign-in required/);
    assert.throws(() => as('authenticated', uid(2), 'select * from games.pepegochi_post'), /permission denied/);
    psql('select pg_sleep(0.05)');
    JSON.parse(psql(`select public.haze_tip_context(${q(uid(1))},${q(intent.id)},${q(hash)})`));
    JSON.parse(psql(`select public.haze_tip_confirm(${q(uid(1))},${q(intent.id)},${q(hash)},0,${q(block)},${time})`));
    const got = rpc(2, 'select public.gry_pepegochi_post()');
    assert.equal(got.unopened, 1);
    assert.equal(got.parcels[0].from, 'Fren1');
    assert.equal(got.parcels[0].amount_atomic, '500000000000');
    assert.equal(got.parcels[0].note, 'gm fren');
    assert.equal(got.parcels[0].direct, true);
    assert.equal(got.parcels[0].txid, hash);
    assert.ok(!JSON.stringify(got).includes(addr(1)) && !JSON.stringify(got).includes(addr(2)), 'never an address');
    assert.equal(rpc(1, 'select public.gry_pepegochi_post()').unopened, 0, 'the sender gets no parcel');

    // a Haze drop delivered too; an unconfirmed one is not
    psql(`insert into games.haze_groups values('11111111-1111-4111-8111-111111111111','Lemon','Pepmas drop','confirmed',${q('ef'.repeat(32))},clock_timestamp()),
                                             ('22222222-2222-4222-8222-222222222222','Lemon','pending','ready',null,null);
          insert into games.haze_group_recipients values('11111111-1111-4111-8111-111111111111',${q(uid(2))},'Fren2',${q(addr(2))},2500000000,1),
                                                        ('22222222-2222-4222-8222-222222222222',${q(uid(2))},'Fren2',${q(addr(2))},2500000000,1);`);
    const two = rpc(2, 'select public.gry_pepegochi_post()');
    assert.equal(two.unopened, 2);
    assert.deepEqual(two.parcels.map(p => p.kind).sort(), ['drop', 'tip']);
    assert.equal(two.parcels.find(p => p.kind === 'drop').note, 'Pepmas drop');

    // opening clears the parcels; the recent post keeps them
    rpc(2, 'select public.gry_pepegochi_post_seen(true,false)');
    const opened = rpc(2, 'select public.gry_pepegochi_post()');
    assert.equal(opened.unopened, 0);
    assert.equal(opened.recent.length, 2);

    // ---------- the morning note ----------
    assert.ok(opened.brief === null || typeof opened.brief === 'object');
    assert.equal(opened.brief, null, 'nothing to tell yet');
    psql(`insert into games.tables(code,game,status,p1,p2,turn,move_at) values('ABCD','chess','playing',${q(uid(3))},${q(uid(2))},2,now()),
                                                                            ('OLD1','chess','playing',${q(uid(3))},${q(uid(2))},2,now()-interval '5 days'),
                                                                            ('WAIT','checkers','playing',${q(uid(2))},${q(uid(3))},2,now());
          insert into games.lily_challenges(creator_nick,invitee,status,expires_at) values('Naux',${q(uid(2))},'open',now()+interval '1 hour'),('Old',${q(uid(2))},'open',now()-interval '1 hour');
          insert into games.wp_puzzles values(1,(now() at time zone 'utc')::date-1,41),(2,(now() at time zone 'utc')::date,42);
          insert into games.wp_plays values(1,${q(uid(2))},now()-interval '1 day');
          insert into games.gazette_issues values(14,'Old news',now()-interval '6 days'),(15,'PepeGochi soon',now()-interval '1 hour'),(16,'Tomorrow',now()+interval '1 day');
          insert into games.pep_spotted(user_id) values(${q(uid(1))}),(${q(uid(1))}),(${q(uid(2))});
          insert into games.pep_spotted(user_id,created_at) values(${q(uid(1))},now()-interval '2 days');
          insert into games.pep_spotted(user_id,hidden_at) values(${q(uid(1))},now());`);
    const brief = rpc(2, 'select public.gry_pepegochi_post()').brief;
    assert.deepEqual(brief.move, { code: 'ABCD', game: 'chess' }, 'only a fresh table where it is my move');
    assert.deepEqual(brief.lilies, { from: 'Naux' });
    assert.deepEqual(brief.guesser, { num: 42 });
    assert.deepEqual(brief.gazette, { num: 15, title: 'PepeGochi soon' });
    assert.deepEqual(brief.spotted, { count: 2 }, 'others, last 24 h, not hidden');
    // a fren who never plays Pepe Guesser is not nagged about it
    assert.equal(rpc(3, 'select public.gry_pepegochi_post()').brief?.guesser, undefined);
    // guessed today: no reminder
    psql(`insert into games.wp_plays values(2,${q(uid(2))},now());`);
    assert.equal(rpc(2, 'select public.gry_pepegochi_post()').brief.guesser, undefined);
    // shown once a UTC day
    rpc(2, 'select public.gry_pepegochi_post_seen(false,true)');
    assert.equal(rpc(2, 'select public.gry_pepegochi_post()').brief, null);
    // the next day the Gazette counts only issues since the last note
    psql(`update games.pepegochi_post set brief_day=brief_day-1 where user_id=${q(uid(2))};`);
    assert.equal(rpc(2, 'select public.gry_pepegochi_post()').brief.gazette, undefined);
    // seen does not touch another account
    assert.equal(rpc(3, 'select public.gry_pepegochi_post()').brief.move.code, 'WAIT');
  } finally {
    psql('drop database if exists ' + name + ' with (force)', 'postgres');
  }
});
