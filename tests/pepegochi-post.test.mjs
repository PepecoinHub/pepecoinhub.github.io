// Frog Post + the morning note (docs/meme/pepegochi-post.mjs): wording, priority, the 15-minute read budget,
// account changes. The server side is tests/pepegochi-post-sql.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pep, parcelLine, parcelSummary, briefItems, briefOpener, createPost, POST_EVERY, BRIEF_MAX } from '../docs/meme/pepegochi-post.mjs';

test('PEP amounts: thousands, decimals, junk', () => {
  assert.equal(pep('500000000000'), '5,000');
  assert.equal(pep('250000000'), '2.5');
  assert.equal(pep('100000000'), '1');
  assert.equal(pep('123456789'), '1.23');
  assert.equal(pep('10000000000000'), '100,000');
  assert.equal(pep(''), '?'); assert.equal(pep(5), '?'); assert.equal(pep('1e9'), '?');
});

test('parcels in the frog\'s voice', () => {
  assert.equal(parcelLine({ kind: 'tip', from: 'Lemon', amount_atomic: '50000000000', reaction: 'rocket', note: 'great find!' }), '🚀 Lemon sent you 500 PEP: "great find!"');
  assert.equal(parcelLine({ kind: 'tip', from: 'Naux', amount_atomic: '100000000', reaction: 'heart', note: '' }), '💚 Naux sent you 1 PEP.');
  assert.equal(parcelLine({ kind: 'drop', from: 'Byl', amount_atomic: '2500000000', note: 'Pepmas drop' }), '🎉 25 PEP from Byl\'s drop "Pepmas drop".');
  assert.ok(parcelLine({ kind: 'tip', from: 'x'.repeat(80), amount_atomic: '100000000', note: 'y'.repeat(400) }).length < 200, 'long names and notes are clipped');
  assert.equal(parcelSummary({ unopened: 0 }), '');
  assert.match(parcelSummary({ unopened: 1 }), /A parcel came for you/);
  assert.match(parcelSummary({ unopened: 3 }), /^3 parcels/);
});

test('the morning note: most urgent first, at most two', () => {
  const all = { move: { code: 'ABCD', game: 'connect4' }, lilies: { from: 'Naux' }, guesser: { num: 42 }, gazette: { num: 15, title: 'PepeGochi soon' }, spotted: { count: 3 } };
  const items = briefItems(all);
  assert.equal(BRIEF_MAX, 2);
  assert.deepEqual(items.map(i => i.id), ['move', 'guesser'], 'Three Lilies retired: no rematch line');
  assert.match(items[0].text, /Connect Four at table ABCD/);
  assert.deepEqual(items[0].args, ['table', 'ABCD']);
  assert.deepEqual(briefItems({ gazette: all.gazette, spotted: all.spotted }).map(i => i.command), ['gazette', 'spotted']);
  assert.match(briefItems({ spotted: { count: 1 } })[0].text, /^Somebody spotted PEP/);
  assert.match(briefItems({ guesser: { num: 7 } })[0].text, /Pepe Guesser #7/);
  assert.deepEqual(briefItems(null), []);
  assert.deepEqual(briefItems({ spotted: { count: 0 }, gazette: { num: 'x' } }), [], 'nothing real, nothing said');
  assert.equal(briefOpener('2026-11-29', 1), 'Morning, fren. One thing:');
  assert.equal(briefOpener('2026-11-29', 2), briefOpener('2026-11-29', 2), 'the same opener all day');
});

test('one read in 15 minutes, a fresh read for a new account, seen updates the cache', async () => {
  let t = 0, calls = [], user = 'a';
  const session = () => user ? { discord: true, userId: user } : null;
  const rpc = async (name, args) => { calls.push([name, args, user]); return name === 'gry_pepegochi_post' ? { day: '2026-11-29', unopened: 2, parcels: [{ id: '1' }, { id: '2' }], brief: { spotted: { count: 1 } } } : { ok: true }; };
  const post = createPost({ rpc, session, now: () => t });
  assert.equal((await post.load()).unopened, 2);
  await post.load(); t += POST_EVERY - 1; await post.load();
  assert.equal(calls.length, 1, 'cached within 15 minutes');
  t += 2; await post.load();
  assert.equal(calls.length, 2);
  await post.load(true);
  assert.equal(calls.length, 3, 'forced');
  await post.seen({ parcels: true });
  assert.deepEqual(calls.at(-1), ['gry_pepegochi_post_seen', { p_parcels: true, p_brief: false }, 'a']);
  assert.equal(post.data.unopened, 0);
  assert.ok(post.data.brief, 'the note stays until it is shown');
  await post.seen({ brief: true });
  assert.equal(post.data.brief, null);
  assert.equal(await post.seen({}), false, 'nothing to mark, no write');
  user = 'b';
  assert.equal(post.data, null, 'another account never sees the old post');
  await post.load();
  assert.equal(calls.at(-1)[2], 'b');
  user = null;
  assert.equal(await post.load(), null);
  assert.equal(calls.filter(c => c[0] === 'gry_pepegochi_post').length, 4, 'signed out: no read');
});

test('a reply for the old account is dropped; a missing migration is quiet', async () => {
  let user = 'a', release;
  const session = () => ({ discord: true, userId: user });
  const post = createPost({ session, rpc: () => new Promise(r => { release = r; }) });
  const pending = post.load();
  user = 'b'; release({ day: 'x', unopened: 9 });
  assert.equal(await pending, null);
  const broken = createPost({ session, rpc: async () => { throw new Error('function public.gry_pepegochi_post() does not exist'); } });
  assert.equal(await broken.load(), null);
  assert.equal(await broken.seen({ brief: true }), false);
});
