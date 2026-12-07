// POND GOLF engine: the daily course and the ball physics (owner, 2026-12-07).
// The same file runs in the browser (docs/games/js/golf-engine.js) and in the Edge Function that checks a round
// (games/supabase/functions/golf-round/golf-engine.js). tests/golf-engine.test.mjs keeps the two copies identical.
//
// Everything here gives the same numbers on every phone, browser and server: only + - * / and Math.sqrt
// (IEEE exact), integer hashing, a fixed step of 1/120 s and constants written out (no sin, cos, pow, hypot,
// atan2, whose last digits differ between engines). A shot is a velocity rounded to 0.01.
(function (root) {
  'use strict';
  var GW = 640, GH = 400, B = 18, R = 7, DT = 1 / 120, MAX_STEPS = 3600, MAX_SHOTS = 9, VMIN = 40, VMAX = 560;
  // 16 directions, k * 22.5°
  var C1 = 0.9238795325112867, S1 = 0.3826834323650898, H = 0.7071067811865476;
  var DIR = [[1, 0], [C1, S1], [H, H], [S1, C1], [0, 1], [-S1, C1], [-H, H], [-C1, S1], [-1, 0], [-C1, -S1], [-H, -H], [-S1, -C1], [0, -1], [S1, -C1], [H, -H], [C1, -S1]];
  // dec: speed lost per second; drag: the speed kept per step (drag ** (1/120), written out)
  var SURF = {
    green: { dec: 55, drag: 0.9976055207461914, name: 'Green (fast)' },
    fair: { dec: 105, drag: 0.9957521674736226, name: 'Fairway' },
    rough: { dec: 250, drag: 0.9912896392235935, name: 'Tall grass' },
    sand: { dec: 560, drag: 0.9824863162646956, name: 'Sand' }
  };
  var NAMES = ['Kek Creek', 'Copium Cove', 'Comfy Corner', 'Smug Swamp', 'Feels Fairway', 'Rare Pepe Ridge', 'Lily Lagoon', 'Frog Fork', 'Wen Moon Bend', 'Apu Alley', 'Sadge Sands', 'Ribbit Run', 'Hodl Hollow', 'Gm Green', 'Pond Pass'];

  function hash(s) { var h = 1779033703; for (var i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return h >>> 0; }
  function rng(seed) {
    return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function len(x, y) { return Math.sqrt(x * x + y * y); }
  function segDist(p, a, b) {
    var vx = b.x - a.x, vy = b.y - a.y, t = ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return len(p.x - a.x - vx * t, p.y - a.y - vy * t);
  }
  function q(v) { return Math.round(v * 100) / 100; }

  // ---------- one hole ----------
  function makeHole(day, n, a) {
    var r = rng(hash('golf' + day + '#' + n + '#' + a));
    var flip = r() < 0.5, tee = { x: 56 + r() * 24, y: flip ? 70 + r() * 90 : GH - 70 - r() * 90 }, cup = { x: GW - 80 - r() * 40, y: 70 + r() * (GH - 140) };
    // the fairway: tee -> 1 or 2 bends -> green
    var bends = 1 + (r() < 0.7 ? 1 : 0), path = [tee];
    for (var i = 1; i <= bends; i++) path.push({ x: tee.x + (cup.x - tee.x) * i / (bends + 1) + (r() - 0.5) * 60, y: 60 + r() * (GH - 120) });
    path.push(cup);
    var h = { tee: tee, cup: cup, path: path, fw: 34 + r() * 18, greenR: 52 + r() * 16, sand: [], slopes: [], rocks: [], logs: [], water: null };
    var onPath = function (p, m) { for (var i = 0; i < path.length - 1; i++) if (segDist(p, path[i], path[i + 1]) < m) return true; return false; };
    var far = function (p, m) {
      var w = h.water;
      return len(p.x - tee.x, p.y - tee.y) > m && len(p.x - cup.x, p.y - cup.y) > m &&
        !(w && p.x > w.x - 40 && p.x < w.x + w.w + 40 && p.y > w.y - 40 && p.y < w.y + w.h + 40);
    };
    // sand guarding the green, sometimes one on the fairway
    var gd = DIR[Math.floor(r() * 16)];
    h.sand.push({ x: cup.x + gd[0] * (h.greenR + 18), y: cup.y + gd[1] * (h.greenR + 18), rx: 26 + r() * 14, ry: 16 + r() * 10 });
    if (r() < 0.6) { var s0 = path[1]; h.sand.push({ x: s0.x + (r() - 0.5) * 40, y: s0.y + (r() - 0.5) * 30, rx: 22 + r() * 16, ry: 14 + r() * 8 }); }
    // slopes: a band that pushes the ball (arrows show which way)
    var ns = r() < 0.85 ? 1 + (r() < 0.4 ? 1 : 0) : 0;
    for (i = 0; i < ns; i++) {
      var s = { x: 150 + r() * (GW - 360), y: 40 + r() * (GH - 170), w: 90 + r() * 90, h: 70 + r() * 60, d: Math.floor(r() * 16), f: 70 + r() * 70 };
      if (far({ x: s.x + s.w / 2, y: s.y + s.h / 2 }, 90)) h.slopes.push(s);
    }
    // water off the line, rocks on the line, a log
    for (var t = 0; t < 25 && !h.water && r() < 0.95; t++) {
      var w = { x: 150 + r() * (GW - 330), y: 30 + r() * (GH - 140), w: 60 + r() * 70, h: 40 + r() * 50 }, c = { x: w.x + w.w / 2, y: w.y + w.h / 2 };
      if (far(c, 110) && !onPath(c, h.fw + 20)) h.water = w;
    }
    var nr = 1 + Math.floor(r() * 3);
    for (i = 0; i < nr; i++) for (t = 0; t < 25; t++) {
      var rc = { x: 150 + r() * (GW - 300), y: 40 + r() * (GH - 80), r: 12 + r() * 14 };
      if (far(rc, 70) && onPath(rc, h.fw + 30)) { h.rocks.push(rc); break; }
    }
    if (n > 0 || r() < 0.5) for (t = 0; t < 25; t++) {
      var L = { x: 200 + r() * (GW - 420), y: 40 + r() * (GH - 120), len: 70 + r() * 70, v: r() < 0.5 };
      if (far({ x: L.x, y: L.y }, 90)) { h.logs.push(L.v ? { x: L.x - 6, y: L.y, w: 12, h: L.len } : { x: L.x, y: L.y - 6, w: L.len, h: 12 }); break; }
    }
    return h;
  }

  function surfAt(h, p) {
    for (var i = 0; i < h.sand.length; i++) { var s = h.sand[i], a = (p.x - s.x) / s.rx, b = (p.y - s.y) / s.ry; if (a * a + b * b < 1) return 'sand'; }
    if (len(p.x - h.cup.x, p.y - h.cup.y) < h.greenR) return 'green';
    for (i = 0; i < h.path.length - 1; i++) if (segDist(p, h.path[i], h.path[i + 1]) < h.fw) return 'fair';
    return 'rough';
  }
  function inWater(h, p) { var w = h.water; return !!w && p.x > w.x && p.x < w.x + w.w && p.y > w.y && p.y < w.y + w.h; }
  function onSlope(h, b) { for (var i = 0; i < h.slopes.length; i++) { var s = h.slopes[i]; if (b.x > s.x && b.x < s.x + s.w && b.y > s.y && b.y < s.y + s.h) return true; } return false; }
  function bounce(b, nx, ny, k) { var dot = b.vx * nx + b.vy * ny; if (dot < 0) { b.vx -= (1 + k) * dot * nx; b.vy -= (1 + k) * dot * ny; } }

  // one step: 'cup' | 'water' | null
  function step(h, b) {
    var i, s;
    for (i = 0; i < h.slopes.length; i++) {
      s = h.slopes[i];
      if (b.x > s.x && b.x < s.x + s.w && b.y > s.y && b.y < s.y + s.h) { b.vx += DIR[s.d][0] * s.f * DT; b.vy += DIR[s.d][1] * s.f * DT; }
    }
    b.x += b.vx * DT; b.y += b.vy * DT;
    if (b.x < B + R) { b.x = B + R; b.vx = -b.vx * 0.7; }
    if (b.x > GW - B - R) { b.x = GW - B - R; b.vx = -b.vx * 0.7; }
    if (b.y < B + R) { b.y = B + R; b.vy = -b.vy * 0.7; }
    if (b.y > GH - B - R) { b.y = GH - B - R; b.vy = -b.vy * 0.7; }
    for (i = 0; i < h.logs.length; i++) {
      var w = h.logs[i], cx = b.x < w.x ? w.x : b.x > w.x + w.w ? w.x + w.w : b.x, cy = b.y < w.y ? w.y : b.y > w.y + w.h ? w.y + w.h : b.y;
      var dx = b.x - cx, dy = b.y - cy, d = len(dx, dy);
      if (d < R && d > 0) { bounce(b, dx / d, dy / d, 0.7); b.x = cx + dx / d * R; b.y = cy + dy / d * R; }
    }
    for (i = 0; i < h.rocks.length; i++) {
      var c = h.rocks[i], ex = b.x - c.x, ey = b.y - c.y, e = len(ex, ey);
      if (e < c.r + R && e > 0) { bounce(b, ex / e, ey / e, 0.6); b.x = c.x + ex / e * (c.r + R); b.y = c.y + ey / e * (c.r + R); }
    }
    var S = SURF[surfAt(h, b)], sp = len(b.vx, b.vy), nsp = sp - S.dec * DT;
    nsp = (nsp > 0 ? nsp : 0) * S.drag;
    if (sp > 0) { b.vx = b.vx * nsp / sp; b.vy = b.vy * nsp / sp; }
    if (len(b.x - h.cup.x, b.y - h.cup.y) < 9 && sp < 240) return 'cup';
    if (inWater(h, b)) return 'water';
    return null;
  }
  function resting(h, b) { var sp = len(b.vx, b.vy); return sp < 5 && (!onSlope(h, b) || sp < 0.5); }

  // one shot from p with velocity v ({x, y}, already rounded): where it ends, and the path every 2 steps
  function shot(h, p, v, keepPath) {
    var b = { x: p.x, y: p.y, vx: v.x, vy: v.y }, pts = keepPath ? [[b.x, b.y]] : null;
    for (var i = 1; i <= MAX_STEPS; i++) {
      var e = step(h, b);
      if (pts && i % 2 === 0) pts.push([b.x, b.y]);
      if (e === 'cup') { if (pts) pts.push([h.cup.x, h.cup.y]); return { end: 'cup', x: b.x, y: b.y, path: pts }; }
      if (e === 'water') { if (pts) pts.push([b.x, b.y]); return { end: 'water', x: p.x, y: p.y, wx: b.x, wy: b.y, path: pts }; }
      if (resting(h, b)) break;
    }
    if (pts) pts.push([b.x, b.y]);
    return { end: null, x: b.x, y: b.y, path: pts };
  }
  function okShot(v) {
    if (!v || typeof v.x !== 'number' || typeof v.y !== 'number' || !isFinite(v.x) || !isFinite(v.y)) return false;
    if (q(v.x) !== v.x || q(v.y) !== v.y) return false;
    var sp = len(v.x, v.y); return sp >= VMIN - 0.05 && sp <= VMAX + 0.05;
  }
  // a whole hole from a list of shots [[vx, vy], ...]: strokes (water is +1), or null if the list is not a real hole
  function playHole(h, shots, keepPaths) {
    if (!Array.isArray(shots) || shots.length < 1 || shots.length > MAX_SHOTS) return null;
    var p = { x: h.tee.x, y: h.tee.y }, strokes = 0, paths = [];
    for (var i = 0; i < shots.length; i++) {
      var v = { x: shots[i] && shots[i][0], y: shots[i] && shots[i][1] };
      if (!okShot(v)) return null;
      var res = shot(h, p, v, keepPaths); strokes++;
      if (keepPaths) paths.push(res);
      if (res.end === 'water') strokes++;
      if (res.end === 'cup') return i === shots.length - 1 ? { strokes: strokes, holed: true, paths: paths } : null;
      p = { x: res.x, y: res.y };
    }
    // out of shots: the frog picks the ball up (one more stroke)
    return shots.length === MAX_SHOTS ? { strokes: strokes + 1, holed: false, paths: paths } : null;
  }

  // the bot frog, used to check that a hole is fair (par 4) and as the ghost when nobody played yet
  function bot(h, seed) {
    var r = rng(hash(seed)), p = { x: h.tee.x, y: h.tee.y }, wp = 1, shots = [], n = 0;
    while (shots.length < MAX_SHOTS) {
      var tgt = len(p.x - h.cup.x, p.y - h.cup.y) < h.greenR * 2.2 || wp >= h.path.length - 1 ? h.cup : h.path[wp];
      var dx = tgt.x - p.x, dy = tgt.y - p.y, d = len(dx, dy);
      if (d < 0.001) { dx = 1; dy = 0; d = 1; }
      var ux = dx / d, uy = dy / d, nz = (r() - 0.5) * 0.35, ax = ux - uy * nz, ay = uy + ux * nz, al = len(ax, ay);
      var sp = Math.sqrt(240 * d) * (tgt === h.cup ? 1.05 : 1.2) + 25; if (sp > VMAX) sp = VMAX;
      sp = sp * (0.88 + r() * 0.24); if (sp < VMIN) sp = VMIN; if (sp > VMAX) sp = VMAX;
      var v = [q(ax / al * sp), q(ay / al * sp)];
      if (!okShot({ x: v[0], y: v[1] })) v = [q(ax / al * (sp - 1)), q(ay / al * (sp - 1))];
      shots.push(v);
      var res = shot(h, p, { x: v[0], y: v[1] }); n++;
      if (res.end === 'water') n++;
      if (res.end === 'cup') return { strokes: n, shots: shots };
      p = { x: res.x, y: res.y };
      if (tgt !== h.cup && len(p.x - tgt.x, p.y - tgt.y) < 70) wp++;
    }
    return { strokes: n + 1, shots: shots };
  }

  // the course of a pond day ('YYYY-MM-DD'): 3 holes, rerolled until the bot frog needs about 4 strokes
  var cache = {};
  function course(day) {
    if (cache[day]) return cache[day];
    var holes = [0, 1, 2].map(function (n) {
      var best = null;
      for (var a = 0; a < 10; a++) {
        var h = makeHole(day, n, a), t = 0;
        for (var k = 0; k < 3; k++) t += bot(h, 'par' + day + n + a + k).strokes;
        h.botAvg = t / 3;
        if (h.botAvg >= 3 && h.botAvg <= 5.4) { h.par = 4; break; }
        if (!best || Math.abs(h.botAvg - 4.2) < Math.abs(best.botAvg - 4.2)) best = h;
        h = null;
      }
      if (!h) { h = best; h.par = Math.max(3, Math.min(5, Math.round(h.botAvg))); }
      h.n = n; h.name = NAMES[hash(day + 'n' + n) % NAMES.length];
      return h;
    });
    var c = { day: day, holes: holes, par: holes[0].par + holes[1].par + holes[2].par };
    cache = {}; cache[day] = c;
    return c;
  }
  // a whole round: [[shots of hole 1], [hole 2], [hole 3]] -> [strokes, strokes, strokes] or null
  function playRound(day, round) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(round) || round.length !== 3) return null;
    var c = course(day), out = [];
    for (var i = 0; i < 3; i++) { var r = playHole(c.holes[i], round[i]); if (!r) return null; out.push(r.strokes); }
    return out;
  }
  // the pond day: it starts at 22:00 Warsaw time (Midnight in the Pond), like games.pond_day() in the database
  function pondDay(at) {
    var d = new Date((at || Date.now()) + 2 * 3600000), p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }

  root.PondGolf = {
    GW: GW, GH: GH, B: B, R: R, DT: DT, MAX_SHOTS: MAX_SHOTS, VMIN: VMIN, VMAX: VMAX, SURF: SURF, DIR: DIR, NAMES: NAMES,
    hash: hash, rng: rng, q: q, len: len, segDist: segDist, course: course, makeHole: makeHole, surfAt: surfAt, inWater: inWater,
    onSlope: onSlope, step: step, resting: resting, shot: shot, okShot: okShot, playHole: playHole, playRound: playRound, bot: bot, pondDay: pondDay
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
