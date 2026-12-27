  // ---------- PEPMAS.EXE: the welcome window during Pepmas (the scene itself: /pepmas/scene.js, shared with /pepmas) ----------
  var pmSceneP = null;
  function loadPepmasScene() {
    if (window.PepmasScene) return Promise.resolve(window.PepmasScene);
    if (!pmSceneP) pmSceneP = new Promise(function (res, rej) {
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BASE + 'pepmas/scene.css?v=20261227fuse'; document.head.appendChild(css);
      var sc = document.createElement('script'); sc.src = BASE + 'pepmas/scene.js?v=20261227fuse'; sc.onload = function () { res(window.PepmasScene); }; sc.onerror = function () { pmSceneP = null; rej(new Error('scene')); }; document.head.appendChild(sc);
    });
    return pmSceneP;
  }
  // the last call for the free ebooks (Scrypt Family Giveaway; games.scrypt_settings closes it 26 Dec 04:00 UTC). The words
  // follow the clock: days left, then "Last day", then nothing
  function bookBar() {
    var left = Date.UTC(2026, 11, 26, 4) - Date.now(); if (left <= 0) return '';
    var d = Math.floor(left / 86400000), h = Math.floor(left / 3600000);
    return '<div class="pmx-bar pmx-book pms"><img src="img/dogecoin-tricks.jpg" alt="Cover of Dogecoin Tricks" width="40" height="60"><p><b>' + (d < 1 ? 'Last day to win a free ebook!' : 'Last call: win a free ebook!') +
      '<em>⏳ ' + (d >= 2 ? d + ' days left' : d === 1 ? '1 day left' : h >= 1 ? h + ' h left' : 'minutes left') + '</em></b><i>Dogecoin Tricks</i> by chromatic, 16 copies. Answer one question, sign up, done.</p>' +
      '<a class="pms-btn is-hot" href="' + SCRYPT_URL + '#enter" target="_blank" rel="noopener">Enter the draw ↗</a></div>';
  }
  function pepmasApp() {
    try { localStorage.setItem('pondos-pepmas26', '1'); } catch (e) {}
    var again = false; try { again = localStorage.getItem(WEL_KEY) === 'always'; } catch (e) {}
    return openApp('welcome', 'PEPMAS.EXE', 'pep-logo', function (A) {
      A.host.classList.add('pmx-win');
      // on a computer the whole window sits above the taskbar, with no scroll bar for a few pixels: it moves up,
      // and if the screen is still too short its content is drawn a little smaller (owner, 2026-12-06)
      var fitPm = function () {
        var host = A.host;
        if (!host.isConnected || innerWidth <= 760 || host.classList.contains('is-max') || host.classList.contains('is-sized')) return;
        var barEl = document.querySelector('header.top .bar'), floor = barEl ? barEl.getBoundingClientRect().top : innerHeight - 40;
        var room = floor - 8;
        A.body.style.zoom = '';
        host.style.overflow = 'hidden'; host.style.maxHeight = 'none';
        var h = host.offsetHeight;
        if (h > room) { A.body.style.zoom = String(Math.max(0.6, Math.floor((room - 34) / (h - 34) * 1000) / 1000)); h = host.offsetHeight; }
        if (h > room) { host.style.overflow = ''; host.style.maxHeight = room + 'px'; h = room; }
        var t = Math.max(4, Math.min(parseFloat(host.style.top) || 50, floor - 4 - h));
        host.style.top = t + 'px'; host.style.setProperty('--app-top', t + 'px');
      };
      addEventListener('resize', fitPm);
      A.body.innerHTML = '<div class="pmx-host"><p class="pmx-load">' + (NYE ? '🎆 Lighting the fuse…' : '❄ Warming up the cocoa…') + '</p></div>' +
        '<div class="pmx-bar pmx-guide pms"><img src="img/gm-041.webp" alt="Pepe waving hello" width="96" height="64"><p><b>First time here?</b>The Great Book of Pond Awareness explains (almost) everything. Games, free PEP, every odd little icon.</p><button type="button" class="pms-btn is-hot" data-w="guide">📖 Open the book</button></div>' +
        bookBar() +
        '<div class="pmx-foot pms"><label><input type="checkbox"' + (again ? ' checked' : '') + '> Show at every visit</label>' +
        '<span><a class="pms-btn" href="' + BASE + 'pepmas/" target="_blank" rel="noopener">📊 Every payout</a><button type="button" class="pms-btn" data-w="pep">🐸 What is PEP?</button><button type="button" class="pms-btn" data-w="x">✕ Close</button></span></div>';
      loadPepmasScene().then(function (P) {
        if (!A.host.isConnected) return;
        var m = P.mount(A.body.querySelector('.pmx-host'), { join: function () { A.close(); lanParty(); } });
        A.stop = m.stop;
        var calS = A.body.querySelector('.pms-cal');
        A.body.querySelectorAll('.pmx-guide, .pmx-book').forEach(function (b) { if (calS) calS.parentNode.insertBefore(b, calS); });
        fitPm();
        if (window.ResizeObserver) { var ro = new ResizeObserver(function () { requestAnimationFrame(fitPm); }); ro.observe(A.body.querySelector('.pmx-host')); var st0 = A.stop; A.stop = function () { ro.disconnect(); if (st0) st0(); }; }
        pepmasStats().then(function (d) { m.stats(d); }, function () {});
      }, function () { A.body.querySelector('.pmx-load').textContent = 'The snow is late. Close this and open LAN Party for today\'s drop.'; });
      A.body.querySelector('.pmx-foot').addEventListener('click', function (e) {
        var b = e.target.closest('[data-w]'); if (!b) return;
        var w = b.getAttribute('data-w');
        A.close(); if (w === 'pep') location.href = 'which-pepecoin.html';
      });
      A.body.querySelector('.pmx-guide [data-w="guide"]').addEventListener('click', function () { guideApp(); });
      A.body.querySelector('.pmx-foot input').addEventListener('change', function (e) { try { localStorage.setItem(WEL_KEY, e.target.checked ? 'always' : 'seen'); } catch (err) {} });
    }, 700);
  }
  // first visit to the desktop: a short pause after the boot so the desktop is there first
  if (PAGE === 'index' && mainEl && !location.hash && PEPMAS_ON) {
    var pmNow = false;
    try { pmNow = !localStorage.getItem('pondos-pepmas26') || localStorage.getItem(WEL_KEY) === 'always'; if (!localStorage.getItem(WEL_KEY)) localStorage.setItem(WEL_KEY, 'seen'); } catch (e) {}
    if (pmNow) { bootWin = true; setTimeout(function () { if (!apps.welcome) pepmasApp(); }, 1200); }
  } else if (PAGE === 'index' && mainEl && !location.hash) {
    var welNow = false;
    try {
      var wv = localStorage.getItem(WEL_KEY);
      if (wv === 'always') welNow = true;
      else if (!wv) {
        var known = false;
        for (var wi = 0; wi < localStorage.length; wi++) if (/^(pondos-|pepgry|phw-|pk-|wp-|sp-)/.test(localStorage.key(wi) || '')) { known = true; break; }
        if (known) localStorage.setItem(WEL_KEY, 'seen'); else welNow = true;
      }
    } catch (e) {}
    if (welNow) { bootWin = true; setTimeout(function () { if (!apps.welcome) welcomeApp(); }, 1200); }
  }
  // "Show tips when PondOS starts" (off unless the fren ticks it): instead of any start-up balloon
  if (PAGE === 'index' && mainEl && !location.hash && !bootWin && tipStore(TIP_START) === '1') { bootWin = true; setTimeout(function () { if (!apps.tips) tipsApp(); }, 1500); }
  function openFromNote(url) {
    var h = '';
    try { h = new URL(url, location.href).hash; } catch (e) { return; }
    var m;
    if (h === '#lan') lanParty();
    else if ((m = /^#gazette(?:=([0-9]{1,4}))?$/.exec(h))) frogMail(m[1] ? 'gz' + m[1] : 'gz');
    else if ((m = /^#pondvote(?:=([0-9]{1,6}|arcade))?$/.exec(h))) frogMail('votes' + (m[1] ? '=' + m[1] : ''));
    else if ((m = /^#lilies(?:=([0-9a-f-]{36}))?$/i.exec(h))) liliesApp(m[1]);
    else if ((m = /^#curling(?:=([0-9a-f-]{36}))?$/i.exec(h))) curlingApp(m[1]);
    else if ((m = /^#golf(?:=([0-9a-f-]{36}))?$/i.exec(h))) golfApp(m[1]);
    else if (h === '#king') pondKingApp();
    else if (h === '#notify') notifyApp();
  }
  // /meme/#lanpoll (the Vote button on /pepmas): LAN Party with the Pepmas Eve poll unfolded
  if (PAGE === 'index' && mainEl && location.hash === '#lanpoll') setTimeout(pePollOpen, 0);
  if (mainEl && 'serviceWorker' in navigator) {
    if (PAGE === 'index' && (location.hash === '#lan' || location.hash === '#notify')) setTimeout(function () { openFromNote(location.hash); }, 0);
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (e.data && e.data.type === 'pondos-open' && typeof e.data.url === 'string') openFromNote(e.data.url);
    });
    navigator.serviceWorker.getRegistration('./').then(function (r) {
      if (!r) return;
      // PondOS is open: the number on the app icon goes back to 0
      var clear = function () { if (!document.hidden && r.active) r.active.postMessage({ type: 'clear' }); };
      clear(); document.addEventListener('visibilitychange', clear);
      withNotify(function (N, env) { N.sync(env); window.addEventListener('pondos:auth-changed', function () { N.sync(env); }); }).catch(function () {});
    }).catch(function () {});
    // the installed app (home screen icon), first start: one hint where the switch is
    var standaloneNow = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if (standaloneNow && 'PushManager' in window) {
      var hinted = '1'; try { hinted = localStorage.getItem('pondos-push-hint'); localStorage.setItem('pondos-push-hint', '1'); } catch (e) {}
      if (!hinted && !(window.Notification && Notification.permission !== 'default')) setTimeout(function () { autoNotice(0, function () {
        var b = balloon('Notifications', 'Want a ping for mentions, new Gazette issues and challenges? Tap here, or Start > Notifications. Off any time.', 'alarm-still');
        b.style.cursor = 'pointer';
        b.addEventListener('click', function (ev) { if (!ev.target.closest('button')) notifyApp(); });
      }); }, 4000);
    }
  }


  /* ---------------------------------------------------------------- Frog Year's Eve (owner 2026-12-12)
     27 Dec - 1 Jan: a countdown in the tray, a little confetti on the first visit and fireworks on the desktop at
     midnight (behind the windows). ?season=nye previews it; ?fireworks=1 shows the fireworks now. */
  function seasonCanvas(cls) {
    var c = el('canvas', { class: 'season-canvas ' + cls, 'aria-hidden': 'true' });
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(window.innerWidth * dpr); c.height = Math.round(window.innerHeight * dpr);
    document.body.appendChild(c);
    var x = c.getContext('2d'); x.scale(dpr, dpr);
    return { c: c, x: x, w: window.innerWidth, h: window.innerHeight };
  }
  function confetti() {
    if (REDUCE || !document.body) return;
    var C = seasonCanvas('over'), cols = ['#ffd54a', '#f4f1e6', '#ffb52e', '#6fdc7f', '#cfd8e3'], P = [];
    for (var i = 0; i < 140; i++) P.push({ x: Math.random() * C.w, y: -20 - Math.random() * C.h * 0.6, vy: 2 + Math.random() * 3, vx: -1 + Math.random() * 2,
      r: Math.random() * 6.28, vr: -0.2 + Math.random() * 0.4, s: 5 + Math.random() * 6, c: cols[i % cols.length] });
    var t0 = performance.now();
    (function step(t) {
      var k = (t - t0) / 3800; C.x.clearRect(0, 0, C.w, C.h);
      if (k >= 1) { C.c.remove(); return; }
      C.x.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      P.forEach(function (p) {
        p.x += p.vx + Math.sin(p.y / 40); p.y += p.vy; p.r += p.vr;
        C.x.save(); C.x.translate(p.x, p.y); C.x.rotate(p.r); C.x.fillStyle = p.c; C.x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); C.x.restore();
      });
      requestAnimationFrame(step);
    })(t0);
  }
  var fwOn = false;
  function fireworks(ms) {
    if (fwOn || !document.body) return; fwOn = true;
    var C = seasonCanvas('behind'), R = [], S = [], cols = ['#ffd54a', '#ff6b6b', '#6fdc7f', '#7cc4ff', '#f4f1e6', '#ff9ff3'], end = performance.now() + ms, next = 0;
    (function step(t) {
      C.x.globalCompositeOperation = 'destination-out'; C.x.fillStyle = 'rgba(0,0,0,0.22)'; C.x.fillRect(0, 0, C.w, C.h);
      C.x.globalCompositeOperation = 'lighter';
      if (t < end && t > next) { next = t + (REDUCE ? 1400 : 380 + Math.random() * 520);
        R.push({ x: C.w * (0.15 + Math.random() * 0.7), y: C.h - 40, vy: -(7 + Math.random() * 3.5), top: C.h * (0.12 + Math.random() * 0.35), c: cols[Math.floor(Math.random() * cols.length)] }); }
      R = R.filter(function (r) {
        r.y += r.vy; C.x.fillStyle = r.c; C.x.fillRect(r.x - 1, r.y, 2, 6);
        if (r.y > r.top) return true;
        for (var i = 0; i < 110; i++) { var a = Math.random() * 6.283, v = 1.5 + Math.random() * 6.5; S.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: r.c }); }
        return false;
      });
      S = S.filter(function (p) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.985; p.l -= 0.012;
        C.x.globalAlpha = Math.max(p.l, 0); C.x.fillStyle = p.c; C.x.fillRect(p.x, p.y, 2.6, 2.6);
        return p.l > 0;
      });
      C.x.globalAlpha = 1;
      if (t < end || R.length || S.length) requestAnimationFrame(step); else { C.c.remove(); fwOn = false; }
    })(performance.now());
  }
  // the rocket of the fuse (owner, 27 Dec 2026): it leaves the end of the fuse through the top of the screen, comes back big from
  // below, a few big bursts over the windows, then the fireworks over the desktop
  function rocketUp(done) {
    var from = null; [].forEach.call(document.querySelectorAll('.nf-rocket'), function (r) { var b = r.getBoundingClientRect(); if (b.width && b.top > 0 && b.bottom < innerHeight) from = b; });
    root.classList.add('nye-lit');
    if (REDUCE || !document.body.animate) { done(); return; }
    var W = innerWidth, H = innerHeight, size = Math.min(W, H) / 420, n = 0;
    var at = function (x, y, d, s) { return 'translate(' + x + 'px,' + y + 'px) rotate(' + d + 'deg) scale(' + s + ')'; };
    var fly = function (frames, ms, ease, then) {
      var r = el('div', { class: 'nye-fly', 'aria-hidden': 'true' }, NYE_ROCKET + '<i></i>'); document.body.appendChild(r);
      r.animate(frames, { duration: ms, easing: ease, fill: 'forwards' }).onfinish = function () { r.remove(); then(); };
    };
    var show = function () {   // one canvas for all the bursts, about 7 seconds
      var C = seasonCanvas('over'), cols = ['#ffd54a', '#ff8ac2', '#8ff0c0', '#c29bff', '#7cc4ff', '#ffffff'], S = [], next = 0, last = 0;
      (function step(t) {
        if (n < 8 && t > next) {
          var big = n === 0, x = big ? W / 2 : W * (0.15 + Math.random() * 0.7), y = big ? H * 0.3 : H * (0.12 + Math.random() * 0.4), c = cols[n % 6], c2 = cols[(n + 2) % 6];
          for (var i = 0; i < (big ? 260 : 130); i++) { var a = Math.random() * 6.283, v = (big ? 3 : 2) * size * (0.4 + Math.random() * 2.4); S.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: i % 3 ? c : c2 }); }
          n++; last = t; next = t + 500 + Math.random() * 500; }
        C.x.clearRect(0, 0, C.w, C.h);
        S = S.filter(function (p) { p.x += p.vx; p.y += p.vy; p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.05; p.l -= 0.011; if (p.l <= 0) return false;
          C.x.globalAlpha = p.l; C.x.fillStyle = p.c; C.x.fillRect(p.x, p.y, 3 + 3 * p.l, 3 + 3 * p.l); return true; });
        if (S.length || n < 8) requestAnimationFrame(step); else C.c.remove();
      })(performance.now());
      done();
    };
    var rise = function () { fly([{ transform: at(W / 2, H + 90, 0, 2.2) }, { transform: at(W / 2, H * 0.3, 0, 2.6) }], 1300, 'cubic-bezier(.3,.1,.6,1)', show); };
    if (!from) { rise(); return; }
    var x0 = from.left + from.width / 2, y0 = from.top + from.height / 2;
    fly([{ transform: at(x0, y0, 40, 1) }, { transform: at(x0 - 4, y0 + 5, 8, 1.15), offset: 0.35 }, { transform: at(x0, -140, 0, 1.5) }], 900, 'ease-in', rise);
  }
  (function frogYearsEve() {
    if (SEASON !== 'nye' || !document.body) return;
    var now = new Date(), year = now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
    var midnight = new Date(year, 0, 1, 0, 0, 0).getTime();
    var once = false; try { once = sessionStorage.getItem('pondos-confetti') === '1'; sessionStorage.setItem('pondos-confetti', '1'); } catch (e) {}
    if (!once) setTimeout(confetti, 900);
    var tray = document.querySelector('.tray'), clockEl = tray && tray.querySelector('.tray-clock');
    var chip = el('button', { type: 'button', class: 'tray-nye', title: 'Frog Year’s Eve' });
    if (tray) tray.insertBefore(chip, clockEl || null);
    chip.addEventListener('click', function () {
      balloon('Frog Year’s Eve', Date.now() < midnight ? 'Fireworks over the pond at midnight, your time. Leave PondOS open and watch the desktop. 🎆' : 'Happy ' + year + ', frens! 🐸🎆', 'pep-logo');
      if (Date.now() >= midnight) fireworks(20000);
    });
    var pad = function (n) { return (n < 10 ? '0' : '') + n; }, timer = 0;
    var tick = function () {
      clearTimeout(timer);
      var left = midnight - Date.now();
      // the fuse: from 27 December 00:00 to midnight, never quite empty before it is time
      root.style.setProperty('--nye-p', Math.max(0.03, Math.min(0.985, 1 - left / 432e6)).toFixed(4));
      if (left <= 0) {
        chip.innerHTML = '🎆 <span class="lbl">Happy</span> <b>' + year + '</b>';
        if (left <= -60000) root.classList.add('nye-lit');
        if (left > -1200000) { if (left > -60000) rocketUp(function () { fireworks(120000); }); else fireworks(45000); balloon('Happy ' + year + '!', 'The pond says hi to ' + year + '. Happy new year, frens! 🐸🎆', 'pep-logo'); }
        return;
      }
      var d = Math.floor(left / 86400000), h = Math.floor(left / 3600000) % 24, m = Math.floor(left / 60000) % 60, sec = Math.floor(left / 1000) % 60;
      chip.innerHTML = '🎆 <span class="lbl">' + year + ' in</span> <b>' + (d ? d + 'd ' + pad(h) + 'h' : h ? h + 'h ' + pad(m) + 'm' : pad(m) + ':' + pad(sec)) + '</b>';
      timer = setTimeout(tick, left < 3600000 ? 1000 - (Date.now() % 1000) : 30000);
    };
    tick();
    if (/[?&]fireworks=1\b/.test(location.search)) setTimeout(function () { rocketUp(function () { fireworks(30000); }); }, 2500);
  })();

  window.Meme = { json: json, fmt: fmt, fill: fill, lineChart: lineChart, base: BASE, data: DATA, page: PAGE };
  root.classList.remove('pond-boot');   // boot.js hid the page until the desktop was built
})();
