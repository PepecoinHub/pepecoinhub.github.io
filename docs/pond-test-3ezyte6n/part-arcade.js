/* PondOS, loaded only when it is opened: PEP Snake and FUD Invaders.
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['arcade'] = function (OS) {
  // Arcade keys: letter keys are matched case-insensitively (Caps Lock used to break A/D and WASD),
  // and e.code is preferred so layout-shifted letters still map to the physical WASD cluster.
  function gameKeys(A, map) {
    var CODE = { KeyA: 'a', KeyD: 'd', KeyW: 'w', KeyS: 's', Space: ' ', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown' };
    var resolve = function (e) { return CODE[e.code] || (e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key); };
    var on = function (down) { return function (e) {
      if (OS.activeApp !== A) return;
      var key = resolve(e);
      if (!(key in map)) return;
      if (e.target.closest && e.target.closest('input, textarea')) return;
      e.preventDefault();
      map[key](down);
    }; };
    var kd = on(true), ku = on(false);
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    return function () { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }
  function hiScore(key, v) { try { var o = +localStorage.getItem(key) || 0; if (v != null && v > o) { localStorage.setItem(key, v); return v; } return o; } catch (e) { return v || 0; } }
  function drawCoin(c, x, y, r) {
    c.fillStyle = '#2f9a4c'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.strokeStyle = '#0d3b1c'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold ' + Math.round(r * 1.3) + 'px Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', x, y + 1);
  }
  function invaders() {
    OS.openApp('fud', 'FUD Invaders - receipts vs FUD', 'gif-008-still', function (A) {
      A.body.innerHTML = '<canvas width="480" height="360" aria-label="FUD Invaders. Move with the arrow keys and fire receipts with Space. Esc pauses."></canvas>' +
        '<div class="app-row"><span class="grow fd-msg">Arrows or A/D to move, Space to fire. Esc pauses. Click or drag to start.</span>' +
        '<button type="button" class="app-btn fd-pause" hidden>⏸ Pause</button><button type="button" class="app-btn fd-again" hidden>▶ Play again</button><span class="fd-hi"></span></div>' +
        '<div class="app-row touch-pad"><button type="button" class="app-btn" data-k="left">◀</button><button type="button" class="app-btn" data-k="right">▶</button><button type="button" class="app-btn" data-k="fire">Fire receipt</button></div>';
      var cv = A.body.querySelector('canvas'), c = cv.getContext('2d'), msg = A.body.querySelector('.fd-msg'), hiEl = A.body.querySelector('.fd-hi');
      var pauseB = A.body.querySelector('.fd-pause'), againB = A.body.querySelector('.fd-again');
      var W = 480, H = 360, WORDS = ['FUD', 'SCAM', 'RUG', 'DM ME', 'SEED?', '100x!!', 'FAKE', 'PUMP'];
      var ship = new Image(); ship.src = 'img/pep-logo.webp';
      var st, keys = { left: 0, right: 0 }, raf, running = false, paused = false, overAt = 0, ptr = null, bombGrace = 0;
      // after a game over a stray tap or a held Space must not wipe the score form: only Space (after a moment) or Play again restarts
      var canRestart = function (how) { return !paused && (!overAt || (how === 'again') || (how === 'space' && Date.now() - overAt > 900)); };
      var showHi = function () { hiEl.textContent = 'High score: ' + hiScore('pondos-fud'); };
      var paintPause = function () { pauseB.hidden = !running; pauseB.textContent = paused ? '▶ Resume' : '⏸ Pause'; pauseB.setAttribute('aria-pressed', paused ? 'true' : 'false'); };
      showHi();
      // Softer Wave 1: slower base + gentler ramp so a first clear is reachable before FUD drops into the pond.
      var wave = function (n) {
        var al = [];
        for (var r = 0; r < 4; r++) for (var k = 0; k < 6; k++) al.push({ x: 40 + k * 66, y: 34 + r * 34, w: 56, h: 22, t: WORDS[(r * 6 + k + n) % WORDS.length], alive: true });
        return { al: al, dir: 1, speed: 0.32 + n * 0.12, shots: [], bombs: [], cool: 0 };
      };
      var t0 = 0;
      var reset = function () {
        overAt = 0; paused = false; againB.hidden = true; ptr = null;
        st = { x: W / 2, lives: 3, score: 0, n: 0 }; Object.assign(st, wave(0));
        running = true; t0 = Date.now(); bombGrace = 180; // ~3s at 60fps before bombs start
        var o = A.body.querySelector('.hs-submit'); if (o) o.remove();
        msg.textContent = 'Wave 1. Receipts beat FUD. Esc pauses.';
        paintPause();
      };
      var fire = function (how) { if (paused) return; if (!running) { if (canRestart(how)) reset(); return; } if (st.cool > 0 || st.shots.length > 2) return; st.shots.push({ x: st.x, y: H - 40 }); st.cool = 16; };
      var moveShipTo = function (clientX) {
        var r = cv.getBoundingClientRect();
        st.x = Math.min(Math.max((clientX - r.left) / r.width * W, 20), W - 20);
      };
      // Tap fires; a drag only steers — phone players were shooting when they meant to move.
      cv.addEventListener('pointerdown', function (e) {
        if (paused) return;
        if (!running) { if (canRestart('tap')) reset(); return; }
        ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        if (e.pointerType === 'mouse') moveShipTo(e.clientX);
      });
      cv.addEventListener('pointermove', function (e) {
        if (!running || paused) return;
        if (ptr && e.pointerId === ptr.id) {
          if (Math.abs(e.clientX - ptr.x) + Math.abs(e.clientY - ptr.y) > 10) ptr.moved = true;
          moveShipTo(e.clientX);
          return;
        }
        // Desktop: hover without a button still steers the ship.
        if (e.pointerType === 'mouse' && !e.buttons) moveShipTo(e.clientX);
      });
      var endPtr = function (e) {
        if (!ptr || e.pointerId !== ptr.id) return;
        if (running && !paused && !ptr.moved) fire('tap');
        ptr = null;
      };
      cv.addEventListener('pointerup', endPtr);
      cv.addEventListener('pointercancel', function (e) { if (ptr && e.pointerId === ptr.id) ptr = null; });
      againB.addEventListener('click', function () { reset(); });
      pauseB.addEventListener('click', function () { if (paused) A.resume(); else A.pause(); });
      A.body.querySelectorAll('[data-k]').forEach(function (b) {
        var k = b.getAttribute('data-k');
        if (k === 'fire') b.addEventListener('pointerdown', function () { fire('tap'); });
        else { b.addEventListener('pointerdown', function () { if (!paused) keys[k] = 1; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { b.addEventListener(t, function () { keys[k] = 0; }); }); }
      });
      var unkey = gameKeys(A, {
        ArrowLeft: function (d) { keys.left = d; }, ArrowRight: function (d) { keys.right = d; },
        a: function (d) { keys.left = d; }, d: function (d) { keys.right = d; },
        ' ': function (d) { if (d) fire('space'); },
        Escape: function (d) { if (d && running) { if (paused) A.resume(); else A.pause(); } }
      });
      var end = function (text) {
        running = false; paused = false; ptr = null; overAt = Date.now(); againB.hidden = false; paintPause();
        hiScore('pondos-fud', st.score); showHi();
        msg.textContent = text + ' Score ' + st.score + '. Space or Play again for a new game.';
        offerSubmit(A, 'fud', st.score, Date.now() - t0);
      };
      var frame = function () {
        c.fillStyle = '#071009'; c.fillRect(0, 0, W, H);
        for (var i = 0; i < 40; i++) { c.fillStyle = 'rgba(180,230,190,' + (0.15 + (i % 3) * 0.1) + ')'; c.fillRect((i * 97) % W, (i * 53) % (H - 60), 2, 2); }
        if (running && !paused) {
          if (keys.left) st.x = Math.max(20, st.x - 4); if (keys.right) st.x = Math.min(W - 20, st.x + 4);
          if (st.cool > 0) st.cool--;
          if (bombGrace > 0) bombGrace--;
          var minX = W, maxX = 0, low = 0, alive = 0;
          st.al.forEach(function (a) { if (!a.alive) return; alive++; a.x += st.dir * st.speed; minX = Math.min(minX, a.x); maxX = Math.max(maxX, a.x + a.w); low = Math.max(low, a.y + a.h); });
          // Flip and step back onto the playfield so a fast wave cannot bounce/drop twice in one stride.
          if (alive && (maxX > W - 6 || minX < 6)) {
            st.dir = -st.dir;
            st.al.forEach(function (a) { if (!a.alive) return; a.x += st.dir * st.speed; a.y += 10; });
          }
          // Fewer early bombs; rate still climbs with the wave.
          if (bombGrace <= 0 && Math.random() < 0.006 + st.n * 0.003) {
            var live = st.al.filter(function (a) { return a.alive; });
            var sh = live[Math.floor(Math.random() * live.length)];
            if (sh) st.bombs.push({ x: sh.x + sh.w / 2, y: sh.y + sh.h });
          }
          st.shots.forEach(function (s) { s.y -= 7; st.al.forEach(function (a) { if (a.alive && s.y > a.y && s.y < a.y + a.h && s.x > a.x && s.x < a.x + a.w) { a.alive = false; s.y = -99; st.score += 10; } }); });
          st.shots = st.shots.filter(function (s) { return s.y > -10; });
          st.bombs.forEach(function (b) { b.y += 2.6 + st.n * 0.3; if (b.y > H - 44 && b.y < H - 20 && Math.abs(b.x - st.x) < 18) { b.y = H + 99; st.lives--; msg.textContent = st.lives > 0 ? 'Hit by FUD. ' + st.lives + ' lives left. Breathe, check the source.' : ''; } });
          st.bombs = st.bombs.filter(function (b) { return b.y < H; });
          if (st.lives <= 0) end('The FUD got through. DYOR and try again.');
          else if (low > H - 50) end('FUD reached the pond.');
          else if (!alive) {
            st.n++; var keep = { x: st.x, lives: st.lives, score: st.score, n: st.n };
            st = Object.assign(keep, wave(st.n)); bombGrace = 90;
            msg.textContent = 'Wave ' + (st.n + 1) + '. Receipts > FUD. The FUD gets faster, as FUD does.';
          }
        }
        if (st) {
          st.al.forEach(function (a) { if (!a.alive) return; c.fillStyle = '#5a1f1a'; c.fillRect(a.x, a.y, a.w, a.h); c.strokeStyle = '#e9726a'; c.lineWidth = 1.5; c.strokeRect(a.x + 0.5, a.y + 0.5, a.w - 1, a.h - 1); c.fillStyle = '#ffd5cf'; c.font = 'bold 11px Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(a.t, a.x + a.w / 2, a.y + a.h / 2 + 1); });
          c.fillStyle = '#fffbe0'; st.shots.forEach(function (s) { c.fillRect(s.x - 3, s.y, 6, 10); c.fillStyle = '#8a8'; c.fillRect(s.x - 2, s.y + 3, 4, 1); c.fillStyle = '#fffbe0'; });
          c.fillStyle = '#ff7a6a'; st.bombs.forEach(function (b) { c.fillRect(b.x - 2, b.y, 4, 9); });
          if (ship.complete && ship.naturalWidth) c.drawImage(ship, st.x - 18, H - 46, 36, 36); else drawCoin(c, st.x, H - 28, 16);
          c.fillStyle = '#7fd196'; c.font = '12px Tahoma, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
          c.fillText('Score ' + st.score + '   Lives ' + '♥'.repeat(Math.max(0, st.lives)) + '   Wave ' + (st.n + 1), 8, 8);
          if (paused) {
            c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, 0, W, H);
            c.fillStyle = '#7fd196'; c.font = 'bold 22px Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText('PAUSED', W / 2, H / 2 - 8); c.font = '13px Tahoma, sans-serif'; c.fillStyle = '#cfe8d4';
            c.fillText('Esc or Resume to continue', W / 2, H / 2 + 18);
          }
        } else {
          c.fillStyle = '#7fd196'; c.font = 'bold 22px Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('FUD INVADERS', W / 2, H / 2 - 24); c.font = '13px Tahoma, sans-serif'; c.fillStyle = '#cfe8d4';
          c.fillText('Shoot receipts at the FUD before it reaches the pond.', W / 2, H / 2 + 6); c.fillText('Click to start', W / 2, H / 2 + 30);
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      A.stop = function () { cancelAnimationFrame(raf); raf = 0; paused = false; unkey(); };
      A.pause = function () { if (!running || paused) return; paused = true; keys.left = keys.right = 0; ptr = null; msg.textContent = 'Paused. Esc or Resume to continue.'; paintPause(); };
      A.resume = function () { if (!paused) return; paused = false; msg.textContent = 'Back in the pond. Receipts ready.'; paintPause(); if (!raf) raf = requestAnimationFrame(frame); };
    }, 520);
  }
  function snake() {
    OS.openApp('snake', 'PEP Snake - eat blocks, not your tail', 'pep-logo', function (A) {
      A.body.innerHTML = '<canvas width="480" height="360" aria-label="PEP Snake. Steer with the arrow keys or by swiping. Esc pauses."></canvas>' +
        '<div class="app-row"><span class="grow sn-msg">Arrows, WASD or swipe to steer. Esc pauses. Click to start.</span>' +
        '<button type="button" class="app-btn sn-pause" hidden>⏸ Pause</button><button type="button" class="app-btn sn-again" hidden>▶ Play again</button><span class="sn-hi"></span></div>' +
        '<div class="app-row touch-pad"><button type="button" class="app-btn" data-k="left">◀</button><button type="button" class="app-btn" data-k="up">▲</button><button type="button" class="app-btn" data-k="down">▼</button><button type="button" class="app-btn" data-k="right">▶</button></div>';
      var cv = A.body.querySelector('canvas'), c = cv.getContext('2d'), msg = A.body.querySelector('.sn-msg'), hiEl = A.body.querySelector('.sn-hi');
      var pauseB = A.body.querySelector('.sn-pause'), againB = A.body.querySelector('.sn-again');
      var CS = 24, CW = 20, CH = 15, face = new Image(); face.src = 'img/pep-logo.webp';
      var s = null, dir, next, food, timer = null, tickMs, overAt = 0, held = false, dead = false, deadWhy = '', deadBlocks = 0;
      // after a game over only Space (after a moment) or Play again starts a new game, so the score form stays put.
      // held means paused (minimize / hidden tab / Pause button): never treat that as "not started".
      var mayStart = function (how) { return !held && (!overAt || how === 'again' || (how === 'space' && Date.now() - overAt > 900)); };
      var DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      var EAT = ['Block found. +10,000 PEP (on paper).', 'Another block. The chain grows, so do you.', 'Mined. Not minted.', 'One block every ~60 seconds. You are faster.'];
      var showHi = function () { hiEl.textContent = 'Best: ' + hiScore('pondos-snake') + ' blocks'; };
      var paintPause = function () {
        var live = !!(timer || held) && !dead;
        pauseB.hidden = !live; pauseB.textContent = held ? '▶ Resume' : '⏸ Pause';
        pauseB.setAttribute('aria-pressed', held ? 'true' : 'false');
      };
      showHi();
      var place = function () { do { food = [Math.floor(Math.random() * CW), Math.floor(Math.random() * CH)]; } while (s.some(function (p) { return p[0] === food[0] && p[1] === food[1]; })); };
      // Compare the queued turn to both the current and next heading so a quick up+left cannot reverse into the body.
      var turn = function (k) {
        var d = DIRS[k]; if (!d || !s || held || dead || !timer) return;
        var against = next || dir;
        if (d[0] === -against[0] && d[1] === -against[1]) return;
        if (d[0] === -dir[0] && d[1] === -dir[1]) return;
        next = d;
      };
      var drawBoard = function () {
        c.fillStyle = '#071009'; c.fillRect(0, 0, 480, 360);
        c.strokeStyle = 'rgba(120,200,140,0.06)';
        for (var x = 0; x <= CW; x++) { c.beginPath(); c.moveTo(x * CS, 0); c.lineTo(x * CS, 360); c.stroke(); }
        for (var y = 0; y <= CH; y++) { c.beginPath(); c.moveTo(0, y * CS); c.lineTo(480, y * CS); c.stroke(); }
      };
      var drawSnake = function () {
        if (food) drawCoin(c, food[0] * CS + CS / 2, food[1] * CS + CS / 2, 9);
        for (var i = s.length - 1; i > 0; i--) { c.fillStyle = i % 2 ? '#3f9c5c' : '#4fb36d'; c.fillRect(s[i][0] * CS + 2, s[i][1] * CS + 2, CS - 4, CS - 4); }
        var h = s[0];
        if (face.complete && face.naturalWidth) c.drawImage(face, h[0] * CS - 2, h[1] * CS - 2, CS + 4, CS + 4); else drawCoin(c, h[0] * CS + CS / 2, h[1] * CS + CS / 2, 11);
        c.fillStyle = '#7fd196'; c.font = '12px Tahoma, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
        c.fillText('Blocks ' + (s.length - 3) + '   PEP on paper ' + OS.fmt.int((s.length - 3) * 10000), 6, 4);
      };
      var draw = function () {
        drawBoard();
        if (dead && s) {
          drawSnake();
          c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, 0, 480, 360);
          c.fillStyle = '#7fd196'; c.font = 'bold 22px Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('GAME OVER', 240, 150);
          c.font = '13px Tahoma, sans-serif'; c.fillStyle = '#cfe8d4';
          c.fillText(deadWhy, 240, 182);
          c.fillText(deadBlocks + ' block' + (deadBlocks === 1 ? '' : 's') + ' · Space or Play again', 240, 206);
          return;
        }
        if (!s) {
          c.fillStyle = '#7fd196'; c.font = 'bold 22px Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('PEP SNAKE', 240, 150); c.font = '13px Tahoma, sans-serif'; c.fillStyle = '#cfe8d4';
          c.fillText('Eat blocks. Each one is worth 10,000 PEP, on paper.', 240, 182); c.fillText('Click to start', 240, 206); return;
        }
        drawSnake();
        if (held) {
          c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, 0, 480, 360);
          c.fillStyle = '#7fd196'; c.font = 'bold 22px Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('PAUSED', 240, 168); c.font = '13px Tahoma, sans-serif'; c.fillStyle = '#cfe8d4';
          c.fillText('Esc or Resume to continue', 240, 196);
        }
      };
      var over = function (why) {
        clearInterval(timer); timer = null; held = false;
        deadBlocks = s.length - 3; deadWhy = why; dead = true;
        hiScore('pondos-snake', deadBlocks); showHi(); offerSubmit(A, 'snake', deadBlocks, Date.now() - t0);
        overAt = Date.now(); againB.hidden = false; paintPause();
        msg.textContent = why + ' Blocks mined: ' + deadBlocks + ' (' + OS.fmt.int(deadBlocks * 10000) + ' PEP, on paper). Space or Play again for a new game.';
        draw(); // keep the corpse + GAME OVER overlay (no flash back to the title screen)
      };
      var tick = function () {
        dir = next;
        var h = [s[0][0] + dir[0], s[0][1] + dir[1]];
        if (h[0] < 0 || h[1] < 0 || h[0] >= CW || h[1] >= CH) return over('Hit the edge of the pond.');
        if (s.some(function (p) { return p[0] === h[0] && p[1] === h[1]; })) return over('Ate your own tail. That is a fork.');
        s.unshift(h);
        if (h[0] === food[0] && h[1] === food[1]) {
          place(); msg.textContent = EAT[Math.floor(Math.random() * EAT.length)];
          if (tickMs > 70) { tickMs -= 4; clearInterval(timer); timer = setInterval(tick, tickMs); }
        } else s.pop();
        draw();
      };
      var t0 = 0;
      var start = function (how) {
        if (timer || held || !mayStart(how)) return false;
        overAt = 0; dead = false; deadWhy = ''; againB.hidden = true; t0 = Date.now();
        var o = A.body.querySelector('.hs-submit'); if (o) o.remove();
        s = [[8, 7], [7, 7], [6, 7]]; dir = next = [1, 0]; place(); tickMs = 140;
        msg.textContent = 'Go, fren. Blocks are coins. Esc pauses.';
        draw(); timer = setInterval(tick, tickMs); paintPause(); return true;
      };
      againB.addEventListener('click', function () { start('again'); });
      pauseB.addEventListener('click', function () { if (held) A.resume(); else A.pause(); });
      cv.addEventListener('pointerdown', function (e) {
        if (dead) return; // score form stays; Space / Play again only
        if (!timer) { if (!held) start('tap'); return; }
        if (held) return;
        var sx = e.clientX, sy = e.clientY;
        var up = function (ev) { cv.removeEventListener('pointerup', up); var dx = ev.clientX - sx, dy = ev.clientY - sy; if (Math.abs(dx) + Math.abs(dy) < 18) return; turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); };
        cv.addEventListener('pointerup', up);
      });
      A.body.querySelectorAll('[data-k]').forEach(function (b) { b.addEventListener('pointerdown', function () { if (held || dead) return; if (!timer && !start('tap')) return; turn(b.getAttribute('data-k')); }); });
      var K = function (k) { return function (d) { if (d) { if (held || dead) return; if (!timer && !start('key')) return; turn(k); } }; };
      var unkey = gameKeys(A, {
        ArrowLeft: K('left'), ArrowRight: K('right'), ArrowUp: K('up'), ArrowDown: K('down'),
        a: K('left'), d: K('right'), w: K('up'), s: K('down'),
        ' ': function (d) { if (d && !timer && !held) start('space'); },
        Escape: function (d) { if (!d || dead) return; if (held) A.resume(); else if (timer) A.pause(); }
      });
      face.onload = draw; draw();
      A.stop = function () { clearInterval(timer); timer = null; held = false; unkey(); };
      A.pause = function () { if (timer) { clearInterval(timer); timer = null; held = true; msg.textContent = 'Paused. Esc or Resume to continue.'; paintPause(); draw(); } };
      A.resume = function () { if (held && s && !dead) { held = false; timer = setInterval(tick, tickMs); msg.textContent = 'Back in the pond!'; paintPause(); draw(); } };
    }, 520);
  }
  function offerSubmit(A, game, score, ms) {
    var old = A.body.querySelector('.hs-submit'); if (old) old.remove();
    if (!(score > 0)) return;
    var s = OS.sbSession(), nick = ''; try { nick = localStorage.getItem('pondos-nick') || ''; } catch (e) {}
    var box = OS.el('form', { class: 'app-row hs-submit' });
    box.innerHTML = (s && s.discord ? '<span class="grow">Send <b>' + OS.fmt.int(score) + '</b> to the High Scores as your Discord name <span class="hs-ok" title="Verified with Discord">✓</span></span>'
      : '<label class="grow">Nickname <input name="nick" maxlength="20" autocomplete="nickname" value="' + OS.esc(nick) + '" placeholder="2-20 letters"></label>') +
      '<button type="submit" class="app-btn">Submit score</button><button type="button" class="app-btn hs-see">🏆 LEADERS</button>' +
      (s && s.discord ? '' : '<span class="hs-note"><a href="#" class="hs-logon">Log on with Discord</a> to get a ✓ next to your name.</span>');
    A.body.appendChild(box);
    box.querySelector('.hs-see').addEventListener('click', function () { OS.highScores(game); });
    var hl = box.querySelector('.hs-logon'); if (hl) hl.addEventListener('click', function (e) { e.preventDefault(); OS.logOn(); });
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = box.querySelector('input[name=nick]'), n = inp ? inp.value.trim() : '';
      if (inp) { if (n.length < 2) { inp.focus(); return; } try { localStorage.setItem('pondos-nick', n); } catch (err) {} }
      var btn = box.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Sending…';
      OS.rpc('gry_arcade_submit', { p_game: game, p_nick: n, p_score: score, p_ms: Math.round(ms) }).then(function (r) {
        box.innerHTML = '<span class="grow">Saved as <b>' + OS.esc(r.nick) + '</b>' + (r.verified ? ' <span class="hs-ok">✓</span>' : '') + '. Place #' + r.place + ' in ' + OS.GAME_NAME[game] + '.</span><button type="button" class="app-btn hs-see">🏆 LEADERS</button>';
        box.querySelector('.hs-see').addEventListener('click', function () { OS.highScores(game); });
        if (OS.apps.hs) OS.apps.hs.load(game);
      }, function (err) { btn.disabled = false; btn.textContent = 'Submit score'; box.querySelector('.hs-err') ? box.querySelector('.hs-err').textContent = err.message : box.appendChild(OS.el('span', { class: 'hs-err' }, OS.esc(err.message))); });
    });
  }
    return { invaders: invaders, snake: snake };
  };
})();
