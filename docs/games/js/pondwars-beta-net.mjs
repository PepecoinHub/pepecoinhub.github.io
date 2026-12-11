import { ARSENAL_BUILD } from './pondwars-arsenal.mjs';
// FROGAGEDDON online groundwork. No DOM here (Node can run it).
//
// How a match stays the same on two devices:
// - Both clients build the game from the same setup (seed, map, frogs per team).
// - Every simulation step is driven by one small input: held keys + discrete actions (jump, fire, weapon, skip).
// - The team whose turn it is drives the clock: its client steps the game and streams its inputs in small batches.
//   The other client replays exactly those inputs, step by step.
// - At every turn change the client that just played sends a full snapshot. The other client compares it with its own
//   state and adopts it on a mismatch before it takes control. Small floating-point differences between browsers
//   therefore cannot grow into two different ponds.
//
// The transport is anything with send(message) and an onmessage callback. tabTransport() links two tabs of the
// same browser (for testing without a server); a Supabase Realtime channel can implement the same two members.
import { W, H, WEAPONS, rng, newGame, startTurn, step, walk, hop, backflip, fire, skip, canMove, me, weaponAllowed, detonateGuided } from './pondwars-beta-engine.mjs?v=20261112polish';

export const PROTOCOL = 1;
export const KEY = { L: 1, R: 2, U: 4, D: 8 };   // bits of input.m
const FLUSH_EVERY = 6;       // steps per batch: 10 messages a second at 60 steps a second
const MAX_ACTS = 8, MAX_BATCH = 120;

// ---------- one step of input ----------
const num = v => typeof v === 'number' && Number.isFinite(v);
const selectable = w => typeof w === 'string' && Object.hasOwn(WEAPONS, w) && 'ammo' in WEAPONS[w];
function cleanAct(a) {
  if (!a || typeof a !== 'object') return null;
  if (a.t === 'jump' || a.t === 'skip' || a.t === 'detonate') return { t: a.t };
  if (a.t === 'face') return a.d === 1 || a.d === -1 ? { t: 'face', d: a.d } : null;
  if (a.t === 'weapon') return selectable(a.w) ? { t: 'weapon', w: a.w } : null;
  if (a.t === 'fire' && num(a.a) && num(a.p)) {
    const out = { t: 'fire', a: a.a, p: Math.max(0, Math.min(1, a.p)) };
    if (num(a.x)) out.x = a.x;
    if (num(a.y)) out.y = a.y;
    return out;
  }
  return null;
}
// Inputs that came over the network are checked before they touch the game. 0 is an idle step.
export function cleanInput(raw) {
  if (!raw) return { m: 0, a: [] };
  const [m, acts] = Array.isArray(raw) ? raw : [raw.m, raw.a];
  const out = { m: (Number(m) >>> 0) & 15, a: [] };
  if (Array.isArray(acts)) for (const a of acts.slice(0, MAX_ACTS)) { const c = cleanAct(a); if (c) out.a.push(c); }
  return out;
}

// Actions: {t:'jump'} {t:'skip'} {t:'face', d:±1} {t:'weapon', w} {t:'fire', a:angle, p:power 0..1, x, y: target spot}
// Space on the keyboard, ↑ on a phone: let go of the rope, jump, or backflip while in the air.
export function jump(g) {
  if (!canMove(g)) return false;
  const f = me(g);
  if (f.rope) { f.rope = null; g.events.push({ type: 'unrope' }); return true; }
  if (f.jet) return false;
  return f.ground ? hop(g) : backflip(g);
}
export function act(g, a) {
  if (a.t === 'jump') return jump(g);
  if (a.t === 'detonate') return detonateGuided(g);
  if (a.t === 'face') { if (g.phase !== 'aim') return false; me(g).face = a.d; return true; }   // aiming turns the frog
  if (a.t === 'skip') { const was = g.phase; skip(g); return was !== g.phase; }
  if (a.t === 'weapon') {
    if (g.phase !== 'aim' || g.pistolShots || !weaponAllowed(g, a.w) || WEAPONS[a.w].ready === false || g.ammo[g.team][a.w] === 0) return false;
    g.weapon = a.w; return true;
  }
  if (a.t === 'fire') return fire(g, a.a, a.p, a.x, a.y);
  return false;
}
// Actions first, then walking, then rope/jetpack steering, then one fixed step of the world.
export function applyInput(g, input) {
  for (const a of input.a) act(g, a);
  const m = input.m;
  if (m & KEY.L) walk(g, -1);
  if (m & KEY.R) walk(g, 1);
  const f = me(g);
  g.ctl = (canMove(g) && (f.rope || f.jet)) || g.phase === 'guide'
    ? { x: (m & KEY.R ? 1 : 0) - (m & KEY.L ? 1 : 0), y: (m & KEY.D ? 1 : 0) - (m & KEY.U ? 1 : 0) }
    : { x: 0, y: 0 };
  step(g);
}

