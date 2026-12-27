// PEP Boy 98 · PEPmas: release switches, desktop icon rules and the present's server functions (owner, 2026-12-20).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const release = await import('../docs/pepboy/present/release.mjs');

test('release: test link modes, Pepmas Eve from midnight in Warsaw, opened accounts', () => {
  store.clear();
  assert.equal(release.ICON_ALL_AT, '2026-12-24T00:00:00+01:00');
  assert.equal(release.GIFT_PUBLIC_AT === null || !Number.isNaN(Date.parse(release.GIFT_PUBLIC_AT)), true);
  const eve = Date.parse('2026-12-23T23:00:00Z');
  assert.equal(release.iconForAll(eve - 1), false);
  assert.equal(release.iconForAll(eve), true);
  if (release.GIFT_PUBLIC_AT === null) assert.equal(release.giftOn(eve), false);
  release.setTestMode('test');
  assert.equal(release.giftOn(0), true); assert.equal(release.iconForAll(0), false);
  release.setTestMode('all'); assert.equal(release.iconForAll(0), true);
  release.rememberOpened('u1'); release.rememberOpened('u1'); release.rememberOpened('u2');
  assert.equal(store.get('pondos-pepboy-gift'), 'u1,u2');
  assert.equal(release.openedBy('u1'), true); assert.equal(release.openedBy('u3'), false); assert.equal(release.openedBy(''), false);
  release.setTestMode('nonsense'); assert.equal(release.testMode(), '');
  release.setTestMode('off'); assert.equal(store.has('pondos-pepboy-gift'), false);
  store.set('pondos-pepboy-test', 'evil'); assert.equal(release.testMode(), '');
});

test('PondOS desktop: the PEP Boy icon after the present, once, and for everyone on Christmas Eve', () => {
  const src = read('docs/meme/meme.js');
  const code = src.slice(src.indexOf('    var pbRel = null'), src.indexOf('    pepboyRelease.then('));
  assert.ok(code.includes('var showStation') && code.length < 4000);
  const run = ({ now, session = null, opened = [], test = '', serverAny = false }) => {
    store.clear(); if (test) store.set('pondos-pepboy-test', test); if (opened.length) store.set('pondos-pepboy-gift', opened.join(','));
    const icons = [], timers = [], calls = [], events = {};
    const ctx = {
      Date: { now: () => now, parse: Date.parse }, Math, setTimeout: (f, ms) => { timers.push(ms); return 1; }, clearTimeout() {},
      window: { addEventListener: (t, f) => events[t] = f, removeEventListener: t => delete events[t] },
      document: { addEventListener: (t, f) => events[t] = f, removeEventListener: t => delete events[t] },
      desk: { querySelector: () => ({ querySelector: () => icons.length ? {} : null, appendChild: li => icons.push(li) }) },
      el: (tag, attrs, text) => ({ tag, attrs, text, kids: [], appendChild(k) { this.kids.push(k); } }),
      ico: () => '/pepboy/present/station.svg', ACT: {}, bindDeskIcon() {}, mdAddBase() {}, mdLay() {}, pepstationApp() {}, pepboyRefresh: null,
      sbSession: () => session,
      rpc: (name, args) => { calls.push([name, args]); return { then: ok => ok({ any: serverAny }) }; },
    };
    const clock = { ...release, giftOn: () => release.giftOn(now), iconForAll: () => release.iconForAll(now) };
    vm.runInNewContext(code + '\npbRel = release; showStation();', Object.assign(ctx, { release: clock }));
    return { icons, timers, calls, events, ctx };
  };
  const before = Date.parse('2026-12-21T12:00:00Z'), eve = Date.parse('2026-12-23T23:00:00Z');
  const discord = { userId: 'u1', discord: true };
  // before Christmas Eve, nothing opened, not in test mode: no icon, an alarm for midnight; the server is asked only once the present is public
  const giftPublic = release.GIFT_PUBLIC_AT !== null && before >= Date.parse(release.GIFT_PUBLIC_AT);
  let r = run({ now: before, session: discord });
  assert.equal(r.icons.length, 0); assert.equal(r.calls.length, giftPublic ? 1 : 0); assert.equal(r.timers[0], eve - before);
  // test mode, opened on another device: the server says so and the icon appears
  r = run({ now: before, session: discord, test: 'test', serverAny: true });
  assert.equal(r.icons.length, 1); assert.equal(JSON.stringify(r.calls), '[["gry_pepboy_gift_state",{}]]'); assert.equal(store.get('pondos-pepboy-gift'), 'u1');
  // opened in this browser by this account: icon without asking the server; another account: no icon
  r = run({ now: before, session: discord, test: 'test', opened: ['u1'] });
  assert.equal(r.icons.length, 1); assert.equal(r.calls.length, 0);
  r = run({ now: before, session: { userId: 'u2', discord: true }, test: 'test', opened: ['u1'] });
  assert.equal(r.icons.length, 0);
  // guests: nothing before midnight (Warsaw) on 24 Dec, the icon from then on; ?pepboy=all shows it at once
  assert.equal(run({ now: eve - 1 }).icons.length, 0);
  r = run({ now: eve });
  assert.equal(r.icons.length, 1); assert.equal(r.icons[0].kids[0].attrs.href, '/pepboy/');
  assert.equal(r.ctx.ACT['/pepboy/'], r.ctx.pepstationApp);
  assert.equal(run({ now: before, test: 'all' }).icons.length, 1);
  // a second call (wake from sleep, tab shown again) adds nothing
  r = run({ now: eve }); r.ctx.showStation(); assert.equal(r.icons.length, 1);
});

test('PondOS wiring: test link, room messages and one meme.js version', () => {
  const src = read('docs/meme/meme.js');
  assert.match(src, /\[\?&\]pepboy=\(test\|all\|off\)/);
  assert.ok(src.indexOf('var pepboyRefresh = function') < src.indexOf('pepboyRefresh = showStation'), 'declared before the desktop sets it');
  assert.match(src, /e\.data\.type === 'pondos:pepboy-opened'\) pepboyRefresh\(\)/);
  assert.match(src, /e\.data\.type === 'pondos:pepegochi-station'\) pepstationApp\(\)/);
  const room = read('docs/games/js/pepegochi-live.mjs');
  assert.doesNotMatch(room, /^import .*pepboy/m, 'the present is never a static import: missing files must not break the room');
  assert.match(room, /import\('\.\.\/\.\.\/pepboy\/present\/release\.mjs'\)/);
});

test('SQL: the present stores one fact per frog life and awards nothing', () => {
  const sql = read('games/supabase/update_pepboy_gift.sql');
  assert.match(sql, /primary key \(user_id, life_id\)/);
  assert.match(sql, /alter table games\.pepboy_gifts enable row level security/);
  assert.match(sql, /revoke all on games\.pepboy_gifts from public, anon, authenticated/);
  for (const fn of ['gry_pepboy_gift_open(uuid)', 'gry_pepboy_gift_state(uuid)']) {
    assert.ok(sql.includes(`revoke all on function public.${fn} from public, anon, authenticated;`));
    assert.ok(sql.includes(`grant execute on function public.${fn} to authenticated;`));
  }
  assert.match(sql, /l\.user_id = u and l\.status = 'active'/);
  assert.doesNotMatch(sql.replace(/--.*$/gm, ''), /\b(passport|stamps?|inventory|haze|pep_amount)\b/i);
});
