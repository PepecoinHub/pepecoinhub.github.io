import test from 'node:test';
import assert from 'node:assert/strict';
import { NetMatch, stateHash, KEY } from '../docs/games/js/pondwars-beta-net.mjs';

// A link between two clients that can drop messages or go dark, like a phone losing signal.
function link() {
  const q = [];
  const side = () => ({ onmessage: null, up: true, drop: 0 });
  const a = side(), b = side();
  const wire = (from, to) => m => { if (!from.up || !to.up) return; if (from.drop > 0 && Math.random() < from.drop) return; q.push([to, JSON.parse(JSON.stringify(m))]); };
  a.send = wire(a, b); b.send = wire(b, a);
  const deliver = () => { let n = 0; while (q.length && n < 5000) { const [to, m] = q.shift(); to.onmessage?.(m); n++; } };
  return { a, b, deliver };
}
const SETUP = { seed: 4242, map: 'island', perTeam: 2, packs: {} };
let clock = 0; const now = () => clock;

// One frame of both pages: the side on turn plays a small scripted input, the other replays.
function frame(clients, deliver, script) {
  for (const c of clients) {
    if (!c.g || c.g.phase === 'over') continue;
    if (c.drives()) {
      const i = c.tick;
      const input = { m: i % 90 < 30 ? KEY.R : 0, a: [] };
      if (i % 120 === 60) input.a.push({ t: 'fire', a: -0.9 - (i % 7) / 10, p: 0.6 + (i % 5) / 20 });
      if (script) script(c, input);
      c.advance(input);
    } else c.pump(4);
  }
  deliver(); clock += 16;
}
function settle(clients, deliver, steps) { for (let i = 0; i < steps; i++) frame(clients, deliver); }
const inSync = (x, y) => x.g && y.g && x.tick === y.tick && !x.inbox.length && !y.inbox.length && stateHash(x.g) === stateHash(y.g);

function pair() {
  const L = link();
  const host = new NetMatch(L.a, { host: true, now });
  const guest = new NetMatch(L.b, { host: false, now });
  host.begin(SETUP); guest.join(); L.deliver();
  return { L, host, guest };
}

test('a match starts when the guest arrives and both sides step the same pond', () => {
  const { L, host, guest } = pair();
  assert.ok(host.g && guest.g, 'both have the match');
  settle([host, guest], L.deliver, 2000);
  // let the replaying side catch up
  for (let i = 0; i < 400 && !inSync(host, guest); i++) { for (const c of [host, guest]) if (!c.drives()) c.pump(50); L.deliver(); }
  assert.ok(host.g.turn > 2, 'turns went by');
  assert.equal(host.desyncs + guest.desyncs, 0);
});

test('the guest reloads mid-match and continues from the host\'s copy', () => {
  const { L, host } = pair();
  let guest = new NetMatch(L.b, { host: false, now });
  guest.join(); L.deliver();
  settle([host, guest], L.deliver, 700);
  // reload: a new page, a new client on the same link
  guest = new NetMatch(L.b, { host: false, now });
  assert.equal(guest.g, null);
  guest.join(); L.deliver();
  assert.ok(guest.g, 'guest got the match back');
  assert.equal(guest.tick, host.tick);
  assert.equal(stateHash(guest.g), stateHash(host.g));
  settle([host, guest], L.deliver, 600);
  assert.ok(guest.g.turn >= 2);
});

test('the host reloads mid-match and gets the guest\'s copy instead of a new game', () => {
  const { L, guest } = pair();
  let host = new NetMatch(L.a, { host: true, now });
  host.begin(SETUP); guest.join(); L.deliver();
  settle([host, guest], L.deliver, 800);
  for (let i = 0; i < 50; i++) { if (!guest.drives()) guest.pump(50); L.deliver(); }
  const turn = guest.g.turn;
  host = new NetMatch(L.a, { host: true, resume: true, now });
  host.begin(SETUP);                       // a resuming host does not start a fresh match
  assert.equal(host.g, null);
  host.join(); L.deliver();
  assert.ok(host.g, 'host has the match again');
  assert.equal(host.g.turn, turn);
  assert.equal(stateHash(host.g), stateHash(guest.g));
  settle([host, guest], L.deliver, 600);
});

test('a resuming host whose guest also lost the match is told to start a new one', () => {
  const L = link();
  const host = new NetMatch(L.a, { host: true, resume: true, now });
  const guest = new NetMatch(L.b, { host: false, now });
  let fresh = false; host.onfresh = () => { fresh = true; };
  host.join(); guest.join(); L.deliver();
  assert.ok(fresh);
  host.begin(SETUP); L.deliver();
  assert.ok(host.g && guest.g);
});

test('messages lost while offline are healed with a fresh copy', () => {
  const { L, host, guest } = pair();
  settle([host, guest], L.deliver, 300);
  const driver = host.drives() ? host : guest;
  const other = driver === host ? guest : host;
  // the watcher's connection drops for a while during the other's turn
  (other === host ? L.a : L.b).up = false;
  settle([host, guest], L.deliver, 200);
  (other === host ? L.a : L.b).up = true;
  // reconnect: the page sends join again
  other.join(); L.deliver();
  settle([host, guest], L.deliver, 50);
  for (let i = 0; i < 100 && !inSync(host, guest); i++) { for (const c of [host, guest]) if (!c.drives()) c.pump(50); L.deliver(); }
  assert.ok(inSync(host, guest) || host.drives() !== guest.drives(), 'one pond again');
  settle([host, guest], L.deliver, 1500);
  for (let i = 0; i < 200 && !inSync(host, guest); i++) { for (const c of [host, guest]) if (!c.drives()) c.pump(50); L.deliver(); clock += 400; host.ping(); guest.ping(); L.deliver(); host.watch(); guest.watch(); L.deliver(); }
  assert.equal(stateHash(host.g), stateHash(guest.g));
});

test('a lossy link still ends in one pond', () => {
  const { L, host, guest } = pair();
  L.a.drop = L.b.drop = 0.05;
  for (let i = 0; i < 2500; i++) {
    frame([host, guest], L.deliver);
    if (i % 30 === 0) { host.ping(); guest.ping(); host.watch(); guest.watch(); }
  }
  L.a.drop = L.b.drop = 0;
  for (let i = 0; i < 600; i++) { frame([host, guest], L.deliver); if (i % 30 === 0) { host.watch(); guest.watch(); } }
  for (let i = 0; i < 400 && !inSync(host, guest); i++) { for (const c of [host, guest]) if (!c.drives()) c.pump(50); L.deliver(); clock += 400; host.ping(); guest.ping(); L.deliver(); host.watch(); guest.watch(); L.deliver(); }
  assert.equal(stateHash(host.g), stateHash(guest.g));
});

test('watch() reports a silent opponent', () => {
  const { L, host, guest } = pair();
  settle([host, guest], L.deliver, 10);
  const watcher = host.drives() ? guest : host;
  clock += 20000;
  assert.ok(watcher.watch().gone >= 20000);
});
