import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRAILS } from '../docs/meme/pepegochi-rumors.mjs';
import { EXPLORE, cluesUnlocked, nextClueDay, wellKept, createNotebook, clueOrder, readNotes, notesKey, TRUST_NOTE, NEW_PUZZLES, NEW_CLUES, IDLE_HUNT_DAYS } from '../docs/meme/pepegochi-notes.mjs';
import { describeTaskbarFrog } from '../docs/meme/pepegochi-taskbar.mjs';
import { roomScene, renderRoom } from '../docs/games/js/pepegochi-room.mjs';
// an ordinary day, also on 1 January, when the frog is tired after the party (tests/lib/day.cjs)
globalThis.sessionStorage = { getItem: k => k === 'pondos-party' ? 'none' : null, setItem() {} };

const DAY = 86400000;
const storage = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };
const pet = (extra = {}) => ({ life_id: 'life-1', status: 'healthy', stage: 'adult', name: 'Fren', care_days: 60, good_days: 50,
  needs: { hunger: 90, hygiene: 90, mood: 90, energy: 90 }, ...extra });
const view = extra => ({ ...describeTaskbarFrog({ pet: pet(extra) }) });
const ALL = TRAILS.map(t => t[0]);
// Passport progress as rumorProgress returns it
const prog = (ids = [], lastFoundAt = null) => ({ allFoundIds: ids, foundIds: ids.filter(id => ALL.includes(id)), lastFoundAt });
// the new puzzles' clue texts are written when the puzzles ship; tests fill them in for a moment
// the Pond Map clues exist in the code, but only count once the server switched the map on (globalThis.__pondMapOn)
const saved = { ...NEW_CLUES };
const withNewClues = fn => { NEW_PUZZLES.forEach((id, i) => { NEW_CLUES[id] = 'New puzzle clue ' + (i + 1) + ', gently.'; });
  globalThis.__pondMapOn = true;
  try { return fn(); } finally { globalThis.__pondMapOn = false; Object.assign(NEW_CLUES, saved); } };

test('owner schedule: the first clue on good care day 50, then one every 10 good care days', () => {
  assert.deepEqual([0, 49, 50, 59, 60, 69, 70, 100, 160].map(cluesUnlocked), [0, 0, 1, 1, 2, 2, 3, 6, 12]);
  assert.deepEqual([0, 1, 2, 5].map(nextClueDay), [50, 60, 70, 100]);
  // the 100 good-day Super Parent stamp counts the same thing
  const catalog = JSON.parse(readFileSync(new URL('../docs/meme/passport-catalog.json', import.meta.url), 'utf8'));
  assert.match(JSON.stringify(catalog), /100 good-care days/);
});

test('only a healthy, well kept froglet or adult talks about secrets', () => {
  assert.equal(wellKept(view()), true);
  assert.equal(wellKept(view({ stage: 'froglet' })), true);
  for (const bad of [{ stage: 'egg' }, { stage: 'tadpole' }, { status: 'neglected' }, { status: 'recovering' }, { status: 'packing' },
    { needs: { hunger: 60, hygiene: 90, mood: 90, energy: 90 } }]) assert.equal(wellKept(view(bad)), false, JSON.stringify(bad));
  assert.equal(view().goodDays, 50);
});

test('day 50 brings the trust note and one clue about a NEW puzzle not solved yet; both lie on the table', () => withNewClues(() => {
  const s = storage(); let time = 100 * DAY;
  const nb = createNotebook({ storage: s, now: () => time, random: () => 0 });
  nb.observe('user-a', pet());
  assert.equal(nb.due(view()), true);
  const talk = nb.deliver(view(), prog([...ALL, 'pond_map_1']), 'life-1');
  assert.equal(talk.kind, 'clue'); assert.equal(talk.secret, 'pond_map_2', 'never a solved puzzle, never one of the 12');
  assert.match(talk.text, /I trust you now/); assert.match(talk.text, /table in my room/);
  const notes = readNotes(s, notesKey('user-a', 'life-1')).notes;
  assert.deepEqual(notes.map(n => n.kind), ['trust', 'clue']);
  assert.equal(notes[0].text, TRUST_NOTE); assert.equal(notes[1].secret, 'pond_map_2');
  assert.equal(nb.due(view({ good_days: 59 })), false);
  assert.equal(nb.deliver(view({ good_days: 59 }), prog(), 'life-1'), null);
  const second = nb.deliver(view({ good_days: 60 }), prog(), 'life-1');
  assert.equal(second.secret, 'pond_map_1'); assert.match(second.text, /Just between us/);
  assert.deepEqual(readNotes(s, notesKey('user-a', 'life-1')).notes.map(n => n.kind), ['trust', 'clue', 'clue']);
}));

test('after day 50 the 12 PondOS secrets are never hinted, and nothing is said while the new clues are unwritten', () => {
  const nb = createNotebook({ storage: storage(), now: () => 100 * DAY, random: () => 0 });
  nb.observe('user-a', pet({ good_days: 80 }));
  assert.equal(nb.due(view({ good_days: 80 })), false);
  assert.equal(nb.deliver(view({ good_days: 80 }), prog(), 'life-1'), null);
  withNewClues(() => {
    for (let i = 0; i < 8; i++) { const t = nb.deliver(view({ good_days: 200 }), prog(NEW_PUZZLES.slice(0, 4)), 'life-1'); if (t) assert.ok(NEW_PUZZLES.includes(t.secret)); }
    assert.deepEqual(nb.notes.filter(n => n.kind === 'clue').map(n => n.secret).sort(), ['pond_map_5', 'pond_map_6'], 'only the open puzzles, once each');
  });
});

