  // ---------- screensaver: after two idle minutes a PEP coin bounces around ----------
  var saverEl = null, idleT = null;
  function saver(force) {
    if (saverEl || (!force && (REDUCE || document.hidden || maxW || document.querySelector('dialog[open]')))) return;
    // media playing (PEP-TV, Pond TV) keeps the screen awake
    if (!force && Array.prototype.some.call(document.querySelectorAll('video, audio'), function (m) { return !m.paused; })) { clearTimeout(idleT); idleT = setTimeout(saver, 120000); return; }
    // a fren's game (Community Arcade) runs on another site: we cannot see its mouse and keys, so a clicked-in game counts as playing
    if (!force && document.activeElement && document.activeElement.classList.contains('ca-frame')) { clearTimeout(idleT); idleT = setTimeout(saver, 120000); return; }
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
    document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IFRAME') { try { e.target.contentWindow.__pondPoke = false; } catch (x) {} watchFrame(e.target); } }, true);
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
    var A = { id: id, host: host, body: host.querySelector('.app-body'), stop: null, w0: host.style.width };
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
    // a window pulled by an edge (szDown below) has a fixed height: then its content fills it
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
    szPut(A, n);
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

  // a phone opened a window on its side (placed in pixels) and was turned back: a phone window is centred by the CSS
  addEventListener('resize', function () {
    if (window.innerWidth > 760) return;
    Object.keys(apps).forEach(function (k) { var A = apps[k]; if (!A || A.host.classList.contains('app-gadget')) return; A.host.style.left = A.host.style.transform = ''; A.moved = false; if (A.host.classList.contains('is-sized') || sz[k]) { A.host.style.width = A.w0; A.host.style.height = ''; } });
  });

  // ---------- resize a window by any edge or corner, with a mouse (a fren asked, 29 Dec 2026) ----------
  // Every window remembers its size in this browser; a double-click on an edge brings the normal size back. Pond HQ too
  // (it stands in the page and not above it, so it gets its size through --hq-w and --hq-h, only on a computer).
  var SZ_STORE = 'pondos-winsize', sz = {}, szFine = matchMedia('(hover: hover) and (pointer: fine)').matches, szBusy = false, szCur = '';
  try { var szWas = JSON.parse(localStorage.getItem(SZ_STORE) || '{}'); Object.keys(szWas).slice(-60).forEach(function (k) { var v = szWas[k]; if (Array.isArray(v) && v[0] >= 200 && v[0] < 9000 && v[1] >= 0 && v[1] < 9000) sz[k] = [+v[0], +v[1]]; }); } catch (e) {}
  function szKeep(id, w, h) { delete sz[id]; if (w) sz[id] = [Math.round(w), Math.round(h || 0)]; try { if (Object.keys(sz).length) localStorage.setItem(SZ_STORE, JSON.stringify(sz)); else localStorage.removeItem(SZ_STORE); } catch (e) {} }
  function szCan(host) { return !!host && host.isConnected && !host.matches('.is-max, .app-full, .app-gadget, .pst-win, .is-min, .is-closed, :fullscreen'); }
  function szPut(A, n) {   // a window opens the size it was left
    var s = sz[A.id], h = A.host; if (!s || !szFine || window.innerWidth <= 760 || !szCan(h)) return;
    h.style.width = Math.min(s[0], window.innerWidth - 16) + 'px'; if (s[1]) { h.style.height = Math.min(s[1], window.innerHeight - 60) + 'px'; h.classList.add('is-sized'); }
    h.style.left = Math.max(8, Math.min((window.innerWidth - h.offsetWidth) / 2 + n * 28, window.innerWidth - h.offsetWidth - 8)) + 'px';
  }
  function szHq() { return window.innerWidth > 1100 && root.classList.contains('hq-on') ? wins.filter(function (w) { return w.state === 'open' && w.body.classList.contains('hero'); })[0] || null : null; }
  function szHqPut() {
    var W = wins.filter(function (w) { return w.body.classList.contains('hero'); })[0], s = sz.hq; if (!W) return;
    W.host.classList.toggle('hq-sized', !!s); W.host.classList.toggle('hq-tall', !!(s && s[1]));
    if (s) { W.host.style.setProperty('--hq-w', s[0] + 'px'); W.host.style.setProperty('--hq-h', s[1] + 'px'); }
  }
  function szHit(e) {   // which window and which edge is under the mouse
    if (!szFine || e.pointerType === 'touch' || window.innerWidth <= 760 || !e.target.closest || root.classList.contains('desk-try') || e.target.closest('header.top, .startmenu, .ctx, dialog, .os-dlg, .saver, .tour, .desk-ask')) return null;
    var on = e.target.closest('.app-win'), W = on ? null : szHq(), list = on ? [on] : [activeApp && activeApp.host, W && W.host];
    for (var i = 0; i < list.length; i++) {
      if (!szCan(list[i])) continue;
      var r = list[i].getBoundingClientRect(), x = e.clientX, y = e.clientY; if (x < r.left - 4 || x > r.right + 4 || y < r.top - 4 || y > r.bottom + 4) continue;
      var w = x < r.left + 4, ea = x > r.right - 4, no = y < r.top + 3, s = y > r.bottom - 4; if (!W && x > r.right - 15 && y > r.bottom - 15) ea = s = true;   // the whole little grip, as before
      if (!(w || ea || no || s)) continue;
      if (no || s) { w = w || x < r.left + 14; ea = ea || x > r.right - 14; } else { no = y < r.top + 14; s = y > r.bottom - 14; }   // a corner is easier to catch
      return { host: list[i], W: W && W.host === list[i] ? W : null, r: r, d: (no ? 'n' : s ? 's' : '') + (w ? 'w' : ea ? 'e' : '') };
    }
    return null;
  }
  function szLook(d) { if (d === szCur) return; if (szCur) root.classList.remove('rz', 'rz-' + szCur); szCur = d; if (d) root.classList.add('rz', 'rz-' + d); }
  function szAppOf(host) { return Object.keys(apps).map(function (k) { return apps[k]; }).filter(function (A) { return A && A.host === host; })[0] || null; }
  if (szFine) {
    document.addEventListener('pointermove', function (e) { if (!szBusy && !e.buttons) { var h = szHit(e); szLook(h ? h.d : ''); } }, { passive: true });
    document.addEventListener('pointerdown', function (e) {
      if (e.button || szBusy) return;
      var h = szHit(e); if (!h) return;
      var host = h.host, W = h.W, A = W ? null : szAppOf(host), r = h.r, d = h.d, st = host.style, has = function (c) { return d.indexOf(c) >= 0; }; if (!W && !A) return;
      e.preventDefault(); e.stopPropagation(); szBusy = true; szLook(d); root.classList.add('rz-on');
      if (A) focusApp(A); else focusW(W);
      try { host.setPointerCapture(e.pointerId); } catch (err) {}
      var x0 = e.clientX, y0 = e.clientY, done = false, minW = W ? 640 : 300, minH = W ? 300 : 160, ox = W ? W.x : 0, oy = W ? W.y : 0;
      var mv = function (ev) {
        var dx = ev.clientX - x0, dy = ev.clientY - y0, w = r.width, t = r.height; if (!done && Math.abs(dx) + Math.abs(dy) < 3) return; done = true;
        if (has('e')) w = Math.min(Math.max(minW, w + dx), window.innerWidth - 4 - r.left); if (has('w')) w = Math.min(Math.max(minW, w - dx), r.right - 4);
        if (has('s')) t = Math.max(minH, Math.min(t + dy, W ? 1e4 : window.innerHeight - 44 - r.top)); if (has('n')) t = Math.max(minH, Math.min(t - dy, r.bottom - 4));
        if (W) {
          sz.hq = [Math.round(w), has('n') || has('s') ? Math.round(t) : (sz.hq || [0, 0])[1]]; szHqPut();
          W.x = ox + (has('w') ? r.width - w : 0); W.y = oy + (has('n') ? r.height - t : 0); st.transform = 'translate(' + Math.round(W.x) + 'px,' + Math.round(W.y) + 'px)'; return;
        }
        A.moved = true; st.transform = 'none'; st.left = r.left + 'px'; st.top = r.top + 'px'; st.width = Math.round(w) + 'px';
        if (has('n') || has('s')) { st.height = Math.round(t) + 'px'; host.classList.add('is-sized'); }
        if (has('w')) st.left = Math.round(r.right - host.offsetWidth) + 'px';
        if (has('n')) st.top = Math.round(r.bottom - host.offsetHeight) + 'px';   // a window with little in it does not grow taller than that
        st.setProperty('--app-top', st.top);
      };
      var up = function () {
        ['pointermove', 'pointerup', 'pointercancel'].forEach(function (n) { document.removeEventListener(n, n === 'pointermove' ? mv : up, true); });
        szBusy = false; root.classList.remove('rz-on'); szLook('');
        var eat = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', eat, true); setTimeout(function () { document.removeEventListener('click', eat, true); }, 0);   // letting go next to the window is not a click on the wallpaper
        if (!done) return;
        if (W) { szKeep('hq', sz.hq[0], sz.hq[1]); try { var all = JSON.parse(sessionStorage.getItem('pondos-pos-' + PAGE) || '{}'); all[W.idx] = [Math.round(W.x), Math.round(W.y)]; sessionStorage.setItem('pondos-pos-' + PAGE, JSON.stringify(all)); } catch (err) {} }
        else szKeep(A.id, host.offsetWidth, st.height ? host.offsetHeight : 0);
        window.dispatchEvent(new Event('resize'));
      };
      document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
    }, true);
    document.addEventListener('dblclick', function (e) {
      var h = szHit(e); if (!h) return; e.preventDefault(); e.stopPropagation();
      if (h.W) { szKeep('hq'); szHqPut(); return; }
      var A = szAppOf(h.host); if (!A) return; szKeep(A.id); A.host.style.width = A.w0; A.host.style.height = ''; A.host.classList.remove('is-sized'); window.dispatchEvent(new Event('resize'));
    }, true);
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
