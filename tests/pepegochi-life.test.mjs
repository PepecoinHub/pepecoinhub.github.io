import { ENTRIES as DIARY_ENTRIES } from '../docs/meme/pepegochi-diary.mjs';
// A12 "life of its own": diary, rare events, trips (owner spec 2026-11-21).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ENTRIES, ENTRY, writeEntries, entryCount, frogDay, createDiary, situation, seasonOf, fill, hash32, rng, diaryKey, DAY } from '../docs/meme/pepegochi-diary.mjs';
import { RARE, rareOfDay, dailyOdds, localDay, isNight } from '../docs/meme/pepegochi-rare.mjs';
import { PLACES, SOUVENIRS, LENGTHS, rollTrip, placeWeights, souvenirFor, postcardText, tripForDiary, tripState, formatLeft } from '../docs/meme/pepegochi-trips.mjs';

const HOUR = 3600000;
const T0 = Date.UTC(2026, 10, 21, 12);
const storage = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
const base = (extra = {}) => ({ seed: 7, adoptedAt: T0 - 23 * DAY, now: T0, lastSeen: T0 - 5 * HOUR, recent: [],
  market: {}, chain: {}, needs: { hunger: 90, hygiene: 90, mood: 90, energy: 90 }, date: { month: 11, day: 21, weekday: 6 }, ...extra });

test('owner rule: no page under 2 h away, then 1 / 2 / 3', () => {
  assert.deepEqual([0, HOUR, 2 * HOUR - 1, 2 * HOUR, 11 * HOUR, 12 * HOUR, 47 * HOUR, 48 * HOUR, 30 * DAY].map(entryCount), [0, 0, 0, 1, 1, 2, 2, 3, 3]);
  assert.equal(writeEntries(base({ lastSeen: T0 - HOUR })).length, 0);
  assert.equal(writeEntries(base()).length, 1);
  assert.equal(writeEntries(base({ lastSeen: T0 - 20 * HOUR })).length, 2);
  assert.equal(writeEntries(base({ lastSeen: T0 - 5 * DAY })).length, 3);
});

test('a long absence always brings one "missed you" page, and {days} is filled', () => {
  for (let seed = 1; seed < 60; seed++) {
    const pages = writeEntries(base({ seed, lastSeen: T0 - 5 * DAY }));
    assert.equal(pages.filter(p => ENTRY[p.id].cat === 'miss').length >= 1, true);
    for (const p of pages) assert.doesNotMatch(p.text, /\{[a-z]+\}/, p.text);
  }
  const p = writeEntries(base({ seed: 3, lastSeen: T0 - 5 * DAY, recent: ENTRIES.filter(([id, c]) => c === 'miss' && id !== 'miss_2').map(([id]) => ({ id, at: T0 - DAY })) }));
  assert.equal(p[0].id, 'miss_2'); assert.match(p[0].text, /^5 days alone/);
});

test('same input, same page (refresh cannot re-roll); a different seed may differ', () => {
  assert.deepEqual(writeEntries(base({ seed: 42 })), writeEntries(base({ seed: 42 })));
  const ids = new Set(Array.from({ length: 30 }, (_, s) => writeEntries(base({ seed: s }))[0].id));
  assert.ok(ids.size > 5);
});

test('real PEP data picks market pages; numbers formatted like the frog writes them', () => {
  const up = writeEntries(base({ seed: 1, lastSeen: T0 - 20 * HOUR, market: { change24h: 14.26 } }));
  assert.ok(situation(base({ market: { change24h: 14.26 } })).pool.some(([c]) => c === 'marketUp'));
  assert.ok(situation(base({ market: { change24h: -12 } })).pool.some(([c]) => c === 'marketDown'));
  assert.ok(situation(base({ market: { ath: true } })).pool.some(([c]) => c === 'ath'));
  assert.ok(!situation(base({ market: { change24h: 4 } })).pool.some(([c]) => /^market/.test(c)));
  assert.equal(fill('{change} today', { change: '+14%' }), '+14% today');
  let seen = false;
  for (let s = 0; s < 200 && !seen; s++) {
    const pages = writeEntries(base({ seed: s, market: { change24h: 14.26 } }));
    const hit = pages.find(p => p.id === 'up_1');
    if (hit) { seen = true; assert.equal(hit.text, 'price went up +14%. i did a little dance. the duck pretended not to see.'); }
  }
  assert.ok(seen && up.length === 2);
});

