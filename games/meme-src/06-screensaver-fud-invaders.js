  // ---------- screensaver: after two idle minutes a PEP coin bounces around ----------
  var saverEl = null, idleT = null;
  function saver(force) {
    if (saverEl || (!force && (REDUCE || document.hidden || maxW || document.querySelector('dialog[open]')))) return;
    // media playing (PEP-TV, Pond TV) keeps the screen awake
    if (!force && Array.prototype.some.call(document.querySelectorAll('video, audio'), function (m) { return !m.paused; })) { clearTimeout(idleT); idleT = setTimeout(saver, 120000); return; }
    // a random frog from the meme collection bounces around, like the old DVD logo
    var FROGS = ['big-eyes', 'believe', 'chonk', 'cowboy', 'detective', 'diamond', 'gibup', 'farmer', 'born-to-fren', 'brain', 'gif-034-still', 'gif-071-still', 'gif-045-still', 'gif-085-still',
      'chars/balloons', 'chars/juicebox', 'chars/brb', 'chars/chonky', 'chars/comfy', 'chars/explorer', 'chars/backpack'];
    var pick = FROGS[Math.floor(Math.random() * FROGS.length)];
    // around local midnight (23:30-00:30) the screensaver finds the secret "Midnight Fren" (the Vampire avatar)
    var now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
    if (mins >= 23 * 60 + 30 || mins <= 30) discoverSecret('midnight_fren');
    saverEl = el('div', { class: 'saver', 'aria-hidden': 'true' }, '<img class="sv-frog' + (pick.indexOf('chars/') === 0 ? ' cut' : '') + '" src="img/' + pick + '.webp" alt=""><p>PondOS is resting. Move the mouse, fren.</p>');
    document.body.appendChild(saverEl);
    var coin = saverEl.querySelector('.sv-frog'), x = 40, y = 40, dx = 2.2, dy = 1.7, raf;
    var step = function () {
      var W = window.innerWidth - coin.offsetWidth, H = window.innerHeight - coin.offsetHeight;
      x += dx; y += dy;
      if (x < 0 || x > W) { dx = -dx; x = Math.max(0, Math.min(x, W)); }
      if (y < 0 || y > H) { dy = -dy; y = Math.max(0, Math.min(y, H)); }
      coin.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    var wake = function () { cancelAnimationFrame(raf); if (saverEl) { saverEl.remove(); saverEl = null; } ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.removeEventListener(t, wake, true); }); };
    setTimeout(function () { ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (t) { window.addEventListener(t, wake, true); }); }, 400);
  }
  if (mainEl && !REDUCE && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var poke = function () { clearTimeout(idleT); idleT = setTimeout(saver, 120000); };
    var IDLE_EV = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart', 'input'];
    IDLE_EV.forEach(function (t) { window.addEventListener(t, poke, { passive: true }); });
    // a game in a PondOS window is an iframe: its mouse and keys never reach this page, so listen inside it too
    // (same-origin frames only), including frames inside frames (the POND DUELS gadget, PEPaint rooms)
    var watchFrame = function (f) {
      try {
        var w = f.contentWindow; if (!w || w.__pondPoke) return; w.__pondPoke = true;
        IDLE_EV.forEach(function (t) { w.addEventListener(t, poke, { passive: true, capture: true }); });
        w.document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IFRAME') watchFrame(e.target); }, true);
        Array.prototype.forEach.call(w.document.querySelectorAll('iframe'), watchFrame);
      } catch (e) {}
    };
    document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IFRAME') { e.target.contentWindow && (e.target.contentWindow.__pondPoke = false); watchFrame(e.target); } }, true);
    poke();
  }

  /* ================================================================ PondOS 98 apps
     Floating windows for the mini games and the Paper hands bin, plus the easter eggs. */
  var apps = {}, appZ = 200, activeApp = null;
  // What people use (games/supabase/update_app_opens.sql): +1 per app the first time its window opens on this
  // page load, and 'desktop' (or 'page-price' etc.) once per visit. Only the app name is sent: no ID, no cookie, nothing stored here.
  var counted = {};
  function countOpen(id) {
    var app = String(id).toLowerCase().replace(/^passport:.*/, 'passport-fren').replace(/^ad-.*/, 'ad').replace(/[^a-z0-9-]/g, '').slice(0, 32);
    if (!app || counted[app] || !/^(www\.)?pepecoinhub\.com$/.test(location.hostname)) return;
    counted[app] = 1;
    try {
      fetch('https://azbwciqfbsdpwubznncg.supabase.co/rest/v1/rpc/gry_open', {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX' },
        body: JSON.stringify({ p_app: app })
      }).catch(function () {});
    } catch (e) {}
  }
  countOpen(PAGE === 'index' ? 'desktop' : 'page-' + PAGE);   // the visit itself: the desktop, or a meme page like price.html
  // Where visitors come from: a shared link carries ?ref=<source> (wp = a Pepe Guesser result, tv = a PEP-TV ad).
  // It is counted once as 'ref-<source>' through the same anonymous counter, then dropped from the address bar,
  // so a reload or a copied address does not count twice. Games add 'ref-<source>-start' when that visitor plays.
  var REF = (function () {
    var m = /[?&]ref=([a-z0-9-]{1,16})(?=&|$)/i.exec(location.search);
    if (!m) return '';
    try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])ref=[^&]*(&|$)/, function (x, a, b) { return b ? a : ''; }).replace(/[?&]$/, '') + location.hash); } catch (e) {}
    return m[1].toLowerCase();
  })();
  if (REF) countOpen('ref-' + REF);
  function openApp(id, title, icon, build, width) {
    if (apps[id]) { if (apps[id].host.classList.contains('is-min')) apps[id].restore(); else focusApp(apps[id]); return apps[id]; }
    countOpen(id);
    var host = el('div', { class: 'app-win', role: 'dialog', 'aria-label': title });
    if (width) host.style.width = 'min(' + width + 'px, calc(100vw - 16px))';
    host.innerHTML = '<div class="win active"><div class="win-bar"><img src="' + ico(icon) + '" alt="" width="16" height="16"><span class="win-t">' + esc(title) + '</span><span class="win-ctl"><button type="button" class="w-min" title="Minimize">' + ICO.min + '<span class="sr">Minimize ' + esc(title) + '</span></button><button type="button" class="w-full" title="Full screen">' + ICO.max + '<span class="sr">Full screen ' + esc(title) + '</span></button><button type="button" class="w-x" title="Close">' + ICO.x + '<span class="sr">Close ' + esc(title) + '</span></button></span></div><div class="app-body"></div></div>';
    document.body.appendChild(host);
    var A = { id: id, host: host, body: host.querySelector('.app-body'), stop: null };
    var n = Object.keys(apps).length;
    host.style.top = (50 + n * 28) + 'px'; host.style.setProperty('--app-top', (50 + n * 28) + 'px');
    if (window.innerWidth > 760) { host.style.left = Math.max(8, (window.innerWidth - host.offsetWidth) / 2 + n * 28) + 'px'; host.style.transform = 'none'; }
    A.close = function () { if (A.stop) A.stop(); if (A.taskBtn) A.taskBtn.remove(); host.remove(); delete apps[id]; if (activeApp === A) activeApp = null; };
    host.querySelector('.w-x').addEventListener('click', A.close);
    // full screen: a small window grows to fill the desktop (above the taskbar); a window that is already that big
    // (Pepe Miner, YEET THE PEP) goes to the browser's real full screen. The same button, or a double click
    // on the title bar, brings it back.
    A.full = function () {
      var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (fsEl === host) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      if (host.classList.contains('is-max')) { host.classList.remove('is-max'); window.dispatchEvent(new Event('resize')); return; }
      if (!host.classList.contains('app-full')) { host.classList.add('is-max'); window.dispatchEvent(new Event('resize')); focusApp(A); return; }
      var go = host.requestFullscreen || host.webkitRequestFullscreen;
      if (go) { try { var pr = go.call(host); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
    };
    host.querySelector('.w-full').addEventListener('click', A.full);
    // dragging the corner (CSS resize) gives the window a fixed height: then its content fills it
    if (window.ResizeObserver) new ResizeObserver(function () { host.classList.toggle('is-sized', !!host.style.height && !host.classList.contains('is-max')); }).observe(host);
    // minimize: the window hides and waits as a button on the taskbar (also on a phone); the game keeps its state
    // games: a minimized window (however it got minimized) pauses; it goes on when it comes back.
    // An app sets A.pause / A.resume; iframes get a 'pause' message (see pauseFrames).
    new MutationObserver(function () {
      var min = host.classList.contains('is-min');
      if (min === !!A._minPaused) return;
      A._minPaused = min;
      if (min) { if (A.pause) A.pause(); pauseFrames(host); } else if (A.resume && !document.hidden) A.resume();
    }).observe(host, { attributes: true, attributeFilter: ['class'] });
    A.restore = function () { host.classList.remove('is-min'); if (A.taskBtn) { A.taskBtn.remove(); A.taskBtn = null; } focusApp(A); };
    host.querySelector('.w-min').addEventListener('click', function () {
      host.classList.add('is-min'); if (activeApp === A) activeApp = null;
      if (tasks && !A.taskBtn) {
        A.taskBtn = el('button', { type: 'button', class: 'task app-task', title: title }, '<img src="' + ico(icon) + '" alt="" width="16" height="16"><span>' + esc(title) + '</span>');
        A.taskBtn.addEventListener('click', A.restore);
        tasks.appendChild(A.taskBtn);
      }
    });
    host.addEventListener('pointerdown', function () { focusApp(A); });
    // drag by the title bar
    var bar = host.querySelector('.win-bar');
    bar.addEventListener('dblclick', function (e) { if (!e.target.closest('button')) A.full(); });
    // Phones (bug report #1, BeebleBoxn, 7 Dec 2026: "when I try to close a tab it moves the tab halfway off the
    // screen"): a finger that lands on the title bar next to ✕ grabbed the window, and the smallest slide carried it
    // off the screen. On a phone an app window is screen-wide and does not move (like the page windows); with a mouse
    // it only starts moving after a few pixels, so a click that misses a button never shifts it, and a cancelled
    // touch (the browser took it for a scroll) lets go of the window.
    bar.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button') || host.classList.contains('is-max') || host.classList.contains('app-full')) return;
      if (window.innerWidth <= 760 || e.pointerType === 'touch') return;
      e.preventDefault();
      var r = host.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, x0 = e.clientX, y0 = e.clientY, moving = false;
      bar.setPointerCapture(e.pointerId);
      var mv = function (ev) {
        if (!moving) {
          if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return;
          moving = true; A.moved = true; host.style.transform = 'none'; host.style.left = r.left + 'px';
        }
        host.style.left = Math.min(Math.max(ev.clientX - sx, 60 - r.width), window.innerWidth - 60) + 'px';
        host.style.top = Math.min(Math.max(ev.clientY - sy, 0), window.innerHeight - 70) + 'px';
      };
      var up = function () { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); };
      bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
    });
    apps[id] = A;
    build(A);
    focusApp(A);
    fitApp(A); setTimeout(function () { fitApp(A); }, 600);   // again once the content (chat log, pictures) has loaded
    if (GOCHI) window.dispatchEvent(new CustomEvent('pondos:app-opened', { detail: { id: id, host: host } }));
    return A;
  }
  // windows stay below the taskbar (z-index 9500 in meme.css): after very many clicks the stack is renumbered from 200
  function focusApp(A) {
    if (appZ > 8800) { appZ = 200; Object.keys(apps).map(function (k) { return apps[k]; }).sort(function (a, b) { return (+a.host.style.zIndex || 0) - (+b.host.style.zIndex || 0); }).forEach(function (w) { appZ += 1; w.host.style.zIndex = appZ; }); }
    appZ += 1; A.host.style.zIndex = appZ; activeApp = A;
  }
  // laptop (owner, 7 Dec 2026): a tall window (LAN Party) ran down under the taskbar and hid its own bottom (the chat
  // box). On opening it moves up so it ends above the taskbar; if it is still too tall it scrolls inside (meme.css).
  function fitApp(A) {
    var host = A.host;
    if (window.innerWidth <= 760 || A.moved || !document.body.contains(host) || host.classList.contains('is-max') || host.classList.contains('app-full') || host.classList.contains('is-min')) return;
    var tb = document.querySelector('.pondos header.top'), lim = (tb ? tb.getBoundingClientRect().top : window.innerHeight - 40) - 6, r = host.getBoundingClientRect();
    if (r.bottom <= lim) return;
    var t = Math.max(4, Math.round(lim - r.height));
    if (t < r.top) { host.style.top = t + 'px'; host.style.setProperty('--app-top', t + 'px'); }
  }
  // Arcade keys: letter keys are matched case-insensitively (Caps Lock used to break A/D and WASD),
  // and e.code is preferred so layout-shifted letters still map to the physical WASD cluster.
  function gameKeys(A, map) {
    var CODE = { KeyA: 'a', KeyD: 'd', KeyW: 'w', KeyS: 's', Space: ' ', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown' };
    var resolve = function (e) { return CODE[e.code] || (e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key); };
    var on = function (down) { return function (e) {
      if (activeApp !== A) return;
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

  // ---------- FUD Invaders: receipts versus FUD ----------
  // an embedded game (Miner, YEET, Sweeper, POND WARS…) is told to pause; each one already listens for its own message
  function pauseFrames(host) {
    host.querySelectorAll('iframe').forEach(function (f) {
      try { ['pondwars-pause', 'pepe-sweeper-pause', 'pause'].forEach(function (m) { f.contentWindow.postMessage(m, location.origin); }); } catch (e) {}
    });
  }
  // a hidden tab pauses every game; when the tab comes back, the ones that are not minimized go on
  document.addEventListener('visibilitychange', function () {
    Object.keys(apps).forEach(function (k) {
      var A = apps[k]; if (!A) return;
      if (document.hidden) { if (A.pause) A.pause(); }
      else if (A.resume && !A.host.classList.contains('is-min')) A.resume();
    });
  });
