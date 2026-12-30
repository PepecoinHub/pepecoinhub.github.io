// PEPMAS scene (owner, 2026-12-02): the winter night of the Pepmas event, shared by /pepmas and PEPMAS.EXE in PondOS.
// Falling snow, blinking lights, Santa Pepe with his cocoa, a gift that opens on today's drop with a burst of PEP coins,
// and the calendar: 30 gifts that grow with the daily pool (poolFor: day k = k × 2150 PEP, Pepmas Eve 250,000, a bit extra after it, as in games.gdrop_schedule).
// Usage: PepmasScene.mount(element, { join: function () {}, joinHref: '/meme/#lan' }) → { stop(), stats(d) }
// Data: gry_gdrop_state (public) for the gift, gry_pepmas_stats (public, optional) for the calendar captions.
(function () {
  'use strict';
  var SB_URL = 'https://azbwciqfbsdpwubznncg.supabase.co', SB_KEY = 'sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX';
  var ROOT = '/', DAYS = 30, STEP = 2150;
  var PAPER = [['#d62b2b', '#ffd54a'], ['#1f7a3a', '#ff5a4f'], ['#e9b521', '#c62828'], ['#2a62c9', '#e8eef7'], ['#f4f1ea', '#d62b2b'], ['#7b2fbf', '#ffd54a']];
  // From 27 December (the visitor's calendar, like PondOS) the scene is Frog Year's Eve: party hat, confetti, violet and
  // gold. PondOS has the class from boot.js; on /pepmas this file sets it. The drops, the pools and the days do not change.
  var root = document.documentElement;
  if (!root.classList.contains('pondos')) {
    var t0 = new Date(), sz = t0.getMonth() === 11 && t0.getDate() >= 27 || t0.getMonth() === 0 && t0.getDate() === 1 ? 'nye' : '';
    try { sz = (/[?&]season=(pepmas|nye|none)\b/.exec(location.search) || [])[1] || sessionStorage.getItem('pondos-season') || sz; } catch (e) {}
    if (sz === 'nye') {
      root.classList.add('season-nye');
      var ny = document.createElement('link'); ny.rel = 'stylesheet'; ny.href = ROOT + 'meme/nye.css?v=20261227bali'; document.head.appendChild(ny);
    }
  }
  // the fuse of Frog Year's Eve instead of the bulbs (owner, 27 Dec 2026), same markup as nyeFuse() in PondOS. In PondOS meme.js
  // moves it and launches the rocket; on /pepmas this file does.
  var FUSE = '<div class="nye-fuse" aria-hidden="true"><i class="nf-ash"></i><i class="nf-rope"></i><i class="nf-spark"></i><svg class="nf-rocket" viewBox="0 0 40 72" width="26" height="47"><path d="M27 44v27" stroke="#b98a4e" stroke-width="3"/><path d="M8 24h20v26H8z" fill="#7a45d6"/><path d="M8 30h20v5H8zM8 40h20v5H8z" fill="#ffd54a"/><path d="M4 25 18 3l14 22z" fill="#ff5a8a"/><path d="M4 25 18 3v22z" fill="#ff8ab0"/><path d="M8 24h5v26H8z" fill="#fff" opacity=".22"/><path d="M12 50h12l2 5H10z" fill="#3b1a78"/></svg></div>';
  function burn() {
    var n = new Date(), l = new Date(n.getMonth() === 0 ? n.getFullYear() : n.getFullYear() + 1, 0, 1).getTime() - n;
    root.style.setProperty('--nye-p', Math.max(.03, Math.min(.985, 1 - l / 432e6)).toFixed(4));
    if (n.getMonth() === 0) { root.classList.add('nye-lit'); return; }
    setTimeout(burn, Math.max(250, Math.min(30000, l)));
  }
  if (root.classList.contains('season-nye') && !root.classList.contains('pondos')) burn();
  var NYE = root.classList.contains('season-nye'), PAPERS = ['#ffd54a', '#ff7ab8', '#8ff0c0', '#6dd9ff', '#c29bff'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function rpc(name) {
    return fetch(SB_URL + '/rest/v1/rpc/' + name, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { if (!r.ok) throw new Error(name); return r.json(); });
  }
  function fmt(x) { return (Math.floor(Number(x) || 0)).toLocaleString('en-US'); }
  function warsaw() { return new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Warsaw' })); }
  // ?pmday=24 shows how the page looks on 24 December (only the look: the drop itself always comes from the server)
  var TEST_DAY = (/[?&]pmday=(\d{1,2})\b/.exec(location.search) || [])[1];
  // the last drop stays open for 36 hours, until 11:00 UTC on 1 January (owner, 30 Dec 2026): so long it is still day 30
  var END = Date.UTC(2027, 0, 1, 11);
  function dayNow() { if (TEST_DAY) return +TEST_DAY - 1; if (Date.now() >= Date.UTC(2026, 11, 30, 23) && Date.now() < END) return DAYS; var w = warsaw(); return w.getFullYear() === 2026 && w.getMonth() === 11 ? w.getDate() - 1 : w.getFullYear() > 2026 ? DAYS + 1 : 0; }
  // The pools of games.gdrop_schedule (owner, 2026-12-21): 100 votes made Pepmas Eve 250,000 PEP and its old pool is spread
  // over 25-31 December (+7,100 a day). 200 frens voted in the Pond Vote: 100,000 more on 31 December. 1,350,000 PEP in all. A day that has started uses the server's own number.
  function poolFor(k, stats) {
    var row = stats && stats.days ? stats.days[k - 1] : null;
    return row && row.day <= stats.today && Number(row.pool) > 0 ? Number(row.pool) : k === 23 ? 250000 : k === 30 ? 171600 : k * STEP + (k > 23 ? 7100 : 0);
  }
  function left(t) {
    var q = Math.max(0, Math.floor((Date.parse(t) - Date.now()) / 1000));
    return Math.floor(q / 3600) + 'h ' + String(Math.floor(q % 3600 / 60)).padStart(2, '0') + 'm ' + String(q % 60).padStart(2, '0') + 's';
  }
  var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // snow on a canvas that fills its parent; three depths, a little wind
  function snow(cv, box, n) {
    var cx = cv.getContext('2d'), fl = [], raf = 0, W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    function size() { W = box.clientWidth; H = box.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size();
    for (var i = 0; i < (still ? Math.round(n / 3) : n); i++) { var z = Math.random(); fl.push({ x: Math.random() * W, y: Math.random() * H, r: .6 + z * 2.4, v: .25 + z * 1.1, p: Math.random() * 6.28, z: z, c: PAPERS[i % 5] }); }
    function frame() {
      cx.clearRect(0, 0, W, H); cx.fillStyle = '#fff';
      for (var i = 0; i < fl.length; i++) {
        var k = fl[i];
        if (!still) { k.y += k.v; k.p += .012; k.x += Math.sin(k.p) * .35 + .15; if (k.y > H + 4) { k.y = -4; k.x = Math.random() * W; } if (k.x > W + 4) k.x = -4; }
        cx.globalAlpha = .4 + k.z * .6; 
        if (NYE) { cx.fillStyle = k.c; cx.fillRect(k.x, k.y, 2 + k.r * 1.6, 1 + Math.abs(Math.sin(k.p * 3)) * k.r * 1.8); }   // confetti, turning as it falls
        else { cx.beginPath(); cx.arc(k.x, k.y, k.r, 0, 6.283); cx.fill(); }
      }
      if (!still && !document.hidden) raf = requestAnimationFrame(frame); else if (!still) raf = setTimeout(function () { raf = requestAnimationFrame(frame); }, 500);
    }
    frame();
    window.addEventListener('resize', size);
    return function () { cancelAnimationFrame(raf); clearTimeout(raf); window.removeEventListener('resize', size); };
  }

  // The New Year days (owner, 23 Dec 2026): a different Pepe on the page every day, the owner's own pictures.
  var PARTY = {
    26: ['balloon', 'Pepe with a party hat, a balloon and confetti', 'The party is on!'],
    27: ['lights', 'Pepes walking through a tunnel of party lights', 'Follow the lights, fren'],
    28: ['clown', 'Pepe in a rainbow wig blowing a party horn', 'Dress code: yes'],
    29: ['rocket', 'Pepe flying up with a firework rocket, his hat falls off', 'Hold on to your hat'],
    30: ['2027', 'Pepe in a Happy New Year hat, fireworks and the year 2027', 'Happy Frog Year!']
  };
  function mount(host, opt) {
    opt = opt || {};
    var day = dayNow(), eve = day === 23, pty = PARTY[Math.max(26, Math.min(30, day))], stats = null, st = null, tick = 0, stops = [];
    var bulbs = ''; for (var i = 0; i < 24; i++) bulbs += '<i style="--d:' + (i % 4) + '"></i>';
    var gifts = '';
    for (var k = 1; k <= DAYS; k++) {
      var p = PAPER[(k * 7) % PAPER.length], dd = k + 1, cls = k < day ? 'past' : k === day ? 'now' : 'soon';
      if (dd === 24) p = ['#e9b521', '#1f7a3a']; if (dd === 31) p = ['#7b2fbf', '#ffd54a'];
      gifts += '<li><button type="button" class="pmg ' + cls + (dd === 24 || dd === 31 ? ' star' : '') + '" data-k="' + k + '" style="--a:' + (0.8 + k * 0.018).toFixed(3) + ';--p:' + p[0] + ';--r:' + p[1] + '" aria-label="' + dd + ' December: ' + fmt(poolFor(k)) + ' PEP">' +
        (k === day ? '<em class="pmg-flag">TODAY</em>' : '') + '<i class="pmg-lid"></i><i class="pmg-box"></i>' + (k < day ? '<i class="pmg-ok">✓</i>' : '') +
        '</button><b>' + dd + '</b></li>';
    }
    host.innerHTML = '<div class="pms' + (eve ? ' is-eve' : '') + '">' +
      '<div class="pms-scene' + (NYE ? ' is-party' : '') + '"><canvas class="pms-snow" aria-hidden="true"></canvas>' + (NYE ? FUSE : '<div class="pms-lights" aria-hidden="true">' + bulbs + '</div>') +
        (NYE ? '<figure class="pms-photo"><img src="' + ROOT + 'meme/img/nye/' + (still && pty[0] === 'clown' ? 'clown-still' : pty[0]) + '.webp" alt="' + pty[1] + '"><figcaption>' + pty[2] + '</figcaption></figure>' : '<img class="pms-santa" src="' + ROOT + 'meme/img/pepmas-santa.webp" alt="Pepe in a Santa hat and a Christmas sweater, holding a hot cocoa" width="360" height="351">') +
        '<div class="pms-main"><p class="pms-kick">✦ ' + (eve ? 'Today only. The big one.' : opt.kicker || 'Welcome to PondOS 98') + ' ✦</p><h2 class="pms-title"><em>' + (eve ? 'Pepmas Eve' : 'Happy') + '</em><span>' + (eve ? '250,000' : NYE ? '2027' : 'PEPMAS') + '</span></h2>' +
          '<p class="pms-sub">' + (eve ? '<b>PEP for the whole pond.</b><br>Split equally between every fren who joins. Guests too.' : '<b>1,350,000 PEP</b> for the whole pond.<br>Free, every day, 2 to 31 December.') + '</p>' +
          '<div class="pms-stage">' + (day >= 1 && day <= DAYS
            ? '<button type="button" class="pms-gift" aria-label="Open your Pepmas gift"><span class="pms-lid"></span><span class="pms-box"></span><span class="pms-bow"></span></button><p class="pms-hint">Psst, fren. This one has your name on it. <b>Click the gift.</b></p>'
            : '<p class="pms-hint">' + (day < 1 ? 'The first drop opens on 2 December.' : 'Pepmas is over. Thank you, frens! 💚') + '</p>') + '</div>' +
        '</div><div class="pms-burst" aria-hidden="true"></div></div>' +
      '<div class="pms-cal"><div class="pms-cal-h"><b>' + (NYE ? '🎆' : '🎄') + ' Pepmas calendar</b><span>' + (day >= 1 && day <= DAYS ? 'day ' + day + ' of 30 · ' : '') + (eve ? 'today is the biggest one' : day > 23 ? 'a new gift every day' : 'every gift a bit bigger than the last') + '</span></div>' +
        '<ol class="pms-gifts">' + gifts + '</ol><p class="pms-cal-info" aria-live="polite">Tap a gift to peek inside.</p></div></div>';
    var scene = host.querySelector('.pms-scene');
    stops.push(snow(host.querySelector('.pms-snow'), scene, 110));
    rpc('gry_gdrop_state').then(function (x) { st = x; }, function () {});

    // the calendar: a gift says its day, its pool and what happened to it
    var info = host.querySelector('.pms-cal-info');
    host.querySelector('.pms-gifts').addEventListener('click', function (e) {
      var b = e.target.closest('.pmg'); if (!b) return;
      var k = +b.getAttribute('data-k'), dd = k + 1, pool = fmt(k === day && st && st.drop ? st.drop.pool : poolFor(k, stats)), row = stats && stats.days ? stats.days[k - 1] : null;
      host.querySelectorAll('.pmg.sel').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel');
      var tag = dd === 24 ? ' 🎅 Pepmas Eve, the biggest gift!' : dd === 31 ? ' 🎆 The big one, New Year\'s Eve!' : '';
      if (k < day) info.innerHTML = '✓ <b>' + dd + ' Dec</b> · ' + pool + ' PEP' + (row ? ' · ' + fmt(row.frens) + ' frens · ' + (row.state === 'paid' ? 'paid' + (row.txids && row.txids[0] ? ' <a href="https://pepeblocks.com/tx/' + row.txids[0] + '" target="_blank" rel="noopener">see tx ↗</a>' : '') : 'paying out') : ' · opened') + tag;
      else if (k === day) info.innerHTML = '🎁 <b>Today</b> · ' + pool + ' PEP shared by everyone who joins' + (st && st.drop ? ' · ' + st.drop.entries + ' frens in so far' : '') + tag;
      else info.innerHTML = '🎁 <b>' + dd + ' Dec</b> · ' + pool + ' PEP · opens in ' + (k - Math.max(day, 0)) + (k - day === 1 ? ' day' : ' days') + tag;
    });

    // the gift: shakes, opens with PEP coins and sparkles, then today's drop
    var gift = host.querySelector('.pms-gift');
    function burst() {
      var bx = host.querySelector('.pms-burst'), g = gift.getBoundingClientRect(), sr = scene.getBoundingClientRect();
      var ox = g.left - sr.left + g.width / 2, oy = g.top - sr.top + g.height / 3;
      for (var i = 0; i < (still ? 0 : 52); i++) {
        var coin = i % 3 === 0, e = document.createElement(coin ? 'img' : 'i'), a = Math.random() * 6.283, d = 70 + Math.random() * 200;
        if (coin) { e.src = ROOT + 'meme/img/ico/pep-logo.webp'; e.alt = ''; }
        e.className = coin ? 'pms-coin' : 'pms-spark';
        e.style.left = ox + 'px'; e.style.top = oy + 'px';
        e.style.setProperty('--x', Math.cos(a) * d + 'px'); e.style.setProperty('--y', (Math.sin(a) * d * .8 - 60) + 'px');
        e.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg'); e.style.animationDelay = (Math.random() * .15) + 's';
        if (!coin) e.style.color = ['#ffd54a', '#fff6c2', '#ff5a4f', '#7cff7a'][i % 4];
        bx.appendChild(e);
      }
      setTimeout(function () { bx.innerHTML = ''; }, 1900);
    }
    function reveal() {
      var stage = host.querySelector('.pms-stage'), d = st && st.drop, n = d ? d.entries : null;
      stage.innerHTML = '<div class="pms-reveal"><p class="pms-r-k">🎁 Your gift today</p>' +
        '<p class="pms-r-big">' + fmt(d ? d.pool : poolFor(day, stats)) + ' <small>PEP</small></p>' +
        '<p class="pms-r-line">' + (d ? 'shared equally by everyone who joins · <b>' + n + '</b> ' + (n === 1 ? 'fren' : 'frens') + ' in · closes in <b class="pms-clock">' + left(d.closes_at) + '</b>' : 'shared equally by everyone who joins today') + '</p>' +
        (opt.join ? '<button type="button" class="pms-btn go pms-join">🪂 Grab my share</button>' : '<a class="pms-btn go pms-join" href="' + (opt.joinHref || ROOT + 'meme/#lan') + '">🪂 Grab my share</a>') +
        '<p class="pms-r-small">Paste a PEP address, press Join. No sign-up. Never a seed phrase.</p></div>';
      if (opt.join) stage.querySelector('.pms-join').addEventListener('click', opt.join);
      if (d) tick = setInterval(function () { var c = host.querySelector('.pms-clock'); if (c) c.textContent = left(d.closes_at); }, 1000);
    }
    if (gift) gift.addEventListener('click', function () {
      if (gift.classList.contains('open')) return;
      gift.classList.add('open'); burst();
      host.querySelector('.pms-hint').textContent = NYE ? '✨ Pop pop hop! ✨' : '✨ Ho ho hop! ✨';
      setTimeout(reveal, still ? 0 : 900);
    });
    return {
      stop: function () { stops.forEach(function (f) { f(); }); clearInterval(tick); },
      stats: function (d) { stats = d; }
    };
  }
  window.PepmasScene = { mount: mount, snow: snow, dayNow: dayNow, poolFor: poolFor, total: 1350000, end: END, rpc: rpc, fmt: fmt };
})();
