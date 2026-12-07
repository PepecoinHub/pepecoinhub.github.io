// POND CURLING: the physics, step by step. The server runs the very same steps in PL/pgSQL
// (games.curl_sim in games/supabase/update_curling.sql) and its result is the one that counts; the page runs
// this copy to replay a round. Both use only + - * / and sqrt on doubles, in the same order, so they land on
// the same numbers (tests/curling-parity.test.mjs checks it). Change one, change the other.
(function (root) {
  'use strict';
  var W = 520, H = 640, FR = 14, MAXV = 9.5, SPINK = 0.003, FX0 = 30, FX1 = 490, MAXF = 2400;   // 520 wide since 7 Dec 2026 (was 400)
  var PAD = { x: 260, y: 215, r: 112 };
  var RINGS = [[30, 5], [70, 3], [112, 1]];            // radius, points; closest frog on the lily: +2
  var LAUNCH = [[190, 588], [330, 588]];                // side 0 (the challenger) left, side 1 right
  var SPIN = [-1.6, -1, 0, 1, 1.6];                     // spin buttons -2..2

  function dist(x, y) { return Math.sqrt(x * x + y * y); }

  // board: [[side, x, y], ...] (frogs left from earlier rounds); shots: [[vx, vy, spin], [vx, vy, spin]]
  function setup(board, shots) {
    var f = (board || []).map(function (b) { return { p: b[0], x: b[1], y: b[2], vx: 0, vy: 0, s: 0, alive: true }; });
    for (var p = 0; p < 2; p++) {
      var s = shots[p];
      f.push({ p: p, x: LAUNCH[p][0], y: LAUNCH[p][1], vx: s[0], vy: s[1], s: SPIN[s[2] + 2], alive: true, fresh: true });
    }
    return f;
  }

  // one frame (three substeps); hit(x, y, strength) and out(frog) are optional, for the picture only.
  // Returns true while something still moves.
  function step(f, hit, out) {
    var n = f.length, i, j, k, a, b;
    for (k = 0; k < 3; k++) {
      for (i = 0; i < n; i++) { a = f[i]; if (a.alive) { a.x = a.x + a.vx / 3; a.y = a.y + a.vy / 3; } }
      for (i = 0; i < n - 1; i++) for (j = i + 1; j < n; j++) {
        a = f[i]; b = f[j];
        if (!a.alive || !b.alive) continue;
        var dx = b.x - a.x, dy = b.y - a.y, d = dist(dx, dy);
        if (d < 28 && d !== 0) {
          var nx = dx / d, ny = dy / d, ov = (28 - d) / 2;
          a.x = a.x - nx * ov; a.y = a.y - ny * ov; b.x = b.x + nx * ov; b.y = b.y + ny * ov;
          var rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rel > 0) {
            var J = rel * 0.93;
            a.vx = a.vx - J * nx; a.vy = a.vy - J * ny; b.vx = b.vx + J * nx; b.vy = b.vy + J * ny;
            a.s = a.s * 0.3; b.s = b.s * 0.3;
            if (hit) hit((a.x + b.x) / 2, (a.y + b.y) / 2, rel);
          }
        }
      }
      for (i = 0; i < n; i++) {
        a = f[i];
        if (a.alive && (a.x < FX0 || a.x > FX1 || a.y < -FR || a.y > H + FR)) { a.alive = false; if (out) out(a); }
      }
    }
    var moving = false;
    for (i = 0; i < n; i++) {
      a = f[i]; if (!a.alive) continue;
      var v = dist(a.vx, a.vy);
      if (v < 0.04) { a.vx = 0; a.vy = 0; a.s = 0; continue; }
      if (a.s !== 0) {
        var acc = a.s * SPINK * Math.min(1, v), ox = a.vx, oy = a.vy;
        a.vx = ox + -oy / v * acc; a.vy = oy + ox / v * acc;
      }
      a.vx = a.vx * 0.986; a.vy = a.vy * 0.986; moving = true;
      if (dist(a.x - PAD.x, a.y - PAD.y) < PAD.r) { a.vx = a.vx * 0.997; a.vy = a.vy * 0.997; }
    }
    return moving;
  }

  // points on the lily for each side, and the index (in f) of the frog closest to the middle (+2), or -1
  function score(f) {
    var s = [0, 0], best = -1, bd = 1e9;
    f.forEach(function (a, i) {
      if (a.alive === false) return;
      var d = dist(a.x - PAD.x, a.y - PAD.y);
      for (var r = 0; r < RINGS.length; r++) if (d <= RINGS[r][0]) { s[a.p] += RINGS[r][1]; break; }
      if (d <= PAD.r && d < bd) { bd = d; best = i; }
    });
    if (best >= 0) s[f[best].p] += 2;
    return { score: s, best: best };
  }

  // the whole round at once: { board, score, best (index in board), frames }
  function run(board, shots) {
    var f = setup(board, shots), n = 0;
    while (n < MAXF) { n++; if (!step(f)) break; }
    var left = f.filter(function (a) { return a.alive; });
    var sc = score(left);
    return { board: left.map(function (a) { return [a.p, a.x, a.y]; }), score: sc.score, best: sc.best, frames: n };
  }

  // a shot the server accepts (the same rule as games.curl_check)
  function shotOk(vx, vy, spin) {
    var v = dist(vx, vy);
    return isFinite(vx) && isFinite(vy) && v >= 0.3 && v <= MAXV + 1e-9 && [-2, -1, 0, 1, 2].indexOf(spin) >= 0;
  }

  var api = { W: W, H: H, FR: FR, MAXV: MAXV, PAD: PAD, RINGS: RINGS, LAUNCH: LAUNCH, SPIN: SPIN, FX0: FX0, FX1: FX1, MAXF: MAXF,
              setup: setup, step: step, score: score, run: run, shotOk: shotOk, dist: dist };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.CurlSim = api;
})(this);