// ---------- saving the whole match ----------
// Terrain as run lengths: zeros, ones, zeros, … A full map is a few thousand numbers instead of 720 000 bytes.
export function packMask(mask) {
  const runs = []; let v = 0, n = 0;
  for (let i = 0; i < mask.length; i++) { if (mask[i] !== v) { runs.push(n); v = mask[i]; n = 0; } n++; }
  runs.push(n); return runs;
}
export function unpackMask(runs) {
  const m = new Uint8Array(W * H); let i = 0, v = 0;
  if (!Array.isArray(runs)) throw new Error('bad terrain');
  for (const n of runs) {
    if (!Number.isInteger(n) || n < 0 || i + n > m.length) throw new Error('bad terrain');
    if (v) m.fill(1, i, i + n);
    i += n; v ^= 1;
  }
  if (i !== m.length) throw new Error('bad terrain');
  return m;
}
const LOCAL = new Set(['mask', 'rand', 'events', 'dirty']);
// JSON has no Infinity (frogs use it for "not hopping"), so it travels as a marker string.
const out = (k, v) => v === Infinity ? '+inf' : v === -Infinity ? '-inf' : v;
const back = (k, v) => v === '+inf' ? Infinity : v === '-inf' ? -Infinity : v;
export function snapshot(g) {
  const s = {};
  for (const k of Object.keys(g)) if (!LOCAL.has(k)) s[k] = g[k];
  s.mask = packMask(g.mask); s.rand = g.rand.state();
  return JSON.parse(JSON.stringify(s, out));
}
// Same keys in the same order on both sides, so two equal states give the same text.
function canonical(v) {
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v, out);
}
function fnv(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return (h >>> 0).toString(16).padStart(8, '0'); }
export const snapshotHash = snap => fnv(canonical(snap));
export const stateHash = g => snapshotHash(snapshot(g));
// Overwrite g with a snapshot. Only keys the game already has are copied (a peer cannot add or replace others).
export function restoreInto(g, snap) {
  if (!snap || typeof snap !== 'object' || !Array.isArray(snap.frogs) || snap.frogs.length !== g.frogs.length || !Number.isInteger(snap.rand)) throw new Error('bad snapshot');
  if(g.arsenalBuild!==snap.arsenalBuild)throw new Error('Arsenal snapshot build differs');
  const mask = unpackMask(snap.mask), copy = JSON.parse(JSON.stringify(snap), back);
  for (const k of Object.keys(g)) if (!LOCAL.has(k) && Object.hasOwn(copy, k)) g[k] = copy[k];
  g.mask = mask; g.rand = rng(snap.rand >>> 0); g.events = []; g.dirty = [[0, 0, W - 1, H - 1]];
  return g;
}

