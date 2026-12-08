// POND GOLF (owner, 2026-12-07): 3 new holes every pond day (from midnight Warsaw time), the same for everyone.
// The first round of the day is ranked, practice is unlimited. A round is checked on the server (Edge Function
// golf-round replays every shot with golf-engine.js) and then it can be posted to LAN Party as a challenge.
// ?r=<round id> plays the same holes against that round: its ball shows as a ghost after each hole.
(function () {
  'use strict';
  var N = window.PondNet, G = window.PondGolf, $ = function (id) { return document.getElementById(id); };
  var CFG = window.PEP_GRY || {};
  var cv = $('cv'), cx = cv.getContext('2d'), GW = G.GW, GH = G.GH, B = G.B, R = G.R;
  var EMO = { hio: 'pepe_feels_good_man', ez: 'pepe_easy_ez', ok: 'pepe_feels_ok_man', cope: 'pepe_copium', cry: 'pepe_cry', rain: 'pepe_feels_rain_man', cringe: 'pepe_cringe_2', smug: 'apu_smug', hyped: 'peepo_hyped', clap: 'peepo_clap' };
  var ART = ['ball', 'duck', 'fairway', 'fairway_snow', 'fence', 'fence_snow', 'flag', 'frogrock', 'green', 'log', 'mushroom', 'reeds', 'rock', 'rough', 'rough_snow', 'sand', 'snowman', 'tee', 'tree', 'water'];
  var IMG = {}, artLeft = ART.length;
  ART.forEach(function (k) {
    var im = new Image(); im.onload = im.onerror = function () { if (--artLeft === 0 && course) { bg = paint(course.holes[hi]); } }; im.src = 'img/golf/' + k + '.webp'; IMG[k] = im;
  });
  var artOk = function () { return artLeft === 0 && ART.every(function (k) { return IMG[k].naturalWidth > 0; }); };

  var me = null, course = null, day = '', hi = 0, holeShots = [], round = [], scores = [], strokes = 0, ball = null, bg = null;
  var anim = null, sink = null, fx = [], shake = 0, aim = null, ghost = null, done = false, ranked = true, vs = null, rival = null, sent = null;
  var params = new URLSearchParams(location.search), vsId = /^[0-9a-f-]{36}$/i.test(params.get('r') || '') ? params.get('r') : null;

  // ---------- small helpers ----------
  function status(t) { $('status').textContent = t; }
  function who() { $('who').textContent = me ? (me.name || 'Frog') + (me.discord ? ' ✓' : ' (guest)') : 'not logged on'; }
  function caddie(t) { $('caddie').textContent = 'Caddie Apu: ' + t; }
  var popT = null;
  function pop(k, big, small) {
    var el = $('pop'); el.replaceChildren();
    var im = new Image(); im.src = '../meme/emotes/' + EMO[k] + '.webp'; im.alt = ''; el.appendChild(im);
    el.appendChild(N.mk('b', null, big)); if (small) el.appendChild(N.mk('small', null, small));
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(popT); popT = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }
  function scoreName(s, par) {
    return s === 1 ? ['hio', 'FEELS GOOD MAN', 'Hole in one!'] : s <= par - 2 ? ['hyped', 'EAGLE?!', 'Pepe is shaking'] : s === par - 1 ? ['ez', 'EZ. FROGGIE!', 'One under par'] :
      s === par ? ['ok', 'COMFY PAR', 'Feels ok man'] : s === par + 1 ? ['cope', 'COPIUM', 'Bogey, still fine'] : ['cry', 'SADGE', (s - par) + ' over par'];
  }
  function xmas() { var t = null; try { t = localStorage.getItem('pond-golf-skin'); } catch (e) {} return t ? t === 'snow' : new Date().getMonth() === 11; }
  function hud() {
    $('h-n').textContent = String(hi + 1); $('h-s').textContent = String(strokes);
    $('h-t').textContent = String(scores.reduce(function (a, b) { return a + b; }, 0));
    var m = $('mode'); m.textContent = ranked ? (vs ? 'Challenge · ranked' : 'Ranked round') : vs ? 'Challenge · practice' : 'Practice';
    m.classList.toggle('practice', !ranked);
  }

  // ---------- painting the course (once per hole) ----------
  function sprite(x, k, px, py, w, h, rot) { var im = IMG[k]; if (!im || !im.naturalWidth) return; x.save(); x.translate(px, py); if (rot) x.rotate(rot); x.drawImage(im, -w / 2, -h / 2, w, h); x.restore(); }
  function pat(x, k, sc) { var p = x.createPattern(IMG[k], 'repeat'); if (p && p.setTransform && window.DOMMatrix) p.setTransform(new DOMMatrix().scale(sc)); return p; }
  function shadow(x, px, py, rx, ry) { x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(px + 3, py + 4, rx, ry, 0, 0, 7); x.fill(); }
  function paint(h) {
    var c = document.createElement('canvas'); c.width = GW; c.height = GH;
    var x = c.getContext('2d'), r = G.rng(G.hash('paint' + day + h.n)), xm = xmas(), ok = artOk();
    var line = function () { x.beginPath(); h.path.forEach(function (p, i) { if (i) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); }); };
    x.fillStyle = ok ? pat(x, xm ? 'rough_snow' : 'rough', 0.5) : '#2f6a2c'; x.fillRect(0, 0, GW, GH);
    x.fillStyle = 'rgba(0,35,10,.22)'; x.fillRect(0, 0, GW, GH);
    x.lineCap = 'round'; x.lineJoin = 'round';
    line(); x.lineWidth = h.fw * 2 + 8; x.strokeStyle = 'rgba(0,0,0,.16)'; x.stroke();
    line(); x.lineWidth = h.fw * 2; x.strokeStyle = ok ? pat(x, xm ? 'fairway_snow' : 'fairway', 0.5) : '#5aa64e'; x.stroke();
    x.beginPath(); x.arc(h.cup.x, h.cup.y, h.greenR + 4, 0, 7); x.fillStyle = 'rgba(0,0,0,.14)'; x.fill();
    x.beginPath(); x.arc(h.cup.x, h.cup.y, h.greenR, 0, 7); x.fillStyle = ok ? pat(x, 'green', 0.4) : '#7cc96a'; x.fill();
    x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.35)'; x.stroke();
    h.sand.forEach(function (s) { x.beginPath(); x.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, 7); x.fillStyle = ok ? pat(x, 'sand', 0.5) : '#e6cf8f'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(140,105,50,.45)'; x.stroke(); });
    h.slopes.forEach(function (s) {
      x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(s.x, s.y, s.w, s.h); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 2.5;
      var d = G.DIR[s.d];
      for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) {
        x.save(); x.translate(s.x + s.w * (i + 0.5) / 3, s.y + s.h * (j + 0.5) / 2); x.transform(d[0], d[1], -d[1], d[0], 0, 0);
        x.beginPath(); x.moveTo(-7, -7); x.lineTo(2, 0); x.lineTo(-7, 7); x.moveTo(1, -7); x.lineTo(10, 0); x.lineTo(1, 7); x.stroke(); x.restore();
      }
    });
    if (h.water) {
      var w = h.water; x.beginPath(); if (x.roundRect) x.roundRect(w.x, w.y, w.w, w.h, 16); else x.rect(w.x, w.y, w.w, w.h);
      x.fillStyle = ok ? pat(x, 'water', 0.5) : '#2a6fb0'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#cfe7b8'; x.stroke();
      if (ok) sprite(x, 'duck', w.x + w.w * 0.7, w.y + w.h * 0.45, 26, 27);
    }
    // decorations in the tall grass (only for looks: the ball rolls through them)
    if (ok) {
      var deco = xm ? ['tree', 'snowman', 'reeds', 'frogrock'] : ['reeds', 'mushroom', 'frogrock', 'reeds'], placed = 0;
      var SZ = { tree: [34, 44], snowman: [24, 34], reeds: [20, 34], mushroom: [20, 20], frogrock: [28, 30] };
      for (var t = 0; t < 60 && placed < 5; t++) {
        var p = { x: B + 20 + r() * (GW - 2 * B - 40), y: B + 24 + r() * (GH - 2 * B - 40) }, clear = true;
        for (var i = 0; i < h.path.length - 1; i++) if (G.segDist(p, h.path[i], h.path[i + 1]) < h.fw + 22) clear = false;
        if (G.len(p.x - h.cup.x, p.y - h.cup.y) < h.greenR + 30) clear = false;
        if (h.water && p.x > h.water.x - 24 && p.x < h.water.x + h.water.w + 24 && p.y > h.water.y - 24 && p.y < h.water.y + h.water.h + 24) clear = false;
        if (!clear) continue;
        var k = deco[placed % deco.length]; sprite(x, k, p.x, p.y, SZ[k][0], SZ[k][1]); placed++;
      }
    }
    h.logs.forEach(function (w) {
      var v = w.h > w.w; shadow(x, w.x + w.w / 2, w.y + w.h / 2, v ? 8 : w.w / 2, v ? w.h / 2 : 8);
      if (ok) sprite(x, 'log', w.x + w.w / 2, w.y + w.h / 2, (v ? w.h : w.w) + 4, 16, v ? Math.PI / 2 : 0); else { x.fillStyle = '#7a4f2c'; x.fillRect(w.x, w.y, w.w, w.h); }
    });
    h.rocks.forEach(function (c) { shadow(x, c.x, c.y, c.r, c.r * 0.8); if (ok) sprite(x, 'rock', c.x, c.y, c.r * 2 + 4, c.r * 2 + 2); else { x.fillStyle = '#6f7772'; x.beginPath(); x.arc(c.x, c.y, c.r, 0, 7); x.fill(); } });
    // the frame: wood with the fence strip
    x.fillStyle = '#6b4a2b'; x.fillRect(0, 0, GW, B); x.fillRect(0, GH - B, GW, B); x.fillRect(0, 0, B, GH); x.fillRect(GW - B, 0, B, GH);
    if (ok) {
      var f = IMG[xm ? 'fence_snow' : 'fence'], fw = 240;
      for (var X = 0; X < GW; X += fw) { x.drawImage(f, X, 0, fw, B); x.drawImage(f, X, GH - B, fw, B); }
      [0, 1].forEach(function (side) { x.save(); x.translate(side ? GW : B, 0); x.rotate(Math.PI / 2); for (var Y = 0; Y < GH; Y += fw) x.drawImage(f, Y, 0, fw, B); x.restore(); });
      sprite(x, 'tee', h.tee.x, h.tee.y, 26, 26);
    } else { x.fillStyle = '#d9c79a'; x.fillRect(h.tee.x - 12, h.tee.y - 12, 24, 24); }
    return c;
  }

  // ---------- drawing every frame ----------
  function aimVec() {
    var dx = aim.sx - aim.cx, dy = aim.sy - aim.cy, d = Math.sqrt(dx * dx + dy * dy), W = cv.getBoundingClientRect().width || GW, p = Math.min(1, d / (W * 0.3));
    return { p: p, ux: d ? dx / d : 0, uy: d ? dy / d : 0 };
  }
  function draw() {
    if (!course) return;
    var h = course.holes[hi];
    cx.save(); if (shake > 0) cx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    if (bg) cx.drawImage(bg, 0, 0); else { cx.fillStyle = '#2f6a2c'; cx.fillRect(0, 0, GW, GH); }
    var fy = sink && sink.t > 0.45 ? -Math.abs(Math.sin((sink.t - 0.45) * 14)) * 10 * Math.max(0, 1.3 - sink.t) : 0;
    if (IMG.flag.naturalWidth) cx.drawImage(IMG.flag, h.cup.x - 12, h.cup.y - 45 + fy, 27, 51);
    else { cx.fillStyle = '#111'; cx.beginPath(); cx.arc(h.cup.x, h.cup.y, 6, 0, 7); cx.fill(); }
    if (ghost) {
      cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.setLineDash([5, 5]); cx.lineWidth = 2;
      ghost.forEach(function (p) { cx.beginPath(); p.forEach(function (q, i) { if (i) cx.lineTo(q[0], q[1]); else cx.moveTo(q[0], q[1]); }); cx.stroke(); });
      cx.setLineDash([]);
    }
    if (anim && anim.trail.length > 1) {
      cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 3; cx.beginPath();
      anim.trail.forEach(function (q, i) { if (i) cx.lineTo(q[0], q[1]); else cx.moveTo(q[0], q[1]); }); cx.stroke();
    }
    if (aim) {
      var a = aimVec(), len = 24 + a.p * 150, col = 'hsl(' + Math.round(115 - 115 * a.p) + ',95%,55%)';
      for (var k = 1; k <= 9; k++) { var t = k / 9; cx.fillStyle = col; cx.globalAlpha = 1 - t * 0.6; cx.beginPath(); cx.arc(ball.x + a.ux * len * t, ball.y + a.uy * len * t, 2 + a.p * 2.5 * (1 - t), 0, 7); cx.fill(); }
      cx.globalAlpha = 1; cx.lineWidth = 5; cx.strokeStyle = 'rgba(0,0,0,.35)'; cx.beginPath(); cx.arc(ball.x, ball.y, 17, 0, 7); cx.stroke();
      cx.strokeStyle = col; cx.beginPath(); cx.arc(ball.x, ball.y, 17, -Math.PI / 2, -Math.PI / 2 + a.p * 6.283); cx.stroke();
      var lbl = a.p > 0.97 ? 'FULL SEND' : Math.round(a.p * 100) + '%';
      cx.font = 'bold 14px Tahoma, sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 3; cx.strokeStyle = '#0b1d12'; cx.strokeText(lbl, ball.x, ball.y - 26); cx.fillStyle = '#fff'; cx.fillText(lbl, ball.x, ball.y - 26);
    }
    var s = ball.s == null ? 1 : ball.s;
    if (s > 0) {
      cx.fillStyle = 'rgba(0,0,0,.3)'; cx.beginPath(); cx.ellipse(ball.x + 2 * s, ball.y + 3 * s, R * s, R * 0.7 * s, 0, 0, 7); cx.fill();
      if (IMG.ball.naturalWidth) cx.drawImage(IMG.ball, ball.x - (R + 1) * s, ball.y - (R + 1) * s, (2 * R + 2) * s, (2 * R + 2) * s);
      else { cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(ball.x, ball.y, R * s, 0, 7); cx.fill(); }
    }
    fx.forEach(function (p) { cx.globalAlpha = Math.max(0, p.life); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); });
    cx.globalAlpha = 1; cx.restore();
  }
  function burst(x, y, n, cols) {
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = 60 + Math.random() * 180; fx.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 1, c: cols[i % cols.length], r: 2 + Math.random() * 3 }); }
  }

  // ---------- the round ----------
  function startHole() {
    var h = course.holes[hi];
    bg = paint(h); ball = { x: h.tee.x, y: h.tee.y, s: 1 }; strokes = 0; holeShots = []; ghost = null; anim = null; sink = null; aim = null;
    $('h-name').textContent = 'Hole ' + (hi + 1) + ': ' + h.name + ' · par ' + h.par;
    caddie(['easy one, fren.', 'mind the water, I can’t swim.', 'last hole. No pressure. Lots of pressure.'][hi]);
    hud();
  }
  function startRound() {
    hi = 0; round = []; scores = []; done = false; sent = null; $('end').hidden = true;
    startHole();
    $('tip').hidden = false;
  }
  function finishHole(picked) {
    var h = course.holes[hi];
    round.push(holeShots); scores.push(strokes); hud();
    var sn = scoreName(strokes, h.par);
    if (picked) pop('cry', 'PICKED UP', strokes + ' strokes · next hole');
    else pop(sn[0], sn[1], strokes + ' stroke' + (strokes > 1 ? 's' : '') + ' · ' + sn[2]);
    // the rival's ball on this hole, as a dashed ghost line (only now, after you played it)
    if (rival && rival.shots && rival.shots[hi]) {
      var g = G.playHole(h, rival.shots[hi], true);
      if (g) { ghost = g.paths.map(function (p) { return p.path; }); caddie(rival.nick + ' took ' + g.strokes + ' here. Dashed line = their ball.'); }
    }
    setTimeout(function () {
      if (hi < 2) { hi++; startHole(); }
      else endRound();
    }, ghost ? 3200 : 2400);
  }
  function shoot(vx, vy) {
    var h = course.holes[hi], v = { x: G.q(vx), y: G.q(vy) };
    if (!G.okShot(v)) return;
    var res = G.shot(h, { x: ball.x, y: ball.y }, v, true);
    holeShots.push([v.x, v.y]); strokes++; ghost = null; hud();
    anim = { res: res, i: 0, t: 0, trail: [] };
    $('tip').hidden = true;
  }
  function settle() {
    var h = course.holes[hi], res = anim.res; anim = null;
    if (res.end === 'water') {
      strokes++; burst(res.wx, res.wy, 26, ['#bfe6ff', '#ffffff', '#5ab8ff']); pop('rain', 'GLUB GLUB', '+1 stroke · back you go');
      ball.x = res.x; ball.y = res.y; caddie('frogs can swim. Balls can’t.'); hud();
    } else if (res.end === 'cup') {
      sink = { t: 0, x: ball.x, y: ball.y };
      return;
    } else {
      ball.x = res.x; ball.y = res.y;
      if (G.surfAt(h, ball) === 'sand') { pop('cringe', 'BEACH DAY', 'stuck in the sand, fren'); caddie('hit it harder, sand eats the ball.'); }
      else if (strokes >= h.par + 2) caddie('monkaS. We don’t talk about this hole.');
      else caddie(['nice.', 'not bad, fren.', 'comfy.', 'okay okay.'][strokes % 4]);
    }
    if (holeShots.length >= G.MAX_SHOTS) { strokes++; finishHole(true); }
  }
  function tick(dt) {
    fx.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt * 0.9; });
    fx = fx.filter(function (p) { return p.life > 0; }); shake = Math.max(0, shake - dt * 30);
    if (sink) {
      var h = course.holes[hi]; sink.t += dt; var k = Math.min(1, sink.t / 0.45);
      ball.x = sink.x + (h.cup.x - sink.x) * k + Math.sin(k * 12) * 3 * (1 - k); ball.y = sink.y + (h.cup.y - sink.y) * k + Math.cos(k * 12) * 3 * (1 - k); ball.s = 1 - k;
      if (sink.t >= 0.45 && !sink.boom) { sink.boom = true; burst(h.cup.x, h.cup.y, 46, ['#ffd54a', '#5dff7a', '#ffffff', '#ff7aa8']); shake = 6; finishHole(false); }
      if (sink.t > 1.4) sink = null;
      return;
    }
    if (!anim) return;
    // the shot was worked out already (the same steps the server runs); here it is only played back, 2 steps a point
    anim.t += dt * 60; var path = anim.res.path;
    while (anim.i < anim.t && anim.i < path.length - 1) { anim.i++; if (anim.i % 2 === 0) anim.trail.push(path[anim.i]); }
    var pt = path[Math.min(anim.i, path.length - 1)]; ball.x = pt[0]; ball.y = pt[1];
    if (anim.i >= path.length - 1) settle();
  }
  var last = 0;
  function loop(now) { var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; tick(dt); draw(); requestAnimationFrame(loop); }

  // ---------- aiming: press anywhere, pull back, let go ----------
  cv.addEventListener('pointerdown', function (e) {
    if (!course || anim || sink || done || hi >= 3 || round.length > hi) return;
    aim = { sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!aim) return; aim.cx = e.clientX; aim.cy = e.clientY; var a = aimVec();
    caddie(a.p > 0.97 ? 'FULL SEND?! 😳' : a.p > 0.7 ? 'that’s a lot of power, fren.' : a.p > 0.3 ? 'looks good.' : 'gentle tap…');
  });
  cv.addEventListener('pointerup', function () {
    if (!aim) return; var a = aimVec(); aim = null; if (a.p < 0.04) return;
    var sp = G.VMIN + a.p * (G.VMAX - G.VMIN) - 0.02;
    shoot(a.ux * sp, a.uy * sp);
  });
  cv.addEventListener('pointercancel', function () { aim = null; });

  // ---------- the end of a round: save it, show the rank, challenge the chat ----------
  function total() { return scores.reduce(function (a, b) { return a + b; }, 0); }
  function endRound() {
    done = true; var t = total(), par = course.par;
    $('end').hidden = false; $('end-msg').textContent = ''; $('end-act').replaceChildren();
    var diff = t - par, txt = diff === 0 ? 'even par' : diff < 0 ? (-diff) + ' under par' : diff + ' over par';
    $('end-t').replaceChildren(document.createTextNode('Round done: '), N.mk('b', null, String(t)), document.createTextNode(' strokes (' + txt + ', par ' + par + ').'));
    if (rival) {
      var w = t < rival.strokes, tie = t === rival.strokes;
      pop(w ? 'clap' : tie ? 'smug' : 'cry', w ? 'YOU WIN' : tie ? 'TIE' : rival.nick.toUpperCase() + ' WINS', t + ' vs ' + rival.strokes);
    }
    if (ranked || vs) save(); else practiceDone();
  }
  function practiceDone() {
    $('end-msg').textContent = '';
    addBtn('↺ Play again', function () { startRound(); });
    addBtn('🏆 Leaderboard', function () { tab('board'); });
  }
  function addBtn(label, fn, go) { var b = N.mk('button', go ? 'go' : null, label); b.type = 'button'; b.addEventListener('click', fn); $('end-act').appendChild(b); return b; }
  function save() {
    if (sent) return;
    N.session().then(function (s) {
      me = N.me(s); who();
      if (!me) {
        $('end-msg').textContent = 'Log on (guest or Discord) to save this round. It waits here.';
        addBtn('Log On to the Pond', function () { N.open('logon'); }, true);
        return;
      }
      if (!me.discord && !me.name) {
        $('nick-row').hidden = false;
        if (!$('nick').value) $('end-msg').textContent = 'Pick a name for the leaderboard.';
        addBtn('Save my round', function () {
          var n = N.cleanNick($('nick').value); if (!N.nickOk(n)) { $('end-msg').textContent = N.NICK_RULE; return; }
          try { localStorage.setItem('pepgry-nick', n); } catch (e) {}
          me.name = n; $('nick-row').hidden = true; $('end-act').replaceChildren(); send(s);
        }, true);
        return;
      }
      send(s);
    });
  }
  function send(s) {
    status('Saving your round…'); $('end-msg').textContent = '';
    fetch(CFG.supabaseUrl + '/functions/v1/golf-round', {
      method: 'POST', headers: { apikey: CFG.supabaseKey, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ day: day, shots: round, nick: me.name || '', vs: vs ? vs.id : null })
    }).then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { if (!r.ok || !j || !j.ok) throw new Error((j && j.message) || 'The pond did not answer.'); return j.round; }); })
      .then(function (rd) {
        sent = rd; status(rd.ranked ? 'Ranked round saved.' : 'Round saved.');
        var t = N.mk('p', 'gf-score');
        t.textContent = rd.ranked ? 'Saved as your ranked round: #' + rd.rank + ' today.' : 'Saved. Your ranked round today was already in, so this one is practice.';
        $('end-t').after(t);
        ranked = false; hud();
        var post = addBtn('📣 Challenge the chat', function () { challenge(rd, post); }, true);
        addBtn('↺ Practice again', function () { startRound(); });
        addBtn('🏆 Leaderboard', function () { tab('board'); });
        if (!N.framed) $('end-act').appendChild(N.shareRow({ text: 'I shot ' + rd.strokes + ' on today’s Pond Golf (par ' + course.par + '). Beat me, fren ⛳', url: 'https://pepecoinhub.com/meme/#golf=' + rd.id }, 'Share the challenge'));
        loadBoard();
      }, function (err) {
        status('Not saved.'); $('end-msg').textContent = err.message;
        addBtn('Try again', function () { $('end-act').replaceChildren(); save(); }, true);
        addBtn('↺ Play again', function () { startRound(); });
      });
  }
  function challenge(rd, b) {
    if (N.framed) {
      try { window.parent.postMessage({ type: 'pondos-open', open: 'golf-post', id: rd.id, strokes: rd.strokes }, location.origin); } catch (e) {}
      b.disabled = true; b.textContent = '✓ Posted to LAN Party';
      return;
    }
    N.copy('https://pepecoinhub.com/meme/#golf=' + rd.id).then(function () { b.textContent = 'Link copied ✓'; }, function () { b.textContent = 'Copy failed'; });
  }

  // ---------- leaderboard ----------
  function loadBoard() {
    return N.rpc('gry_golf_board', { p_day: day }).then(function (bd) {
      var ol = $('b-list'); ol.replaceChildren();
      (bd.top || []).forEach(function (r, i) {
        var li = N.mk('li', r.me ? 'gf-me' : null); li.appendChild(N.mk('b', null, String(i + 1)));
        li.appendChild(N.mk('span', null, r.nick + (r.verified ? ' ✓' : '') + (r.me ? ' (you)' : ''))); li.appendChild(N.mk('b', null, String(r.strokes)));
        ol.appendChild(li);
      });
      if (!ol.children.length) ol.appendChild(N.mk('li', 'muted', 'Nobody played today’s course yet. Be the first frog.'));
      $('b-mine').textContent = bd.mine ? 'Your ranked round: ' + bd.mine.strokes + ' strokes, #' + bd.mine.rank + ' of ' + bd.players + '.' : bd.players + ' frog' + (bd.players === 1 ? '' : 's') + ' played today.';
      if (bd.mine && !done && round.length === 0 && !vs) { ranked = false; hud(); }
      // with no challenge, the ghost is today's leader (or the bot frog when nobody played)
      if (!vs && (!rival || rival.bot) && bd.top && bd.top[0] && !bd.top[0].me) N.rpc('gry_golf_round', { p_id: bd.top[0].id }).then(function (r) { if (r && r.day === day && !vs) rival = { nick: r.nick, strokes: r.strokes, shots: r.shots }; }, function () {});
      return bd;
    }, function () { $('b-list').replaceChildren(N.mk('li', 'muted', 'The leaderboard is not there yet. Try again in a moment.')); });
  }

  // ---------- tabs and start ----------
  function tab(t) {
    document.querySelectorAll('.menubar [data-tab]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tab') === t)); });
    ['play', 'board', 'help'].forEach(function (k) { $('tab-' + k).hidden = k !== t; });
    if (t === 'board') loadBoard();
  }
  document.querySelectorAll('.menubar [data-tab]').forEach(function (b) { b.addEventListener('click', function () { tab(b.getAttribute('data-tab')); }); });
  $('restart').addEventListener('click', function () { if (anim || sink) return; startRound(); caddie('fresh start. Tee it up, fren.'); });
  $('skin').checked = xmas();
  $('skin').addEventListener('change', function () { try { localStorage.setItem('pond-golf-skin', $('skin').checked ? 'snow' : 'grass'); } catch (e) {} if (course) bg = paint(course.holes[hi]); });

  function begin(d) {
    day = d; course = G.course(day);
    $('gf-head').textContent = (day === G.pondDay() ? 'Today’s course' : 'Course of ' + day) + ' · par ' + course.par;
    status(course.holes.map(function (h) { return h.name; }).join(' · '));
    startRound();
    if (!rival) { var bt = [0, 1, 2].map(function (k) { return G.bot(course.holes[k], 'ghost' + day + k); }); rival = { nick: 'Ghost frog', strokes: bt.reduce(function (a, b) { return a + b.strokes; }, 0), shots: bt.map(function (b) { return b.shots; }), bot: true }; }
    loadBoard();
  }
  N.session().then(function (s) { me = N.me(s); who(); if (me && me.name) $('nick').value = me.name; });
  window.addEventListener('focus', function () { if (!me) N.session().then(function (s) { me = N.me(s); who(); if (me && done && !sent) { $('end-act').replaceChildren(); save(); } }); });
  if (vsId) {
    N.rpc('gry_golf_round', { p_id: vsId }).then(function (r) {
      if (!r || !r.id) throw new Error('gone');
      if (!r.open) { $('vs').hidden = false; $('vs').textContent = 'That challenge is on an old course. Here is today’s.'; begin(G.pondDay()); return; }
      vs = r; rival = { nick: r.nick, strokes: r.strokes, shots: r.shots };
      $('vs').hidden = false; $('vs').replaceChildren(document.createTextNode('⛳ Challenge: beat '), N.mk('b', null, r.nick + ' · ' + r.strokes + ' strokes'), document.createTextNode(' on the same holes. Their ball shows after each hole.'));
      begin(r.day);
    }).catch(function () { $('vs').hidden = false; $('vs').textContent = 'That challenge is gone. Here is today’s course.'; begin(G.pondDay()); });
  } else begin(G.pondDay());
  requestAnimationFrame(loop);
})();
