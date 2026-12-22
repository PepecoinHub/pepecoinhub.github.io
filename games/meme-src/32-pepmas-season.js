  // ---------- PEPMAS.EXE: the welcome window during Pepmas (the scene itself: /pepmas/scene.js, shared with /pepmas) ----------
  var pmSceneP = null;
  function loadPepmasScene() {
    if (window.PepmasScene) return Promise.resolve(window.PepmasScene);
    if (!pmSceneP) pmSceneP = new Promise(function (res, rej) {
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BASE + 'pepmas/scene.css?v=20261222eve'; document.head.appendChild(css);
      var sc = document.createElement('script'); sc.src = BASE + 'pepmas/scene.js?v=20261222eve'; sc.onload = function () { res(window.PepmasScene); }; sc.onerror = function () { pmSceneP = null; rej(new Error('scene')); }; document.head.appendChild(sc);
    });
    return pmSceneP;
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
      var meL = whoAmI(), guestL = !(meL && meL.discord);
      A.body.innerHTML = '<div class="pmx-host"><p class="pmx-load">' + (NYE ? '🎆 Lighting the fuse…' : '❄ Warming up the cocoa…') + '</p></div>' +
        (guestL ? '<div class="pmx-logon pms"><img src="img/pep-logo.webp" alt="" width="34" height="34"><p><b>Staying a while, fren?</b><span>Log on with Discord and the pond remembers you: Fren Passport, stamps, avatars, PepeGochi and ranks. Your guest name comes with you. Guests still get the drop.</span></p><button type="button" class="pms-btn" data-w="logon">Log on with Discord</button></div>' : '') +
        '<div class="pmx-pe"></div>' +
        '<div class="pmx-foot pms"><label><input type="checkbox"' + (again ? ' checked' : '') + '> Show at every visit</label>' +
        '<span><a class="pms-btn" href="' + BASE + 'pepmas/" target="_blank" rel="noopener">📊 Every payout</a><button type="button" class="pms-btn" data-w="pep">🐸 What is PEP?</button><button type="button" class="pms-btn" data-w="txt">📄 WELCOME.TXT</button><button type="button" class="pms-btn" data-w="x">✕ Close</button></span></div>';
      // the Pepmas Eve poll line, over the buttons (owner, 2026-12-19)
      peLoad().then(function (st) {
        var slot = A.body.querySelector('.pmx-pe'), h = peHtml(st, 'welcome');
        if (!slot || !h || !A.host.isConnected) return;
        slot.innerHTML = h; peWire(slot, function () { A.close(); }); fitPm();
      });
      loadPepmasScene().then(function (P) {
        if (!A.host.isConnected) return;
        var m = P.mount(A.body.querySelector('.pmx-host'), { join: function () { A.close(); lanParty(); } });
        A.stop = m.stop;
        var lgS = A.body.querySelector('.pmx-logon'), calS = A.body.querySelector('.pms-cal');
        if (lgS && calS) calS.parentNode.insertBefore(lgS, calS);
        fitPm();
        if (window.ResizeObserver) { var ro = new ResizeObserver(function () { requestAnimationFrame(fitPm); }); ro.observe(A.body.querySelector('.pmx-host')); var st0 = A.stop; A.stop = function () { ro.disconnect(); if (st0) st0(); }; }
        pepmasStats().then(function (d) { m.stats(d); }, function () {});
      }, function () { A.body.querySelector('.pmx-load').textContent = 'The snow is late. Close this and open LAN Party for today\'s drop.'; });
      A.body.querySelector('.pmx-foot').addEventListener('click', function (e) {
        var b = e.target.closest('[data-w]'); if (!b) return;
        var w = b.getAttribute('data-w');
        if (w === 'txt') { welcomeTxt(); return; }
        A.close(); if (w === 'pep') location.href = 'which-pepecoin.html';
      });
      var lgB = A.body.querySelector('[data-w="logon"]'); if (lgB) lgB.addEventListener('click', function () { A.close(); logOn(); });
      A.body.querySelector('.pmx-foot input').addEventListener('change', function (e) { try { localStorage.setItem(WEL_KEY, e.target.checked ? 'always' : 'seen'); } catch (err) {} });
    }, 700);
  }
  function welcomeTxt() {
    openApp('welcometxt', 'WELCOME.TXT - Notepad', 'news', function (A) {
      A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
      A.body.querySelector('.notepad').textContent = ['WELCOME.TXT', '', 'New in the pond? Here is the map, fren.', '',
        'LAN Party ....... the chat. Say gm.' + (Date.now() < Date.UTC(2026, 11, 31, 23) ? ' In December: free PEP every day.' : ''),
        'Pepe Guesser .... find Pepe on the world map. New photo daily.',
        'Pond Curling .... slide a frog vs a fren. Play when you like.',
        'Pond King ....... rock, paper, scissors for the throne.',
        'Frog Mail ....... The Pond Gazette, our weekly newspaper.',
        'PEP Spotted ..... Pepecoin in the wild. Tips for finders.',
        'Internet ........ the facts about PEP. With receipts.',
        'Arcade .......... games for one. No fren needed.', '',
        'LOG ON (DISCORD)?', '  Not needed. Guests can play and join drops.', '  Discord keeps your passport, stamps, avatars and ranks.', '',
        'THE GOLDEN RULE', '  PondOS only ever asks for a PEP address (starts with P).', '  Never type your seed phrase. Not here. Not anywhere.', '',
        'LOST?', '  Start > Find... finds anything.', '  Start > Welcome brings this back.', '',
        'Welcome to the pond. Be nice, have fun.', '- the frogs'].join('\n');
    }, 520);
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
    else if ((m = /^#referendum(?:=([0-9]{1,6}|arcade))?$/.exec(h))) frogMail('votes' + (m[1] ? '=' + m[1] : ''));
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
      if (left <= 0) {
        chip.innerHTML = '🎆 <span class="lbl">Happy</span> <b>' + year + '</b>';
        if (left > -1200000) { fireworks(left > -60000 ? 120000 : 45000); balloon('Happy ' + year + '!', 'The pond says hi to ' + year + '. Happy new year, frens! 🐸🎆', 'pep-logo'); }
        return;
      }
      var d = Math.floor(left / 86400000), h = Math.floor(left / 3600000) % 24, m = Math.floor(left / 60000) % 60, sec = Math.floor(left / 1000) % 60;
      chip.innerHTML = '🎆 <span class="lbl">' + year + ' in</span> <b>' + (d ? d + 'd ' + pad(h) + 'h' : h ? h + 'h ' + pad(m) + 'm' : pad(m) + ':' + pad(sec)) + '</b>';
      timer = setTimeout(tick, left < 3600000 ? 1000 - (Date.now() % 1000) : 30000);
    };
    tick();
    if (/[?&]fireworks=1\b/.test(location.search)) setTimeout(function () { fireworks(30000); }, 1200);
  })();

  window.Meme = { json: json, fmt: fmt, fill: fill, lineChart: lineChart, base: BASE, data: DATA, page: PAGE };
  root.classList.remove('pond-boot');   // boot.js hid the page until the desktop was built
})();
