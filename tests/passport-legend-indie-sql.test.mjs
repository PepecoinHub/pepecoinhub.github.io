// "Pepmas Legend" and "Indie Frog" (games/supabase/update_passport_legend_indie.sql, owner, 2 Jan 2027).
// The PostgreSQL part is optional, see tests/pond-sql-setup.mjs. Never point it at Supabase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SKIP, pondDb, caller, addUser } from './pond-sql-setup.mjs';
const file = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), sql = file('games/supabase/update_passport_legend_indie.sql');
const award = s => s.match(/create or replace function games\.passport_award\([\s\S]*?\n\$\$;/)[0];

test('Pepmas Legend and Indie Frog: the shared award function, and what the Passport says', () => {
  for (const f of ['update_passport_nye.sql', 'update_passport_december_wave.sql']) assert.equal(award(sql), award(file('games/supabase/' + f)), f);
  assert.match(sql, /revoke all on function games\.passport_legend_indie_sync\(uuid\), games\.passport_legend_indie_after\(\) from public, anon, authenticated;/);
  const list = JSON.parse(file('docs/meme/passport-catalog.json')).achievements, get = id => list.find(x => x.id === id);
  // Pepmas is over: its stamps show as closed, and are never suggested as the next goal
  for (const id of ['pepmas_regular', 'pepmas_marathon', 'pepmas_legend']) assert.equal(get(id).closes, '2027-01-01T11:00:00Z', id);
  assert.equal(get('indie_frog').closes, undefined);
  const guide = file('docs/meme/part-guide.js'); for (const t of ['Pepmas Legend', 'Indie Frog']) assert.ok(guide.includes(t), t);
});

test('Pepmas Legend and Indie Frog on PostgreSQL', { skip: SKIP, timeout: 120000 }, async () => {
  const { db, drop } = await pondDb('legend', []);
  try {
    await db.query(`create table games.passport_badges (user_id uuid not null references auth.users(id) on delete cascade, badge_id text not null, earned_at timestamptz not null, notified_at timestamptz, times integer not null default 1, primary key (user_id, badge_id));
      create table games.passport_days (user_id uuid not null, day date not null, primary key (user_id, day));
      create table games.gdrops (id bigint primary key, slot date not null);
      create table games.gdrop_entries (drop_id bigint references games.gdrops(id), user_id uuid, created_at timestamptz not null, primary key (drop_id, user_id));
      create table games.ca_games (id bigint generated always as identity primary key, user_id uuid not null, status text not null default 'pending', reviewed_at timestamptz, created_at timestamptz not null default now());
      create function games.passport_start() returns timestamptz language sql stable as $$ select timestamptz '2026-11-15 23:00+00' $$;
      create function games.passport_open() returns boolean language sql stable as $$ select true $$;
      insert into games.gdrops select 100 + n, date '2026-12-01' + n from generate_series(-3, 31) n;   -- 28 Nov to 1 Jan: more days than Pepmas`);
    const join = (u, from, to) => db.query("insert into games.gdrop_entries select g.id, $1, g.slot + interval '12 hours' from games.gdrops g where g.slot between $2 and $3", [u, from, to]);
    const badges = async u => (await db.query('select badge_id from games.passport_badges where user_id = $1 order by 1', [u])).rows.map(r => r.badge_id);
    const visit = (u, day) => db.query('insert into games.passport_days values ($1, $2) on conflict do nothing', [u, day]);
    const game = async (u, status = 'pending') => (await db.query('insert into games.ca_games (user_id, status, reviewed_at) values ($1, $2, $3) returning id', [u, status, status === 'live' ? '2027-01-01 19:00+00' : null])).rows[0].id;
    const set = (id, status) => db.query('update games.ca_games set status = $2, reviewed_at = now() where id = $1', [id, status]);

    const all = await addUser(db, 1, 'All'), miss = await addUser(db, 2, 'Miss'), guest = await addUser(db, 3), early = await addUser(db, 4, 'Early'), maker = await addUser(db, 5, 'Maker'), gm = await addUser(db, 6);
    await join(all, '2026-12-02', '2026-12-31'); await join(miss, '2026-12-03', '2026-12-31'); await join(guest, '2026-12-02', '2026-12-31');
    await join(early, '2026-11-28', '2026-12-30');   // 33 drops, but not the last one of Pepmas
    const before = await game(maker, 'live'), gg = await game(gm, 'live');
    await db.query(sql); await db.query(sql);   // safe to run again
    assert.deepEqual(await badges(all), ['pepmas_legend']);
    const row = (await db.query("select earned_at, notified_at, times from games.passport_badges where user_id = $1", [all])).rows[0];
    assert.equal(row.earned_at.toISOString().slice(0, 10), '2026-12-31'); assert.equal(row.notified_at, null, 'the next visit announces it'); assert.equal(row.times, 1);
    for (const u of [miss, guest, early, gm]) assert.deepEqual(await badges(u), []);
    assert.deepEqual(await badges(maker), ['indie_frog']);

    // a game sent, sent back, rejected: nothing. Approved: the stamp, and it stays
    const m2 = await addUser(db, 7, 'Dev'), g2 = await game(m2);
    for (const s of ['changes', 'pending', 'rejected', 'withdrawn', 'off']) { await set(g2, s); await visit(m2, '2027-01-02'); assert.deepEqual(await badges(m2), [], s); }
    await set(g2, 'live'); assert.deepEqual(await badges(m2), ['indie_frog']); await set(g2, 'off'); await set(before, 'off');
    assert.deepEqual(await badges(m2), ['indie_frog']); assert.deepEqual(await badges(maker), ['indie_frog']);
    // a guest's game moves to a Discord account (gry_ca_claim)
    const m3 = await addUser(db, 8, 'Claimer'); await db.query('update games.ca_games set user_id = $2 where id = $1', [gg, m3]); assert.deepEqual(await badges(m3), ['indie_frog']);
    // a guest with all 30 drops logs on with Discord: the next visit brings the stamp
    await visit(guest, '2027-01-02'); assert.deepEqual(await badges(guest), []);
    await addUser(db, 3, 'Late'); await visit(guest, '2027-01-03'); assert.deepEqual(await badges(guest), ['pepmas_legend']);
    // a broken stamp never stops an approval or a visit
    await db.query('alter table games.passport_badges rename to gone'); const m4 = await addUser(db, 9, 'Unlucky'), g4 = await game(m4);
    await set(g4, 'live'); await visit(m4, '2027-01-02'); assert.equal((await db.query('select status from games.ca_games where id = $1', [g4])).rows[0].status, 'live'); await db.query('alter table games.gone rename to passport_badges');
    await assert.rejects(caller(db)({ user: miss }, 'select games.passport_legend_indie_sync($1) as v', [miss]), /permission denied/);
  } finally { await drop(); }
});