test('before day 50 a player who is not hunting gets a nudge about the 12 every 2 days, kept on the table', () => {
  const s = storage(); let time = 100 * DAY;
  const nb = createNotebook({ storage: s, now: () => time, random: () => 0.99 });
  nb.observe('user-a', pet({ good_days: 20 }));
  const v = view({ good_days: 20 });
  assert.equal(nb.deliver(v, prog(), 'life-1'), null, 'nothing before the day is due');
  assert.equal(nb.due(v), true, 'no dice any more (owner, 2026-12-19)');
  assert.equal(nb.due(v), true, 'still due until the frog has said it');
  const t = nb.deliver(v, prog(), 'life-1');
  assert.equal(t.kind, 'nudge'); assert.ok(ALL.includes(t.secret)); assert.match(t.text, /dozen little secrets/);
  assert.equal(nb.deliver(v, prog(), 'life-1'), null, 'once');
  assert.equal(nb.due(v), false, 'said today');
  time += DAY; assert.equal(nb.due(v), false, 'next day: too soon');
  // two days later, someone whose last find is old is still "not hunting": a different secret
  time += DAY; assert.equal(nb.due(v), true);
  const u = nb.deliver(v, prog(['wrong_frog'], time - IDLE_HUNT_DAYS * DAY), 'life-1');
  assert.equal(u.kind, 'nudge'); assert.notEqual(u.secret, t.secret); assert.notEqual(u.secret, 'wrong_frog');
  assert.deepEqual(readNotes(s, notesKey('user-a', 'life-1')).notes.map(n => n.kind), ['nudge', 'nudge']);
  // low needs do not keep the frog quiet before day 50
  time += 2 * DAY; const hungry = view({ good_days: 20 }); hungry.needsOk = false; assert.equal(nb.due(hungry), true);
});

test('before day 50 a player who is hunting hears "keep exploring", or the "not yet" once the new puzzles exist', () => {
  let time = 100 * DAY;
  const nb = createNotebook({ storage: storage(), now: () => time, random: () => 0 });
  nb.observe('user-a', pet({ good_days: 20 }));
  const v = view({ good_days: 20 }), hunting = prog(['wrong_frog'], time - DAY);
  assert.equal(nb.due(v), true);
  const e = nb.deliver(v, hunting, 'life-1');
  assert.equal(e.kind, 'explore'); assert.ok(EXPLORE.includes(e.text));
  withNewClues(() => {
    time += 2 * DAY; assert.equal(nb.due(v), true);
    const t = nb.deliver(v, prog(['wrong_frog'], time - DAY), 'life-1');
    assert.equal(t.kind, 'tease'); assert.match(t.text, /trust|sure|Give it time|tell you/);
    time += 2 * DAY; assert.equal(nb.due(v), true);
    assert.equal(nb.deliver(v, prog(['wrong_frog', ...NEW_PUZZLES], time - DAY), 'life-1').kind, 'explore', 'puzzles solved: no tease, just explore');
  });
  assert.deepEqual(nb.notes, []);
});

test('notes belong to one account and one frog life; no storage means no secret talk', () => {
  const s = storage();
  const nb = createNotebook({ storage: s, now: () => 100 * DAY, random: () => 0 });
  nb.observe('user-a', pet()); withNewClues(() => nb.deliver(view(), prog(), 'life-1'));
  nb.observe('user-b', pet()); assert.deepEqual(nb.notes, []);
  nb.observe('user-a', pet({ life_id: 'life-2' })); assert.deepEqual(nb.notes, []);
  nb.observe('user-a', pet({ status: 'departed' })); assert.equal(nb.due(view()), false);
  const none = createNotebook({ now: () => 100 * DAY, random: () => 0 }); none.observe('user-a', pet());
  assert.equal(withNewClues(() => none.deliver(view(), prog(), 'life-1')), null);
});

test('the room shows the notes envelope on the table only for a living frog with notes', () => {
  assert.equal(roomScene({ notes: 0 }).notes, null);
  assert.equal(roomScene({ mode: 'departed', notes: 3 }).notes, null);
  const sc = roomScene({ notes: 3 });
  assert.equal(sc.notes.count, 3);
  assert.ok(sc.notes.left > 60 && sc.notes.left < 70 && sc.notes.top > 65 && sc.notes.top < 72, 'on the side table, left of the mug');
});

test('the red number on the notes envelope counts only notes not opened yet (BeebleBoxn, 2026-12-05)', async () => {
  const { unreadNotes, markNotesSeen } = await import('../docs/meme/pepegochi-notes.mjs');
  const mem = new Map(), storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
  const notes = [{ text: 'clue one' }, { text: 'clue two' }];
  assert.equal(unreadNotes('u1', 'life1', notes, storage), 2);
  assert.equal(markNotesSeen('u1', 'life1', notes, storage), true);
  assert.equal(unreadNotes('u1', 'life1', notes, storage), 0);
  // a new note shows as new again; another frog life starts fresh
  assert.equal(unreadNotes('u1', 'life1', [...notes, { text: 'Pond Map: fragment 3' }], storage), 1);
  assert.equal(unreadNotes('u1', 'life2', notes, storage), 2);
  // no account: nothing written
  assert.equal(markNotesSeen(null, 'life1', notes, storage), false);
});
