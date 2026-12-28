// POND CURLING (games/supabase/update_curling.sql). Two frogs, three rounds, never online together.
// The page never holds the other frog's shot of a round that is still open: the server returns both shots of a
// round only after it is played, and only to the two frogs. The physics (curling-sim.js) is the same as the
// server's, so a replay here ends where the server says; the server's board is taken at the end anyway.
(function () {
  'use strict';
  var N = window.PondNet, S = window.CurlSim, mk = N.mk, $ = function (id) { return document.getElementById(id); };
  var W = S.W, H = S.H, FR = S.FR, PAD = S.PAD, FX0 = S.FX0, FX1 = S.FX1, LAUNCH = S.LAUNCH;
  var COL = ['#6bdc5a', '#ffc23d'], DARK = ['#2f7a2a', '#a8700a'];
  var SPIN_NAME = { '-2': 'strong left', '-1': 'light left', '0': 'straight', '1': 'light right', '2': 'strong right' };
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PXF = '"Silkscreen", "VT323", "Lucida Console", monospace';

  var me = null, busy = false;
  // ?gadget=1: the CURLING tab of the small POND DUELS window on the PondOS desktop: your matches that wait for
  // you and the newest open challenges; everything opens the full game window
  var GADGET = /[?&]gadget=1(&|$)/.test(location.search);
  if (GADGET) N.gadget();
  // what the arena shows: m = the match (or null for a new challenge), mode = aim | replay | wait | final | public
  var G = { m: null, mode: 'idle', kind: null, side: 0, board: [], frogs: [], aim: null, spin: 0, names: ['', ''], replay: null, poll: null, frogWatch: null };

  var ERR = {
    signin: 'Log on first, fren.', shot: 'That shot is not allowed. Pull back a little and try again.',
    open_limit: 'You already have 3 open challenges. Wait for a taker, or cancel one in My Matches.',
    day_limit: 'That is 10 new challenges today. The frogs need to rest. Back tomorrow (UTC).',
    busy: 'The pond is busy. Try again in a few minutes.', expired: 'Too late: this challenge expired. No win, no loss.',
    taken: 'Somebody else got there first.', self: 'You cannot take your own challenge.',
    invite: 'This rematch is for somebody else.', missing: 'That match is gone.', rematch: 'That rematch is not possible.',
    already: 'Your shot for this round is already in.', round: 'That round is already played. Here is the latest.',
    over: 'This match is already over.'
  };
  function errText(r) { return (r && r.error === 'nick' && r.message) || ERR[r && r.error] || 'Something went wrong. Try again.'; }
  function status(t) { $('status').textContent = t; }
  function say(t) { $('say').textContent = t || ''; }

  // ---------- tabs ----------
  var TABS = ['open', 'create', 'mine', 'help', 'game'];
  function show(tab) {
    if (tab !== 'game') stopArena();
    TABS.forEach(function (t) { var el = $('tab-' + t); if (el) el.hidden = t !== (tab === 'create' ? 'game' : tab); });
    $('leaders').hidden = tab !== 'open';
    if (tab !== 'mine') $('posted').hidden = true;
    document.querySelectorAll('.menubar [data-tab]').forEach(function (b) {
      var on = b.dataset.tab === tab || (tab === 'game' && b.dataset.tab === (G.kind === 'create' ? 'create' : 'mine'));
      b.setAttribute('aria-pressed', String(on));
    });
    bellPaint(tab);
    $('signin').hidden = !!me || !(tab === 'create' || tab === 'mine');
    if (tab === 'open' && !GADGET) { loadOpen(); loadLeaders(); }
    if (tab === 'mine') loadMine();
  }
  document.querySelectorAll('.menubar [data-tab]').forEach(function (b) {
    b.addEventListener('click', function () { if (b.dataset.tab === 'create') startCreate(); else show(b.dataset.tab); });
  });
  $('open-new').addEventListener('click', function () { if (GADGET) N.open('curling', 'new'); else startCreate(); });
  $('logon').addEventListener('click', function () { N.open('logon'); });

  // ---------- the pond, drawn at half size and doubled without smoothing: a light pixel look ----------
  // (owner, 7 Dec 2026: was 300x480 blown up 2.67x, too blocky and rough)
  var cv = $('cv'), m2 = cv.getContext('2d');
  var off = document.createElement('canvas'); off.width = W; off.height = H;
  var ctx = off.getContext('2d');
  var crowd = [];
  for (var ci = 0; ci < 14; ci++) { crowd.push({ x: 15, y: 70 + ci * 38, c: ci % 3 }); crowd.push({ x: W - 15, y: 89 + ci * 38, c: (ci + 1) % 3 }); }
  var ripples = []; for (var ri = 0; ri < 10; ri++) ripples.push({ x: FX0 + 20 + (ri * 97) % (FX1 - FX0 - 40), y: (ri * 173 + 60) % H, r: 8 + (ri * 7) % 20 });
  var splash = [], cheer = 0;

  function circ(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  // the frogs: a little pixel-art frog seen from above (head, bulging eyes, spots, folded legs), one sprite per
  // side, drawn on the sharp canvas and turned the way it slides
  var FROG = ['...kkk.....kkk...', '..kwwwk...kwwwk..', '..kwbbk...kbbwk..', '..kGGGkkkkkGGGk..', '.kGGLLGGGGGLLGGk.',
    'kfkGLLGGGGGLLGkfk', 'kfkGGGGGDGGGGGkfk', '.kGGGDGGGGGGDGGk.', '.kGGGGGGGGGGGGGk.', '.kGGDGGGGGGGDGGk.',
    'kfkGGGGGDGGGGGkfk', 'kffkGGGGGGGGGkffk', 'kfffkkGGGGGkkfffk', '.kfffk.kkk.kfffk.', '..kkk.......kkk..'];
  var FROG_PAL = [{ G: '#5fcf4f', L: '#b4f08a', D: '#2f8a2a', f: '#3f9e37' }, { G: '#f5b52e', L: '#ffe39a', D: '#b5780c', f: '#d0901a' }];
  var SPRITES = FROG_PAL.map(function (pal) {
    var c = document.createElement('canvas'); c.width = 17; c.height = 15; var g = c.getContext('2d');
    var col = { k: '#142016', w: '#ffffff', b: '#111111', G: pal.G, L: pal.L, D: pal.D, f: pal.f };
    FROG.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (col[row[x]]) { g.fillStyle = col[row[x]]; g.fillRect(x, y, 1, 1); } });
    return c;
  });
  var SPX = 1.6;   // one sprite pixel, in pond units (the frog sits on its base disc)
  var BASE = ['rgba(28,70,32,.55)', 'rgba(90,62,10,.55)'];
  function drawFrog(x, y, p, ang, alpha) {
    m2.save(); m2.globalAlpha = alpha; m2.imageSmoothingEnabled = false;
    // the base: a disc of exactly the size the physics uses (a frog is not round, its reach is)
    m2.fillStyle = 'rgba(0,0,0,.35)'; m2.beginPath(); m2.arc(x + 1.5, y + 2.5, FR, 0, 7); m2.fill();
    m2.fillStyle = BASE[p]; m2.beginPath(); m2.arc(x, y, FR, 0, 7); m2.fill();
    m2.strokeStyle = COL[p]; m2.lineWidth = 2; m2.beginPath(); m2.arc(x, y, FR - 1, 0, 7); m2.stroke();
    m2.translate(x, y); m2.rotate(ang + Math.PI / 2);
    m2.drawImage(SPRITES[p], -8.5 * SPX, -7.5 * SPX, 17 * SPX, 15 * SPX);
    m2.restore();
  }
  function scene(now) {
    ctx.fillStyle = '#0b2f3a'; ctx.fillRect(0, 0, W, H);
    for (var y = 0; y < H; y += 16) { ctx.fillStyle = (y / 16) % 2 ? '#0d3541' : '#0b313c'; ctx.fillRect(FX0, y, FX1 - FX0, 16); }
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    ripples.forEach(function (r) { var o = REDUCED ? 0 : Math.sin(now / 900 + r.x) * 3; ctx.fillRect(r.x + o, r.y, r.r, 2); ctx.fillRect(r.x + o + 4, r.y + 4, r.r - 8, 2); });
    ctx.fillStyle = 'rgba(239,230,200,.4)'; ctx.fillRect(FX0, PAD.y - 1, FX1 - FX0, 2); ctx.fillRect(FX0, 440, FX1 - FX0, 4); ctx.fillRect(FX0, 52, FX1 - FX0, 2);
    for (var yy = 0; yy < H; yy += 20) ctx.fillRect(W / 2 - 1, yy, 2, 10);
    [[0, FX0], [FX1, W]].forEach(function (d) {
      ctx.fillStyle = '#5c3d24'; ctx.fillRect(d[0], 0, d[1] - d[0], H);
      for (var y2 = 0; y2 < H; y2 += 18) {
        ctx.fillStyle = '#4a301c'; ctx.fillRect(d[0], y2, d[1] - d[0], 2); ctx.fillStyle = '#7a5434'; ctx.fillRect(d[0], y2 + 2, d[1] - d[0], 2);
        ctx.fillStyle = '#2b1c10'; ctx.fillRect(d[0] + 4, y2 + 8, 2, 2); ctx.fillRect(d[1] - 6, y2 + 8, 2, 2);
      }
    });
    ctx.fillStyle = '#8c6a46'; ctx.fillRect(FX0 - 4, 0, 4, H); ctx.fillRect(FX1, 0, 4, H);
    crowd.forEach(function (c, i) {
      var hop = cheer > 0.05 && !REDUCED ? Math.abs(Math.sin(now / 90 + i * 1.7)) * 6 * cheer : 0, y3 = c.y - hop;
      circ(c.x + 1, c.y + 7, 6, 'rgba(0,0,0,.27)'); circ(c.x, y3, 7, ['#4fae48', '#62c25a', '#3b8f3a'][c.c]);
      ctx.fillStyle = '#fff'; ctx.fillRect(c.x - 6, y3 - 8, 4, 4); ctx.fillRect(c.x + 2, y3 - 8, 4, 4);
      ctx.fillStyle = '#000'; ctx.fillRect(c.x - 5, y3 - 7, 2, 2); ctx.fillRect(c.x + 3, y3 - 7, 2, 2);
      if (i % 4 === 1) { ctx.fillStyle = '#bbb'; ctx.fillRect(c.x + 6, y3 - 14, 2, 14); ctx.fillStyle = COL[(i >> 2) % 2]; ctx.fillRect(c.x + 8, y3 - 14, 8, 6); }
    });
    ctx.fillStyle = '#2b1c10'; ctx.fillRect(W / 2 - 90, 6, 180, 28); ctx.fillStyle = '#4a301c'; ctx.fillRect(W / 2 - 88, 8, 176, 24); ctx.fillStyle = '#ffd36b'; ctx.fillRect(W / 2 - 88, 8, 176, 2);
    circ(PAD.x + 4, PAD.y + 6, PAD.r + 6, 'rgba(0,0,0,.33)');
    ctx.fillStyle = '#2e7a38'; ctx.beginPath(); ctx.moveTo(PAD.x, PAD.y); ctx.arc(PAD.x, PAD.y, PAD.r + 6, -1.2, -1.0, true); ctx.closePath(); ctx.fill();
    circ(PAD.x, PAD.y, PAD.r, '#3f9a49'); circ(PAD.x, PAD.y, PAD.r - 6, '#47a851');
    ctx.strokeStyle = '#2e7a38'; ctx.lineWidth = 2;
    for (var a = 0; a < 6.28; a += 0.52) { ctx.beginPath(); ctx.moveTo(PAD.x + Math.cos(a) * 74, PAD.y + Math.sin(a) * 74); ctx.lineTo(PAD.x + Math.cos(a) * 104, PAD.y + Math.sin(a) * 104); ctx.stroke(); }
    circ(PAD.x, PAD.y, 70, '#efe6c8'); circ(PAD.x, PAD.y, 64, '#3f9a49');
    circ(PAD.x, PAD.y, 31, '#2e7a38'); circ(PAD.x, PAD.y, 30, '#e98fb0');
    LAUNCH.forEach(function (L) { circ(L[0] + 2, L[1] + 5, 22, 'rgba(0,0,0,.33)'); circ(L[0], L[1], 22, '#55625c'); circ(L[0], L[1], 18, '#76857f'); ctx.fillStyle = '#93a29b'; ctx.fillRect(L[0] - 12, L[1] - 12, 8, 4); });
  }
  function text(t, x, y, size, col) {
    m2.font = '700 ' + size + 'px ' + PXF; m2.textAlign = 'center'; m2.lineWidth = Math.max(2, size / 6); m2.strokeStyle = '#000';
    m2.strokeText(t, x, y); m2.fillStyle = col; m2.fillText(t, x, y);
  }

  // one picture of the pond as it is now
  function draw(now) {
    raf = 0;
    if (G.mode === 'replay') replayTick(now);
    cheer *= 0.985;
    scene(now);
    var best = bestIndex();
    splash = splash.filter(function (s) { return s.t < 1; });
    splash.forEach(function (s) {
      s.t += 0.03; ctx.globalAlpha = 1 - s.t; ctx.fillStyle = s.c; var r = 6 + s.t * 26;
      for (var a = 0; a < 6.28; a += 0.5) ctx.fillRect(s.x + Math.cos(a) * r - 2, s.y + Math.sin(a) * r - 2, 4, 4);
      ctx.globalAlpha = 1;
    });
    m2.setTransform(1, 0, 0, 1, 0, 0); m2.imageSmoothingEnabled = false; m2.drawImage(off, 0, 0, W * 2, H * 2);
    m2.setTransform(2, 0, 0, 2, 0, 0);
    text('POND CURLING CUP', W / 2, 25, 10, '#ffd36b');
    m2.font = '700 11px ' + PXF; m2.textAlign = 'center';
    [['5', PAD.y + 4, '#ffffffdd'], ['3', PAD.y - 44, '#efe6c8'], ['1', PAD.y - 86, '#efe6c8']].forEach(function (t) { m2.fillStyle = t[2]; m2.fillText(t[0], PAD.x, t[1]); });
    G.frogs.forEach(function (f) { if (f.alive !== false) drawFrog(f.x, f.y, f.p, f.ang == null ? -Math.PI / 2 : f.ang + (f.rot || 0), 1); });
    if (G.mode === 'aim') { var L = LAUNCH[G.side]; drawFrog(L[0], L[1], G.side, G.aim ? Math.atan2(G.aim.vy, G.aim.vx) : -Math.PI / 2, 1); }
    if (G.mode === 'wait' && G.ghost) { var L2 = LAUNCH[G.side]; drawFrog(L2[0], L2[1], G.side, Math.atan2(G.ghost[1], G.ghost[0]), 0.5); }
    if (best >= 0 && G.mode !== 'replay') { var b = G.frogs[best]; text('+2', b.x, b.y - FR - 6, 10, '#fff'); }
    if (G.mode === 'aim' || G.mode === 'wait') text('YOU', LAUNCH[G.side][0], LAUNCH[G.side][1] + 40, 10, COL[G.side]);
    if (G.mode === 'aim' && G.aim) arrow(LAUNCH[G.side], G.aim, G.spin, COL[G.side]);
    if (G.mode === 'wait' && G.ghost) arrow(LAUNCH[G.side], { vx: G.ghost[0], vy: G.ghost[1], pow: S.dist(G.ghost[0], G.ghost[1]) / S.MAXV }, G.ghost[2], 'rgba(255,255,255,.55)');
    if (G.replay && G.replay.phase === 'count') {
      var n = Math.max(1, 3 - Math.floor((now - G.replay.t0) / 350));
      text(String(n), W / 2, H / 2 + 100, 60, '#ffd36b');
    }
    if (G.mode !== 'idle' && !raf) raf = requestAnimationFrame(draw);
  }
  var raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(draw); }
  function arrow(L, a, spin, col) {
    var s = S.SPIN[spin + 2], len = 30 + a.pow * 110, ux = a.vx / (a.pow * S.MAXV), uy = a.vy / (a.pow * S.MAXV), px = -uy, py = ux;
    var sx = L[0] + ux * 18, sy = L[1] + uy * 18, ex = L[0] + ux * len + px * s * len * 0.12, ey = L[1] + uy * len + py * s * len * 0.12;
    var cx = L[0] + ux * len * 0.6, cy = L[1] + uy * len * 0.6;
    m2.strokeStyle = col; m2.lineWidth = 3; m2.setLineDash([6, 6]); m2.beginPath(); m2.moveTo(sx, sy); m2.quadraticCurveTo(cx, cy, ex, ey); m2.stroke(); m2.setLineDash([]);
    var hx = ex - cx, hy = ey - cy, hl = Math.sqrt(hx * hx + hy * hy) || 1; hx /= hl; hy /= hl;
    m2.fillStyle = col; m2.beginPath(); m2.moveTo(ex + hx * 10, ey + hy * 10); m2.lineTo(ex - hy * 7, ey + hx * 7); m2.lineTo(ex + hy * 7, ey - hx * 7); m2.fill();
  }
  function bestIndex() {
    if (!G.frogs.length) return -1;
    return S.score(G.frogs.map(function (f) { return { p: f.p, x: f.x, y: f.y, alive: f.alive }; })).best;
  }
  function frogsOf(board) { return (board || []).map(function (b) { return { p: b[0], x: b[1], y: b[2], alive: true }; }); }

  // the pond as big as the screen allows, with the scoreboard above and spin + Slide! below still in view.
  // Inside a PondOS window the frame grows with the page, so the height comes from the PondOS screen itself.
  function sizeBoard() {
    var avail = window.innerHeight, below = 64;
    try { if (window.top !== window && window.top.innerHeight) avail = window.top.innerHeight - 140; } catch (e) {}
    // owner 2026-12-11: in a PondOS window the whole pond, spin and Slide! must fit above the taskbar, never scroll.
    // The room is the screen minus the taskbar (40px + air) and the window's own title bar and borders.
    try {
      var fe = window.frameElement, host = fe && fe.closest && fe.closest('.app-win');
      if (host && window.top.innerWidth > 760) avail = window.top.innerHeight - 48 - 8 - (host.offsetHeight - fe.offsetHeight);
    } catch (e) {}
    var box = document.querySelector('.cu-board'), wrap = box && box.parentNode; if (!wrap || !box.offsetParent) return;
    // owner 2026-12-12: in a PondOS window on a computer the controls and notes stand beside the pond (a column on the
    // right), so the pond gets the whole height of the window instead of sharing it with the rows below
    var side = false;
    try { var fe2 = window.frameElement; side = !!(fe2 && fe2.closest && fe2.closest('.app-win') && window.top.innerWidth > 760); } catch (e) {}
    wrap.classList.toggle('cu-side', side);
    // the pond is measured, set, and measured again: a narrower pond can wrap the spin row, which takes height
    var win = document.querySelector('.window') || box, last = -1;
    for (var i = 0; i < 4; i++) {
      var top = box.getBoundingClientRect().top + window.scrollY;   // scoreboard, power bar and menus above the pond
      // spin, Slide!, the notes and the status bar below the pond (PondOS makes the frame as tall as .window + 4)
      below = Math.max(64, win.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 10);
      if (side) below = Math.max(16, win.getBoundingClientRect().bottom - Math.max(box.getBoundingClientRect().bottom, colBottom()) + 10);
      var w = Math.floor(Math.max(220, Math.min(wrap.clientWidth - (side ? 236 : 0), (avail - top - below) * W / H)));
      if (Math.abs(w - last) < 2) break;
      last = w; document.documentElement.style.setProperty('--bw', w + 'px');
    }
  }
  // the bottom of the right-hand column (controls and notes) in the side layout
  function colBottom() {
    var b = 0;
    ['ctl', 'nick-row', 'nick-hint', 'say', 'g-msg', 'g-actions'].forEach(function (id) {
      var e = document.getElementById(id); if (e && e.offsetParent) b = Math.max(b, e.getBoundingClientRect().bottom);
    });
    return b;
  }
  window.addEventListener('resize', sizeBoard);

  // ---------- aiming: drag back from your frog like a slingshot ----------
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
  var drag = null;
  cv.addEventListener('pointerdown', function (e) { if (G.mode !== 'aim' || busy) return; cv.setPointerCapture(e.pointerId); drag = pt(e); });
  cv.addEventListener('pointermove', function (e) {
    if (!drag || G.mode !== 'aim') return;
    var q = pt(e), dx = drag.x - q.x, dy = drag.y - q.y, L = Math.sqrt(dx * dx + dy * dy);
    if (L < 4) return;
    var pow = Math.min(L / 150, 1);
    G.aim = { vx: dx / L * pow * S.MAXV, vy: dy / L * pow * S.MAXV, pow: pow };
    hud();
  });
  function up() { if (!drag) return; drag = null; hud(); }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  document.querySelectorAll('.cu-spin button').forEach(function (b) {
    b.addEventListener('click', function () { if (G.mode !== 'aim') return; G.spin = +b.dataset.s; hud(); });
  });
  var nick = $('nick');
  nick.addEventListener('input', hud);
  function needNick() { return G.kind === 'create' || G.kind === 'accept'; }
  function hud() {
    var aiming = G.mode === 'aim';
    $('hud').classList.toggle('off', !aiming);
    $('ctl').classList.toggle('off', !aiming);
    document.querySelector('.cu-board').classList.toggle('aim', aiming);
    $('pw').style.width = (aiming && G.aim ? Math.round(G.aim.pow * 100) : 0) + '%';
    $('spl').textContent = aiming ? SPIN_NAME[G.spin] : '–';
    document.querySelectorAll('.cu-spin button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.s === G.spin)); b.disabled = !aiming || busy; });
    $('nick-row').hidden = !(aiming && needNick());
    var nickBad = needNick() && !N.nickOk(nick.value);
    $('nick-hint').hidden = !(aiming && needNick() && nick.value.trim() && nickBad);
    $('shoot').disabled = !aiming || busy || !me || !G.aim || G.aim.pow < 0.05 || nickBad;
    kick();
  }

  // ---------- the scoreboard ----------
  function led(names, score, round, turnSide, tags) {
    [0, 1].forEach(function (i) {
      $('n' + i).textContent = names[i] || '?'; $('p' + i).textContent = String(score ? score[i] : 0);
      $('t' + i).textContent = (tags && tags[i]) || ''; $('led' + i).classList.toggle('on', turnSide === i);
    });
    $('g-round').textContent = Math.min(round || 1, 3) + '/3';
  }
  function banner(title, sub, cls) {
    var b = $('banner'); if (!title) { b.hidden = true; return; }
    $('ban-t').textContent = title; $('ban-s').textContent = sub || ''; b.className = 'cu-banner ' + (cls || ''); b.hidden = false;
  }
  function actions(list) {
    var box = $('g-actions'); box.textContent = '';
    (list || []).forEach(function (a) {
      if (a.node) { box.appendChild(a.node); return; }
      var b = mk('button', a.cls || '', a.label); b.type = 'button'; b.addEventListener('click', a.go); box.appendChild(b);
    });
  }
  // The bell under the menu (owner, 27 Dec 2026): always there in PondOS, so nobody has to wait for a match to find it.
  // On = this device gets pings and "my challenges" is ticked. PondOS asks the browser, or explains what a phone still needs.
  var bellOn = null, bellTab = 'open', bellT = 0;
  function bellPaint(tab) {
    if (tab) bellTab = tab; var box = $('bell'); if (!box) return;
    box.hidden = window.parent === window || GADGET || !me || bellOn == null || (bellTab !== 'open' && bellTab !== 'mine');
    box.classList.toggle('is-on', !!bellOn);
    $('bell-t').textContent = bellOn ? '🔔 You get a ping when it is your turn or a fren plays your challenge.' : '🔔 Want a ping when a fren plays your challenge, or when it’s your turn?';
    $('bell-b').textContent = bellOn ? 'Settings' : 'Turn on';
  }
  function bellCheck() {
    var set = function (v) { if (v !== bellOn) { bellOn = v; if (v) pingOk = false; bellPaint(); } };
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window) || Notification.permission !== 'granted') { set(false); return; }
    navigator.serviceWorker.getRegistration('/meme/').then(function (r) { return r && r.pushManager.getSubscription(); }).then(function (s) {
      var p = null; try { p = JSON.parse(localStorage.getItem('pondos-push-prefs') || 'null'); } catch (e) {}
      set(!!s && !(p && p.challenge_mine === false));
    }, function () { set(false); });
  }
  $('bell-b').addEventListener('click', function () {
    try { window.parent.postMessage({ type: 'pondos-open', open: bellOn ? 'notify' : 'ping' }, location.origin); } catch (e) {}
    var n = 0; clearInterval(bellT); bellT = setInterval(function () { bellCheck(); if (++n > 40) clearInterval(bellT); }, 1500);   // the answer comes in a moment
  });
  window.addEventListener('focus', bellCheck); setTimeout(bellCheck, 0);
  // 🔔 while you wait for the other frog: one tap turns on "your turn" notifications (PondOS does the asking).
  // Shown only inside PondOS, when this device can get them, has not got them yet and nobody said no here.
  var pingOk = false;
  (function () {
    var framed = window.parent !== window, seen = null;
    try { seen = localStorage.getItem('curl-ping'); } catch (e) {}
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var app = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if (!framed || seen || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
    if (Notification.permission === 'denied' || (ios && !app)) return;
    if (Notification.permission !== 'granted') { pingOk = true; return; }
    navigator.serviceWorker.getRegistration('/meme/').then(function (r) { return r && r.pushManager.getSubscription(); })
      .then(function (s) { pingOk = !s; }, function () {});
  })();
  function pingNode() {
    var box = mk('div', 'cu-ping'), go = mk('button', 'cu-ping-go', '🔔 Ping me when it’s my turn'), no = mk('button', 'cu-ping-no', 'No thanks');
    go.type = no.type = 'button';
    var done = function (v, t) { try { localStorage.setItem('curl-ping', v); } catch (e) {} pingOk = false; box.textContent = t || ''; if (!t) box.remove(); };
    go.addEventListener('click', function () {
      try { window.parent.postMessage({ type: 'pondos-open', open: 'ping' }, location.origin); } catch (e) {}
      done('asked', 'Answer your browser’s question to switch them on. 🐸');
    });
    no.addEventListener('click', function () { done('no'); });
    box.appendChild(go); box.appendChild(no);
    return box;
  }
  function withPing(list) { return pingOk ? list.concat([{ node: pingNode() }]) : list; }
  function stopArena() { G.mode = 'idle'; G.replay = null; if (G.poll) { clearInterval(G.poll); G.poll = null; } }

  // ---------- a new challenge, or taking one ----------
  function enterArena(kind) {
    G.kind = kind; show('game'); G.aim = null; setTimeout(sizeBoard, 0); G.spin = 0; G.ghost = null; G.replay = null;
    $('g-msg').textContent = ''; banner(null); actions([]);
  }
  function startCreate(rematch) {
    enterArena('create'); G.m = null; G.rematch = rematch || null; G.side = 0; G.frogs = [];
    G.names = [me ? (me.name || 'You') : 'You', rematch ? rematch.nick : '?'];
    $('g-title').textContent = rematch ? 'Rematch with ' + rematch.nick : 'New challenge';
    led(G.names, [0, 0], 1, 0, ['you', rematch ? 'invited' : 'anybody']);
    G.mode = 'aim'; $('shoot').textContent = 'Post challenge';
    say(rematch ? 'Your round-1 shot first. Only ' + rematch.nick + ' can take this rematch.'
      : 'Aim your round-1 shot. It stays secret until a fren takes the challenge (48 hours).');
    status(me ? 'Drag back from your frog, let go, pick a spin.' : 'Log on to post a challenge.');
    hud();
  }
  function startAccept(m) {
    enterArena('accept'); G.m = m; G.side = 1; G.frogs = [];
    G.names = [m.creator, me ? (me.name || 'You') : 'You'];
    $('g-title').textContent = 'Challenge from ' + m.creator;
    led(G.names, [0, 0], 1, 1, ['shot is in', 'you']);
    G.mode = 'aim'; $('shoot').textContent = 'Slide! Play round 1';
    say(m.creator + ' already slid a frog in secret. Aim yours: both slide at once and round 1 is played right away.');
    status('Drag back from your frog, let go, pick a spin.');
    hud();
  }

  $('shoot').addEventListener('click', function () {
    if (busy || G.mode !== 'aim' || !G.aim || !me) return;
    var vx = G.aim.vx, vy = G.aim.vy, spin = G.spin;
    if (!S.shotOk(vx, vy, spin)) { $('g-msg').textContent = ERR.shot; return; }
    busy = true; hud(); $('g-msg').textContent = ''; status('The frog slides into the secret drawer…');
    var name = nick.value.trim(); if (needNick()) try { localStorage.setItem('pepgry-nick', name); } catch (e) {}
    var req = G.kind === 'create' ? N.rpc('gry_curl_create', { p_vx: vx, p_vy: vy, p_spin: spin, p_nick: name, p_rematch_of: G.rematch ? G.rematch.id : null })
      : G.kind === 'accept' ? N.rpc('gry_curl_accept', { p_id: G.m.id, p_vx: vx, p_vy: vy, p_spin: spin, p_nick: name })
        : N.rpc('gry_curl_shoot', { p_id: G.m.id, p_round: G.m.round, p_vx: vx, p_vy: vy, p_spin: spin });
    var kind = G.kind;
    req.then(function (r) {
      busy = false;
      if (!r || !r.ok) {
        $('g-msg').textContent = errText(r); status('Not sent.'); hud();
        if (r && r.match) setTimeout(function () { openMatch(r.match); }, 1500);
        return;
      }
      if (kind === 'create') {
        show('mine');
        var box = $('posted'); box.textContent = ''; box.hidden = false;
        box.appendChild(mk('p', null, 'Challenge posted. Your round-1 shot is hidden for 48 hours. Close the window if you like: when a fren takes it, round 1 is played and you get the replay here.'));
        box.appendChild(N.shareRow({ text: 'I slid a frog at the lily pad and hid the shot. POND CURLING in the Pepecoin arcade: take my challenge 🐸🥌', url: N.PLAY + 'curling/?' + r.match.id }, 'Share my challenge'));
        if (pingOk) box.appendChild(pingNode());
        status('Challenge posted. 48 hours on the clock.');
        // PondOS: a fren challenged from the LAN Party fren card gets an @mention in the chat (owner, 2026-12-05)
        if (window.parent !== window) try { window.parent.postMessage({ type: 'pondos-open', open: 'curl-made', id: r.match.id }, location.origin); } catch (e) {}
        return;
      }
      openMatch(r.match);
    }, function (e) {
      busy = false; hud();
      $('g-msg').textContent = e.status === 401 ? 'Your log-on ran out. Log on again.' : 'The pond did not answer. Try again.';
    });
  });

  // ---------- your PepeGochi watches the last round (owner, 2 Dec 2026) ----------
  // Only the first time you see a finished match: one line as round 3 starts, one at the final whistle.
  // Cosmetic only: the frog on the PondOS taskbar talks, nothing is saved or awarded.
  function tellFrog(phase, extra) {
    if (window.parent === window || !G.frogWatch) return;
    try { window.parent.postMessage(Object.assign({ type: 'pondos:arcade-round', game: 'curling', run: G.frogWatch.run, phase: phase }, extra || {}), location.origin); } catch (e) {}
  }
  function frogFinalStarts() {
    var w = G.frogWatch; if (!w || w.started) return;
    w.started = true; tellFrog('start', { final: true });
  }
  function frogResult() {
    var w = G.frogWatch; if (!w) return;
    if (!w.started) { w.started = true; tellFrog('start', { final: false }); }
    var m = w.m, side = m.side || 0, before = (m.rounds[1] && m.rounds[1].score) || [0, 0];
    var mineB = before[side], theirsB = before[1 - side];
    var outcome = m.outcome === 'win' ? 'win' : m.outcome === 'lose' ? 'loss' : 'draw';
    var swing = outcome === 'win' && mineB <= theirsB ? 'clutch' : outcome === 'loss' && mineB > theirsB ? 'heartbreak' : null;
    tellFrog('finish', { outcome: outcome, record: false, swing: swing });
    G.frogWatch = null;
  }

  // ---------- one match of yours: replays first, then aim / wait / the final whistle ----------
  function openMatch(m) {
    enterArena(m.status === 'playing' ? 'shoot' : 'view'); G.m = m; G.side = m.side || 0; G.names = [m.creator, m.opponent || m.invitee || '?'];
    $('g-title').textContent = m.creator + ' vs ' + (m.opponent || m.invitee || 'a brave fren');
    var unseen = (m.rounds || []).filter(function (r) { return r.round > (m.seen || 0); });
    if (unseen.length) {
      var before = unseen[0].round > 1 ? m.rounds[unseen[0].round - 2].score : [0, 0];
      led(G.names, before, unseen[0].round, -1);
      G.frogs = frogsOf(unseen[0].start);
      G.frogWatch = m.status === 'completed' && !m.walkover && unseen.some(function (r) { return r.round === 3; })
        ? { m: m, run: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random(), started: false } : null;
      playRounds(unseen, function () { frogResult(); markSeen(m); settle(m); });
    } else settle(m);
  }
  function markSeen(m) {
    var lastR = (m.rounds || []).length; if (!lastR || lastR <= (m.seen || 0)) return;
    m.seen = lastR; N.rpc('gry_curl_seen', { p_id: m.id, p_round: lastR }).catch(function () {});
  }
  // the match as it stands now
  function settle(m) {
    G.replay = null; G.frogs = frogsOf(m.board); G.ghost = null; banner(null);
    if (m.status === 'playing' || m.status === 'open') watch(m);
    var other = G.side === 0 ? (m.opponent || m.invitee) : m.creator, tagYou = G.side === 0 ? ['you', ''] : ['', 'you'];
    if (m.status === 'playing' && m.your_turn) {
      G.kind = 'shoot'; G.mode = 'aim'; G.aim = null; G.spin = 0;
      led(G.names, m.score, m.round, G.side, tagYou);
      $('shoot').textContent = 'Slide! Round ' + m.round;
      say('Round ' + m.round + ' of 3. ' + (m.their_shot_in ? other + ' already shot: yours plays the round at once.' : 'Your shot stays secret until ' + other + ' shoots too.')
        + ' ' + N.left(m.turn_ends_at) + '.');
      status('Your turn. Drag back from your frog, let go, pick a spin.');
      actions([{ label: 'Replay the match', go: function () { replayAll(m); } }].filter(function () { return (m.rounds || []).length; }));
    } else if (m.status === 'playing') {
      G.mode = 'wait'; G.ghost = m.my_shot;
      led(G.names, m.score, m.round, G.side === 0 ? 1 : 0, tagYou);
      say('Your round-' + m.round + ' shot is in. Now ' + other + ' aims. Close the window if you like: the replay waits for you here. ' + N.left(m.turn_ends_at) + '.');
      status('Waiting for ' + other + '.');
      actions(withPing([{ label: 'Replay the match', go: function () { replayAll(m); } }].filter(function () { return (m.rounds || []).length; })));
      watch(m);
    } else if (m.status === 'open') {
      G.mode = 'wait'; G.ghost = m.my_shot; G.side = 0;
      led(G.names, [0, 0], 1, 1, ['you', 'anybody']);
      say('Your challenge is posted with a secret round-1 shot. ' + N.left(m.expires_at) + '.');
      status('Waiting for a brave fren.');
      actions([{ node: N.shareRow({ text: 'I slid a frog at the lily pad and hid the shot. POND CURLING in the Pepecoin arcade: take my challenge 🐸🥌', url: N.PLAY + 'curling/?' + m.id }, 'Share') },
        { label: 'Cancel challenge', go: function () { cancel(m.id); } }].concat(pingOk ? [{ node: pingNode() }] : []));
      watch(m);
    } else if (m.status === 'completed') {
      G.mode = 'final';
      led(G.names, m.score, 3, -1, tagYou);
      var mine = m.score[G.side], theirs = m.score[1 - G.side];
      banner(m.outcome === 'win' ? 'You win ' + mine + ':' + theirs + '!' : m.outcome === 'lose' ? 'You lose ' + mine + ':' + theirs : 'Draw ' + mine + ':' + theirs,
        m.walkover ? (m.outcome === 'win' ? other + ' did not shoot in time: walkover.' : 'Out of time: walkover.') : 'Final whistle after round 3.',
        m.outcome === 'win' ? 'w' : m.outcome === 'lose' ? 'l' : '');
      say(m.outcome === 'win' ? 'The crowd on the docks goes wild.' : m.outcome === 'lose' ? other + ' read the ice better this time.' : 'Nobody blinked. The pond stays divided.');
      if (m.outcome === 'win') cheer = 1;
      status('Match over.');
      // replays are kept 7 days after the match (games.curl_cleanup); an older match shows the final board only
      var acts = [{ label: 'Rematch', cls: 'go', go: function () { startCreate({ id: m.id, nick: other }); } }];
      if ((m.rounds || []).length) acts.push({ label: 'Replay the match', go: function () { replayAll(m); } });
      else status('Match over. Replays are kept for 7 days.');
      var pass = G.side === 0 ? m.opponent_passport : m.creator_passport;
      if (pass) acts.push({ label: other + '’s Passport', go: function () { N.open('passport', pass); } });
      var brag = m.outcome === 'win' ? 'I just beat ' + other + ' ' + mine + ':' + theirs + ' at POND CURLING, down in the Pepecoin arcade. Who is next? 🐸🥌'
        : m.outcome === 'lose' ? other + ' just beat me ' + theirs + ':' + mine + ' at POND CURLING in the Pepecoin arcade. Rematch is on. Who slides for me? 🐸🥌'
          : mine + ':' + theirs + ' draw with ' + other + ' at POND CURLING in the Pepecoin arcade. Nobody blinked. Your turn? 🐸🥌';
      acts.push({ node: N.shareRow({ text: brag, url: N.PLAY + 'curling/' }, m.outcome === 'win' ? 'Share your win' : 'Share') });
      actions(acts);
    } else {
      G.mode = 'final'; led(G.names, m.score, m.round, -1);
      banner(m.status === 'cancelled' ? 'Cancelled' : 'Called off', m.status === 'expired' ? 'Nobody played in time. No win, no loss.' : '', '');
      say(''); status('No result.'); actions([{ label: 'New challenge', cls: 'go', go: function () { startCreate(); } }]);
    }
    hud();
  }
  // somebody else's match: the scoreboard only (the shots stay with the two frogs)
  function openPublic(m) {
    enterArena('view'); G.m = m; G.side = 0; G.frogs = []; G.mode = 'final'; G.names = [m.creator, m.opponent || '?'];
    $('g-title').textContent = m.creator + ' vs ' + (m.opponent || '?');
    led(G.names, m.score, m.round, -1);
    banner(m.status === 'completed' ? (m.result === 'draw' ? 'Draw ' : (m.result === 'creator_win' ? m.creator : m.opponent) + ' wins ') + m.score[0] + ':' + m.score[1] : 'Round ' + m.round + ' of 3',
      'Only the two frogs see the shots.', '');
    say(''); status('A match between two other frens.');
    actions([{ label: 'New challenge', cls: 'go', go: function () { startCreate(); } }]);
    hud();
  }
  // waiting: look again now and then (and when the window comes back)
  // while a match of yours is on screen: every 10 seconds a look at the server. Waiting, that brings the other
  // frog's shot almost live; aiming or watching, it only tells the server you are here (no notification then).
  function watch(m) {
    if (G.poll) clearInterval(G.poll);
    G.poll = setInterval(function () {
      if (document.hidden || !G.m || G.m.id !== m.id) return;
      if (G.mode === 'wait') refresh(m.id);
      else if (G.mode === 'aim' || G.mode === 'replay' || G.mode === 'final') N.rpc('gry_curl_seen', { p_id: m.id, p_round: G.m.seen || 0 }).catch(function () {});
    }, 10000);
  }
  function refresh(id) {
    if (G.mode !== 'wait' || !G.m || G.m.id !== id) return;
    N.rpc('gry_curl_match', { p_id: id }).then(function (r) {
      var m = r && r.match; if (!m || G.mode !== 'wait' || !G.m || G.m.id !== id) return;
      if (m.status !== G.m.status || m.round !== G.m.round || (m.rounds || []).length !== (G.m.rounds || []).length) openMatch(m);
    }, function () {});
  }

  // ---------- replays: both frogs slide again, frame by frame, from the server's shots ----------
  function playRounds(list, done) {
    G.mode = 'replay'; G.queue = list.slice(); G.after = done;
    hud();
    actions([{ label: 'Skip replay', go: function () { skipReplay(); } }]);
    nextRound();
  }
  function nextRound() {
    var r = G.queue.shift();
    if (!r) { var d = G.after; G.after = null; G.replay = null; if (d) d(); return; }
    if (r.round === 3) frogFinalStarts();
    G.frogs = S.setup(r.start, r.shots).map(function (f) { f.ang = -Math.PI / 2; f.rot = 0; return f; });
    G.replay = { r: r, phase: REDUCED ? 'run' : 'count', t0: performance.now(), hold: 0 };
    if (REDUCED) { finishRound(); return; }
    // the two fresh frogs wait on their stones during the countdown
    G.frogs.forEach(function (f) { if (f.fresh) f.alive = 'wait'; });
    banner(null); say('Round ' + r.round + ' of 3: both frogs slide at once…'); status('Replay: round ' + r.round + '.');
    $('g-round').textContent = r.round + '/3';
    kick();
  }
  function replayTick(now) {
    var R = G.replay; if (!R) return;
    if (R.phase === 'count') {
      if (now - R.t0 > 1050) { R.phase = 'run'; G.frogs.forEach(function (f) { if (f.alive === 'wait') f.alive = true; }); }
      return;
    }
    if (R.phase === 'run') {
      R.acc = Math.min((R.acc || 0) + (R.last ? now - R.last : 1000 / 60), 100); R.last = now;
      var moving = true;
      while (R.acc >= 1000 / 60 && moving) { R.acc -= 1000 / 60; moving = runStep(R); }
      if (!moving || R.frames >= S.MAXF) finishRound();
      return;
    }
    if (R.phase === 'hold' && now - R.t0 > 1900) { banner(null); nextRound(); }
  }
  function runStep(R) {
    {
      var moving = S.step(G.frogs, function (x, y, rel) { cheer = Math.max(cheer, Math.min(1, rel / 3)); splash.push({ x: x, y: y, t: 0, c: '#fff' }); },
        function (f) { cheer = 1; splash.push({ x: Math.max(FX0, Math.min(FX1, f.x)), y: Math.max(0, Math.min(H, f.y)), t: 0, c: COL[f.p] }); });
      G.frogs.forEach(function (f) {
        if (f.alive !== true) return; var v = S.dist(f.vx, f.vy);
        if (v > 0.04) { f.ang = Math.atan2(f.vy, f.vx); f.rot = (f.rot || 0) + f.s * 0.012 * Math.min(v, 3); }
      });
      R.frames = (R.frames || 0) + 1;
      return moving && R.frames < S.MAXF;
    }
  }
  function finishRound() {
    var R = G.replay, r = R.r;
    // the server's board is the truth (the same numbers, unless a browser computes differently)
    var alive = G.frogs.filter(function (f) { return f.alive === true; });
    if (alive.length === r.end.length) alive.forEach(function (f, i) { f.x = r.end[i][1]; f.y = r.end[i][2]; f.p = r.end[i][0]; });
    else G.frogs = frogsOf(r.end);
    G.frogs = G.frogs.filter(function (f) { return f.alive === true; });
    led(G.names, r.score, r.round, -1);
    var a = G.names[0], b = G.names[1];
    banner('Round ' + r.round, a + ' ' + r.score[0] + ' : ' + r.score[1] + ' ' + b, '');
    R.phase = 'hold'; R.t0 = performance.now();
  }
  function skipReplay() {
    if (!G.replay && !G.queue) return;
    var lastR = G.replay ? G.replay.r : null; G.queue.forEach(function (r) { lastR = r; }); G.queue = [];
    if (lastR) { G.frogs = frogsOf(lastR.end); led(G.names, lastR.score, lastR.round, -1); }
    G.replay = null; banner(null);
    var d = G.after; G.after = null; if (d) d();
  }
  function replayAll(m) {
    if (!(m.rounds || []).length) return;
    G.frogs = frogsOf(m.rounds[0].start); led(G.names, [0, 0], 1, -1);
    playRounds(m.rounds, function () { settle(m); });
  }

  // ---------- lists ----------
  var TAUNTS = [' bets you can’t find the middle.', ' already slid a frog. Somewhere.', ' says the docks are slippery today.',
    ' is warming up the crowd.', ' wants to see your spin.', ' has never fallen off the pond. Allegedly.', ' is waiting on the ice. Well, water.'];
  function taunt(c) {
    if (c.invitee) return ' wants a rematch with ' + c.invitee + '.';
    var h = 0; String(c.id).split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
    return TAUNTS[h % TAUNTS.length];
  }
  function loadOpen() {
    return N.rpc('gry_curl_open', { p_limit: 30 }).then(function (list) {
      list = list || [];
      var playable = list.filter(function (c) { return !c.mine && (!c.invitee || c.for_me); });
      var ul = $('open-list'); ul.textContent = '';
      playable.concat(list.filter(function (c) { return c.mine; })).forEach(function (c) {
        var li = mk('li', 'card' + (c.mine ? ' mine' : ''));
        var ic = mk('img', 'cu-ic'); ic.src = 'img/curling.svg'; ic.alt = ''; li.appendChild(ic);
        var t = mk('div'); var p = mk('p'); p.appendChild(mk('b', null, c.creator));
        p.appendChild(document.createTextNode(c.mine ? ' (you): waiting for a brave fren.' : taunt(c)));
        t.appendChild(p); t.appendChild(mk('small', null, 'Secret round-1 shot · ' + N.left(c.expires_at) + (c.mine ? '' : ' · creator may be offline')));
        li.appendChild(t);
        var acts = mk('div', 'acts');
        if (c.mine) {
          var sh = mk('button', 'small', 'Copy link'); sh.type = 'button';
          sh.addEventListener('click', function () { N.copy('Take my POND CURLING challenge in the Pepecoin arcade 🐸🥌 ' + N.PLAY + 'curling/?' + c.id).then(function () { sh.textContent = 'Copied ✓'; setTimeout(function () { sh.textContent = 'Copy link'; }, 2000); }, function () {}); });
          acts.appendChild(sh);
          var cx = mk('button', null, 'Cancel'); cx.type = 'button'; cx.addEventListener('click', function () { cancel(c.id); }); acts.appendChild(cx);
        } else {
          var ac = mk('button', 'go', 'Play now'); ac.type = 'button'; ac.setAttribute('aria-label', 'Take the challenge from ' + c.creator);
          ac.addEventListener('click', function () {
            if (!me) { pend(c.id); show('mine'); status('Log on and ' + c.creator + '’s challenge opens right after.'); return; }
            startAccept(c);
          });
          acts.appendChild(ac);
        }
        if (c.creator_passport) { var pp = mk('button', 'small', 'Passport'); pp.type = 'button'; pp.addEventListener('click', function () { N.open('passport', c.creator_passport); }); acts.appendChild(pp); }
        li.appendChild(acts); ul.appendChild(li);
      });
      if (!playable.length) ul.insertBefore(mk('li', 'muted', 'No challenge is waiting for you right now. Leave one for a fren: they can take it while you are away.'), ul.firstChild);
      status(playable.length + (playable.length === 1 ? ' challenge ready to play' : ' challenges ready to play'));
    }, offline);
  }
  function loadLeaders() {
    N.rpc('gry_curl_leaders', {}).then(function (b) {
      [['lead-wins', b.wins, function (t) { return String(t.wins); }, function (t) { return ' (' + t.wins + '-' + t.losses + (t.draws ? '-' + t.draws : '') + ')'; }, 'No wins yet. Be the first.'],
       ['lead-streak', b.streaks, function (t) { return String(t.best_streak); }, function (t) { return t.streak > 1 && t.streak === t.best_streak ? ' (still going)' : ''; }, 'No streaks yet. Win two in a row.']]
        .forEach(function (x) {
          var ol = $(x[0]); ol.textContent = '';
          (x[1] || []).forEach(function (t, i) {
            var li = mk('li', t.you ? 'me' : ''); li.appendChild(mk('b', null, (i + 1) + '.'));
            li.appendChild(mk('span', null, t.nick + x[3](t))); li.appendChild(mk('b', null, x[2](t)));
            ol.appendChild(li);
          });
          if (!ol.children.length) ol.appendChild(mk('li', 'muted', x[4]));
        });
    }, function () { $('leaders').hidden = true; });
  }
  function cancel(id) {
    N.rpc('gry_curl_cancel', { p_id: id }).then(function (r) { status(r && r.ok ? 'Challenge cancelled. The frog goes home.' : errText(r)); if (r && r.ok) show('mine'); else loadOpen(); });
  }
  function tagOf(m) {
    if (m.status === 'playing') return m.your_turn ? ['turn', 'YOUR TURN'] : ['wait', 'WAITING'];
    if (m.status === 'completed') return [m.outcome, m.outcome.toUpperCase()];
    return [m.status, m.status.toUpperCase()];
  }
  function loadMine() {
    var ul = $('mine-list');
    if (!me) { ul.textContent = ''; ul.appendChild(mk('li', 'muted', 'Log on to see your matches.')); return; }
    N.rpc('gry_curl_my', {}).then(function (r) {
      var st = r.stats || {};
      ['wins', 'losses', 'draws', 'streak'].forEach(function (k) { $('st-' + k).textContent = String(st[k] || 0); });
      $('st-best').textContent = String(st.best_streak || 0);
      $('st-streak-box').classList.toggle('hot', (st.streak || 0) >= 3);
      ul.textContent = '';
      var todo = 0;
      (r.matches || []).forEach(function (m) {
        var other = m.side === 0 ? (m.opponent || m.invitee) : m.creator, tg = tagOf(m);
        var fresh = (m.rounds || []).length > (m.seen || 0);
        if (m.your_turn || fresh) todo++;
        var li = mk('li', m.your_turn || fresh ? 'turn' : '');
        li.appendChild(mk('span', 'tag ' + tg[0], tg[1]));
        var txt = m.status === 'open' ? 'Your challenge' + (m.invitee ? ' (rematch for ' + m.invitee + ')' : '') + ' · ' + N.left(m.expires_at)
          : m.status === 'playing' ? 'vs ' + other + ' · round ' + m.round + '/3 · ' + m.score[m.side] + ':' + m.score[1 - m.side] + ' · ' + N.left(m.turn_ends_at) + (fresh ? ' · new replay!' : '')
            : m.status === 'completed' ? 'vs ' + other + ' · ' + m.score[m.side] + ':' + m.score[1 - m.side] + (m.walkover ? ' (walkover)' : '') + ' · ' + N.ago(m.completed_at) + (fresh ? ' · new replay!' : '')
              : (other ? 'vs ' + other + ' · ' : '') + (m.status === 'expired' ? 'called off, no win, no loss' : 'cancelled');
        li.appendChild(mk('span', 'grow', txt));
        var acts = mk('span', 'acts');
        var v = mk('button', m.your_turn || fresh ? 'go' : '', m.your_turn ? 'Play' : fresh ? 'Watch' : 'Open'); v.type = 'button';
        v.addEventListener('click', function () { openMatch(m); }); acts.appendChild(v);
        li.appendChild(acts); ul.appendChild(li);
      });
      $('turn-n').textContent = String(todo); $('turn-n').hidden = !todo;
      status(todo ? todo + (todo === 1 ? ' match needs you.' : ' matches need you.') : 'Nothing to do right now. The frogs are resting.');
      if (!ul.children.length) ul.appendChild(mk('li', 'muted', 'No matches yet. Take a challenge or leave one.'));
    }, offline);
  }
  function offline(e) {
    status(e && e.status === 404 ? 'POND CURLING opens soon. The ice is still… well, it’s a pond.' : 'The pond did not answer. Try again in a minute.');
    var ul = $('open-list'); ul.textContent = ''; ul.appendChild(mk('li', 'muted', e && e.status === 404 ? 'Opens soon.' : 'Offline.'));
  }

  // ---------- the desktop gadget ----------
  function gadgetCard(title, line, label, go) {
    var li = mk('li', 'card');
    var ic = mk('img', 'cu-ic'); ic.src = 'img/curling.svg'; ic.alt = ''; li.appendChild(ic);
    var t = mk('div'); var p = mk('p'); p.appendChild(mk('b', null, title)); p.appendChild(document.createTextNode(line)); t.appendChild(p); li.appendChild(t);
    var acts = mk('div', 'acts'), b = mk('button', 'go', label); b.type = 'button'; b.addEventListener('click', go); acts.appendChild(b); li.appendChild(acts);
    return li;
  }
  function loadGadget() {
    $('leaders').hidden = true;
    Promise.all([me ? N.rpc('gry_curl_my', {}).catch(function () { return null; }) : Promise.resolve(null), N.rpc('gry_curl_open', { p_limit: 10 })]).then(function (r) {
      var ul = $('open-list'); ul.textContent = '';
      var mine = ((r[0] && r[0].matches) || []).filter(function (m) { return m.your_turn || (m.rounds || []).length > (m.seen || 0); });
      mine.slice(0, 2).forEach(function (m) {
        var other = m.side === 0 ? m.opponent : m.creator;
        ul.appendChild(gadgetCard(other || 'A fren', m.your_turn ? ': round ' + m.round + ' of 3, your turn.' : ': new replay to watch.', m.your_turn ? 'Play' : 'Watch', function () { N.open('curling', m.id); }));
      });
      var open = (r[1] || []).filter(function (c) { return !c.mine && (!c.invitee || c.for_me); });
      open.slice(0, mine.length ? 1 : 2).forEach(function (c) {
        ul.appendChild(gadgetCard(c.creator, taunt(c), 'Play now', function () { N.open('curling', c.id); }));
      });
      if (!ul.children.length) ul.appendChild(mk('li', 'muted', 'No challenge waiting right now. Leave one: a fren can take it while you are away.'));
    }, offline);
  }

  // ---------- start ----------
  function openById(id) {
    N.rpc('gry_curl_match', { p_id: id }).then(function (r) {
      var m = r && r.match; if (!m) return show('open');
      if (m.status === 'open' && !m.mine && me && (!m.invitee || m.for_me)) startAccept(m);
      else if (m.status === 'open' && !m.mine && !me) { pend(m.id); show('mine'); status('Log on and ' + m.creator + '’s challenge opens right after.'); }
      else if (m.rounds || m.my_shot !== undefined) openMatch(m);
      else openPublic(m);
    }, function () { show('open'); });
  }
  var PEND = 'curl-pending';
  function pend(id) { try { localStorage.setItem(PEND, JSON.stringify({ id: id, at: Date.now() })); } catch (e) {} }
  function taken() {
    try {
      var p = JSON.parse(localStorage.getItem(PEND) || 'null'); localStorage.removeItem(PEND);
      if (p && Date.now() - p.at < 30 * 60e3 && /^[0-9a-f-]{36}$/i.test(p.id)) return p.id;
    } catch (e) {}
    return null;
  }
  function who() { bellPaint(); $('who').textContent = me ? (me.name || 'guest') + (me.discord ? ' ✓' : ' (guest)') : 'not logged on'; }
  N.session().then(function (s) {
    me = N.me(s); who();
    if (me && me.name) nick.value = me.name;
    if (document.fonts && document.fonts.load) document.fonts.load('700 10px Silkscreen').then(kick, function () {});
    if (GADGET) { show('open'); loadGadget(); return; }
    var q = new URLSearchParams(location.search), id = q.get('m'), waiting = me && taken();
    if (waiting) openById(waiting);
    else if (id && /^[0-9a-f-]{36}$/i.test(id)) openById(id);
    else if (q.get('tab') === 'create') startCreate();
    else if (q.get('tab') === 'mine') show('mine');
    else show('open');
    if (me) N.rpc('gry_curl_my', {}).then(function (r) {
      var n = (r.matches || []).filter(function (m) { return m.your_turn || (m.rounds || []).length > (m.seen || 0); }).length;
      $('turn-n').textContent = String(n); $('turn-n').hidden = !n;
    }, function () {});
  });
  function relog() {
    if (me) return;
    N.session().then(function (s) {
      var now = N.me(s); if (!now) return;
      me = now; who(); if (me.name) nick.value = me.name;
      $('signin').hidden = true; hud();
      var id = taken(); if (id) openById(id);
    });
  }
  window.addEventListener('storage', function (e) { if (e.key && /auth-token$/.test(e.key)) relog(); });
  window.addEventListener('focus', relog);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (GADGET) loadGadget();
    else if (G.mode === 'wait' && G.m) refresh(G.m.id);
    else if (!$('tab-open').hidden) loadOpen();
  });
})();
