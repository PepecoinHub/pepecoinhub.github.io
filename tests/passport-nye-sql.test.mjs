// The "Bali 2027?" stamp (games/supabase/update_passport_nye.sql): 31 Dec 2026 22:00 to 1 Jan 2027 02:00, local time, once.
// The PostgreSQL part is optional, see tests/pond-sql-setup.mjs. Never point it at Supabase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SKIP, pondDb, caller, addUser } from './pond-sql-setup.mjs';
import { pondosSource } from './pondos-source.mjs';
const file = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), sql = file('games/supabase/update_passport_nye.sql');
const award = s => s.match(/create or replace function games\.passport_award\([\s\S]*?\n\$\$;/)[0];

test('Bali 2027?: the browser names a zone, never a time, and the award path is the shared one', () => {
  assert.match(sql, /function public\.gry_passport_nye\(p_zone text\)/);
  assert.match(sql, /passport_nye_visit\(auth\.uid\(\), p_zone, clock_timestamp\(\)\)/);
  assert.match(sql, /revoke all on function games\.passport_nye_visit\(uuid, text, timestamptz\) from public, anon, authenticated;/);
  assert.equal(award(sql), award(file('games/supabase/update_passport_december_wave.sql')), 'the same award function in both files');
  const calls = [...pondosSource().matchAll(/rpc\('gry_passport_nye', ([^)]*)\)/g)].map(x => x[1]);
  assert.deepEqual(calls, ['{ p_zone: zone }']);
});

test('Bali 2027? on PostgreSQL', { skip: SKIP, timeout: 120000 }, async () => {
  const { db, connect, drop } = await pondDb('nye', []);
  try {
    await db.query(`create table games.passport_badges (user_id uuid not null references auth.users(id) on delete cascade, badge_id text not null, earned_at timestamptz not null, notified_at timestamptz, times integer not null default 1, primary key (user_id, badge_id));
      create function games.passport_start() returns timestamptz language sql stable as $$ select timestamptz '2026-11-15 23:00+00' $$;
      create function games.passport_open() returns boolean language sql stable as $$ select true $$;`);
    await db.query(sql); await db.query(sql);   // safe to run again
    const visit = async (u, z, at, c = db) => (await c.query('select games.passport_nye_visit($1, $2, $3) as v', [u, z, new Date(at)])).rows[0].v;
    const badges = async u => (await db.query("select count(*)::int n from games.passport_badges where user_id = $1", [u])).rows[0].n;
    let n = 0; const fren = () => addUser(db, ++n, 'Fren' + n);
    // 22:00 local in UTC; Makassar is Bali's zone
    for (const [z, start] of [['Europe/Warsaw', '2026-12-31T21:00:00Z'], ['America/New_York', '2027-01-01T03:00:00Z'], ['Asia/Makassar', '2026-12-31T14:00:00Z'],
      ['Asia/Kathmandu', '2026-12-31T16:15:00Z'], ['Asia/Calcutta', '2026-12-31T16:30:00Z'], ['Pacific/Kiritimati', '2026-12-31T08:00:00Z'], ['Etc/GMT+12', '2027-01-01T10:00:00Z'], ['UTC', '2026-12-31T22:00:00Z']]) {
      const t = Date.parse(start);
      for (const [ms, want] of [[-1000, false], [0, true], [7199000, true], [7200000, true], [14399000, true], [14400000, false], [31536e6, false]]) {
        const u = await fren(), r = await visit(u, z, t + ms); assert.equal(r.got, want, z + ' ' + ms); assert.equal(await badges(u), want ? 1 : 0); }
      assert.equal((await visit(await fren(), z, t - 5000)).opens_in, 5, 'how long to wait: ' + z);
    }
    const mid = '2026-12-31T23:00:00Z', a = await fren();
    assert.deepEqual(await visit(a, 'Europe/Warsaw', mid), { signed_in: true, got: true, new: true });
    assert.deepEqual(await visit(a, 'Europe/Warsaw', mid), { signed_in: true, got: true, new: false }, 'a refresh');
    assert.deepEqual(await visit(a, 'Asia/Tokyo', '2027-12-31T14:00:00Z'), { signed_in: true, got: true, new: false }, 'kept, and never given again');
    assert.equal(await badges(a), 1);
    assert.deepEqual((await db.query('select zone from games.passport_nye where user_id = $1', [a])).rows, [{ zone: 'Europe/Warsaw' }]);
    assert.ok((await db.query('select notified_at from games.passport_badges where user_id = $1', [a])).rows[0].notified_at, 'the check-in will not announce it again');
    // two tabs in the same moment: one new stamp
    const b = await fren(), c2 = await connect(), two = await Promise.all([visit(b, 'Europe/Warsaw', mid), visit(b, 'Europe/Warsaw', mid, c2)]); await c2.end();
    assert.equal(two.filter(r => r.new).length, 1); assert.ok(two.every(r => r.got)); assert.equal(await badges(b), 1);
    // nonsense zones, a guest, nobody
    for (const z of ['Invalid/Zone', '', null, 'XYZ-20', "x'; drop table games.passport_badges; --", 'A'.repeat(500)]) assert.equal((await visit(await fren(), z, mid)).got, false, String(z).slice(0, 20));
    const guest = await addUser(db, 900); assert.deepEqual(await visit(guest, 'Europe/Warsaw', mid), { signed_in: false }); assert.equal(await badges(guest), 0);
    // as a browser: today is not that evening, the inner function is closed, a visitor without an account is refused
    const call = caller(db), me = await fren(), day = Date.now() >= Date.parse('2026-12-31T07:00:00Z') && Date.now() < Date.parse('2027-01-01T14:00:00Z');
    if (!day) assert.equal((await call({ user: me }, "select public.gry_passport_nye('Europe/Warsaw') as v")).got, false);
    await assert.rejects(call({ user: me }, "select games.passport_nye_visit(auth.uid(), 'Europe/Warsaw', '2026-12-31 23:00+00') as v"), /permission denied/);
    await assert.rejects(call({}, "select public.gry_passport_nye('Europe/Warsaw') as v"), /permission denied/);
    await assert.rejects(call({ user: me }, 'select count(*) as v from games.passport_nye'), /permission denied/);
  } finally { await drop(); }
});