test('a page is not repeated within 30 days', () => {
  const recent = ENTRIES.filter(([, c]) => c === 'daily' || c === 'duck').map(([id]) => ({ id, at: T0 - 5 * DAY }));
  const pages = writeEntries(base({ seed: 9, recent }));
  assert.equal(pages.length, 0, 'everything allowed was recent');
  const old = recent.map(r => ({ ...r, at: T0 - 31 * DAY }));
  assert.equal(writeEntries(base({ seed: 9, recent: old })).length, 1);
});

test('rare events and trip returns come first and are always told, even after a short absence', () => {
  const r = writeEntries(base({ lastSeen: T0 - 30 * 60000, rare: 'ufo' }));
  assert.deepEqual(r.map(p => p.id), ['rare_ufo']);
  const t = writeEntries(base({ lastSeen: T0 - 20 * HOUR, rare: 'duck_moved', trip: { place: 'the Moon', item: 'a jar of moon dust' } }));
  assert.equal(t[0].id, 'rare_duck'); assert.equal(ENTRY[t[1].id].cat, 'trip');
  assert.doesNotMatch(t[1].text, /\{/);
  for (const e of RARE) assert.ok(ENTRIES.some(([, c]) => c === 'rare:' + e.id) || e.id === 'birthday', e.id);
});

test('seasons and the first page of a new frog', () => {
  assert.equal(seasonOf({ month: 1, day: 30 }), 'pepBirthday');
  assert.equal(seasonOf({ month: 12, day: 25 }), 'christmas');
  assert.equal(seasonOf({ month: 10, day: 31 }), 'halloween');
  assert.equal(seasonOf({ month: 5, day: 5 }), null);
  assert.equal(writeEntries(base({ date: { month: 1, day: 30 } }))[0].id, 'season_pep');
  const first = writeEntries(base({ first: true, lastSeen: null }));
  assert.deepEqual(first.map(p => p.id), ['first_1']);
});

test('neglect pages are gentle and only appear when a need is low', () => {
  const s = situation(base({ needs: { hunger: 20, hygiene: 90, mood: 90, energy: 90 } }));
  assert.ok(s.pool.some(([c]) => c === 'needHunger')); assert.ok(!s.pool.some(([c]) => c === 'needHygiene'));
  for (const [, c, text] of ENTRIES) if (c.startsWith('need')) assert.doesNotMatch(text, /bad|hate|leave you|your fault/i);
});

test('frog day counts from 1; every entry id unique, short and lower-case like the frog writes', () => {
  assert.equal(frogDay(T0, T0), 1); assert.equal(frogDay(T0 - 23 * DAY, T0), 24);
  assert.equal(new Set(ENTRIES.map(e => e[0])).size, ENTRIES.length);
  for (const [id, , text] of ENTRIES) {
    assert.ok(text.length <= 120, id);
    assert.equal(text.replace(/ATH|PEP|TV|PEPaint|LAN|CD-ROM|MB|UFO|HE DOESN'T BLINK|THE LEMON TREE GREW A GOLDEN LEMON|ALL|\{[a-z]+\}/g, '').toLowerCase(),
      text.replace(/ATH|PEP|TV|PEPaint|LAN|CD-ROM|MB|UFO|HE DOESN'T BLINK|THE LEMON TREE GREW A GOLDEN LEMON|ALL|\{[a-z]+\}/g, ''), id);
  }
});

test('browser diary: first visit writes the first page, a quick return writes nothing, a long one writes more, kept per frog', () => {
  let t = T0; const s = storage();
  const d = createDiary({ storage: s, now: () => t });
  assert.deepEqual(d.visit('u1', 'life-1', { adoptedAt: T0 }).map(p => p.id), ['first_1']);
  t += HOUR; assert.equal(d.visit('u1', 'life-1', { adoptedAt: T0 }).length, 0);
  t += 3 * DAY; const back = d.visit('u1', 'life-1', { adoptedAt: T0 });
  assert.equal(back.length, 3); assert.equal(back[0].day, 4);
  assert.equal(d.unread(), 4); d.markRead(); assert.equal(d.unread(), 0);
  const again = createDiary({ storage: s, now: () => t });
  again.visit('u1', 'life-1', { adoptedAt: T0 });
  assert.equal(again.pages().length, 4, 'loaded from storage, no new page in the same minute');
  const other = createDiary({ storage: s, now: () => t });
  assert.deepEqual(other.visit('u1', 'life-2', {}).map(p => p.id), ['first_1'], 'a new frog starts a new diary');
  assert.equal(diaryKey(null, 'x'), null); assert.deepEqual(createDiary({ storage: s }).visit(null, 'x'), []);
  // touch keeps a long session from counting as time away
  t += 5 * HOUR; again.touch(); t += HOUR; assert.equal(again.visit('u1', 'life-1', {}).length, 0);
  // junk in storage is ignored
  s.setItem(diaryKey('u2', 'l'), JSON.stringify({ seen: 'x', pages: [{ id: 'nope' }, 5] }));
  const junk = createDiary({ storage: s, now: () => t }); junk.visit('u2', 'l', {});
  assert.ok(junk.pages().every(p => ENTRY[p.id]));
});

test('rare events: deterministic per owner and day, about 4% of nights, birthday and fly rain by calendar/market', () => {
  const ctx = { owner: 'u1', lifeId: 'l1', dayKey: '2026-11-21', month: 11, day: 21, hour: 22 };
  assert.equal(rareOfDay(ctx), rareOfDay(ctx));
  assert.equal(rareOfDay({ ...ctx, month: 1, day: 30 }), 'birthday');
  assert.equal(rareOfDay({ ...ctx, ath: true }), 'fly_rain');
  assert.equal(rareOfDay({ ...ctx, owner: null }), null);
  const odds = dailyOdds(true);
  assert.ok(odds > .03 && odds < .05, String(odds));
  let hits = 0; const N = 20000;
  for (let i = 0; i < N; i++) if (rareOfDay({ ...ctx, owner: 'u' + i })) hits++;
  assert.ok(Math.abs(hits / N - odds) < .006, hits / N + ' vs ' + odds);
  assert.equal(isNight(23), true); assert.equal(isNight(12), false);
  const day = localDay(T0); assert.match(day.dayKey, /^\d{4}-\d{2}-\d{2}$/);
});

test('trips: catalog sane, pack doubles its places, short trips never give legendary, unknown gives nothing', () => {
  for (const p of PLACES) assert.equal(p.w.length, 3);
  const w = Object.fromEntries(placeWeights('short', 'snack'));
  assert.equal(w.big_pond, 60); assert.equal(w.scrypt_mine, 25); assert.equal(w.moon, undefined);
  assert.equal(rollTrip('weird', null), null); assert.equal(rollTrip('short', 'sword'), null);
  const r = rng(hash32('trips'));
  const counts = {};
  for (let i = 0; i < 30000; i++) {
    const t = rollTrip('short', null, r);
    assert.ok(t.souvenir === null || SOUVENIRS.find(s => s.id === t.souvenir).rarity !== 'legendary');
    counts[t.place] = (counts[t.place] || 0) + 1;
  }
  assert.equal(counts.moon, undefined); assert.equal(counts.krakow_dragon, undefined);
  for (let i = 0; i < 5000; i++) { const t = rollTrip('grand', null, r); if (t.place === 'unknown') assert.equal(t.souvenir, null); }
  // place-bound souvenirs only from their place; legendary downgrades where none exists
  assert.equal(souvenirFor('big_pond', 'legendary', () => 0), 'souv_photo');
  assert.equal(souvenirFor('moon', 'legendary', () => 0), 'souv_moon_dust');
  // owner, 2026-12-19: a 24 h expedition every 3 days; Kraków and the Moon always give their legendary on a long trip
  // or an expedition (the same rule as games.pepegochi_trip_roll in update_passport_december_wave.sql)
  assert.equal(LENGTHS.grand.hours, 24); assert.equal(LENGTHS.grand.everyDays, 3);
  let legend = 0;
  for (let i = 0; i < 20000; i++) {
    const t = rollTrip('grand', null, r);
    if (t.place === 'krakow_dragon') assert.equal(t.souvenir, 'souv_dragon_scale');
    if (t.place === 'moon') assert.equal(t.souvenir, 'souv_moon_dust');
    if (t.souvenir && SOUVENIRS.find(s => s.id === t.souvenir).rarity === 'legendary') { legend++; assert.ok(['krakow_dragon', 'moon'].includes(t.place)); }
  }
  assert.ok(legend > 0 && Math.abs(legend / 20000 - 3 / 88) < .008, 'expedition legendary ' + legend / 20000);
  // owner, 2026-12-22: a legendary at most 5% of any trip, whatever is in the backpack
  for (const length of ['long', 'grand']) for (const pack of [null, 'snack', 'map', 'lantern']) {
    const all = placeWeights(length, pack), sum = l => l.reduce((n, [, x]) => n + x, 0);
    const odds = sum(all.filter(([id]) => id === 'krakow_dragon' || id === 'moon')) / sum(all);
    assert.ok(odds > 0 && odds <= .05, length + ' ' + pack + ' ' + odds);
  }
});

test('postcards and the trip state the browser shows', () => {
  assert.deepEqual(postcardText('moon', 'souv_moon_dust'), { title: 'Greetings from the Moon',
    lines: ['made it to the moon. it was quiet. pep was already here.', 'p.s. i brought a jar of moon dust.'] });
  assert.equal(postcardText('unknown', null).title, '???');
  assert.equal(postcardText('nowhere', null), null);
  assert.deepEqual(tripForDiary('scrypt_mine', null), { place: 'the Scrypt Mine', item: null });
  for (let seed = 0; seed < 80; seed++) for (const p of writeEntries(base({ seed, lastSeen: T0 - 20 * HOUR, trip: { place: 'the Moon', item: null } })))
    assert.doesNotMatch(p.text, /\{|null|undefined/, p.text);
  for (let seed = 0; seed < 80; seed++) for (const p of writeEntries(base({ seed, lastSeen: T0 - 30 * HOUR })))
    assert.doesNotMatch(p.text, /^1 days/, p.text);
  const away = { length: 'short', started_at: new Date(T0).toISOString(), return_at: new Date(T0 + 4 * HOUR).toISOString() };
  assert.deepEqual(tripState(away, T0 + HOUR), { status: 'away', leftMs: 3 * HOUR, length: 'short' });
  assert.deepEqual(tripState({ ...away, place: 'moon', souvenir: null }, T0 + 5 * HOUR), { status: 'back', place: 'moon', souvenir: null });
  assert.deepEqual(tripState({ ...away, claimed_at: 'x' }, T0), { status: 'home' });
  assert.deepEqual(tripState(null), { status: 'home' });
  assert.equal(formatLeft(3 * HOUR + 58 * 60000 + 1), '3 h 59 min'); assert.equal(formatLeft(3 * HOUR + 59 * 60000 + 1), '4 h 0 min'); assert.equal(formatLeft(30 * 1000), '1 min');
});

test('the trips SQL catalog matches the browser catalog', () => {
  const sql = readFileSync(new URL('../games/supabase/update_pepegochi_life.sql', import.meta.url), 'utf8');
  for (const p of PLACES) {
    const pack = p.pack ? `'${p.pack}'` : 'null';
    assert.ok(sql.includes(`('${p.id}', ${p.w[0]}, ${p.w[1]}, ${p.w[2]}, ${pack}, ${p.secret ? 'true' : 'false'})`), p.id);
  }
  for (const s of SOUVENIRS) {
    const from = s.from ? 'array[' + s.from.map(x => `'${x}'`).join(', ') + ']' : 'null';
    assert.ok(sql.includes(`('${s.id}', '${s.rarity}', ${from})`), s.id);
  }
  assert.match(sql, /when 'short' then 0\.4 when 'long' then 0\.7 else 0\.85/);
});

// ---------- A12 wiring: habits, room events, read-only diary ----------
import { pickHabit, habitSequence, HABITS, HABIT_LINES, HABIT_CHANCE, GRASS_AFTER_MS } from '../docs/meme/pepegochi-habits.mjs';
import { roomScene, RARE_ROOM } from '../docs/games/js/pepegochi-room.mjs';
import { diaryFor } from '../docs/meme/pepegochi-diary.mjs';
import { existsSync } from 'node:fs';

test('habits: rare, context-aware, every frame exists, every line short', () => {
  const r = rng(hash32('habits')); let n = 0;
  for (let i = 0; i < 20000; i++) if (pickHabit({ random: r })) n++;
  assert.ok(Math.abs(n / 20000 - HABIT_CHANCE) < .01, String(n / 20000));
  const counts = name => { const r2 = rng(5); let c = 0; for (let i = 0; i < 20000; i++) if (pickHabit({ random: r2, ...name }) === name.want) c++; return c; };
  assert.equal(counts({ want: 'dance', change24h: 1 }), 0); assert.ok(counts({ want: 'dance', change24h: 8 }) > 0);
  assert.equal(counts({ want: 'shades', change24h: 1 }), 0); assert.ok(counts({ want: 'shades', change24h: -8 }) > 0);
  assert.equal(counts({ want: 'yawn_clock', hour: 14 }), 0); assert.ok(counts({ want: 'yawn_clock', hour: 23 }) > 0);
  assert.equal(pickHabit({ sessionMs: GRASS_AFTER_MS, random: () => .99 }), 'sign');
  assert.notEqual(pickHabit({ sessionMs: GRASS_AFTER_MS, grassShown: true, random: () => .99 }), 'sign');
  for (const name of Object.keys(HABITS)) for (const [f] of habitSequence(name))
    assert.ok(existsSync(new URL('../docs/games/img/pepegochi/' + f, import.meta.url)), f);
  assert.equal(habitSequence('dance').length, 8); assert.equal(habitSequence('sign').at(-1)[1], 2200);
  for (const [k, l] of Object.entries(HABIT_LINES)) for (const t of l) assert.ok(t.length < 110, k);
  for (const h of Object.values(HABITS)) if (h.say) assert.ok(HABIT_LINES[h.say], h.say);
});

test('room: the day\'s rare event changes only that day\'s picture, never a departed room', () => {
  const duck = roomScene({ rare: 'duck_moved' }).items.filter(i => /duck/.test(i.itemId));
  assert.deepEqual(duck.map(i => i.itemId), ['duck_outline', 'rubber_duck']);
  assert.ok(duck[1].left < duck[0].left);
  assert.match(roomScene({ rare: 'tinfoil' }).frog.src, /pepegochi_adult_tinfoil\.png$/);
  assert.match(roomScene({ rare: 'tinfoil', needs: [{ need: 'hunger', value: 10 }] }).frog.src, /adult_hungry/, 'a hungry frog shows hunger, not the hat');
  assert.ok(roomScene({ rare: 'birthday' }).items.some(i => i.itemId === 'rare_birthday'));
  assert.equal(roomScene({ rare: 'ufo' }).rare.id, 'ufo');
  assert.equal(roomScene({ rare: 'ufo', mode: 'departed' }).rare, null);
  assert.equal(roomScene({ rare: 'nonsense' }).rare, null);
  for (const e of Object.values(RARE_ROOM)) for (const f of [e.src && (e.frames ? e.src + '1.png' : e.src), e.prop, e.frog && 'pepegochi_' + e.frog + '.png'].filter(Boolean))
    assert.ok(existsSync(new URL('../docs/games/img/pepegochi/hd/' + f, import.meta.url)), f);
  assert.equal(roomScene({ diary: -1 }).diary, null); assert.deepEqual(roomScene({ diary: 2 }).diary, { unread: 2 });
});

test('room diary is read only: the latest visit\'s pages count as new for 12 hours', () => {
  const s = storage(); globalThis.localStorage = s;
  try {
    let t = T0; const d = createDiary({ storage: s, now: () => t });
    d.visit('u', 'l', { adoptedAt: T0 }); t += 3 * DAY; d.visit('u', 'l', { adoptedAt: T0 });
    const r = diaryFor('u', 'l', t + HOUR);
    assert.equal(r.pages.length, 4); assert.equal(r.fresh, 3);
    assert.equal(diaryFor('u', 'l', t + 13 * HOUR).fresh, 0);
    assert.deepEqual(diaryFor('u', 'other', t), { pages: [], fresh: 0, read: 0, unread: 0 });
    const before = JSON.stringify([...s.m]); diaryFor('u', 'l', t); assert.equal(JSON.stringify([...s.m]), before, 'reading writes nothing');
  } finally { delete globalThis.localStorage; }
});

test('one page per subject in a visit', () => {
  for (let seed = 0; seed < 300; seed++) {
    const cats = writeEntries(base({ seed, lastSeen: T0 - 5 * DAY })).map(p => ENTRY[p.id].cat);
    assert.equal(new Set(cats).size, cats.length, cats.join());
  }
});

// ---------- A12 on the server (update_pepegochi_life.sql): the browser side ----------
import { mergeBooks, sameBook, createDiary as makeDiary } from '../docs/meme/pepegochi-diary.mjs';
import { describeTaskbarFrog } from '../docs/meme/pepegochi-taskbar.mjs';
import { wrap, postcardLines, POSTCARD } from '../docs/games/js/pepegochi-cards.mjs';
import { AWAY_LINES } from '../docs/games/js/pepegochi-room-interactions.mjs';

test('diary copies merge: every page once, newest 365, larger seen and read', () => {
  const pg = (id, at) => ({ id, day: 2, at, text: 'x' });
  const a = { seen: 10, read: 1, pages: [pg('miss_1', 1), pg('duck_1', 3)] }, b = { seen: 5, read: 3, pages: [pg('miss_1', 1), pg('daily_1', 2), { id: 'nope', day: 1, at: 1, text: 'x' }] };
  const m = mergeBooks(a, b);
  assert.deepEqual(m.pages.map(p => p.id), ['miss_1', 'daily_1', 'duck_1']); assert.equal(m.seen, 10); assert.equal(m.read, 3);
  assert.equal(sameBook(m, mergeBooks(b, a)), true);
  const many = { pages: Array.from({ length: 400 }, (_, i) => pg('miss_1', i)) };
  assert.equal(mergeBooks(many, null).pages.length, 365); assert.equal(mergeBooks(many, null).pages[0].at, 35);
  // a server copy joins the browser copy before the frog writes
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const d = makeDiary({ storage, now: () => 100 });
  d.adopt('o', 'l', a);
  assert.equal(d.open('o', 'l').length, 2);
  assert.equal(d.snapshot().seen, 10);
});

test('a new diary keeps its first page and the trip page of the same visit', () => {
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const d = makeDiary({ storage, now: () => T0 });
  const fresh = d.visit('o', 'l', { adoptedAt: T0 - DAY, trip: { place: 'the Moon', item: null } });
  assert.deepEqual(fresh.map(p => p.id.split('_')[0]), ['first', 'trip']);
});

test('taskbar: a postcard while the frog is away or back, the frog otherwise', () => {
  const state = { pet: { name: 'Fren', stage: 'adult', status: 'healthy', life_id: 'l', needs: { hunger: 90, hygiene: 90, mood: 90, energy: 90 } } };
  const now = Date.parse('2026-12-01T12:00:00Z');
  const trip = { length: 'short', started_at: new Date(now - HOUR).toISOString(), return_at: new Date(now + 3 * HOUR).toISOString() };
  const away = describeTaskbarFrog(state, { server_now: new Date(now).toISOString(), trip });
  assert.match(away.sprite, /tb_postcard/); assert.equal(away.hasPet, false); assert.equal(away.warning, false);
  assert.match(away.title, /on a trip, back in 3 h 0 min/);
  const back = describeTaskbarFrog(state, { server_now: new Date(now + 4 * HOUR).toISOString(), trip });
  assert.match(back.sprite, /tb_postcard/); assert.equal(back.warning, true);
  assert.equal(describeTaskbarFrog(state, { server_now: new Date(now).toISOString(), trip: null }).hasPet, true);
  assert.equal(describeTaskbarFrog(state).hasPet, true, 'no A12 SQL: the frog as before');
  assert.ok(existsSync(new URL('../docs/games/img/pepegochi/taskbar/tb_postcard.png', import.meta.url)));
});

test('room: away leaves a note instead of the frog; the golden lemon replaces the plant for good', () => {
  const away = roomScene({ mode: 'pet', away: true, rare: 'ufo' });
  assert.equal(away.frog, null); assert.equal(away.rare, null); assert.ok(away.items.some(i => i.itemId === 'trip_note'));
  assert.match(away.label, /away on a trip/);
  const gold = roomScene({ mode: 'pet', golden: true });
  assert.match(gold.items.find(i => i.itemId === 'potted_plant').src, /potted_plant_golden\.png/);
  assert.doesNotMatch(roomScene({ mode: 'pet' }).items.find(i => i.itemId === 'potted_plant').src, /golden/);
  for (const f of ['room_trip_note.png', 'potted_plant_golden.png', 'crt_tv_static_01.png', 'crt_tv_static_03.png'])
    assert.ok(existsSync(new URL('../docs/games/img/pepegochi/hd/' + f, import.meta.url)), f);
  assert.deepEqual(Object.keys(AWAY_LINES).sort(), ['bed', 'rubber_duck']);
});

test('postcards: the frog\'s text fits the four lines; every card and souvenir picture exists', () => {
  const measure = t => t.length * 14.4;   // 24 px Courier New
  for (const p of PLACES) for (const s of [null, ...SOUVENIRS.filter(x => !x.from || x.from.includes(p.id)).map(x => x.id)]) {
    const c = postcardLines(p.id, s, measure, 'Fren');
    assert.ok(c.lines.length <= POSTCARD.lineY.length, p.id);
    for (const l of c.lines) assert.ok(measure(l) <= POSTCARD.textW, l);
    assert.ok(existsSync(new URL('../docs/games/img/pepegochi/a12/postcard_' + p.id + '.png', import.meta.url)), p.id);
  }
  for (const s of SOUVENIRS) assert.ok(existsSync(new URL('../docs/games/img/pepegochi/a12/' + (s.id === 'souv_mini_miner' ? 'souv_mini_miner_01' : s.id) + '.png', import.meta.url)), s.id);
  assert.deepEqual(wrap('aaaa bbbb cccc', 9 * 14.4, measure), ['aaaa bbbb', 'cccc']);
  assert.deepEqual(wrap('x'.repeat(20), 10 * 14.4, measure), ['x'.repeat(10), 'x'.repeat(10)]);
  assert.match(postcardText('unknown').lines.join(' '), /0098/, 'the ??? postcard and the TV say the same numbers');
});

import { postcardFit, POSTCARD_SIZES } from '../docs/games/js/pepegochi-cards.mjs';
test('postcards: the text gets the biggest letters that fit the four lines, and keeps the p.s. whenever any size fits', () => {
  const measureAt = size => t => t.length * size * 0.6125;   // Space Mono advance
  for (const p of PLACES) for (const s of [null, ...SOUVENIRS.filter(x => !x.from || x.from.includes(p.id)).map(x => x.id)]) {
    const c = postcardFit(p.id, s, measureAt, 'Fren'), m = measureAt(c.size);
    assert.ok(POSTCARD_SIZES.includes(c.size), p.id);
    assert.ok(c.lines.length <= POSTCARD.lineY.length, p.id);
    for (const l of c.lines) assert.ok(m(l) <= POSTCARD.textW, l);
    const bigger = POSTCARD_SIZES.filter(z => z > c.size);
    const full = postcardText(p.id, s).lines.join(' ');
    if (c.lines.join(' ').includes('p.s.')) for (const z of bigger) assert.ok(wrap(full, POSTCARD.textW, measureAt(z)).length > POSTCARD.lineY.length, p.id + ' ' + z);
  }
});

test('the red count on DIARY clears once the diary is opened, and comes back only for newer pages', () => {
  const mem = new Map();
  const ls = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
  const old = globalThis.localStorage; globalThis.localStorage = ls;
  try {
    const d = makeDiary({ storage: ls, now: () => T0 });
    d.visit('o', 'l', { adoptedAt: T0 - DAY });
    assert.equal(diaryFor('o', 'l', T0).unread, 1, 'a new page');
    d.open('o', 'l'); d.markRead();
    assert.equal(diaryFor('o', 'l', T0).unread, 0, 'opened: no count');
    const d2 = makeDiary({ storage: ls, now: () => T0 + 3 * DAY });
    d2.visit('o', 'l', { adoptedAt: T0 - DAY });
    assert.ok(diaryFor('o', 'l', T0 + 3 * DAY).unread >= 1, 'pages written later count again');
  } finally { globalThis.localStorage = old; }
});

import { DIARY, DIARY_CARD, DIARY_SITE, PHOTO, CARD_W, CARD_H } from '../docs/games/js/pepegochi-cards.mjs';
import { SCENES, ART, BACK, SCENE_W, SCENE_H, sceneOf, frogSrc } from '../docs/games/js/pepegochi-scenes.mjs';
test('diary picture: every entry has its own photo made of files that exist, under the writing, with the /pondOS address', () => {
  const games = f => new URL('../docs/games/' + f.split('?')[0], import.meta.url);
  assert.ok(DIARY.x > 143 && DIARY.x + DIARY.w < 834, 'writing stays between the two red margin lines');
  assert.ok(existsSync(games(DIARY_CARD))); assert.equal(DIARY_SITE, 'pepecoinhub.com/pondOS'); assert.ok(existsSync(new URL('../docs/pondOS/index.html', import.meta.url)), 'the printed address opens');
  assert.ok(PHOTO.x - PHOTO.w / 2 > 143 && PHOTO.x + PHOTO.w / 2 < CARD_W && PHOTO.y + PHOTO.h / 2 < CARD_H - 40, 'the photo is on the page');
  assert.deepEqual(Object.keys(SCENES).sort(), DIARY_ENTRIES.map(e => e[0]).sort(), 'one scene per entry');
  for (const f of [...Object.values(ART), ...Object.values(BACK).map(b => b[0])]) assert.ok(existsSync(games(f)), f);
  for (const [id, , text] of DIARY_ENTRIES) {
    const s = sceneOf({ id, text }); assert.ok(BACK[s.back], id);
    for (const [k, x, y, h] of s.items) {
      assert.ok(x > 0 && x < SCENE_W && y > 0 && y <= SCENE_H + 20 && h > 0, id + ' ' + k);
      if (k.startsWith('frog:')) for (const day of [1, 5, 42]) assert.ok(existsSync(games(frogSrc(k.slice(5), day))), id + ' ' + k + ' day ' + day);
      else assert.ok(ART[k] || /^(say:.+|cursor|paper|glasses)$/.test(k), id + ' ' + k);
    }
  }
  assert.equal(sceneOf({ id: 'trip_2', text: 'went to the Moon. my legs are tired.' }).back, 'moon'); assert.equal(sceneOf({ id: 'trip_1', text: 'back from somewhere.' }).back, 'unknown');
  // the longest pages still fit the four lines above the photo (Space Mono advance)
  const vars = { days: 123, change: '+123%', block: '12,351,100', fren: 'x', place: 'the Swamp of Forgotten Coins', item: 'a tiny mining rig' };
  for (const [id, , text] of DIARY_ENTRIES) { const t = text.replace(/\{(\w+)\}/g, (m, k) => vars[k]); assert.ok(DIARY.sizes.some(n => wrap(t, DIARY.w, w => w.length * n * 0.6125).length <= DIARY.maxLines), id); }
});