// ---------- the match between two clients ----------
// Host = team 0 and picks the setup. Guest = team 1.
// Messages: join {have}, hello {setup, snap, tick}, frames {from, f, v}, turn {tick, turn, snap}, sync, ping {hidden}.
//
// Coming back (a reload, a lost connection, a tab that slept): the client sends join again on every (re)connect.
// The side that still has the match answers with hello: the setup, a full snapshot and the step count, and the
// other side continues from exactly there. A gap in the other side's steps (messages lost while offline) asks for
// the same hello with sync. The side whose turn it is decides; when both ask at once, the host answers.
export class NetMatch {
  constructor(transport, { host, resume = false, flushEvery = FLUSH_EVERY, flushOnAct = true, nick = '', now = () => Date.now() } = {}) {
    this.t = transport; this.host = !!host; this.team = host ? 0 : 1;
    this.resume = !!resume;   // a host coming back to a match in progress waits for the guest's copy of it
    this.flushEvery = Math.max(1, Math.min(30, flushEvery | 0)); this.flushOnAct = !!flushOnAct; this.now = now;
    this.g = null; this.setup = null; this.peer = false; this.waiting = null;
    this.tick = 0; this.recv = 0; this.outbox = []; this.inbox = []; this.awaitSnap = false;
    this.view = null; this.desyncs = 0; this.syncing = false; this.syncAt = 0;
    this.heardAt = 0; this.frameAt = 0; this.peerHidden = false; this.nick = String(nick || '').slice(0, 20); this.peerNick = '';
    this.prep = null;   // host: a last look at the setup before it goes out (the guest's name for team 2)
    this.onstart = null; this.onrestore = null; this.onview = null; this.onpeer = null; this.onproblem = null; this.onfresh = null;
    transport.onmessage = m => { try { this.receive(m); } catch (e) { this.onproblem?.(e.message); } };
  }
  send(m) { try { this.t.send(m); } catch (e) { this.onproblem?.(e.message); } }
  // Say hello to the other side. Called on every (re)connect, and by a guest every second until the match starts.
  join() { this.send({ type: 'join', protocol: PROTOCOL, arsenalBuild: ARSENAL_BUILD, have: !!this.g, host: this.host, nick: this.nick }); }
  ping(hidden = false) { this.send({ type: 'ping', hidden: !!hidden }); }
  // Host: start as soon as a guest is there.
  begin(setup) {
    if (!this.host || this.resume) return;
    if (!this.peer) { this.waiting = setup; return; }
    if(Object.keys(setup.packs||{}).length && this.peerArsenalBuild!==ARSENAL_BUILD){this.onproblem?.('Arsenal builds differ; both players should reload the page.');return;}
    this.waiting = null; this.prep?.(setup); this.start(setup);
    this.send({ type: 'hello', protocol: PROTOCOL, arsenalBuild: ARSENAL_BUILD, setup, snap: snapshot(this.g), tick: 0 });
  }
  start(setup, snap) {
    this.setup = setup;
    this.g = newGame({ seed: setup.seed, map: setup.map, perTeam: setup.perTeam, cpu: [false, false], packs: setup.packs });
    startTurn(this.g);
    if (snap && snapshotHash(snap) !== stateHash(this.g)) { restoreInto(this.g, snap); this.desyncs++; }
    this.tick = this.recv = 0; this.outbox = []; this.inbox = []; this.awaitSnap = false; this.syncing = false;
    this.onstart?.(this.g, setup);
  }
  // True while this client steps the game: its own turn, nothing left to replay, and the turn handover is done.
  drives() { const g = this.g; return !!g && g.team === this.team && g.phase !== 'over' && !this.inbox.length && !this.awaitSnap && !this.syncing; }
  advance(input) {
    const g = this.g, turn = g.turn, a = input.a || [];
    applyInput(g, { m: input.m | 0, a }); this.recv = ++this.tick;   // the other side continues from this step
    this.outbox.push(input.m || a.length ? [input.m | 0, a] : 0);
    if (g.turn !== turn || g.phase === 'over') {
      this.flush();
      this.send({ type: 'turn', tick: this.tick, turn: g.turn, snap: snapshot(g) });
    } else if ((a.length && this.flushOnAct) || this.outbox.length >= this.flushEvery) this.flush();
  }
  flush() {
    if (!this.outbox.length) return;
    this.send({ type: 'frames', from: this.tick - this.outbox.length, f: this.outbox, v: this.view });
    this.outbox = [];
  }
  // Replay up to n of the other client's steps. Returns how many were applied.
  pump(n) {
    let done = 0;
    while (this.inbox.length) {
      const head = this.inbox[0];
      if (head.type === 'turn') { this.inbox.shift(); this.handover(head); continue; }
      if (done >= n) break;
      this.inbox.shift();
      const turn = this.g.turn;
      applyInput(this.g, cleanInput(head.f)); this.tick++; done++;
      if (this.g.turn !== turn && this.g.team === this.team) this.awaitSnap = true;
    }
    return done;
  }
  backlog() { return this.inbox.reduce((n, m) => n + (m.type === 'turn' ? 0 : 1), 0); }
  handover(m) {
    if (snapshotHash(m.snap) !== stateHash(this.g)) {
      restoreInto(this.g, m.snap); this.desyncs++;
      this.onrestore?.(this.g);
    }
    this.tick = m.tick; this.awaitSnap = false;
  }
  // The whole match as this side has it. Everything received is played first, so the other side gets the newest state.
  hello() {
    if (!this.g) return;
    this.pump(Infinity); this.flush();
    this.awaitSnap = false; this.syncing = false; this.recv = this.tick;
    this.send({ type: 'hello', protocol: PROTOCOL, arsenalBuild: ARSENAL_BUILD, setup: this.setup, snap: snapshot(this.g), tick: this.tick });
  }
  // Ask the other side for its copy (at most every 3 seconds).
  requestSync() {
    const t = this.now();
    if (this.syncing && t - this.syncAt < 3000) return false;
    this.syncing = true; this.syncAt = t; this.send({ type: 'sync' }); return true;
  }
  // The other side's turn shows no steps although the other side is there and its tab is open: ask for its copy.
  // Returns {gone: ms since anything came, stalled: ms since the last step of its turn}.
  watch() {
    const t = this.now(), g = this.g;
    const gone = this.heardAt ? t - this.heardAt : 0;
    const theirs = !!g && g.phase !== 'over' && g.team !== this.team && !this.inbox.length;
    const stalled = theirs && this.frameAt ? t - this.frameAt : 0;
    if (theirs && !this.peerHidden && gone < 4000 && stalled > 5000) this.requestSync();
    // the turn came over to this side but the other side's snapshot of it never arrived
    else if (g && this.awaitSnap && gone < 4000 && t - this.frameAt > 3000) this.requestSync();
    return { gone, stalled };
  }
  receive(m) {
    if (!m || typeof m !== 'object' || typeof m.type !== 'string') return;
    this.heardAt = this.now();
    if (m.type === 'ping') { this.peerHidden = !!m.hidden; if (!this.peer && this.g) this.peer = true; return; }
    if (m.type === 'join') {
      if (m.protocol !== PROTOCOL) return this.onproblem?.('The other player runs a different game version. Both should reload the page.');
      this.peerArsenalBuild = m.arsenalBuild;
      if (typeof m.nick === 'string') this.peerNick = m.nick.slice(0, 20);
      if (this.host && Object.keys(this.setup?.packs || this.waiting?.packs || {}).length && m.arsenalBuild !== ARSENAL_BUILD)
        return this.onproblem?.('Arsenal builds differ; both players should reload the page.');
      const fresh = !this.peer; this.peer = true;
      if (this.g) {
        if (!m.have) this.hello();
        else if (this.drives()) this.hello();
        else this.requestSync();
      } else if (this.host) {
        if (this.resume && !m.have) { this.resume = false; this.onfresh?.(); }   // nobody kept the match: start a new one
        else if (this.resume) this.send({ type: 'join', protocol: PROTOCOL, arsenalBuild: ARSENAL_BUILD, have: false, host: true });
        else if (this.waiting) this.begin(this.waiting);
      } else if (fresh) this.join();
      if (fresh) this.onpeer?.();
      return;
    }
    if (m.type === 'sync') {
      if (this.g && !(this.syncing && !this.host)) this.hello();
      return;
    }
    if (m.type === 'hello') {
      if (m.protocol !== PROTOCOL) return this.onproblem?.('The other player runs a different game version. Both should reload the page.');
      if (Object.keys(m.setup?.packs || {}).length && m.arsenalBuild !== ARSENAL_BUILD) return this.onproblem?.('Arsenal builds differ; both players should reload the page.');
      if (!m.setup || typeof m.setup !== 'object') return;
      const tick = Number.isInteger(m.tick) && m.tick >= 0 ? m.tick : 0;
      if (this.g && !this.syncing && this.drives()) return;   // this side is playing its turn: its copy counts
      this.peer = true; this.resume = false; this.waiting = null;
      if (!this.g || this.g.phase === 'over' || tick === 0) this.start(m.setup, m.snap);   // a new match (a rematch too)
      else {
        this.setup = m.setup;
        if (snapshotHash(m.snap) !== stateHash(this.g)) { restoreInto(this.g, m.snap); this.desyncs++; this.onrestore?.(this.g); }
      }
      this.tick = this.recv = tick; this.inbox = []; this.outbox = []; this.awaitSnap = false; this.syncing = false;
      this.frameAt = this.now();
      return;
    }
    if (!this.g || this.syncing) return;   // while waiting for a copy, single steps cannot be placed
    if (m.type === 'frames') {
      if (!Array.isArray(m.f) || m.f.length > MAX_BATCH) return;
      if (m.from !== this.recv) { this.requestSync(); return; }
      this.recv += m.f.length; this.frameAt = this.now();
      for (const f of m.f) this.inbox.push({ type: 'frame', f });
      if (Array.isArray(m.v)) this.onview?.(m.v);
    } else if (m.type === 'turn') {
      if (!Number.isInteger(m.tick) || m.tick !== this.recv) { this.requestSync(); return; }
      this.frameAt = this.now();
      this.inbox.push(m);
    }
  }
}

// Two tabs of the same browser, linked by a room name. For testing the protocol; it never leaves the device.
export function tabTransport(room) {
  const ch = new BroadcastChannel('frogageddon:' + room);
  const t = { send: m => ch.postMessage(m), onmessage: null, close: () => ch.close() };
  ch.onmessage = e => t.onmessage?.(e.data);
  return t;
}
// A connected pair in memory (Node tests). Messages are copied like a real network would.
export function loopback() {
  const a = { onmessage: null }, b = { onmessage: null };
  a.send = m => b.onmessage?.(JSON.parse(JSON.stringify(m)));
  b.send = m => a.onmessage?.(JSON.parse(JSON.stringify(m)));
  return [a, b];
}
