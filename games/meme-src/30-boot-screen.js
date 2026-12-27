  // ---------- boot screen, once per visit ----------
  var booted = '1';
  try { booted = sessionStorage.getItem('pondos-boot'); sessionStorage.setItem('pondos-boot', '1'); } catch (e) {}
  // search engine crawlers get the page straight away, without the boot screen in front of it
  var BOT = /bot|crawl|spider|slurp|lighthouse|inspectiontool/i.test(navigator.userAgent || '');
  // Personalize > Comfort can switch it off for good (owner, 28 Dec 2026)
  var NOBOOT = false; try { NOBOOT = localStorage.getItem('pondos-noboot') === '1'; } catch (e) {}
  if (!booted && !REDUCE && !BOT && !NOBOOT && mainEl) {
    var boot = el('div', { class: 'boot', 'aria-hidden': 'true' });
    boot.innerHTML = '<div class="boot-in"><img class="boot-coin" src="img/pep-loading.webp" alt="" width="180" height="180"><p class="boot-name">Pond<b>OS</b> <span>98 Second Frog Edition</span></p>' +
      '<ol class="boot-log"></ol><div class="boot-bar"><i></i></div><p class="boot-skip">click or press any key to skip</p></div>';
    document.body.appendChild(boot);
    root.classList.add('booting');
    var log = boot.querySelector('.boot-log'), timers = [], done = false;
    var finish = function () {
      if (done) return; done = true;
      timers.forEach(clearTimeout);
      boot.classList.add('out'); root.classList.remove('booting');
      setTimeout(function () { boot.remove(); }, 400);
      document.removeEventListener('keydown', finish); boot.removeEventListener('pointerdown', finish);
    };
    document.addEventListener('keydown', finish); boot.addEventListener('pointerdown', finish);
    var lines = [
      ['Mounting C:\\Pond', 'ok'],
      ['Loading memes', 'ok'],
      ['Loading receipts', 'ok, one per number'],
      ['Checking ticker: PEP ≠ PEPE', 'ok'],
      ['Scrypt engine, shared with LTC + DOGE', 'ok'],
      ['Price, hourly snapshot', function () { return window.PepPrices ? window.PepPrices.pepQuote().then(function (q) { return fmt.usd(q.usd); }) : Promise.reject(); }],
      ['Blocks, daily snapshot', function () { return json('network.json').then(function (n) { return '#' + fmt.int(n.rows[n.rows.length - 1][1]); }); }],
      ['Seed phrase requests', 'never. Whoever asks is a scammer'],
      ['Starting desktop', '…']
    ];
    boot.querySelector('.boot-bar i').style.transitionDuration = (lines.length * 0.23 + 0.2) + 's';
    requestAnimationFrame(function () { requestAnimationFrame(function () { boot.classList.add('go'); }); });
    lines.forEach(function (l, i) {
      timers.push(setTimeout(function () {
        var li = el('li', null, '<span class="k">' + l[0] + '</span><span class="dots"></span><span class="v">' + (typeof l[1] === 'string' ? l[1] : '…') + '</span>');
        log.appendChild(li);
        if (typeof l[1] === 'function') {
          var v = li.querySelector('.v');
          Promise.race([l[1](), new Promise(function (r, j) { setTimeout(j, 700); })]).then(function (t) { v.textContent = t; }, function () { v.textContent = 'later'; });
        }
      }, 120 + i * 230));
    });
    timers.push(setTimeout(finish, 120 + lines.length * 230 + 650));
  }

  /* ---------------------------------------------------------------- living sky
     The wallpaper follows the visitor's clock. Pepe is the sun: by day he grins over the green hill, from 18:00
     he sinks behind it while the sky turns orange, the night picture fades in, and at 20:00 sad Pepe rises over
     the mountains like the moon. Before dawn he sets again and happy Pepe climbs back up by 07:30.
     Only CSS moves anything: this sets a few numbers on .sky twice a minute, and only while the tab is visible.
     The second picture's layers load only when its turn is within the hour. Wallpaper mode (right click on the
     desktop, Wallpapers folder): clock / always day / always night / still, or a picture (boot.js, POND_WALLS). */
  var SKY = [
    // minute of the day, day-Pepe down (0 up, 1 hidden), night-Pepe down, night picture opacity, sunset tint
    [0, 1, 0, 1, 0.8], [300, 1, 0, 1, 0.8], [360, 1, 1, 1, 0.8], [400, 1, 1, 0, 0.7], [450, 0, 1, 0, 0],
    [1080, 0, 1, 0, 0], [1140, 1, 1, 0, 0.9], [1170, 1, 1, 0, 0.9], [1200, 1, 1, 1, 0.9], [1260, 1, 0, 1, 0.8], [1440, 1, 0, 1, 0.8]
  ];
  function skyAt(m) {
    m = ((m % 1440) + 1440) % 1440;
    for (var i = 1; i < SKY.length; i++) {
      var a = SKY[i - 1], b = SKY[i];
      if (m <= b[0]) {
        var t = (m - a[0]) / (b[0] - a[0] || 1);
        return [1, 2, 3, 4].map(function (k) { return a[k] + (b[k] - a[k]) * t; });
      }
    }
    return SKY[0].slice(1);
  }
  sky = (function () {
    if (!document.body || !(window.CSS && CSS.supports && CSS.supports('width', '1cqw'))) return null;
    var mode = WALLS.mode(), demo = null, timer = 0, lastM = null;
    var box = el('div', { class: 'sky sky-jump', 'aria-hidden': 'true' });
    function scene(name) {
      var s = el('div', { class: 'sky-scene scene-' + name });
      var files = ['sky', 'pepe', 'front'], imgs = files.map(function (f) {
        var im = el('img', { class: 'sky-' + (f === 'sky' ? 'bg' : f), alt: '', decoding: 'async' });
        s.appendChild(im);
        return im;
      });
      var loaded = false;
      s.load = function () {
        if (loaded) return; loaded = true;
        var left = imgs.length;
        imgs.forEach(function (im, i) {
          im.onload = function () { if (--left === 0) { s.classList.add('ready'); if (s.onready) s.onready(); } };
          // winter (owner 2026-12-12): Pepmas and Frog Year's Eve use the frosted forest at night and, until
          // 26 December, the Pepes in Santa hats (taller pictures: meme.css moves them to match). The day keeps
          // the green hill (owner 2026-12-20: no snowy day), only Pepe wears the hat.
          var f = files[i], hat = SEASON === 'pepmas' && f === 'pepe';
          var dir = hat || (SEASON && name === 'night' && f !== 'pepe') ? 'img/sky/winter/' : 'img/sky/';
          im.src = dir + name + '-' + f + (hat ? '-hat' : '') + '.webp';
        });
      };
      return s;
    }
    var day = scene('day'), night = scene('night');
    day.onready = function () { if (lastM !== null) paint(); };
    day.appendChild(el('div', { class: 'sky-tint' }));
    day.appendChild(el('div', { class: 'sky-glow' }));
    // a handful of stars that blink over the night sky and fireflies over the forest, always in the same places
    var seed = 7, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (var i = 0; i < 14; i++) {
      var st = el('i', { class: 'sky-star' });
      st.style.left = (3 + rnd() * 66).toFixed(1) + '%'; st.style.top = (2 + rnd() * 30).toFixed(1) + '%';
      st.style.animationDelay = (-rnd() * 4).toFixed(1) + 's'; st.style.animationDuration = (3 + rnd() * 4).toFixed(1) + 's';
      night.insertBefore(st, night.children[1]);
    }
    for (var j = 0; j < 9; j++) {
      var fl = el('i', { class: 'sky-fly' });
      fl.style.left = (6 + rnd() * 88).toFixed(1) + '%'; fl.style.top = (74 + rnd() * 22).toFixed(1) + '%';
      fl.style.animationDelay = (-rnd() * 9).toFixed(1) + 's'; fl.style.animationDuration = (7 + rnd() * 6).toFixed(1) + 's';
      night.appendChild(fl);
    }
    box.appendChild(day); box.appendChild(night);
    document.body.insertBefore(box, document.body.firstChild);

    function minuteNow() {
      if (demo !== null) return demo;
      if (mode === 'day') return 720;
      if (mode === 'night') return 0;
      var d = new Date();
      return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
    }
    function paint() {
      var m = minuteNow(), v = skyAt(m);
      var statusBar = document.querySelector('meta[name="theme-color"]');
      // a picture from the Wallpapers folder: one still image, no layers load (the "Watch the sun set" show hides it for a moment)
      var pic = WALLS.show(demo === null ? mode : '');
      var statusColor = pic || (v[2] >= 0.5 ? '#263451' : '#526e99');
      if (statusBar && statusBar.content !== statusColor) statusBar.content = statusColor;
      if (pic) { box.hidden = true; lastM = null; return; }
      // Still: only the plain picture under the sky, day or night by the clock; no layers load, nothing moves
      box.hidden = mode === 'still' && demo === null;
      if (box.hidden) {
        root.classList.toggle('sky-night', v[2] >= 0.5); root.classList.toggle('sky-day', v[2] < 0.5);
        lastM = null;
        return;
      }
      // a big step (first paint, a tab left alone for an hour, a mode change) jumps instead of sliding for 30 s
      var jump = lastM === null || (demo === null && Math.abs(((m - lastM + 720) % 1440) - 720) > 3);
      box.classList.toggle('sky-jump', jump);
      if (jump) void box.offsetWidth;
      box.style.setProperty('--day-down', v[0].toFixed(4));
      box.style.setProperty('--night-down', v[1].toFixed(4));
      // the night picture fades in over the day layers; until those are loaded only the flat day wallpaper is
      // under it, and a half-faded night showed the whole grinning Pepe through it, so snap instead of fading
      var nightOp = day.classList.contains('ready') ? v[2] : v[2] >= 0.5 ? 1 : 0;
      box.style.setProperty('--night', nightOp.toFixed(4));
      box.style.setProperty('--tint', v[3].toFixed(4));
      lastM = m;
      // the static picture under the sky (and the first paint of the next visit) follow along
      root.classList.toggle('sky-night', v[2] >= 0.5);
      root.classList.toggle('sky-day', v[2] < 0.5);
      // load a picture's layers only when it is on screen or will be within the hour
      var need = { day: false, night: false };
      for (var k = 0; k <= 60; k += 10) {
        var w = skyAt(m + (demo === null ? k : 0));
        if (w[2] > 0) need.night = true;
        if (w[2] < 1) need.day = true;
      }
      if (need.day) day.load();
      if (need.night) night.load();
      if (jump) requestAnimationFrame(function () { box.classList.remove('sky-jump'); });
    }
    function tick() {
      clearTimeout(timer);
      if (document.hidden || demo !== null) return;
      paint();
      timer = setTimeout(tick, 30000);
    }
    document.addEventListener('visibilitychange', tick);
    tick();
    return {
      mode: function () { return mode; },
      setMode: function (m) {
        mode = m; lastM = null;
        tick();
      },
      // a whole evening and night in about 40 seconds, then back to the real clock
      demo: function () {
        if (demo !== null) return;
        day.load(); night.load();
        demo = 1060; lastM = null; paint();
        box.classList.add('sky-fast');
        var step = function () {
          // slow through the changes, quick through the long quiet hours
          var same = skyAt(demo).join() === skyAt(demo + 15).join();
          demo += REDUCE ? 20 : same ? 15 : 2.5;
          if (demo >= 1440 + 460) { demo = null; box.classList.remove('sky-fast'); lastM = null; tick(); return; }
          paint();
          setTimeout(step, REDUCE ? 400 : 50);
        };
        setTimeout(step, 600);
      }
    };
  })();

  // links to PEP Games in the page text open the Games folder (a phone gets the 98-style games page)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="../games/"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (window.innerWidth < 760) location.href = osPage(''); else gamesFolder();
  });
