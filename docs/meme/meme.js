/* Pepecoin Hub, meme edition: shared header, ticker, footer, theme and small helpers.
   Every number comes from the same data files as the serious site (../data/*.json),
   so the two editions never disagree. Pages call Meme.json() and Meme.fmt for their own parts. */
(function () {
  'use strict';
  var root = document.documentElement;
  var BASE = root.getAttribute('data-base') || '../';          // the serious site
  var SCRYPT_URL = BASE + 'scrypt/';                               // Scrypt Family Giveaway page
  var DATA = root.getAttribute('data-data') || BASE + 'data/'; // its data files
  var PAGE = document.body.getAttribute('data-page') || 'index';
  // Hype guard (7 Dec 2026): docs/status.json lets the owner slow every server poll and show a banner
  // with one commit, no code change. poll_factor 1 = normal, 3 = three times slower (max 10).
  var POND = { factor: 1, banner: '' };
  // Crowd mode (11 Dec 2026): the more frens online (the LAN Party counter), the less often every page asks the
  // server, on its own: under 150 nothing changes, 150+ ×1.5, 300+ ×2, 600+ ×3. It multiplies with poll_factor (max 10).
  var CROWD = 1;
  function crowdFrom(n) { n = Number(n) || 0; CROWD = n >= 600 ? 3 : n >= 300 ? 2 : n >= 150 ? 1.5 : 1; }
  function slow(ms) { return Math.round(ms * Math.min(10, POND.factor * CROWD)); }
  function every(ms, fn) { (function loop() { setTimeout(function () { try { fn(); } catch (e) {} loop(); }, slow(ms)); })(); }
  try {
    fetch(BASE + 'status.json?m=' + Math.floor(Date.now() / 60000), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (s) {
        if (!s) return;
        var f = Number(s.poll_factor); POND.factor = f >= 1 ? Math.min(10, f) : 1;
        POND.banner = String(s.banner || '').slice(0, 200);
        if (!POND.banner) return;
        var b = document.createElement('div');
        b.className = 'pond-status'; b.setAttribute('role', 'status'); b.textContent = POND.banner;
        b.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:99999;max-width:92vw;padding:6px 12px;' +
          'background:#1f3322;color:#e8f3e4;border:2px solid #7fb069;font:13px/1.35 system-ui,sans-serif;box-shadow:2px 2px 0 #0008;cursor:pointer';
        b.addEventListener('click', function () { b.remove(); });
        document.body.appendChild(b);
      }, function () {});
  } catch (e) {}
  // Games in testing: hidden for everyone except a browser that opened /meme/?beta=pondwars once
  // (?beta=off hides them again). The game page itself is not linked anywhere and not indexed.
  var BETA = (function () {
    try {
      var q = new URLSearchParams(location.search).get('beta');
      if (q === 'pondwars') localStorage.setItem('pondos-beta', 'pondwars');
      if (q === 'off') localStorage.removeItem('pondos-beta');
      return localStorage.getItem('pondos-beta') === 'pondwars';
    } catch (e) { return false; }
  })();
  // FROGAGEDDON online opens on Sunday 13 December 2026, 19:00 Warsaw (owner): until then PEPaint keeps its desktop spot,
  // the PEP-TV ad waits and the game hides ONLINE. A browser that opened /meme/?beta=pondwars sees it early (for testing).
  var FG_ONLINE_AT = '2026-12-13T19:00:00+01:00';
  var FG_ONLINE = BETA || Date.now() >= Date.parse(FG_ONLINE_AT);
  // Pepe Gold Hook is open for everyone since 25 November 2026 (it was a ?beta=goldhook field test before).
  var GOLDHOOK = true;
  // Owner sandbox activates for this visit only. The URL does not grant owner permissions.
  var FREN_TEST = (function () {
    try { return new URLSearchParams(location.search).get('beta') === 'fren-test'; } catch (e) { return false; }
  })();
  // Fren Passport + Create Your Fren: LIVE for everyone (launch). FREN_BETA is the old tester flag (/meme/?beta=fren,
  // ?beta=off removes it): only testers still fall back to the local preview when the server says no.
  var FREN = true;
  var FREN_BETA = (function () {
    try {
      var q = new URLSearchParams(location.search).get('beta');
      if (q === 'fren') localStorage.setItem('pondos-fren-beta', '1');
      if (q === 'off') localStorage.removeItem('pondos-fren-beta');
      return FREN_TEST || localStorage.getItem('pondos-fren-beta') === '1';
    } catch (e) { return false; }
  })();
  // In-app browsers (X, Telegram, Discord...) can cover the bottom of the page with their own buttons without
  // making the page shorter, so a taskbar fixed at the bottom ends up under them. The visual viewport says
  // how much is really visible: --vvb is the covered part, and the taskbar stands just above it (meme.css --sab).
  // Not while zoomed in or typing (the keyboard), so the taskbar does not jump around.
  (function () {
    var vv = window.visualViewport, root = document.documentElement, last = -1, timer = 0;
    if (!vv) return;
    // Measured only once the viewport has settled (a keyboard or the URL bar sliding away gives a wrong
    // reading for a moment), never while typing (also in a game frame) and never more than an in-app toolbar.
    function measure() {
      var a = document.activeElement, typing = a && (/^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(a.tagName) || a.isContentEditable);
      var gap = (vv.scale > 1.01 || typing) ? 0 : Math.round(window.innerHeight - vv.height - vv.offsetTop);
      return gap > 90 ? 0 : Math.max(0, gap);
    }
    function set(gap) { if (gap !== last) { last = gap; root.style.setProperty('--vvb', gap + 'px'); } }
    function fit() {
      var now = measure();
      if (now < last) set(now);   // shrinking back is always safe, at once
      clearTimeout(timer);
      timer = setTimeout(function () { set(measure()); }, 700);
    }
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
    addEventListener('resize', fit); addEventListener('orientationchange', fit);
    document.addEventListener('focusout', fit); document.addEventListener('focusin', fit);
    document.addEventListener('visibilitychange', fit);
    set(measure());
  })();
  // PepeGochi is live for everyone (owner, PepeGochi day 2026-11-30: the ?beta=gochi gate is off).
  // The flag stays so the PepeGochi code paths remain easy to find; the local rules simulator is gone from the menus.
  var GOCHI = true;
  try { localStorage.removeItem('pondos-gochi-beta'); } catch (e) {}


  /* ------------------------------------------------------------------ pages */
  // the same four groups as the serious site's menu (chrome.js MENU); community pages live on the serious site
  var NAV = [
    ['Understand PEP', [
      ['which-pepecoin', 'Which frog is which?', 'PEP vs PEPE vs PEPECOIN', 'glasses'],
      ['compare', 'PEP & DOGE', 'Same rules, ten years apart', 'pepe-doge'],
      ['scrypt-family', 'Scrypt family', 'One miner, three coins', 'peaky'],
      ['mica', 'MiCA whitepaper', 'The EU paperwork', 'serious'],
      ['glossary', 'Glossary', 'Fren-to-English', 'brain']
    ]],
    ['Buy, store, mine', [
      ['buy', 'How to buy PEP', 'Without buying the wrong frog', 'wrongpep'],
      ['wallets', 'Wallets', 'Where your PEP lives', 'zipper'],
      ['mining', 'Mining', 'Dig PEP with a Scrypt rig', 'pickaxe']
    ]],
    ['Numbers & charts', [
      ['price', 'Price', 'Live chart and the ×N machine', 'charts'],
      ['calculator', 'What-if machine', 'Your PEP at DOGE’s size', 'p-eyes-still'],
      ['rich-list', 'Whale watch', 'Who holds the PEP', 'detective'],
      ['network', 'Network', 'Blocks, supply, addresses', 'night-shift'],
      ['supply', 'Supply', 'No cap, falling inflation', 'farmer']
    ]],
    ['Links & press', [
      ['@links.html', 'Links', 'Official and community sites', 'fren-chain'],
      ['@press.html', 'For media', 'Facts, sources, logo', 'newspaper-still'],
      ['@', 'Serious edition', 'Same facts, no memes', 'serious']
    ]]
  ];
  // PondOS "app" name and icon for each meme page
  var APP = {
    index: ['Internet', 'internet'], 'which-pepecoin': ['WhichFrog.exe', 'glasses'], compare: ['PepVsDoge.exe', 'pepe-doge'],
    'scrypt-family': ['ScryptFamily.exe', 'peaky'], mica: ['MiCA.pdf', 'serious'], glossary: ['Glossary.hlp', 'brain'],
    buy: ['BuyPEP.exe', 'wrongpep'], wallets: ['Wallets.exe', 'zipper'], mining: ['Miner.exe', 'pickaxe'],
    price: ['Price.exe', 'charts'], calculator: ['WhatIf.exe', 'p-eyes-still'], 'rich-list': ['WhaleWatch.exe', 'detective'],
    network: ['Network.exe', 'night-shift'], supply: ['Supply.exe', 'farmer']
  };

  // '@page' is a page of the serious site, the rest are meme pages
  var href = function (p) { return p.charAt(0) === '@' ? (p === '@' ? serious : p === '@games/' ? osPage('') : BASE + p.slice(1)) : p === 'index' ? './' : p + '.html'; };
  var serious = BASE + (PAGE === 'index' ? '' : PAGE + '.html');

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  var chev = '<svg viewBox="0 0 10 6" width="10" height="6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

  /* ---------------------------------------------------------------- helpers */
  var cache = {};
  // icons (desktop, Start menu, title bars, taskbar, folders, balloons) use small still copies in img/ico/,
  // made by scripts/make_meme_icons.py, instead of the full animated pictures
  function ico(n) { if (n === 'reddit' || n === 'twitter-bird' || n === 'discord') return 'img/ico/' + n + '.svg'; if (n === 'haze' || n === 'haze-folder') return 'img/ico/' + n + '.png'; if (n === 'pondwars') return '../games/img/pondwars/frogageddon-icon-64.png'; if (n === 'pepesweeper') return '../games/img/sweeper-flag.svg'; if (n === 'pond-king') return '../games/img/pond/king-stamp.png'; if (n === 'lilies') return '../games/img/pond/lilies.png'; if (n === 'curling') return '../games/img/curling.svg'; if (n === 'golf') return '../games/img/golf/icon.webp'; if (n === 'pepstation') return '/pepboy/present/station.svg'; if (n === 'bulletin') return '../games/img/pond/bulletin.png'; if (n === 'goldhook') return '../games/img/gold-hook/ui/pm-icon-goldhook.png'; if (n === 'goldhook16') return '../games/img/gold-hook/ui/pm-icon-goldhook-16.png'; if (n === 'fresh-fren') return 'avatar-assets/first-avatar-badge.svg'; if (n === 'stamp-new') return 'passport-assets/stamp-new.webp'; if (n === 'hall-of-fame') return HOF_ICON; return 'img/ico/' + n + '.webp'; }
  // Hall of Fame icon: the owner's art (gold cup + open Pepe passport) goes to img/ico/hall-of-fame.webp, then this
  // line becomes 'img/ico/hall-of-fame.webp'. Until then the LEADERS trophy stands in (no new art is made here).
  var HOF_ICON = 'img/ico/leaders.webp';
  function icoFrom(src) { var m = /^img\/([\w-]+)\.webp$/.exec(src || ''); return m ? ico(m[1]) : src; }
  function json(name) {
    if (!cache[name]) cache[name] = fetch(DATA + name, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(name + ' ' + r.status); return r.json(); });
    return cache[name];
  }
  var nf = function (o) { return new Intl.NumberFormat('en-US', o); };
  // Pepe Miner block counts get huge (it is an idle game): the same short units as in the game (K, M, B … Dc),
  // and past Dc a plain exponent, so a top-10 line never turns into a 30-digit number
  var MINER_UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function minerBlocks(n) {
    n = Number(n);
    if (!isFinite(n)) return '—';
    if (n < 1e6) return Math.floor(n).toLocaleString('en-US');
    if (n >= 1e36) return n.toExponential(2).replace('e+', 'e');
    var i = Math.min(MINER_UNITS.length - 1, Math.floor(Math.log10(n * (1 + 1e-12)) / 3));
    return (n / Math.pow(10, 3 * i)).toFixed(2) + ' ' + MINER_UNITS[i];
  }
  var fmt = {
    int: function (v) { return v == null ? '—' : nf({ maximumFractionDigits: 0 }).format(v); },
    dec: function (v, d) { return v == null ? '—' : nf({ minimumFractionDigits: d, maximumFractionDigits: d }).format(v); },
    pct: function (v, d) { return v == null ? '—' : nf({ minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }).format(v) + '%'; },
    compact: function (v) { return v == null ? '—' : nf({ notation: 'compact', maximumFractionDigits: 2 }).format(v); },
    usd: function (x) {
      if (x == null || !isFinite(x)) return '—';
      if (x >= 1e12) return '$' + (x / 1e12).toFixed(2) + 'T';
      if (x >= 1e9) return '$' + (x / 1e9).toFixed(2) + 'B';
      if (x >= 1e6) return '$' + (x / 1e6).toFixed(2) + 'M';
      if (x >= 1e4) return '$' + Math.round(x).toLocaleString('en-US');
      if (x >= 1) return '$' + x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumSignificantDigits: 3 }).format(x);
    },
    hash: function (hs) {
      if (hs == null) return '—';
      var u = [['EH/s', 1e18], ['PH/s', 1e15], ['TH/s', 1e12], ['GH/s', 1e9]];
      for (var i = 0; i < u.length; i++) if (hs >= u[i][1]) return (hs / u[i][1]).toFixed(2) + ' ' + u[i][0];
      return fmt.int(hs) + ' H/s';
    },
    date: function (d) {
      var x = typeof d === 'string' ? new Date(d.length <= 10 ? d + 'T12:00:00Z' : d) : new Date(d);
      return x.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    }
  };
  // small numbers like 0.0000852 stay readable, never "8.52e-5"
  fmt.usd = (function (base) {
    return function (x) {
      if (x != null && isFinite(x) && x > 0 && x < 1) {
        var d = Math.min(12, Math.max(2, 3 - Math.floor(Math.log10(x))));
        return '$' + x.toFixed(d).replace(/(\.\d*?[1-9])0+$/, '$1');
      }
      return base(x);
    };
  })(fmt.usd);

  /* ---------------------------------------------------------------- ticker */
  var ticker = document.querySelector('.ticker');
  if (ticker) {
    ticker.setAttribute('aria-label', 'Key numbers');
    function refreshTicker() { return Promise.all([json('ticker.json'), json('network.json').catch(function () { return null; }), window.PepPrices.pepQuote().catch(function () { return null; })]).then(function (r) {
      var t = r[0], n = r[1], last = n && n.rows && n.rows[n.rows.length - 1];
      var items = [];
      t.price = r[2];
      if (t.price) items.push(['PEP', fmt.usd(t.price.usd) + ' <span class="' + (t.price.change_24h < 0 ? 'dn">▼ ' : 'up">▲ ') + fmt.pct(Math.abs(t.price.change_24h)) + '</span><small> ' + window.PepPrices.describe(t.price, 'en-US') + '</small>']);
      if (t.hashrate) items.push(['HASHRATE', fmt.hash(t.hashrate.hs)]);
      if (last) {
        items.push(['BLOCK', fmt.int(last[1])]);
        items.push(['SUPPLY', fmt.compact(last[2]) + ' PEP']);
        items.push(['HOLDERS', fmt.int(last[3]) + ' addresses']);
      }
      if (t.tops) items.push(['TOP 10', fmt.pct(t.tops['10'])]);
      items.push(['PREMINE', '0%'], ['REWARD', '10,000 PEP / block'], ['WEN MOON', 'NFA, fren']);
      var ul = items.map(function (i) { return '<li><b>' + i[0] + '</b>' + i[1] + '</li>'; }).join('');
      ticker.innerHTML = '<div class="ticker-track"><ul>' + ul + '</ul><ul aria-hidden="true">' + ul + '</ul></div>';
    }).catch(function () { ticker.hidden = true; }); }
    window.PepPrices.subscribeQuote(refreshTicker);
  }

  /* ---------------------------------------------------------------- taskbar */
  // PondOS: the header is a taskbar at the bottom of the screen. Start opens every page,
  // the middle shows one button per window on this page, the tray holds price, mode, theme and clock.
  var top = document.querySelector('header.top');
  var setOpen = function () {}, themeBtn = null;
  // wallpaper modes (the living sky further down does the work; boot.js reads the same localStorage key)
  var WALL_MODES = [['auto', 'Clock', 'changes with the time of day'], ['day', 'Day', 'always the green hill'],
    ['night', 'Night', 'always the mountains'], ['still', 'Still', 'nothing moves']];
  var markWall = function () {}, sky = null;
  // the season (boot.js decides it: Pepmas 1-26 Dec, Frog Year's Eve 27 Dec - 1 Jan, ?season= to preview)
  var SEASON = document.documentElement.classList.contains('season-pepmas') ? 'pepmas' : document.documentElement.classList.contains('season-nye') ? 'nye' : '';
  // the Pepmas pieces (home page, Start menu, the drop) change with it by themselves on 27 December (owner, 2026-12-22)
  var NYE = SEASON === 'nye', PM_PIC = NYE ? 'avatar-assets/layers/special_party.webp' : 'img/pepmas-santa.webp';
  var PM_ALT = NYE ? 'Pepe in a party hat with a balloon' : 'Pepe in a Santa hat with a hot cocoa', PM_ICON = NYE ? '\ud83c\udf86' : '\ud83c\udf84';
  // Festive wallpapers (owner 2026-12-20): Pepmas has the northern lights over the fjord (Pepe in a Santa hat),
  // Frog Year's Eve the fireworks (Pepe in a party hat); each is everyone's default in its season and the living
  // sky stays one click away. A saved festive one from another season falls back to the default (boot.js agrees).
  var FEST_WALL = { pepmas: ['aurora', 'Northern lights', 'the Pepmas wallpaper'], nye: ['fireworks', 'Fireworks', "the Frog Year's Eve wallpaper"] }[SEASON];
  var FEST = FEST_WALL ? FEST_WALL[0] : '';
  var WALL_DEFAULT = FEST || 'auto';
  if (FEST_WALL) WALL_MODES.unshift(FEST_WALL);
  var WALL_NAMES = { aurora: 'northern lights', fireworks: 'fireworks', auto: 'follows the clock', day: 'always day', night: 'always night', still: 'still' };
  function wallMode() {
    var m = ''; try { m = localStorage.getItem('pondos-sky') || ''; } catch (e) {}
    if (!m || ((m === 'aurora' || m === 'fireworks') && m !== FEST)) m = WALL_DEFAULT;
    return m;
  }
  function saveWallMode(m) { try { if (m === WALL_DEFAULT) localStorage.removeItem('pondos-sky'); else localStorage.setItem('pondos-sky', m); } catch (e) {} }
  function setWallMode(m) {
    if (sky) sky.setMode(m);
    else {
      saveWallMode(m);
      var rt = document.documentElement;
      rt.classList.toggle('sky-festive', !!FEST && m === FEST);
      if (FEST && m === FEST) { rt.classList.add('sky-night'); rt.classList.remove('sky-day'); }
    }
    markWall();
    balloon('Wallpaper', ({ aurora: 'Northern lights over the fjord. Happy Pepmas!', fireworks: 'Fireworks over the fjord. Happy Frog Year!', auto: 'Back on the clock: Pepe sets at 18:00 and the moon frog rises at 20:00.', day: 'Always day. Pepe stays up and grins.',
      night: 'Always night. The moon frog stays up and broods.', still: 'A still picture: day or night by the clock, and nothing on it moves.' })[m], 'pep-logo');
  }
  if (top) {
    var bar = el('div', { class: 'bar' });
    bar.innerHTML = '<button type="button" class="start" aria-expanded="false" aria-controls="nav"><img src="img/pep-logo.webp" alt="" width="22" height="22"><span>Start</span></button><div class="tasks" role="group" aria-label="Windows on this page"></div>';
    var nav = el('nav', { class: 'nav startmenu', id: 'nav', 'aria-label': 'Start menu', hidden: '' });
    // Start shows a short list; each group opens to the side (or below, on a phone)
    var GICON = ['glasses', 'pickaxe', 'charts', 'pond-playground'];
    var smMain = el('div', { class: 'sm-main' });
    var arrow = '<i class="sm-arr" aria-hidden="true">▸</i>';
    var subGroup = function (label, icon, inner, cls) {
      var g = el('div', { class: 'sm-group' + (cls ? ' ' + cls : '') });
      var b = el('button', { type: 'button', class: 'sm-item', 'aria-expanded': 'false' }, '<img src="' + ico(icon) + '" alt="" width="28" height="28"><span>' + label + '</span>' + arrow);
      var sub = el('div', { class: 'sm-sub', hidden: '' }); sub.appendChild(inner);
      var open = function (o) {
        if (o) smMain.querySelectorAll('.sm-group').forEach(function (x) { if (x !== g) { x.querySelector('.sm-sub').hidden = true; x.querySelector('.sm-item').setAttribute('aria-expanded', 'false'); } });
        sub.hidden = !o; b.setAttribute('aria-expanded', String(o));
        // computer: the list opens DOWN from its row; only if it would run under the taskbar is it lifted just enough
        sub.style.top = ''; sub.style.bottom = '';
        if (o && matchMedia('(min-width: 761px)').matches) {
          sub.style.top = '-4px'; sub.style.bottom = 'auto';
          var r = sub.getBoundingClientRect(), room = innerHeight - 46 - r.bottom;
          if (room < 0) sub.style.top = Math.max(-4 + room, 8 - b.getBoundingClientRect().top) + 'px';
        }
      };
      b.addEventListener('click', function (e) { e.stopPropagation(); open(sub.hidden); });
      g.addEventListener('mouseenter', function () { if (matchMedia('(hover: hover) and (min-width: 761px)').matches) open(true); });
      g.appendChild(b); g.appendChild(sub);
      return g;
    };
    var meItem = el('button', { type: 'button', class: 'sm-item sm-me' }, '<img src="' + ico('pep-logo') + '" alt="" width="28" height="28" loading="lazy"><span><b class="logon-name">Log on…</b> <span class="hs-ok logon-ok" hidden title="Verified with Discord">✓</span></span>');
    meItem.addEventListener('click', function () { setOpen(false); logOn(); });
    smMain.appendChild(meItem);
    var passportItem = el('button', { type: 'button', class: 'sm-item' }, '<img src="' + ico('passport') + '" alt="" width="28" height="28"><span><b>Fren Passport</b> <small>My Fren, achievements and secrets</small></span>');
    passportItem.addEventListener('click', function () { setOpen(false); frenPassport(); });
    if (FREN) smMain.appendChild(passportItem);
    // December: the Welcome window is PEPMAS.EXE, so its Start entry is festive and sits near the top (owner, 2026-12-06)
    var PEPMAS_MENU = Date.now() >= Date.UTC(2026, 11, 1, 23) && Date.now() < Date.UTC(2026, 11, 31, 23);
    var welItem = el('button', { type: 'button', class: 'sm-item' + (PEPMAS_MENU ? ' sm-pepmas' : '') },
      PEPMAS_MENU ? '<img src="' + PM_PIC + '" alt="" width="28" height="28" loading="lazy"><span><b>' + (NYE ? 'Happy New Year' : 'Happy Pepmas') + '</b> <small>free PEP every day</small></span>'
        : '<img src="' + ico('pep-logo') + '" alt="" width="28" height="28" loading="lazy"><span><b>Welcome</b> <small>new here? start here</small></span>');
    welItem.addEventListener('click', function () { setOpen(false); welcomeApp(); });
    if (PEPMAS_MENU) smMain.appendChild(welItem);
    var findItem = el('button', { type: 'button', class: 'sm-item' }, '<img src="' + ico('search') + '" alt="" width="28" height="28"><span><b>Find…</b> <small>games, pages, tools</small></span>');
    findItem.addEventListener('click', function () { setOpen(false); finder(); });
    smMain.appendChild(el('hr'));
    // the games, sorted the way people look for them: with frens (async duels, live rooms, board games),
    // alone (arcade), and the places where the pond talks (chat, newspaper, results, top 10s)
    var gameList = function (items) {
      var list = el('div', { class: 'sm-list' });
      items.forEach(function (g) {
        var b = el('a', { href: '#', role: 'button' }, '<img src="' + ico(g[2]) + '" alt="" width="24" height="24" loading="lazy"><span><b>' + g[0] + '</b><small>' + g[1] + '</small></span>');
        b.addEventListener('click', function (e) { e.preventDefault(); setOpen(false); g[3](); });
        list.appendChild(b);
      });
      return list;
    };
    smMain.appendChild(subGroup('Play with frens', 'curling', gameList([
      ['POND CURLING', 'Slide a frog, 3 rounds, play anytime', 'curling', function () { curlingApp(); }],
      ['POND GOLF', '3 new holes every day, challenge the chat', 'golf', function () { golfApp(); }],
      ['POND KING', 'Rock, paper, scissors for the throne', 'pond-king', function () { pondKingApp(); }],
      ['Pepe Guesser', 'A new photo every day: find Pepe on the map', 'wheres-pepe', function () { wheresPepe(); }],
    ].concat(FG_ONLINE ? [['FROGAGEDDON', 'Frog artillery: online with a fren or vs the CPU', 'pondwars', function () { pondWarsApp(); }]] : []).concat([
      ['PEPaint', 'The party room: draw and guess with frens', 'pepaint', function () { drawGuess(); }],
      ['Board games…', 'Chess, Checkers, Connect Four, Sea Battle', 'pond-playground', function () { boardsFolder(); }]]))));
    smMain.appendChild(subGroup('Arcade (solo)', 'games-folder', gameList((FG_ONLINE ? [] : [['FROGAGEDDON', 'Frog artillery vs the CPU or a fren on one device', 'pondwars', function () { pondWarsApp(); }]]).concat([
      ['YEET THE PEP', 'A frog, a catapult, no flight plan', 'yeet', function () { yeetApp(); }],
      ['PEPE SWEEPER', 'Flag the wrong Pepe', 'pepesweeper', function () { pepeSweeperApp(); }],
      ['FUD Invaders', 'Shoot receipts at the FUD', 'gif-008-still', function () { invaders(); }],
      ['PEP Snake', 'Eat blocks, not your tail', 'gif-027-still', function () { snake(); }],
      ['Pepe Miner', 'Click, mine, upgrade', 'pickaxe', function () { minerApp(); }]])
      .concat(GOLDHOOK ? [['Pepe Gold Hook', '20 levels, a shop, one hook', 'goldhook', function () { goldHookApp(); }]] : [])
      .concat(GOCHI ? [['PEPEGOCHI.EXE', 'Your frog: feed it, clean it, keep it happy', 'pep-logo', function () { pepegochiApp(); }]] : []))));
    smMain.appendChild(subGroup('Pond life', 'gif-085-still', gameList([
      ['LAN Party', 'The chat: say gm', 'gif-085-still', function () { lanParty(); }],
      ['The Pond Gazette', 'The pond’s own newspaper', 'newspaper-still', function () { frogMail('gz'); }],
      ['POND BULLETIN', 'Duels, results and pond news', 'bulletin', function () { bulletinApp(); }],
      ['PEP Spotted', 'Pepecoin in the wild, tips for finders', 'mentioned', function () { pepSpotted(); }],
      ['LEADERS', 'Every top 10 in one place', 'leaders', function () { highScores(); }]])));
    var mailItem = el('button', { type: 'button', class: 'sm-item' }, '<img src="' + ico('frog-mail') + '" alt="" width="28" height="28"><span>Frog Mail <b class="mail-new sm-new" hidden>1 new</b></span>');
    mailItem.addEventListener('click', function () { setOpen(false); frogMail(); });
    smMain.appendChild(mailItem);
    smMain.appendChild(el('hr'));
    NAV.forEach(function (g, gi) {
      var list = el('div', { class: 'sm-list' });
      g[1].forEach(function (p) {
        var a = el('a', { href: href(p[0]) }, '<img src="' + ico(p[3]) + '" alt="" width="24" height="24" loading="lazy"><span><b>' + p[1] + '</b><small>' + p[2] + '</small></span>');
        if (p[0] === PAGE) a.setAttribute('aria-current', 'page');
        list.appendChild(a);
      });
      // AddressCheck.exe sits with the wallets: check a PEP address before you send to it
      if (g[0] === 'Buy, store, mine') {
        var ac = el('a', { href: '#', role: 'button' }, '<img src="' + ico('pepe-search') + '" alt="" width="24" height="24" loading="lazy"><span><b>AddressCheck.exe</b><small>Is this a real PEP address?</small></span>');
        ac.addEventListener('click', function (e) { e.preventDefault(); setOpen(false); addressCheck(); });
        list.appendChild(ac);
      }
      smMain.appendChild(subGroup(g[0], GICON[gi], list));
    });
    // Settings (owner, 2026-12-06): notifications, light or dark windows and the wallpaper in one place.
    // "Windows on this page" and "Arrange windows" left the Start menu (the taskbar and right-click still have them).
    var setList = el('div', { class: 'sm-setlist' });
    var notifItem = el('button', { type: 'button', class: 'sm-item' }, '<img src="' + ico('alarm-still') + '" alt="" width="24" height="24"><span>Notifications</span>');
    notifItem.addEventListener('click', function () { setOpen(false); notifyApp(); });
    setList.appendChild(notifItem);
    var themeItem = el('button', { type: 'button', class: 'sm-item' }, '<span class="sm-ico" aria-hidden="true">🌓</span><span>Light / dark windows</span>');
    themeItem.addEventListener('click', function () { setOpen(false); if (themeBtn) themeBtn.click(); });
    setList.appendChild(themeItem);
    var sd = el('button', { type: 'button', class: 'sm-item' }, '<span class="sm-ico" aria-hidden="true">⏻</span><span>Shut down…</span>');
    sd.addEventListener('click', function () { setOpen(false); shutDown(); });
    // Wallpaper: the same four choices as the desktop's right-click menu, here so a phone can reach them too
    var wpList = el('div', { role: 'group', 'aria-label': 'Wallpaper' });
    WALL_MODES.forEach(function (m) {
      var it = el('button', { type: 'button', class: 'sm-item', 'data-wall': m[0], role: 'menuitemradio' }, '<span class="sm-ico" aria-hidden="true"></span><span><b>' + m[1] + '</b> <small>' + m[2] + '</small></span>');
      it.addEventListener('click', function () { setOpen(false); setWallMode(m[0]); });
      wpList.appendChild(it);
    });
    markWall = function () {
      var cur = wallMode();
      wpList.querySelectorAll('[data-wall]').forEach(function (b) {
        var on = b.getAttribute('data-wall') === cur;
        b.setAttribute('aria-checked', String(on)); b.firstChild.textContent = on ? '✓' : '';
      });
    };
    markWall();
    setList.appendChild(el('p', { class: 'mega-h' }, 'Wallpaper'));
    setList.appendChild(wpList);
    smMain.appendChild(el('hr'));
    // help and the rest: find anything, tips, who made this, settings, shut down
    smMain.appendChild(findItem);
    if (!PEPMAS_MENU) smMain.appendChild(welItem);
    var tipItem = el('button', { type: 'button', class: 'sm-item' }, '<span class="sm-ico" aria-hidden="true">💡</span><span><b>Did you know?</b> <small>tips about the pond</small></span>');
    tipItem.addEventListener('click', function () { setOpen(false); tipsApp(); });
    smMain.appendChild(tipItem);
    var aboutItem = el('button', { type: 'button', class: 'sm-item' }, '<img src="' + ico('night-shift') + '" alt="" width="28" height="28"><span>About me</span>');
    aboutItem.addEventListener('click', function () { setOpen(false); aboutMe(); });
    smMain.appendChild(aboutItem);
    smMain.appendChild(subGroup('Settings', 'laptop', setList, 'sm-settings'));
    smMain.appendChild(sd);
    nav.appendChild(el('div', { class: 'sm-band', 'aria-hidden': 'true' }, '<span>Pond<b>OS</b> 1.0</span>'));
    nav.appendChild(smMain);

    var tb = el('button', { type: 'button', class: 'themebtn', id: 'themebtn', 'aria-label': 'Switch light or dark' });
    themeBtn = tb;
    // Serious | Meme switch: the knob sits on Meme here and slides to Serious on click
    var ml = el('a', { class: 'mode-link', href: serious, title: 'Switch to serious mode: same facts, no memes', 'aria-label': 'Switch to serious mode' }, '<span class="mt-a">Serious</span><span class="mt-b">Meme</span>');
    ml.addEventListener('click', function (e) {
      try { localStorage.setItem('hub-mode', 'serious'); } catch (err) {}
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      e.preventDefault(); ml.classList.add('to-a');
      setTimeout(function () { location.href = ml.href; }, 220);
    });
    var tray = el('div', { class: 'tray' }, '<span class="tray-price" hidden></span><span class="tray-hash" hidden></span><span class="tray-moon">WEN MOON: NFA</span>');
    tray.appendChild(ml);
    tray.appendChild(tb);
    tray.appendChild(el('time', { class: 'tray-clock' }));
    bar.appendChild(tray);
    var mb = bar.querySelector('.start');
    // the Start menu never runs past the screen onto the taskbar (meme.css .sm-tight / .sm-scroll, desktop only)
    var fitStart = function () {
      if (nav.hidden) return;
      var main = nav.querySelector('.sm-main');
      nav.classList.remove('sm-tight', 'sm-scroll');
      if (!main || innerWidth <= 760) return;
      var over = function () { return main.scrollHeight > nav.clientHeight - 6; };
      if (over()) nav.classList.add('sm-tight');
      if (over()) nav.classList.add('sm-scroll');
    };
    addEventListener('resize', fitStart);
    setOpen = function (o) {
      if (!o) nav.querySelectorAll('.sm-sub').forEach(function (x) { x.hidden = true; x.previousSibling.setAttribute('aria-expanded', 'false'); });
      nav.hidden = !o; top.classList.toggle('open', o); mb.setAttribute('aria-expanded', String(o));
      root.classList.toggle('menu-lock', o);
      if (o) fitStart();
    };
    mb.addEventListener('click', function (e) { e.stopPropagation(); setOpen(nav.hidden); });
    bar.appendChild(nav);
    top.appendChild(bar);
    document.addEventListener('click', function (e) { if (!nav.hidden && !top.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !nav.hidden) { setOpen(false); mb.focus(); } });

    // theme: system by default, the same choice as the serious site
    var isDark = function () { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
    var paint = function () { tb.innerHTML = (isDark() ? '☀️' : '🌙') + '<span class="tl"> ' + (isDark() ? 'Light mode' : 'Dark mode') + '</span>'; };
    tb.addEventListener('click', function () { var t = isDark() ? 'light' : 'dark'; root.setAttribute('data-theme', t); try { localStorage.setItem('phw-theme', t); } catch (e) {} paint(); });
    paint();
  }

  /* ---------------------------------------------------------------- footer */
  var foot = document.querySelector('footer.foot');
  if (foot) {
    var cols = NAV.map(function (g) {
      return '<div><p class="h">' + g[0] + '</p><ul>' + g[1].map(function (p) { return '<li><a href="' + href(p[0]) + '">' + p[1] + '</a></li>'; }).join('') + '</ul></div>';
    }).join('');
    foot.innerHTML = '<div class="in">' +
      '<div class="footmeme"><img src="img/how-to-be-rich.webp" alt="Pepe reading How to be rich. The page says: buy $PEP" width="120" height="120" loading="lazy"><div>' +
      '<p class="hand">Not financial advice. The frog is not a financial advisor.</p>' +
      '<p>Pepecoin Hub is a community project by a regular fren from r/pepecoin. It never holds anyone’s coins and never asks for a seed phrase or a password. Anyone who does is a scammer, fren. Every number links to a public source.</p>' +
      '<p><a href="' + serious + '">Same page, serious mode</a> · <a href="https://github.com/PepecoinHub/pepecoinhub.github.io/issues/new?template=correction.yml">Report a mistake</a></p></div></div>' +
      '<div class="footcols">' + cols + '</div>' +
      '<div class="footfine"><span>Memes are the community’s. Facts are everyone’s. The compiler holds PEP.</span><a class="exit" href="#top"><img src="img/exit.webp" alt="" width="46" height="52" loading="lazy">Back to the top</a></div>' +
      '</div>';
  }

  // Same voluntary support section and receiving addresses as the serious footer.
  if (foot) foot.querySelector('.footfine').insertAdjacentHTML('beforebegin', "<details class=\"support\"><summary>Like this site? You can support its further development.</summary><p>Any amount, however small, helps. Thank you!</p><dl><div><dt>Pepecoin (PEP)</dt><dd><code>PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3t</code></dd></div><div><dt>Litecoin (LTC)</dt><dd><code>ltc1qs05pfynke7ekd66cywkh235rvnykdqrnn4r58j</code></dd></div><div><dt>Dogecoin (DOGE)</dt><dd><code>DHLfH7Zk4nRLc41KpuDQNazY3qyNnjnT9v</code></dd></div><div><dt>Bitcoin (BTC)</dt><dd><code>bc1q4uxmuqrpg4znmmj3ccnt0ezf9mx6augrxuet5p</code></dd></div></dl></details>");

  // fill <span data-m="key"> with values, shared by pages
  function fill(map) {
    document.querySelectorAll('[data-m]').forEach(function (e) {
      var k = e.getAttribute('data-m');
      if (map[k] != null) e.textContent = map[k];
    });
  }

  /* A simple line chart: points [[x, y], ...], x as time (ms). Draws into an <svg> inside box,
     with a faint grid, an area, the end point and a hover/tap readout. */
  function lineChart(box, series, opt) {
    opt = opt || {};
    var W = Math.round(Math.min(900, Math.max(340, box.clientWidth || 900))), H = Math.round((opt.height || 300) * (W < 600 ? 0.62 + 0.38 * W / 600 : 1)), L = opt.left || 58, R = 16, T = 16, B = 34;
    var all = [];
    series.forEach(function (s) { all = all.concat(s.points); });
    if (!all.length) return;
    var x0 = Math.min.apply(null, all.map(function (p) { return p[0]; })), x1 = Math.max.apply(null, all.map(function (p) { return p[0]; }));
    var ys = all.map(function (p) { return p[1]; });
    var lo = opt.min != null ? opt.min : Math.min.apply(null, ys), hi = opt.max != null ? opt.max : Math.max.apply(null, ys);
    if (opt.log) { lo = Math.log10(lo); hi = Math.log10(hi); }
    var pad = (hi - lo) * 0.06 || 1; if (opt.min == null) lo -= pad; if (opt.max == null) hi += pad;
    var X = function (v) { return L + (v - x0) * (W - L - R) / ((x1 - x0) || 1); };
    var Y = function (v) { var y = opt.log ? Math.log10(v) : v; return T + (hi - y) * (H - T - B) / ((hi - lo) || 1); };
    var g = '';
    var ticks = opt.yTicks || 4;
    for (var i = 0; i <= ticks; i++) {
      var tv = lo + (hi - lo) * i / ticks, real = opt.log ? Math.pow(10, tv) : tv, yy = T + (hi - tv) * (H - T - B) / ((hi - lo) || 1);
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" stroke="var(--line)" stroke-opacity=".16" stroke-dasharray="4 5"/>';
      g += '<text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + (opt.yfmt ? opt.yfmt(real) : real.toFixed(1)) + '</text>';
    }
    var nX = opt.xTicks || 5;
    for (var j = 0; j <= nX; j++) {
      var xv = x0 + (x1 - x0) * j / nX;
      g += '<text x="' + X(xv) + '" y="' + (H - 10) + '" text-anchor="' + (j === 0 ? 'start' : j === nX ? 'end' : 'middle') + '">' + (opt.xfmt ? opt.xfmt(xv) : fmt.date(xv)) + '</text>';
    }
    series.forEach(function (s, si) {
      var d = s.points.map(function (p, k) { return (k ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
      if (si === 0 && !opt.noArea) g += '<path d="' + d + ' L' + X(s.points[s.points.length - 1][0]) + ' ' + (H - B) + ' L' + X(s.points[0][0]) + ' ' + (H - B) + ' Z" fill="' + (s.color || 'var(--frog)') + '" fill-opacity=".16"/>';
      g += '<path d="' + d + '" fill="none" stroke="' + (s.color || 'var(--frog-deep)') + '" stroke-width="' + (s.width || 3) + '" stroke-linejoin="round"' + (s.dash ? ' stroke-dasharray="6 5"' : '') + '/>';
      var e = s.points[s.points.length - 1];
      if (!s.noDot) g += '<circle cx="' + X(e[0]) + '" cy="' + Y(e[1]) + '" r="6" fill="var(--gold)" stroke="var(--line)" stroke-width="3"/>';
    });
    g += '<line class="cur" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--line)" stroke-width="1.5" visibility="hidden"/>';
    var svg = box.querySelector('svg') || box.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    if (opt.label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', opt.label); }
    svg.innerHTML = g;
    var tip = box.querySelector('.lc-tip') || box.appendChild(el('div', { class: 'tip lc-tip', hidden: '' }));
    var cur = svg.querySelector('.cur'), main = series[0].points;
    function move(ev) {
      var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W;
      var xv = x0 + (px - L) / (W - L - R) * (x1 - x0), best = 0;
      for (var k = 1; k < main.length; k++) if (Math.abs(main[k][0] - xv) < Math.abs(main[best][0] - xv)) best = k;
      var p = main[best], sx = X(p[0]);
      cur.setAttribute('x1', sx); cur.setAttribute('x2', sx); cur.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.innerHTML = (opt.tipfmt ? opt.tipfmt(p, best) : fmt.date(p[0]) + '<br>' + p[1]);
      tip.style.left = Math.min(Math.max(sx / W * r.width, 70), r.width - 70) + 'px';
      tip.style.top = (Y(p[1]) / H * r.height + 14) + 'px';
    }
    svg.onpointermove = move; svg.onpointerdown = move;
    svg.onpointerleave = function () { cur.setAttribute('visibility', 'hidden'); tip.hidden = true; };
  }

  /* ================================================================ PondOS
     The meme edition as the frog's own desktop. Every block of a page is a window: drag it by its
     title bar, click to bring it to the front, minimize it to the taskbar, maximize or close it
     (Start ▸ Windows on this page brings it back). The content and numbers stay exactly as written. */
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ICO = {
    min: '<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M1 8.5h6" stroke="currentColor" stroke-width="2"/></svg>',
    max: '<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M1 1h8v8H1z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M1 1.8h8" stroke="currentColor" stroke-width="2"/></svg>',
    x: '<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" stroke-width="1.9"/></svg>'
  };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // a modal dialog in the same window chrome; buttons: [{label, go, href, fn}]
  function osDialog(title, html, buttons, icon) {
    var d = el('dialog', { class: 'os-dlg', 'aria-label': title });
    d.innerHTML = '<div class="win active"><div class="win-bar"><img src="' + ico(icon || 'pep-logo') + '" alt="" width="16" height="16"><span class="win-t">' + esc(title) + '</span><span class="win-ctl"><button type="button" class="w-x" title="Close">' + ICO.x + '<span class="sr">Close</span></button></span></div><div class="dlg-body">' + html + '</div><div class="dlg-btns"></div></div>';
    var row = d.querySelector('.dlg-btns');
    buttons.forEach(function (b) {
      var x = b.href ? el('a', { class: 'btn' + (b.go ? ' go' : ''), href: b.href }, b.label) : el('button', { type: 'button', class: 'btn' + (b.go ? ' go' : '') }, b.label);
      x.addEventListener('click', function () { if (b.fn) b.fn(); if (!b.href) d.close(); });
      row.appendChild(x);
    });
    d.querySelector('.w-x').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { d.remove(); });
    document.body.appendChild(d);
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    var first = row.querySelector('.go') || row.firstChild; if (first) first.focus();
    return d;
  }
  function aboutOS() {
    osDialog('About PondOS', '<div class="dlg-row"><img src="img/gif-045.webp" alt="" width="96" height="48"><div><h3>PondOS 98 Second Frog Edition</h3><p>The meme edition of Pepecoin Hub. Drag windows by their title bars, double-click a title to maximize. Memory: 100% memes, 100% receipts.</p><p class="src">Animated Pepes by <a href="https://klipy.com/profile/lilyinpyjamas/">Lily in Pyjamas</a>. Not financial advice.</p></div></div>', [{ label: 'OK', go: true }]);
  }

  // ---------- window titles ----------
  function slug(t) {
    return t.toLowerCase().replace(/[’'"“”?!.,:()]/g, '').replace(/&/g, 'and').replace(/×/g, 'x').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').split('_').slice(0, 4).join('_') || 'untitled';
  }
  var HOME = {
    'wf-h': 'Properties: Which frog?', 'rc-h': 'Pond Task Manager - Performance', 'mn-h': 'Copying work to 3 chains…',
    'buy-h': 'Get PEP Setup Wizard', 'rl-h': 'frogs_four_rules.txt - PondPad', 'ex-h': 'Exploring - C:\\Pond\\Dig deeper',
    'pond-h': 'Pond Messenger - #frens', 'lk-h': 'Address Book - Official links, wallets and markets', 'gif-h': 'Image Viewer - GIFs by Lily in Pyjamas'
  };
  function winTitle(host, body) {
    var app = (APP[PAGE] || ['PEP.exe'])[0], lab = host.getAttribute('aria-labelledby') || '';
    if (body.classList.contains('hero')) return 'Internet - Pepecoin Hub, meme edition';
    if (body.classList.contains('pagehead')) { var h1 = body.querySelector('h1'); return app + ' - ' + (h1 ? h1.textContent.replace(/\s+/g, ' ').trim().split(/[.?:!]/)[0] : 'Pepecoin'); }
    if (body.classList.contains('chooser')) return 'Choose your frog';
    if (body.classList.contains('loading')) return 'Loading…';
    if (body.classList.contains('pond-break')) return 'touch_grass.bat';
    if (PAGE === 'index' && HOME[lab]) return HOME[lab];
    var h = body.querySelector('h2, h3'), t = h ? h.textContent.replace(/\s+/g, ' ').trim() : (host.getAttribute('aria-label') || 'Untitled');
    if (body.querySelector('.gifs')) return 'Image Viewer - gallery';
    if (lab === 'sources' || host.id === 'sources' || /^(sources|receipts)/i.test(t)) return 'receipts.log - PondPad';
    if (body.querySelector('.links')) return 'Address Book - ' + t;
    if (body.querySelector('.explore')) return 'Exploring - C:\\Pond\\' + t;
    if (lab === 'faq' || /questions|faq/i.test(t)) return 'Help - ' + t;
    if (body.querySelector('table')) return slug(t) + '.csv - FrogSheets';
    if (body.querySelector('.chart, .pchart, .plot, .nchart, .chart-card, .scfig')) return 'Pond Task Manager - ' + t;
    return slug(t) + '.txt - PondPad';
  }
  var WIDE = 'table, .tablebox, .chart, .pchart, .plot, .nchart, .chart-card, .scfig, .explore, .links, .receipts, .cardrow, .tiles, .calc, .combo, .ranksbox, .cmp, .gifs, .choose, .xctl, .nowrow, .notpepe, .family, .fam';

  // ---------- windows ----------
  var wins = [], zTop = 20, activeW = null, maxW = null, closedHint = false;
  // the 'Window closed' tip shows once per browser: after the first time it stays quiet
  try { closedHint = localStorage.getItem('pondos-closed-hint') === '1'; } catch (e) {}
  var tasks = document.querySelector('.tasks');
  var winList = document.querySelector('.sm-wins');
  function inView(W) { var r = W.host.getBoundingClientRect(); return r.bottom > 40 && r.top < window.innerHeight - 60; }
  function focusW(W) {
    if (!W) return;
    zTop += 1; W.host.style.zIndex = zTop;
    if (activeW && activeW !== W) { activeW.win.classList.remove('active'); activeW.task.setAttribute('aria-pressed', 'false'); }
    activeW = W; W.win.classList.add('active'); W.task.setAttribute('aria-pressed', 'true');
  }
  function reveal(W) { if (!inView(W) && !W.host.classList.contains('is-max')) W.host.scrollIntoView({ block: 'start', behavior: REDUCE ? 'auto' : 'smooth' }); }
  function nextActive() { var n = null; wins.forEach(function (w) { if (w.state === 'open' && !w.host.closest('[hidden]') && (!n || (+w.host.style.zIndex || 0) > (+n.host.style.zIndex || 0))) n = w; }); if (n) focusW(n); else activeW = null; }
  function setState(W, s) {
    if (s !== 'open' && W.host.classList.contains('is-max')) toggleMax(W);
    W.state = s;
    W.host.classList.toggle('is-min', s === 'min');
    W.host.classList.toggle('is-closed', s === 'closed');
    sync(W);
    deskEmpty(W);
    if (s === 'open') { focusW(W); reveal(W); } else if (W === activeW) { W.win.classList.remove('active'); W.task.setAttribute('aria-pressed', 'false'); activeW = null; nextActive(); }
  }
  // with every window minimized or closed the desktop icons show, on every page and on a phone too
  function deskEmpty(W) {
    // the "About Pepecoin Hub" window at the bottom: when a phone closes the page's own windows, it is tucked
    // into the taskbar as well, so the icons are not stuck behind it (opened again by hand, it stays open)
    var main = false, foot = null;
    wins.forEach(function (w) { if (w.host.closest('footer')) foot = w; else if (w.state === 'open' && !w.host.closest('[hidden]')) main = true; });
    if (!main && W && W !== foot && foot && foot.state === 'open' && window.innerWidth < 760) { setState(foot, 'min'); return; }
    var any = main || !!(foot && foot.state === 'open');
    if (!any && !root.classList.contains('desk-empty') && window.innerWidth < 760) window.scrollTo(0, 0);
    root.classList.toggle('desk-empty', !any);
  }
  function toggleMax(W) {
    var m = !W.host.classList.contains('is-max');
    if (m && maxW && maxW !== W) toggleMax(maxW);
    W.host.classList.toggle('is-max', m);
    root.classList.toggle('has-max', m);
    W.maxBtn.setAttribute('aria-pressed', String(m));
    maxW = m ? W : null;
    if (m) focusW(W);
  }
  function sync(W) {
    var hidden = !!W.host.closest('[hidden]'), th = hidden || W.state === 'closed';
    if (W.task.hidden !== th) W.task.hidden = th;
    W.task.classList.toggle('is-min', W.state === 'min');
    if (W.li) { if (W.li.hidden !== hidden) W.li.hidden = hidden; W.li.querySelector('button').setAttribute('data-state', W.state); }
  }
  function arrangeAll() {
    try { sessionStorage.removeItem('pondos-pos-' + PAGE); } catch (e) {}
    wins.forEach(function (W) { W.x = W.y = 0; W.host.style.transform = ''; if (W.state !== 'open') { W.state = 'open'; W.host.classList.remove('is-min', 'is-closed'); } sync(W); });
    if (maxW) toggleMax(maxW);
    window.scrollTo({ top: 0, behavior: REDUCE ? 'auto' : 'smooth' });
    if (wins[0]) focusW(wins[0]);
  }
  function menuBar(W) {
    // File / View / Receipts / Help, each a small drop-down
    var mb = el('div', { class: 'win-menu', role: 'menubar' });
    var receipts = function () { var r = null; wins.forEach(function (w) { if (!r && (/^receipts\.log/.test(w.title) || w.host.id === 'receipts' || w.host.getAttribute('aria-labelledby') === 'sources')) r = w; }); return r; };
    var MENUS = [
      ['File', [['Minimize', function () { setState(W, 'min'); }], ['Close', function () { setState(W, 'closed'); }]]],
      ['View', [['Maximize / restore', function () { toggleMax(W); }], ['Arrange all windows', arrangeAll], ['Light or dark mode', function () { if (themeBtn) themeBtn.click(); }]]],
      ['Receipts', [['Open the sources', function () { if (book && (book.reveal('#sources') || book.reveal('#src'))) return; var r = receipts(); if (r) setState(r, 'open'); }], ['Report a mistake', 'https://github.com/PepecoinHub/pepecoinhub.github.io/issues/new?template=correction.yml']]],
      ['Help', [['Which frog is which?', 'which-pepecoin.html'], ['Glossary (Fren-to-English)', 'glossary.html'], ['About PondOS', aboutOS]]]
    ];
    MENUS.forEach(function (m) {
      var wrap = el('div', { class: 'wm' });
      var b = el('button', { type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, '<u>' + m[0].charAt(0) + '</u>' + m[0].slice(1));
      var ul = el('div', { class: 'wm-list', role: 'menu', hidden: '' });
      m[1].forEach(function (it) {
        var x = typeof it[1] === 'string' ? el('a', { href: it[1], role: 'menuitem' }, it[0]) : el('button', { type: 'button', role: 'menuitem' }, it[0]);
        if (typeof it[1] === 'function') x.addEventListener('click', function () { closeMenus(); it[1](); });
        ul.appendChild(x);
      });
      b.addEventListener('click', function (e) { e.stopPropagation(); var o = ul.hidden; closeMenus(); ul.hidden = !o; b.setAttribute('aria-expanded', String(o)); });
      wrap.appendChild(b); wrap.appendChild(ul); mb.appendChild(wrap);
    });
    return mb;
  }
  function closeMenus() { document.querySelectorAll('.wm-list:not([hidden])').forEach(function (u) { u.hidden = true; u.previousSibling.setAttribute('aria-expanded', 'false'); }); }
  document.addEventListener('click', closeMenus);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenus(); if (maxW) toggleMax(maxW); } });

  function windowize(host, opts) {
    opts = opts || {};
    var body = el('div', { class: 'win-body' });
    Array.prototype.slice.call(host.classList).forEach(function (c) { if (c !== 'in') body.classList.add(c); });
    while (host.firstChild) body.appendChild(host.firstChild);
    host.className = 'win-host';
    host.removeAttribute('style');
    var title = opts.title || winTitle(host, body);
    // the window's icon is its first picture, so the taskbar buttons are told apart at a glance
    var pic = body.querySelector('img:not([src$=".svg"])');
    var iconSrc = opts.icon ? ico(opts.icon) : body.classList.contains('hero') ? ico('internet') : pic ? icoFrom(pic.getAttribute('src')) : ico((APP[PAGE] || ['', 'pep-logo'])[1]);
    host.classList.add('wide'); // every window takes the full width: the pages' inner layouts need it
    var win = el('div', { class: 'win' });
    var bar = el('div', { class: 'win-bar' }, '<img src="' + iconSrc + '" alt="" width="16" height="16" loading="lazy"><span class="win-t">' + esc(title) + '</span>' +
      '<span class="win-ctl"><button type="button" class="w-min" title="Minimize">' + ICO.min + '<span class="sr">Minimize ' + esc(title) + '</span></button>' +
      '<button type="button" class="w-max" aria-pressed="false" title="Maximize">' + ICO.max + '<span class="sr">Maximize ' + esc(title) + '</span></button>' +
      '<button type="button" class="w-x" title="Close">' + ICO.x + '<span class="sr">Close ' + esc(title) + '</span></button></span>');
    win.appendChild(bar);
    var W = { host: host, win: win, bar: bar, body: body, title: title, x: 0, y: 0, state: 'open' };
    if (opts.menu) win.appendChild(menuBar(W));
    win.appendChild(body);
    if (opts.status != null) { W.status = el('div', { class: 'win-status' }, '<span>' + opts.status + '</span><span class="st-r"></span>'); win.appendChild(W.status); }
    host.appendChild(win);
    W.maxBtn = bar.querySelector('.w-max');
    var short = title.split(' - ')[0];
    W.task = el('button', { type: 'button', class: 'task', 'aria-pressed': 'false', title: title }, '<img src="' + iconSrc + '" alt="" width="16" height="16" loading="lazy"><span>' + esc(short) + '</span>');
    W.task.addEventListener('click', function () {
      if (W.state !== 'open') setState(W, 'open');
      else if (W === activeW && inView(W)) setState(W, 'min');
      else { focusW(W); reveal(W); }
    });
    if (tasks) tasks.appendChild(W.task);
    if (winList) {
      W.li = el('li', null, '<button type="button" data-state="open"><img src="' + iconSrc + '" alt="" width="16" height="16" loading="lazy"><span>' + esc(title) + '</span></button>');
      W.li.querySelector('button').addEventListener('click', function () { setOpen(false); setState(W, 'open'); });
      winList.appendChild(W.li);
    }
    bar.querySelector('.w-min').addEventListener('click', function () { setState(W, 'min'); });
    W.maxBtn.addEventListener('click', function () { toggleMax(W); });
    bar.querySelector('.w-x').addEventListener('click', function () {
      setState(W, 'closed');
      if (!closedHint) { closedHint = true; try { localStorage.setItem('pondos-closed-hint', '1'); } catch (e) {} balloon('Window closed', 'Closed windows wait in Start ▸ Windows on this page. Nothing on the chain was harmed.', 'gif-040'); }
    });
    bar.addEventListener('dblclick', function (e) { if (!e.target.closest('button')) toggleMax(W); });
    win.addEventListener('pointerdown', function () { if (activeW !== W) focusW(W); });
    drag(W);
    W.idx = wins.length;
    try { var pos = JSON.parse(sessionStorage.getItem('pondos-pos-' + PAGE) || '{}')[W.idx]; if (pos && window.innerWidth >= 760) { W.x = pos[0]; W.y = pos[1]; host.style.transform = 'translate(' + pos[0] + 'px,' + pos[1] + 'px)'; } } catch (err) {}
    wins.push(W);
    return W;
  }

  // drag a window by its title bar; it leaves its place in the layout and floats where it is dropped
  function drag(W) {
    W.bar.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button') || W.host.classList.contains('is-max') || window.innerWidth < 760) return;
      e.preventDefault();
      var sx = e.clientX, sy = e.clientY, ox = W.x, oy = W.y, r = W.host.getBoundingClientRect();
      var baseL = r.left - ox, baseT = r.top + window.scrollY - oy;
      W.bar.setPointerCapture(e.pointerId);
      W.host.classList.add('dragging');
      var mv = function (ev) {
        var nx = ox + ev.clientX - sx, ny = oy + ev.clientY - sy;
        nx = Math.min(Math.max(nx, 90 - r.width - baseL), window.innerWidth - 90 - baseL);
        ny = Math.max(ny, -baseT);
        W.x = nx; W.y = ny;
        W.host.style.transform = 'translate(' + Math.round(nx) + 'px,' + Math.round(ny) + 'px)';
      };
      var up = function () {
        W.host.classList.remove('dragging');
        try { var all = JSON.parse(sessionStorage.getItem('pondos-pos-' + PAGE) || '{}'); all[W.idx] = [Math.round(W.x), Math.round(W.y)]; sessionStorage.setItem('pondos-pos-' + PAGE, JSON.stringify(all)); } catch (err) {}
        W.bar.removeEventListener('pointermove', mv); W.bar.removeEventListener('pointerup', up); W.bar.removeEventListener('pointercancel', up);
      };
      W.bar.addEventListener('pointermove', mv); W.bar.addEventListener('pointerup', up); W.bar.addEventListener('pointercancel', up);
    });
  }

  // ---------- content pages as one "book" window ----------
  var book = null;
  function secName(panel, i) {
    if (panel.classList.contains('pagehead')) return 'Overview';
    if (panel.classList.contains('pond-break')) return 'Touch grass';
    if (panel.querySelector('.gifs')) return 'Gallery';
    var lb = panel.getAttribute('aria-labelledby'), le = lb && document.getElementById(lb);
    var h = le && le.textContent.trim() ? le : panel.querySelector('h2, h3');
    var t = h ? h.textContent.replace(/\s+/g, ' ').trim() : (panel.getAttribute('aria-label') || 'Section ' + (i + 1));
    return t.length > 42 ? t.slice(0, 40) + '…' : t;
  }
  function buildBook(blocks) {
    var host = el('section', { class: 'in book' });
    mainEl.insertBefore(host, blocks[0]);
    var toc = el('nav', { class: 'toc', 'aria-label': 'Sections of this page' }), pane = el('div', { class: 'pane' });
    var pager = el('div', { class: 'pager' }, '<button type="button" class="btn pg-prev"></button><span class="pg-n"></span><button type="button" class="btn pg-next"></button>');
    var appIcon = ico((APP[PAGE] || ['', 'pep-logo'])[1]);
    var W = null;
    var secs = blocks.map(function (n, i) {
      var panel = el('div', { class: 'sec' });
      Array.prototype.slice.call(n.classList).forEach(function (c) { if (c !== 'in') panel.classList.add(c); });
      ['id', 'aria-labelledby', 'aria-label'].forEach(function (a) { if (n.getAttribute(a)) panel.setAttribute(a, n.getAttribute(a)); });
      panel.setAttribute('role', 'region');
      while (n.firstChild) panel.appendChild(n.firstChild);
      n.remove();
      pane.appendChild(panel);
      var pic = panel.querySelector('img:not([src$=".svg"])');
      var name = secName(panel, i);
      var b = el('button', { type: 'button', class: 'toc-i', 'aria-current': 'false' }, '<img src="' + (i === 0 || !pic ? appIcon : pic.getAttribute('src')) + '" alt="" width="20" height="20" loading="lazy"><span>' + esc(name) + '</span>');
      b.addEventListener('click', function () { show(i, true); });
      toc.appendChild(b);
      return { panel: panel, b: b, name: name };
    });
    host.appendChild(toc); host.appendChild(pane); host.appendChild(pager);
    var cur = -1;
    function show(i, user) {
      if (i < 0 || i >= secs.length) return;
      cur = i;
      secs.forEach(function (s, k) {
        var on = k === i;
        s.panel.classList.toggle('off', !on);
        if (on) s.panel.removeAttribute('inert'); else s.panel.setAttribute('inert', '');
        s.b.setAttribute('aria-current', on ? 'true' : 'false');
      });
      var prev = pager.querySelector('.pg-prev'), next = pager.querySelector('.pg-next');
      prev.disabled = i === 0; next.disabled = i === secs.length - 1;
      prev.textContent = i > 0 ? '◀ ' + secs[i - 1].name : '◀ Back';
      next.textContent = i < secs.length - 1 ? secs[i + 1].name + ' ▶' : 'Next ▶';
      pager.querySelector('.pg-n').textContent = (i + 1) + ' / ' + secs.length;
      if (W && W.status) W.status.querySelector('span').textContent = secs[i].name + ' (' + (i + 1) + ' of ' + secs.length + ')';
      if (user) {
        var id = secs[i].panel.id;
        try { history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); } catch (e) {}
        var r = host.getBoundingClientRect();
        if (r.top < 0 || r.top > window.innerHeight * 0.5) host.scrollIntoView({ block: 'start', behavior: REDUCE ? 'auto' : 'smooth' });
      }
    }
    pager.querySelector('.pg-prev').addEventListener('click', function () { show(cur - 1, true); });
    pager.querySelector('.pg-next').addEventListener('click', function () { show(cur + 1, true); });
    // links to #something inside a hidden section open that section first
    var reveal = function (hash) {
      var t = hash && hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!t) return false;
      for (var k = 0; k < secs.length; k++) if (secs[k].panel.contains(t)) { show(k, false); setTimeout(function () { t.scrollIntoView({ block: 'start' }); }, 30); return true; }
      return false;
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a && a.getAttribute('href').length > 1 && reveal(a.getAttribute('href'))) e.preventDefault();
    });
    window.addEventListener('hashchange', function () { reveal(location.hash); });
    var h1 = secs[0].panel.querySelector('h1');
    W = windowize(host, { menu: true, status: '', wide: true, title: (APP[PAGE] || ['PEP.exe'])[0] + ' - ' + (h1 ? h1.textContent.replace(/\s+/g, ' ').trim().split(/[.?:!]/)[0] : 'Pepecoin'), icon: (APP[PAGE] || ['', 'pep-logo'])[1] });
    book = { show: show, reveal: reveal, secs: secs };
    if (!reveal(location.hash)) show(0, false);
  }

  var mainEl = document.querySelector('main');
  if (mainEl) {
    root.classList.add('pondos');
    // blocks are direct children of <main>, or one level down inside a wrapper such as the rich list's #app
    var blocks = Array.prototype.slice.call(mainEl.querySelectorAll(':scope > section.in, :scope > div.in, :scope > aside.in, :scope > div:not(.in) > section.in'));
    if (PAGE !== 'index' && blocks.length > 2) {
      // a content page is one program window: a contents list on the left, one section at a time on the right
      buildBook(blocks.filter(function (n) { return !n.classList.contains('loading'); }));
    } else blocks.forEach(function (n) {
      var lead = n.classList.contains('hero') || n.classList.contains('pagehead');
      windowize(n, lead ? { menu: true, status: 'Every number keeps its receipt.' } : null);
    });
    var fin = document.querySelector('footer.foot > div');
    if (fin) windowize(fin, { title: 'About Pepecoin Hub', icon: 'pep-logo', wide: true });
    // one program opens one window: the "About Pepecoin Hub" window waits on the taskbar until it is clicked
    wins.forEach(function (w) { if (w.host.closest('footer') && w.state === 'open') { w.state = 'min'; w.host.classList.add('is-min'); } });
    // a hidden wrapper (the rich list before its data arrives, the frog chooser) hides its taskbar buttons too
    new MutationObserver(function () { wins.forEach(sync); }).observe(mainEl, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
    wins.forEach(sync);
    // the README status bar shows the latest block from the daily snapshot
    json('network.json').then(function (n) {
      var b = 'Block ' + fmt.int(n.rows[n.rows.length - 1][1]);
      wins.forEach(function (W) { if (W.status) W.status.querySelector('.st-r').textContent = b; });
    }).catch(function () {});
    // the meme home starts like a fresh desktop: only the welcome window is open; the rest are closed
    // (no taskbar clutter) and wait in the "Explore the pond" row inside the welcome window
    if (PAGE === 'index') {
      var hero = null;
      wins.forEach(function (w) { if (w.body.classList.contains('hero')) hero = w; });
      if (hero) {
        var row = el('div', { class: 'win-launch' }, '<p>Looking for facts? Open a window:</p>');
        wins.forEach(function (w) {
          if (w === hero || w.body.classList.contains('chooser')) return;
          w.host.classList.remove('is-min'); w.state = 'closed'; w.host.classList.add('is-closed'); sync(w);
          var b = el('button', { type: 'button', class: 'btn' }, '<img src="' + w.task.querySelector('img').getAttribute('src') + '" alt="" width="16" height="16"> ' + esc(w.title.split(' - ')[0]));
          b.addEventListener('click', function () { setState(w, 'open'); });
          row.appendChild(b);
        });
        var ctas = hero.body.querySelector('.pond-do') || hero.body.querySelector('.ctas');
        if (ctas) ctas.parentNode.insertBefore(row, ctas.nextSibling); else hero.win.insertBefore(row, hero.status || null);
      }
    }
    var first = null; wins.forEach(function (w) { if (!first && w.state === 'open' && !w.host.closest('[hidden]')) first = w; });
    focusW(first);
    // "Show desktop" at the end of the tray: minimizes every window to see the wallpaper, a second click brings them back
    var trayEl = document.querySelector('.tray');
    if (trayEl) {
      var peek = el('button', { type: 'button', class: 'show-desk', title: 'Show desktop', 'aria-pressed': 'false' }, '<span class="sr">Show desktop</span>');
      var hiddenByPeek = [];
      // it hides the page's own windows and the app windows (Frog Mail, games…); a second click brings back
      // only the ones it hid. If they were all brought back by hand meanwhile, the click hides them again.
      var peekIsMin = function (w) { return w.restore ? w.host.classList.contains('is-min') && document.body.contains(w.host) : w.state === 'min'; };
      peek.addEventListener('click', function () {
        var back = hiddenByPeek.filter(peekIsMin); hiddenByPeek = [];
        if (back.length) { back.forEach(function (w) { if (w.restore) w.restore(); else setState(w, 'open'); }); peek.setAttribute('aria-pressed', 'false'); root.classList.remove('desk-view'); return; }
        wins.forEach(function (w) { if (w.state === 'open' && !w.host.closest('[hidden]')) { hiddenByPeek.push(w); setState(w, 'min'); } });
        Object.keys(apps).forEach(function (id) { var A = apps[id], m = A.host.querySelector('.w-min'); if (m && !A.host.classList.contains('is-min')) { hiddenByPeek.push(A); m.click(); } });
        peek.setAttribute('aria-pressed', 'true');
        root.classList.add('desk-view');   // the desktop icons show on every page, also on a phone
        window.scrollTo(0, 0);
        if (window.innerWidth < 760) balloon('Desktop', 'Your windows are minimized. Tap the green bar again to bring them back.', 'pep-logo');
      });
      trayEl.parentNode.appendChild(peek);
    }
  }

  // How to link Haze, step by step (BeebleBoxn / Teqgator in LAN Party, 5 Dec 2026): the same text in the HazeWallet
  // README.TXT and behind the "?" in LAN Party. One line per point, so it reflows on a phone.
  var HAZE_HOWTO = [
    '== HOW TO LINK HAZE (so frens can tip you) ==',
    '1. Log On with Discord (the Log On icon). Guests cannot link a wallet.',
    '2. Open LAN Party. In the top bar press \u25c7 Haze, then \u25c7 Link Haze for tips.',
    '3. Press Continue with Haze Wallet. The Haze window opens right there.',
    '4. No wallet yet? Press Create in that Haze window. Already have one? Unlock it, or Restore it, in that same window (not in a new tab). Then press Continue again.',
    '5. Approve the connection in Haze. It only shares your public PEP address.',
    '6. Done: you see "Haze Linked!" and get the Haze Linked stamp in your Passport.', '',
    '== AM I LINKED? ==',
    '- A green \u25c7 shows next to your name in the chat.',
    '- In the top bar, \u25c7 Haze shows "\u25c7 Haze linked \u2713".',
    '- No \u25c7 yet? Give it a minute, then close and open LAN Party again.', '',
    '== DO I NEED MY PRIVATE KEYS? ==',
    '- Not for PondOS. PondOS never asks for your seed phrase or private keys. Never paste them into the chat or a DM.',
    '- Haze itself asks for them only if you Restore an old wallet, inside the Haze window.',
    '- Linking cannot spend your PEP. To unlink: \u25c7 Haze > \u25c7 Haze linked \u2713 > Unlink wallet.'
  ];
  function hazeHowto() {
    openApp('hazehowto', 'HOW_TO_LINK_HAZE.TXT - Notepad', 'haze-folder', function (A) {
      A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
      A.body.querySelector('.notepad').textContent = ['LAN PARTY - HELP', ''].concat(HAZE_HOWTO, ['', 'More about Haze: the HazeWallet folder on the desktop, README.TXT.', 'Still stuck? Ask in the chat, frens help frens.']).join('\n');
    }, 460);
  }
  var pepboyRefresh = function () {};   // set by the desktop below; shows the PEP Boy icon when it is due
  // PEP Boy test link (owner, 2026-12-20): /meme/?pepboy=test shows the present in this browser's PepeGochi room,
  // ?pepboy=all also the icon for everyone (as after Christmas Eve), ?pepboy=off turns both off again.
  // The switches and dates are in docs/pepboy/present/release.mjs; the link is applied before the desktop reads them.
  var pepboyRelease = (function () {
    var m = /[?&]pepboy=(test|all|off)(?=&|$)/.exec(location.search);
    if (m) try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])pepboy=[a-z]+(&|$)/, function (x, a, b) { return b ? a : ''; }) + location.hash); } catch (e) {}
    return import('/pepboy/present/release.mjs').then(function (r) {
      if (m) {
        r.setTestMode(m[1]);
        balloon('PEP Boy test', m[1] === 'off' ? 'Test mode is off in this browser.' : m[1] === 'all' ? 'Test mode: the present in PepeGochi and the icon for everyone.' : 'Test mode: open PEPEGOCHI.EXE and find the present under the tree.', 'pepstation');
      }
      return r;
    });
  })();
  var DESK_ACT = {};   // the desktop icon actions, also used by Find
  // ---------- desktop icons ----------
  // with a mouse: click selects, double-click opens, drag moves (remembered); on touch a tap opens
  if (mainEl) {
    // two groups, one column each on a wide screen (anchored at the bottom, by the Start button);
    // the numbers and tools live in the "Nerds only" folder, and the Recycle Bin sits in the bottom-right corner
    var NERDS = [['price.html', 'Price.exe', 'charts'], ['rich-list.html', 'Whale watch', 'detective'], ['calculator.html', 'What-if machine', 'p-eyes-still'],
      ['wallets.html', 'Wallets', 'zipper'], ['mining.html', 'Mining', 'pickaxe'], ['#addr', 'AddressCheck.exe', 'pepe-search'], ['#notpep', 'Not PEP (0x)', 'wrongpep'], ['#nerdreadme', 'README_NERD.txt', 'news']];
    // wide screens (byl's layout): two columns from the top-left corner (Log On, LAN Party, the games, PEP-TV Ads);
    // Internet, Pond TV, NERDS ONLY and Find in the bottom-left corner; Official Store, Twitter, r/pepecoin and Discord in a row at the
    // bottom centre; Write a letter and the Recycle Bin in the bottom-right corner. Phones get one grid in the same order.
    var DESKTOP = [
      // games with frens sit right on the desktop; the solo arcade lives in its own folder (owner, 1 Dec 2026)
      ['top', [['#logon', 'Log On', 'pep-logo'], ['#lan', 'LAN Party', 'gif-085-still'], ['#wp', "Pepe Guesser", 'wp-folder'], ['#curling', 'Pond Curling', 'curling'], ['#golf', 'Pond Golf', 'golf'],
        ['#king', 'Pond King', 'pond-king'], FG_ONLINE ? ['#frog', 'FROGAGEDDON', 'pondwars'] : ['#paint', 'PEPaint', 'pepaint'], ['#boards', 'Board Games', 'pond-playground'],
        ['#bulletin', 'Pond Bulletin', 'bulletin'], ['#games', 'Arcade', 'games-folder'], ['#ads', 'PEP-TV Ads', 'pep-tv-ads']]],
      ['low', [['./', 'Internet', 'internet'], ['#tv', 'Pond TV', 'pond-tv'], ['#nerds', 'NERDS ONLY', 'nerds-folder'], ['#find', 'Find', 'search']]],
      // the community: the official store, the official Pepecoin account (the classic bird), our subreddit and the Discord
      ['mid', [['#spotted', 'PEP Spotted', 'mentioned'], ['#shop', 'Official Store', 'shop-bag'], ['#haze', 'HazeWallet', 'haze-folder'], ['#twitter', 'Twitter', 'twitter-bird'], ['#reddit', 'r/pepecoin', 'reddit'], ['#discord', 'Discord', 'discord']]],
      ['corner', [['#mail', 'Write a letter', 'frog-mail'], ['#bin', 'Recycle Bin', 'recycle-bin']]]
    ];
    var ACT = { '#wp': wpFolder, '#frog': function () { pondWarsApp(); }, '#king': function () { pondKingApp(); }, '#lilies': function () { liliesApp(); }, '#curling': function () { curlingApp(); }, '#golf': function () { golfApp(); }, '#bulletin': function () { bulletinApp(); }, '#spotted': function () { pepSpotted(); }, '#addr': addressCheck, '#ads': adsFolder, '#shop': function () { window.open(SHOP, '_blank', 'noopener'); }, '#reddit': function () { window.open('https://www.reddit.com/r/pepecoin/', '_blank', 'noopener'); }, '#twitter': function () { window.open('https://x.com/PepecoinNetwork', '_blank', 'noopener'); }, '#discord': function () { window.open('https://discord.gg/pepecoin', '_blank', 'noopener'); }, '#logon': logOn, '#tv': pondTV, '#lan': lanParty, '#paint': function () { drawGuess(); }, '#games': gamesFolder, '#boards': function () { boardsFolder(); }, '#tip': aboutMe, '#mail': function () { frogMail('write'); }, '#fud': invaders, '#snake': snake, '#bin': paperHands, '#notpep': function () {
      osDialog('Not PEP (0x) - Properties', '<div class="dlg-row"><img src="img/gif-029.webp" alt="" width="96" height="96"><div><h3>Same name, different frogs.</h3><p>These assets share the name. None of them is PEP:</p><ul class="dlg-list"><li><b>PEPE</b>: an ERC-20 token on Ethereum since April 2023. Address starts with 0x.</li><li><b>PEPECOIN</b> (PepeCoin / Memetic): from March 2016, a token on Ethereum since 2023. Address starts with 0x.</li></ul><p><b>PEP</b> has its own blockchain, and its addresses start with P.</p></div></div>',
        [{ label: 'Full side-by-side…', go: true, href: 'which-pepecoin.html#compare' }, { label: 'OK' }], 'wrongpep');
    } };
    // HazeWallet folder: a thank-you to Haze and lewisbong, plus the plain truth about who holds what
    var HAZE_SITE = 'https://hazewallet.com/';
    var HAZE = [['#hazereadme', 'README.TXT', 'news'], ['#hazesite', 'hazewallet.com', 'haze']];
    ACT['#hazesite'] = function () { window.open(HAZE_SITE, '_blank', 'noopener'); };
    ACT['#hazereadme'] = function () {
      openApp('hazereadme', 'README.TXT - Notepad', 'haze-folder', function (A) {
        A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
        A.body.querySelector('.notepad').textContent = ['HAZE WALLET - README.TXT', '',
          // one line per point (no hard breaks), so the text reflows on a phone
          'Big thanks to Haze Wallet and lewisbong for building this with the pond. PEP tips in the LAN Party chat and Haze payouts in PondOS run on Haze. Frens helping frens.', ''].concat(HAZE_HOWTO, ['',
          '== WHO HOLDS WHAT (read this one) ==',
          '- PondOS never sees your seed phrase, password or private keys. Never. Anyone asking for them "from PondOS" is a scammer.',
          '- Your wallet, your keys and every payment you confirm live on the Haze side. Haze Wallet is a separate project with its own rules. Sending, receiving and wallet security are handled by Haze, not by this site.',
          '- PondOS is a fan-made community site. It only shows addresses and opens Haze, where YOU confirm the payment.',
          '- Problem with your wallet or a payment? Ask Haze: hazewallet.com', '',
          '== STAY SAFE, FREN ==',
          '- Seed phrase on paper. Never type it into a site, a chat or a DM.',
          '- Don\'t keep more in a hot wallet than you can afford to lose. Bigger bags belong on a hardware wallet.',
          '- Check the address before you send (PEP starts with P).',
          '- Crypto is risky. Nothing here is financial advice.', '',
          'Ribbit responsibly.']).join('\n');
      }, 460);
    };
    ACT['#haze'] = function () {
      openApp('haze', 'C:\\Pond\\HazeWallet', 'haze-folder', function (A) {
        A.body.innerHTML = '<ul class="folder">' + HAZE.map(function (d, i) { return '<li><button type="button" data-i="' + i + '"><img src="' + ico(d[2]) + '" alt="" width="40" height="40"><span>' + d[1] + '</span></button></li>'; }).join('') + '</ul>' +
          '<p class="bin-tip">The wallet behind PEP tips in the pond. Read the README before you use it.</p>';
        A.body.querySelectorAll('.folder button').forEach(function (b) {
          var d = HAZE[+b.getAttribute('data-i')], go = function () { ACT[d[0]](); };
          b.addEventListener('dblclick', go);
          b.addEventListener('click', function () { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) go(); else { A.body.querySelectorAll('.folder .sel').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); } });
          b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        });
      }, 440);
    };
    ACT['#nerds'] = function () {
      openApp('nerds', 'C:\\Pond\\NERDS ONLY', 'nerds-folder', function (A) {
        A.body.innerHTML = '<ul class="folder">' + NERDS.map(function (d, i) { return '<li><button type="button" data-i="' + i + '"><img src="' + ico(d[2]) + '" alt="" width="40" height="40"><span>' + d[1] + '</span></button></li>'; }).join('') + '</ul>' +
          '<p class="bin-tip">Charts, whales, math and receipts. Glasses recommended, pocket protector optional.</p>';
        A.body.querySelectorAll('.folder button').forEach(function (b) {
          var d = NERDS[+b.getAttribute('data-i')], go = function () { if (ACT[d[0]]) ACT[d[0]](); else location.href = d[0]; };
          b.addEventListener('dblclick', go);
          b.addEventListener('click', function () { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) go(); else { A.body.querySelectorAll('.folder .sel').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); } });
          b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        });
      }, 520);
    };
    // README_NERD.txt: reading the fine print in NERDS ONLY finds the secret "Nerds Only" (the Nerd avatar)
    ACT['#nerdreadme'] = function () {
      openApp('nerdreadme', 'README_NERD.txt - Notepad', 'nerds-folder', function (A) {
        A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
        A.body.querySelector('.notepad').textContent = ['README_NERD.TXT', '', 'You opened the folder AND the readme.', 'Respect, fren. Nobody reads the readme.', '',
          'Facts for the road:', '  PEP is its own proof-of-work chain (Scrypt, merge-mined with LTC and DOGE).', '  The supply schedule is in the code, not in a promise.',
          '  Every number in this folder comes from the chain or a public API.', '', 'Glasses on. Pocket protector optional.'].join('\n');
      }, 440);
      discoverSecret('nerd_alert');
    };
    ACT['#find'] = function () { finder(); };
    DESK_ACT = ACT;
    var desk = el('nav', { class: 'desk', 'aria-label': 'Desktop' });
    desk.innerHTML = '<div class="icon-groups">' + DESKTOP.map(function (g) {
      return '<div class="icon-group g-' + g[0] + '"><ul class="icons">' + g[1].map(function (d) { return '<li' + (d[0] === '#bin' ? ' class="bin-li"' : '') + '><a href="' + d[0] + '" data-id="' + esc(d[1]) + '"><img src="' + ico(d[2]) + '" alt="" width="40" height="40"><span>' + d[1] + '</span></a></li>'; }).join('') + '</ul></div>';
    }).join('') + '</div>';
    document.body.insertBefore(desk, mainEl);
    // on a wide screen the bottom rows leave the left strip: the community row to the bottom centre,
    // Write a letter + the Recycle Bin to the bottom-right corner, above the clock
    if (window.innerWidth > 1100) [['mid', 'Community'], ['corner', 'Mail and Recycle Bin']].forEach(function (g) {
      var grp = desk.querySelector('.g-' + g[0]); if (!grp) return;
      var dock = el('ul', { class: 'icons desk-corner desk-' + g[0], 'aria-label': g[1] });
      grp.querySelectorAll('.icons > li').forEach(function (li) { dock.appendChild(li); });
      grp.remove(); document.body.appendChild(dock);
    });
    var lanIcon = desk.querySelector('a[href="#lan"]');
    if (lanIcon) lanIcon.insertAdjacentHTML('beforeend', '<span class="lan-badge icon-badge" hidden><span class="lan-dot" aria-hidden="true"></span><span class="lan-n"></span></span>');
    var FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
    var iconPos = {}; try { iconPos = JSON.parse(localStorage.getItem('pondos-icons5') || '{}'); } catch (e) {}
    var openIcon = function (a) { var h = a.getAttribute('href'); if (ACT[h]) ACT[h](); else location.href = a.href; };
    var bindDeskIcon = function (a) {
      var id = a.getAttribute('data-id'), p = iconPos[id];
      if (p && (Math.abs(p[0]) > 300 || Math.abs(p[1]) > 1200)) { delete iconPos[id]; p = null; }
      if (p && FINE && window.innerWidth > 1100) a.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
      var moved = false;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (moved) { moved = false; return; }
        if (!FINE) { openIcon(a); return; }
        document.querySelectorAll('.desk .sel, .desk-corner .sel').forEach(function (x) { x.classList.remove('sel'); }); a.classList.add('sel');
      });
      a.addEventListener('dblclick', function (e) { e.preventDefault(); openIcon(a); });
      a.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); openIcon(a); } });
      if (!FINE) return;
      // no native link/image dragging: it would steal the pointer (a ghost picture, then the icon stops following)
      a.setAttribute('draggable', 'false'); a.querySelector('img').setAttribute('draggable', 'false');
      a.addEventListener('dragstart', function (e) { e.preventDefault(); });
      a.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || window.innerWidth <= 1100 || a.parentNode.classList.contains('bin-li')) return;
        e.preventDefault();   // no text selection while dragging
        var sx = e.clientX, sy = e.clientY, base = iconPos[id] || [0, 0], cur = base;
        // icons stay on the desktop strip: the big window covers the rest, and an icon under it could not be grabbed again
        var r0 = a.getBoundingClientRect(), x0 = r0.left - base[0], y0 = r0.top - base[1];
        // the left strip keeps its icons; the bottom rows may wander over the whole wallpaper
        var dr = a.closest('.desk') ? desk.getBoundingClientRect() : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
        var left = dr.left, right = Math.max(dr.left, dr.right - r0.width), top = Math.max(0, dr.top);
        var bottom = Math.min(window.innerHeight - 44, dr.bottom) - r0.height;   // and above the taskbar
        try { a.setPointerCapture(e.pointerId); } catch (err) {}
        var mv = function (ev) {
          var dx = ev.clientX - sx, dy = ev.clientY - sy;
          if (!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
          moved = true; a.classList.add('dragging');
          cur = [Math.round(Math.max(left - x0, Math.min(base[0] + dx, right - x0))),
            Math.round(Math.max(top - y0, Math.min(base[1] + dy, bottom - y0)))];
          a.style.transform = 'translate(' + cur[0] + 'px,' + cur[1] + 'px)';
        };
        var up = function () {
          a.removeEventListener('pointermove', mv); a.removeEventListener('pointerup', up); a.removeEventListener('pointercancel', up);
          a.classList.remove('dragging');
          if (moved) { iconPos[id] = cur; try { localStorage.setItem('pondos-icons5', JSON.stringify(iconPos)); } catch (err) {} a.focus({ preventScroll: true }); }
        };
        a.addEventListener('pointermove', mv); a.addEventListener('pointerup', up); a.addEventListener('pointercancel', up);
      });
    };
    document.querySelectorAll('.desk .icons a, .desk-corner a').forEach(bindDeskIcon);
    // PEP Boy 98 (owner, 2026-12-20): the icon comes after the present under the PepeGochi tree is opened by the Discord
    // account signed in here (on any device), and for everyone, guests too, from ICON_ALL_AT. Both switches live in
    // docs/pepboy/present/release.mjs. Adding the icon never refreshes the page or interrupts a game in a window.
    var pbRel = null, pbAsked = '', stationAlarm;
    var pbAsk = function () {   // once per account and page: was the present opened on another device?
      var s = sbSession();
      if (!s || !s.discord || !s.userId || pbAsked === s.userId || !pbRel.giftOn()) return;
      pbAsked = s.userId;
      rpc('gry_pepboy_gift_state', {}).then(function (r) { if (r && r.any) { pbRel.rememberOpened(s.userId); showStation(); } }, function () {});
    };
    var showStation = function () {
      clearTimeout(stationAlarm);
      if (!pbRel) return;
      var s = sbSession();
      if (!pbRel.iconForAll() && !(s && pbRel.openedBy(s.userId))) {
        var wait = Date.parse(pbRel.ICON_ALL_AT) - Date.now();
        if (wait > 0) stationAlarm = setTimeout(showStation, Math.min(wait, 2147483647));
        pbAsk();
        return;
      }
      var list = desk.querySelector('.g-top .icons');
      if (!list || list.querySelector('[data-id="PEP Boy"]')) return;
      var li = el('li'), a = el('a', { href: '/pepboy/', 'data-id': 'PEP Boy', title: 'PEP Boy 98' });
      a.appendChild(el('img', { src: ico('pepstation'), alt: '', width: '40', height: '40' }));
      a.appendChild(el('span', {}, 'PEP Boy'));
      li.appendChild(a); list.appendChild(li);
      ACT['/pepboy/'] = pepstationApp;
      bindDeskIcon(a);
      window.removeEventListener('pageshow', showStation);
      document.removeEventListener('visibilitychange', showStation);
    };
    pepboyRefresh = showStation;
    window.addEventListener('pageshow', showStation);
    document.addEventListener('visibilitychange', showStation);
    pepboyRelease.then(function (m) { pbRel = m; showStation(); }, function () {});
    document.addEventListener('click', function (e) { if (!e.target.closest('.desk, .desk-corner')) document.querySelectorAll('.desk .sel, .desk-corner .sel').forEach(function (x) { x.classList.remove('sel'); }); });
  }

  // ---------- tray: price, hashrate, clock ----------
  var clock = document.querySelector('.tray-clock');
  if (clock) {
    var tick = function () { var d = new Date(); clock.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); clock.setAttribute('datetime', d.toISOString()); };
    tick(); setInterval(tick, 20000);
  }
  var trayPrice = document.querySelector('.tray-price'), trayHash = document.querySelector('.tray-hash'), gochiQuote = null;
  if (trayPrice && window.PepPrices) window.PepPrices.subscribeQuote(function () {
    return window.PepPrices.pepQuote().then(function (q) {
      if (!q || q.usd == null) return;
      gochiQuote = q;
      trayPrice.innerHTML = 'PEP ' + fmt.usd(q.usd) + (q.change_24h == null ? '' : ' <span class="' + (q.change_24h < 0 ? 'dn">▼' : 'up">▲') + fmt.pct(Math.abs(q.change_24h)) + '</span>');
      trayPrice.title = 'PEP price, ' + window.PepPrices.describe(q, 'en-US') + '. Click for the Laptop Index.';
      trayPrice.hidden = false;
    }).catch(function () {});
  });
  if (trayPrice) { trayPrice.setAttribute('role', 'button'); trayPrice.setAttribute('tabindex', '0'); trayPrice.addEventListener('click', function () { laptop(); }); trayPrice.addEventListener('keydown', function (e) { if (e.key === 'Enter') laptop(); }); }
  if (trayHash) json('ticker.json').then(function (t) { if (t.hashrate) { trayHash.textContent = fmt.hash(t.hashrate.hs); trayHash.title = 'Network hashrate'; trayHash.hidden = false; } }).catch(function () {});

  // ---------- right-click on the desktop ----------
  // only on the wallpaper itself; inside windows the browser's own menu stays
  var ctx = null;
  function closeCtx() { if (ctx) { ctx.remove(); ctx = null; } }
  // a click on the empty wallpaper minimizes the open windows (with a mouse; on a touch screen a tap
  // next to a window while scrolling would hide it by accident). The taskbar brings them back.
  var wallTipShown = false;
  document.addEventListener('click', function (e) {
    if (!mainEl || e.button || !matchMedia('(hover: hover) and (pointer: fine)').matches || window.innerWidth < 761) return;
    if (e.target.closest('.win, .desk, header.top, dialog, a, button, input, select, textarea, label, .ctx, .balloon, .boot, .os-dlg, .saver, .safe-off, [role=menu]')) return;
    var sel = window.getSelection && String(window.getSelection()); if (sel) return;
    var open = wins.filter(function (w) { return w.state === 'open' && !w.host.closest('[hidden]'); });
    if (!open.length) return;
    open.forEach(function (w) { setState(w, 'min'); });
    if (!wallTipShown) { wallTipShown = true; balloon('Windows minimized', 'You clicked the wallpaper. Your windows wait on the taskbar: click one to bring it back.', 'pep-logo'); }
  });
  document.addEventListener('contextmenu', function (e) {
    if (!mainEl || e.target.closest('.win, .desk a, .desk button, header.top, dialog, a, button, input')) return;
    e.preventDefault(); closeCtx(); closeMenus();
    ctx = el('div', { class: 'ctx', role: 'menu' });
    [['Arrange windows', arrangeAll], ['Refresh', function () { location.reload(); }], null,
      ['Wallpaper: ' + WALL_NAMES[wallMode()] + ' (change)', function () {
        // the next one in the same order as the Start menu list (northern lights first in Pepmas)
        var ids = WALL_MODES.map(function (w) { return w[0]; }), at = ids.indexOf(wallMode());
        setWallMode(ids[(at + 1) % ids.length]);
      }],
      sky && ['Watch the sun set', function () { sky.demo(); }],
      ['Screensaver preview', function () { saver(true); }], ['Line up icons', function () { try { localStorage.removeItem('pondos-icons5'); } catch (e) {} document.querySelectorAll('.icons a').forEach(function (a) { a.style.transform = ''; }); }],
      null, ["Pepe Guesser (today's photo)", function () { wheresPepe(); }], ['FROGAGEDDON', function () { pondWarsApp(); }], ['POND BULLETIN', function () { bulletinApp(); }], ['POND KING', function () { pondKingApp(); }], ['YEET THE PEP', function () { yeetApp(); }], ['Pepe Miner', function () { minerApp(); }], null, ['LEADERS', function () { highScores(); }], ['Properties…', aboutOS]].forEach(function (it) {
      if (it === false) return;
      if (!it) { ctx.appendChild(el('hr')); return; }
      var b = el('button', { type: 'button', role: 'menuitem' }, it[0]);
      b.addEventListener('click', function () { closeCtx(); it[1](); });
      ctx.appendChild(b);
    });
    document.body.appendChild(ctx);
    var w = ctx.offsetWidth, h = ctx.offsetHeight;
    ctx.style.left = Math.min(e.clientX, window.innerWidth - w - 4) + 'px';
    ctx.style.top = Math.min(e.clientY, window.innerHeight - h - 50) + 'px';
    ctx.querySelector('button').focus();
  });
  document.addEventListener('click', closeCtx);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCtx(); });
  window.addEventListener('scroll', closeCtx, { passive: true });

  // ---------- the clock opens a small date window with chain facts ----------
  if (clock) {
    clock.setAttribute('tabindex', '0'); clock.setAttribute('role', 'button'); clock.setAttribute('title', 'Date and time');
    var openClock = function () {
      var now = new Date(), born = Date.UTC(2024, 0, 30), days = Math.floor((now - born) / 86400000);
      osDialog('Date and Time Properties', '<div class="dlg-row"><img src="img/gif-075.webp" alt="" width="96" height="68"><div><h3>' + now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) + '</h3>' +
        '<p>Your clock says ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '. The Pepecoin chain keeps its own time: it aims for one block every 60 seconds.</p>' +
        '<p>Pepecoin launched on January 30, 2024, <b>' + fmt.int(days) + ' days</b> ago.</p><p class="src">Launch date: <a href="https://pepecoin.com/mica-whitepaper.xhtml">MiCA whitepaper</a></p></div></div>', [{ label: 'OK', go: true }]);
    };
    clock.addEventListener('click', openClock);
    clock.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openClock(); } });
  }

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
  // ---------- "Today in the pond": the daily Pepe Guesser right on the first screen (home page only) ----------
  if (mainEl && PAGE === 'index') (function () {
    var ctas = document.querySelector('.ctas'); if (!ctas) return;
    // December (owner, 2026-12-07): the home page is a Pepmas page. PEPMAS is the main button and the first card,
    // Pepe Guesser moves to one line under it, the whole window goes festive (meme.css .pm-home)
    var PM_HOME = Date.now() >= Date.UTC(2026, 11, 1, 23) && Date.now() < Date.UTC(2026, 11, 31, 23);
    var card;
    if (PM_HOME) {
      document.documentElement.classList.add('pm-home');
      var heroHost = ctas.closest('.win-host'); if (heroHost) heroHost.classList.add('pm-hero-win');
      ctas.innerHTML = '<button type="button" class="btn go pm-cta">\ud83c\udf81 Open PEPMAS \u2192</button>' +
        '<a class="btn" href="which-pepecoin.html#compare">What\u2019s this Pepe? \u2192</a>' +
        '<button type="button" class="btn pm-explore">\ud83e\udded Exploring</button>';
      ctas.querySelector('.pm-cta').addEventListener('click', function () { welcomeApp(); });
      ctas.querySelector('.pm-explore').addEventListener('click', function () {
        var ex = null; wins.forEach(function (w) { if (/^Exploring/.test(w.title)) ex = w; });
        if (ex) { setState(ex, 'open'); focusW(ex); reveal(ex); } else location.href = '#ex-h';
      });
      var lights = ''; for (var li = 0; li < 18; li++) lights += '<i></i>';
      card = el('div', { class: 'pm-card', role: 'region', 'aria-label': 'Pepmas today' },
        '<div class="pm-card-lights" aria-hidden="true">' + lights + '</div>' +
        '<img class="pm-card-santa" src="' + PM_PIC + '" alt="' + PM_ALT + '" width="104" height="101">' +
        '<div class="pm-card-txt"><p class="pm-card-k">\u2726 Pepmas Drop<span class="pm-day"></span> \u2726</p>' +
        '<b class="pm-card-t">Free PEP for the whole pond, every day</b>' +
        '<span class="pm-card-line">1,000,000 PEP from 2 to 31 December. Paste a PEP address, press Join, done. No sign-up.</span>' +
        '<span class="pm-card-live" hidden></span></div>' +
        '<div class="pm-card-go"><button type="button" class="btn go pm-grab">\ud83e\ude82 Grab today\u2019s PEP \u2192</button>' +
        '<a class="pm-card-all" href="' + BASE + 'pepmas/" target="_blank" rel="noopener">Every payout \u2197</a></div>' +
        '<p class="pm-also"><button type="button" class="pm-wp">\ud83d\udd0e Also today: Pepe Guesser</button> <span class="tp-stats"></span></p>');
      ctas.parentNode.insertBefore(card, ctas.nextSibling);
      card.querySelector('.pm-grab').addEventListener('click', function () { lanParty(); });
      card.querySelector('.pm-wp').addEventListener('click', function () { wheresPepe(); });
      setTimeout(function () {
        var live = card.querySelector('.pm-card-live'), dayEl = card.querySelector('.pm-day'), drop = null, pmS = null;
        var paintLive = function () {
          var bits = [];
          if (drop) {
            var left = Date.parse(drop.closes_at) - Date.now();
            bits.push('Today\u2019s gift: <b>' + dropPep(drop.pool) + ' PEP</b> shared by everyone who joins');
            bits.push('<b>' + drop.entries + '</b> ' + (drop.entries === 1 ? 'fren' : 'frens') + ' in');
            if (left > 0) bits.push('closes in <b>' + dropLeft(left) + '</b>');
          }
          if (pmS && Number(pmS.sent) > 0) bits.push('\ud83c\udf84 ' + dropPep(pmS.sent) + ' of 1,000,000 PEP sent');
          live.innerHTML = bits.join(' \u00b7 '); live.hidden = !bits.length;
        };
        wpRpc('gry_gdrop_state').then(function (st) { drop = st && st.drop || null; paintLive(); }, function () {});
        pepmasStats().then(function (d) {
          pmS = d && d.days ? d : null;
          if (pmS) pmS.days.forEach(function (x, i) { if (String(x.day) === String(pmS.today)) dayEl.textContent = ' \u00b7 day ' + (i + 1) + ' of ' + pmS.days.length; });
          paintLive();
        }, function () {});
        every(30000, function () { if (!document.hidden && drop) paintLive(); });
      }, 0);
    } else {
      card = el('div', { class: 'today-pond', role: 'region', 'aria-label': 'Today in the pond' },
        '<img src="img/wp-pepe.webp" alt="" width="64" height="60"><div><b>Today in the pond: Pepe Guesser</b>' +
        '<span class="tp-line">A new photo every day. Find Pepe on the map in 2 minutes and get some free PEP.</span><span class="tp-stats"></span></div>' +
        '<button type="button" class="btn go tp-play">Play today\u2019s photo \u2192</button>');
      ctas.parentNode.insertBefore(card, ctas.nextSibling);
      card.querySelector('.tp-play').addEventListener('click', function () { wheresPepe(); });
    }
    // "Click around": the pond is more than one page. Five big doors right under today's game.
    var doors = el('div', { class: 'pond-do', role: 'group', 'aria-label': 'Things to do in the pond' }, '<p>Click, check, search. It is a whole pond in here:</p>');
    // rows (owner, 1 Dec 2026): Pond King | Pond Curling, Gazette | Bulletin, LAN Party | PEP Spotted, LEADERS | Find
    [['newspaper-still', 'Read the Gazette', 'The pond\u2019s own newspaper', function () { frogMail('gz'); }],
      ['gif-085-still', 'Drop by the LAN Party', 'Say gm in the chat', function () { lanParty(); }],
      ['mentioned', 'PEP Spotted', 'Pepecoin in the wild, tips for finders', function () { pepSpotted(); }],
      ['leaders', 'See the LEADERS', 'Every top 10 in one place', function () { highScores(); }],
      ['search', 'Find anything', 'Games, pages, tools', function () { finder(); }]].forEach(function (d) {
      var b = el('button', { type: 'button', class: 'pd-door' }, '<img src="' + ico(d[0]) + '" alt="" width="36" height="36" loading="lazy"><span><b>' + d[1] + '</b><small>' + d[2] + '</small></span>');
      b.addEventListener('click', d[3]);
      doors.appendChild(b);
    });
    card.parentNode.insertBefore(doors, card.nextSibling);
    // POND KING: whoever opens the pond meets the frog on the throne (and a link straight to the duel)
    var cards = doors;   // the gadget card goes after these doors on a phone
    var kingDoor = el('button', { type: 'button', class: 'pd-door pd-king' }, '<img src="' + ico('pond-king') + '" alt="" width="36" height="36" loading="lazy"><span><b>Challenge the Pond King</b><small>Rock, paper, scissors for the throne</small></span>');
    kingDoor.addEventListener('click', function () { pondKingApp(); });
    doors.insertBefore(kingDoor, doors.children[1] || null);
    var curlDoor = el('button', { type: 'button', class: 'pd-door pd-king pd-curl' }, '<img src="' + ico('curling') + '" alt="" width="36" height="36" loading="lazy"><span><b>Pond Curling</b><small>Slide a frog, 3 rounds, play anytime</small></span>');
    curlDoor.addEventListener('click', function () { curlingApp(); });
    doors.insertBefore(curlDoor, kingDoor.nextSibling);
    var boardDoor = el('button', { type: 'button', class: 'pd-door pd-king' }, '<img src="' + ico('bulletin') + '" alt="" width="36" height="36" loading="lazy"><span><b>Pond Bulletin</b><small>Duels, results and pond news</small></span>');
    boardDoor.addEventListener('click', function () { bulletinApp(); });
    doors.insertBefore(boardDoor, doors.children[4] || null);   // after the Gazette
    // the curling door counts what waits for you, or the open challenges
    setTimeout(function () {
      var small = curlDoor.querySelector('small'), say = function (t) { if (t) small.textContent = t; };
      rpc('gry_curl_open', { p_limit: 30 }).then(function (list) {
        var n = (list || []).filter(function (c) { return !c.mine && (!c.invitee || c.for_me); }).length;
        say(n ? n + (n === 1 ? ' challenge' : ' challenges') + ' waiting for a fren' : '');
      }, function () {});
    }, 0);
    setTimeout(function () {
      rpc('gry_bulletin', { p_limit: 20 }).then(function (b) {
        var n = (b && b.open || []).length; pondOpenN = n; gadgetCount();
      }, function () { boardDoor.hidden = true; });
    }, 0);
    if (location.hash === '#king') setTimeout(function () { pondKingApp(); }, 0);
    var wph = /^#wp(?:=([0-9]{1,6})-([0-9]{1,4}))?$/.exec(location.hash);   // Pepe Guesser, or a fren's dare: #wp=<photo no.>-<points>
    if (wph) setTimeout(function () { wheresPepe(wph[1] ? { num: +wph[1], pts: Math.min(5000, +wph[2]) } : null); }, 0);
    var fg = /^#frog=([A-HJ-NP-Z2-9]{6,8})$/i.exec(location.hash);   // a FROGAGEDDON online invite: #frog=<room code>
    if (fg) setTimeout(function () { pondWarsApp(fg[1].toUpperCase()); }, 0);
    var lh = /^#lilies(?:=([0-9a-f-]{36}))?$/i.exec(location.hash);   // a shared challenge: #lilies=<id>
    if (lh) setTimeout(function () { liliesApp(lh[1]); }, 0);
    var ch = /^#curling(?:=([0-9a-f-]{36}))?$/i.exec(location.hash);   // a shared challenge or a match: #curling=<id>
    if (ch) setTimeout(function () { curlingApp(ch[1]); }, 0);
    var gh = /^#golf(?:=([0-9a-f-]{36}))?$/i.exec(location.hash);   // a shared Pond Golf challenge: #golf=<round id>
    if (gh) setTimeout(function () { golfApp(gh[1]); }, 0);
    if (location.hash === '#bulletin') setTimeout(function () { bulletinApp(); }, 0);
    if (location.hash === '#pepstation') setTimeout(function () { pepstationApp(); }, 0);   // legacy shortcut
    if (location.hash === '#spotted') setTimeout(function () { pepSpotted(); }, 0);
    if (location.hash === '#pepegochi') setTimeout(function () { pepegochiApp(); }, 0);   // back from a Discord sign-in started in PEPEGOCHI.EXE
    var gzh = /^#gazette(?:=([0-9]{1,4}))?$/.exec(location.hash);   // a shared issue: #gazette=11
    if (gzh) setTimeout(function () { frogMail(gzh[1] ? 'gz' + gzh[1] : 'gz'); }, 0);
    setTimeout(function () {
      var tk = null; try { tk = localStorage.getItem('pk-token'); } catch (e) {}
      rpc('gry_pk_state', { p_token: tk }).then(function (st) {
        var k = st && st.king; if (!k) return;
        kingDoor.querySelector('b').textContent = k.you ? 'You rule the pond \ud83d\udc51' : 'Dethrone ' + k.nick;
        kingDoor.querySelector('small').textContent = k.you ? 'Defended ' + k.defenses + (k.defenses === 1 ? ' time' : ' times') + '. Check your throne'
          : st.cooldown ? (st.cooldown.won || st.cooldown.network ? 'Next duel ' : 'Still bruised \ud83e\ude79 Next duel ') + 'at ' + new Date(st.cooldown.next_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'Holds the throne: ' + k.defenses + (k.defenses === 1 ? ' defence' : ' defences') + '. One duel every 4 h';
        // the POND KING gadget: a small game window right on the desktop (a card in the page on a phone)
        pondKingGadget(cards, !k.you && !!st.cooldown);
        pondNews(st);
      }, function () { kingDoor.hidden = true; });   // until update_pond_king.sql runs, the door stays out of the way
    }, 0);
    var stats = card.querySelector('.tp-stats'), bits = [];
    var paint = function () { stats.textContent = bits.filter(Boolean).join(' \u00b7 '); };
    setTimeout(function () {   // after the rest of this file has set up the Supabase address
      rpc('gry_wp_count').then(function (c) { if (c && c.players) { bits[0] = '\ud83d\udc38 ' + c.players + (c.players === 1 ? ' player' : ' players') + ' today'; paint(); } }, function () {});
      rpc('gry_wp_top', { p_scope: 'day' }).then(function (rows) { var lead = (rows || []).filter(function (x) { return !x.hidden; })[0]; if (lead) { bits[1] = '🏆 ' + lead.nick + ' leads with ' + Number(lead.points).toLocaleString('en-US'); paint(); } }, function () {});
    }, 0);
    // ---------- December, computer screens (owner, 2026-12-07): "layout B" ----------
    // The whole top is the Pepmas scene (title on the left, Pepe and today's gift on the right), then three columns:
    // the games with live lines, the chat and the Pepmas lights, Lily's event and how to join. No GIF memes until
    // Pepmas ends. Phones and small windows keep the layout above (the card and the doors).
    if (PM_HOME && innerWidth >= 1100) (function () {
      var heroBody = ctas.closest('.win-body') || ctas.closest('.hero'); if (!heroBody) return;
      var copy = ctas.closest('.hero-copy'), lily = heroBody.querySelector('#pepmas'), launch = heroBody.querySelector('.win-launch');
      document.documentElement.classList.add('pm-desk');
      var bulbs = ''; for (var bi = 0; bi < 18; bi++) bulbs += '<i></i>';
      var desk = el('div', { class: 'pmd' },
        '<div class="pmd-scene"><div class="pm-card-lights" aria-hidden="true">' + bulbs + '</div><div class="pmd-left"></div>' +
          '<div class="pmd-right"><img class="pmd-santa" src="' + PM_PIC + '" alt="' + PM_ALT + '" width="200" height="195">' +
          '<div class="pmd-gift"><p class="pmd-k">✦ Pepmas Drop<span class="pmd-day"></span> ✦</p><p class="pmd-t">HAPPY<br>' + (NYE ? '2027' : 'PEPMAS') + '</p>' +
          '<p class="pmd-line"><b class="pmd-pool">Free PEP</b> today<span class="pmd-n"></span></p>' +
          '<div class="pmd-clock" hidden><small>TODAY’S DROP CLOSES IN</small><b>--:--:--</b></div>' +
          '<button type="button" class="pmd-grab">🪂 Grab today’s PEP →</button><a class="pmd-all" href="' + BASE + 'pepmas/" target="_blank" rel="noopener">Every payout ↗</a></div></div></div>' +
        '<div class="pmd-cols"><section class="pmd-box"><h2 class="pmd-h">🎮 Play in the pond</h2><div class="pmd-games"></div></section>' +
          '<div class="pmd-side"><section class="pmd-box pmd-chat"><h2 class="pmd-h">💬 Live in the pond<span class="pmd-on"></span></h2><ul class="pmd-msgs"><li class="pmd-wait">Listening to the pond…</li></ul>' +
            '<p class="pmd-chat-f"><span>Say gm, no sign-up</span><button type="button" class="pmd-lan">Open LAN Party →</button></p></section>' +
            '<section class="pmd-box pmd-cal"><h2 class="pmd-h">' + PM_ICON + ' Pepmas lights<span class="pmd-sent"></span></h2><div class="pmd-bulbs"></div></section></div>' +
          '<div class="pmd-side pmd-lily"><section class="pmd-box pmd-how"><h2 class="pmd-h">🎁 How to join</h2><ol>' +
            '<li><b>Get a PEP address.</b> It starts with P. <a href="wallets.html#wl-h">No wallet? Get one</a></li>' +
            '<li><b>Open today’s drop</b> in LAN Party, paste the address, press Join.</li>' +
            '<li><b>Wait for the timer.</b> It ends at 23:00 UTC. Everyone who joined gets an equal share, usually soon after, sometimes a few hours later.</li></ol>' +
            '<p>Free. No sign-up. Never a seed phrase.</p></section></div></div>');
      heroBody.insertBefore(desk, heroBody.firstChild);
      var left = desk.querySelector('.pmd-left');
      ['.badges', 'h1', '.lede'].forEach(function (q) { var n = copy.querySelector(q); if (n) left.appendChild(n); });
      left.appendChild(ctas);
      if (lily) desk.querySelector('.pmd-lily').insertBefore(lily, desk.querySelector('.pmd-how'));
      if (launch) desk.appendChild(launch);
      desk.querySelector('.pmd-grab').addEventListener('click', function () { lanParty(); });
      desk.querySelector('.pmd-lan').addEventListener('click', function () { lanParty(); });
      // the games, with a live line each
      var gb = desk.querySelector('.pmd-games');
      var game = function (icon, name, sub, go) {
        var b = el('button', { type: 'button', class: 'pmd-game' }, '<img src="' + ico(icon) + '" alt="" width="44" height="44" loading="lazy"><b>' + name + '</b><small>' + sub + '</small><span class="pmd-live"></span>');
        b.addEventListener('click', go); gb.appendChild(b);
        return b.querySelector('.pmd-live');
      };
      // order (owner, 17 Dec 2026): the Gazette first, LAN Party next to it, Pond King third, then the rest
      // the Gazette belongs here too (owner, 7 Dec 2026); the live line says when there is something new to read
      var lvGz = game('newspaper-still', 'The Pond Gazette', 'The pond\u2019s own newspaper', function () { frogMail('gz'); lvGz.textContent = ''; });
      if (!mailRead()) lvGz.textContent = '📰 New to read';
      var lvLan = game('gif-085-still', 'LAN Party', 'The chat: say gm', function () { lanParty(); });
      var lvKing = game('pond-king', 'Pond King', 'Rock, paper, scissors for the throne', function () { pondKingApp(); });
      var lvWp = game('wheres-pepe', 'Pepe Guesser', 'A new photo every day: find Pepe on the map', function () { wheresPepe(); });
      var lvCurl = game('curling', 'Pond Curling', 'Slide a frog, 3 rounds, play anytime', function () { curlingApp(); });
      var lvGolf = game('golf', 'Pond Golf', '3 new holes every day', function () { golfApp(); });
      setTimeout(function () {
        rpc('gry_golf_board', {}).then(function (b) {
          if (b && b.top && b.top[0]) lvGolf.textContent = '⛳ ' + b.top[0].nick + ' leads with ' + b.top[0].strokes;
          else if (b) lvGolf.textContent = '⛳ New course: nobody played yet';
        }, function () {});
      }, 0);
      game('mentioned', 'PEP Spotted', 'Pepecoin in the wild, tips for finders', function () { pepSpotted(); });
      game('pepaint', 'PEPaint', 'Draw and guess with frens', function () { drawGuess(); });
      game('pond-playground', 'Board games', 'Chess, Checkers, Connect Four, Sea Battle', function () { boardsFolder(); });
      game('bulletin', 'Pond Bulletin', 'Duels, results and pond news', function () { bulletinApp(); });
      var dropD = null, clockB = desk.querySelector('.pmd-clock'), clockT = clockB.querySelector('b');
      var two = function (n) { return String(n).padStart(2, '0'); };
      var tick = function () {
        if (!dropD) return;
        var ms = Date.parse(dropD.closes_at) - Date.now();
        if (ms <= 0) { clockB.hidden = true; return; }
        var sec = Math.floor(ms / 1000); clockB.hidden = false;
        clockT.textContent = two(Math.floor(sec / 3600)) + ':' + two(Math.floor(sec % 3600 / 60)) + ':' + two(sec % 60);
      };
      setInterval(function () { if (!document.hidden) tick(); }, 1000);
      setTimeout(function () {
        wpRpc('gry_gdrop_state').then(function (st) {
          dropD = st && st.drop || null; if (!dropD) return;
          desk.querySelector('.pmd-pool').textContent = dropPep(dropD.pool) + ' PEP';
          desk.querySelector('.pmd-n').textContent = ' · ' + dropD.entries + (dropD.entries === 1 ? ' fren' : ' frens') + ' in';
          tick();
        }, function () {});
        pepmasStats().then(function (d) {
          if (!d || !d.days) return;
          var di = 0, cal = d.days.map(function (x, i) {
            var now = String(x.day) === String(d.today), past = !now && String(x.day) < String(d.today);
            if (now) di = i + 1;
            return '<span class="' + (now ? 'now' : past ? 'past' : '') + '" title="' + Number(String(x.day).slice(8, 10)) + ' Dec' + (Number(x.frens) ? ': ' + x.frens + ' frens' : '') + '"><i></i>' + Number(String(x.day).slice(8, 10)) + '</span>';
          }).join('');
          desk.querySelector('.pmd-bulbs').innerHTML = cal;
          if (di) desk.querySelector('.pmd-day').textContent = ' · day ' + di + ' of ' + d.days.length;
          if (Number(d.sent) > 0) desk.querySelector('.pmd-sent').textContent = ' · ' + dropPep(d.sent) + ' PEP sent';
        }, function () {});
        rpc('gry_wp_count').then(function (c) { if (c && c.players) lvWp.textContent = '🐸 ' + c.players + (c.players === 1 ? ' player' : ' players') + ' today'; }, function () {});
        var tk = null; try { tk = localStorage.getItem('pk-token'); } catch (e) {}
        rpc('gry_pk_state', { p_token: tk }).then(function (st) { var k = st && st.king; if (k) lvKing.textContent = k.you ? '👑 You hold the throne' : '👑 ' + k.nick + ' holds the throne'; }, function () {});
        rpc('gry_curl_open', { p_limit: 30 }).then(function (list) {
          var n = (list || []).filter(function (c) { return !c.mine && (!c.invitee || c.for_me); }).length;
          if (n) lvCurl.textContent = '🥌 ' + n + (n === 1 ? ' challenge waiting' : ' challenges waiting');
        }, function () {});
        // the chat: the last few lines, read only; refreshed every minute while the page is in view
        var msgs = desk.querySelector('.pmd-msgs'), onEl = desk.querySelector('.pmd-on');
        // a challenge button in the preview works like the one in LAN Party
        msgs.addEventListener('click', function (e) {
          var cb = e.target.closest('.lan-curl'); if (!cb) return;
          if (cb.getAttribute('data-pep')) { var pl = cb.closest('li'), pb = pl && pl.querySelector('b'); pepDuelOpen(+cb.getAttribute('data-pep').split(':')[0], +cb.getAttribute('data-pep').split(':')[1], pb ? pb.textContent.replace(' ✓', '') : ''); }
          else if (cb.getAttribute('data-golf')) golfApp(cb.getAttribute('data-golf'));
          else if (cb.getAttribute('data-table')) gameTable('table', cb.getAttribute('data-table'));
          else if (cb.getAttribute('data-curl')) curlingApp(cb.getAttribute('data-curl'));
        });
        // only what is new since the last look (12 Dec 2026): the first call loads the last messages, later calls ask
        // for messages after the newest one kept here, so a quiet minute costs a few bytes instead of 50 messages
        var chatKept = [], chatMax = 0;
        var loadChat = function () {
          if (document.hidden) return;
          chatRpc('gry_lobby_chat', { p_after: chatMax, p_visitor: visitorId() }).then(function (r) {
            if (!r) return;
            if (r.online != null) { crowdFrom(r.online); onEl.textContent = ' · ' + r.online + ' online'; lvLan.textContent = '🟢 ' + r.online + ' online'; }
            var gone = {}; (r.hidden || []).forEach(function (id) { gone[id] = 1; });
            chatKept = chatKept.filter(function (m) { return !gone[m.id] && Date.now() - Date.parse(m.at) < 86400000; }).concat(r.messages || []).slice(-50);
            chatKept.forEach(function (m) { if (m.id > chatMax) chatMax = m.id; });
            var last = chatKept.filter(function (m) { return m && m.body && !/^\[(?:poll|curl|table|duel)/.test(m.body); }).slice(-6);
            msgs.innerHTML = last.length ? last.map(function (m) {
              return '<li><time>' + new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</time> <b>' + esc(m.nick) + (m.verified ? ' ✓' : '') + '</b> ' + chatBody(m.body) + '</li>';
            }).join('') : '<li class="pmd-wait">Quiet right now. Be the first to say gm!</li>';
          }, function () {});
        };
        loadChat(); every(60000, function () { if (!document.hidden) loadChat(); });
      }, 0);
    })();
  })();
  function invaders() {
    openApp('fud', 'FUD Invaders - receipts vs FUD', 'gif-008-still', function (A) {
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

  // ---------- PEP Snake: eat blocks, grow, don't fork yourself ----------
  function snake() {
    openApp('snake', 'PEP Snake - eat blocks, not your tail', 'pep-logo', function (A) {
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
        c.fillText('Blocks ' + (s.length - 3) + '   PEP on paper ' + fmt.int((s.length - 3) * 10000), 6, 4);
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
        msg.textContent = why + ' Blocks mined: ' + deadBlocks + ' (' + fmt.int(deadBlocks * 10000) + ' PEP, on paper). Space or Play again for a new game.';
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

  // ---------- the Legendary Laptop ----------
  // A community legend: 40 million PEP once bought a laptop, shortly before PEP's all-time high.
  // The window prices that laptop with today's PEP price and with the all-time high (CoinGecko).
  function laptop() {
    openApp('laptop', 'LaptopIndex.exe - the Legendary Laptop', 'gif-012-still', function (A) {
      var LAP = 40000000;
      A.body.innerHTML = '<div class="lap"><div class="lap-art" aria-hidden="true">💻</div><div><p class="lap-k">1 Legendary Laptop = 40,000,000 PEP</p>' +
        '<table class="lap-t"><tr><th>Today</th><td class="lap-now">…</td></tr><tr><th>At the all-time high <small class="lap-athd"></small></th><td class="lap-ath">…</td></tr><tr><th>Laptop’s best day vs today</th><td class="lap-x">…</td></tr></table>' +
        '<p class="lap-story">As the pond tells it: a fren once paid 40 million PEP for a laptop. Not long after, PEP climbed to its all-time high, and that laptop became the most expensive laptop in the pond. The legend ends with paper hands and a lot of feelings. We hope the laptop is doing fine.</p>' +
        '<p class="lap-src">Prices: CoinGecko, hourly snapshot and all-time high. A legend, not financial advice. Laptops are not an investment either.</p></div></div>';
      var q = window.PepPrices ? window.PepPrices.quote() : Promise.reject();
      Promise.all([q.catch(function () { return null; }), json('market-prices.json').catch(function () { return null; })]).then(function (r) {
        var now = r[0] && r[0].usd, mk = r[1] && (r[1].markets || []).filter(function (m) { return m.id === 'pepecoin-network'; })[0];
        var ath = mk && mk.ath;
        A.body.querySelector('.lap-now').textContent = now ? fmt.usd(now * LAP) : '—';
        A.body.querySelector('.lap-ath').textContent = ath ? fmt.usd(ath * LAP) : '—';
        if (mk && mk.ath_date) A.body.querySelector('.lap-athd').textContent = '(' + fmt.date(mk.ath_date) + ')';
        A.body.querySelector('.lap-x').textContent = now && ath ? (ath / now).toFixed(1) + '× pricier' : '—';
      });
    }, 460);
  }

  // ---------- High scores (Supabase, the same project as PEP Games) ----------
  // Public URL and publishable key, the same ones PEP Games uses in games/js/config.js. The data is
  // protected by the database functions (rate limits, plausibility checks), not by hiding these.
  var SB_URL = 'https://azbwciqfbsdpwubznncg.supabase.co', SB_KEY = 'sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX';
  var SB_STORE = 'sb-azbwciqfbsdpwubznncg-auth-token';   // where the PEP Games sign-in keeps its session
  // 2 Nov 2026: Pepe Guesser briefly saved an automatic "Frog1234" as the chat nickname, so the chat stopped asking for one
  try { var autoNick = localStorage.getItem('pepgry-nick') || ''; if (/^Frog\d{4}$/.test(autoNick)) { localStorage.setItem('pondos-wp-nick', autoNick); localStorage.removeItem('pepgry-nick'); } } catch (e) {}
  var GAME_NAME = { fud: 'FUD Invaders', snake: 'PEP Snake' };
  // a PEP Games sign-in (Discord) lives in this browser's storage; a valid one makes the score "verified"
  // Discord on a linked guest: identities[].provider, or app_metadata.providers once is_anonymous is false.
  // The name is on identity_data (global_name / full_name / name). user_metadata is only filled for a fresh Discord signup.
  function discordOf(user) {
    var ids = (user && user.identities) || [], d = null, i;
    for (i = 0; i < ids.length; i++) if (ids[i] && ids[i].provider === 'discord') { d = ids[i]; break; }
    var providers = (user && user.app_metadata && user.app_metadata.providers) || [];
    var linked = !!d || providers.indexOf('discord') >= 0;
    var idd = (d && d.identity_data) || {}, claims = idd.custom_claims || {}, m = (user && user.user_metadata) || {};
    var name = linked ? (claims.global_name || idd.full_name || idd.name || idd.user_name || idd.preferred_username || m.full_name || m.name || m.user_name || m.preferred_username) : null;
    return { linked: linked, name: name };
  }
  function sbSession() {
    try {
      var s = JSON.parse(localStorage.getItem(SB_STORE) || 'null');
      if (s && s.access_token && s.expires_at * 1000 > Date.now() + 30000 && !(s.user && s.user.is_anonymous)) {
        return { token: s.access_token, userId: s.user && s.user.id, discord: discordOf(s.user).linked };
      }
    } catch (e) {}
    return null;
  }
  function rpc(name, args) {
    var s = sbSession(), h = { apikey: SB_KEY, 'Content-Type': 'application/json' };
    if (s) h.Authorization = 'Bearer ' + s.token;
    return fetch(SB_URL + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(args) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error((j && j.message) || 'The high score server did not answer'); return j; });
    });
  }
  function offerSubmit(A, game, score, ms) {
    var old = A.body.querySelector('.hs-submit'); if (old) old.remove();
    if (!(score > 0)) return;
    var s = sbSession(), nick = ''; try { nick = localStorage.getItem('pondos-nick') || ''; } catch (e) {}
    var box = el('form', { class: 'app-row hs-submit' });
    box.innerHTML = (s && s.discord ? '<span class="grow">Send <b>' + fmt.int(score) + '</b> to the High Scores as your Discord name <span class="hs-ok" title="Verified with Discord">✓</span></span>'
      : '<label class="grow">Nickname <input name="nick" maxlength="20" autocomplete="nickname" value="' + esc(nick) + '" placeholder="2-20 letters"></label>') +
      '<button type="submit" class="app-btn">Submit score</button><button type="button" class="app-btn hs-see">🏆 LEADERS</button>' +
      (s && s.discord ? '' : '<span class="hs-note"><a href="#" class="hs-logon">Log on with Discord</a> to get a ✓ next to your name.</span>');
    A.body.appendChild(box);
    box.querySelector('.hs-see').addEventListener('click', function () { highScores(game); });
    var hl = box.querySelector('.hs-logon'); if (hl) hl.addEventListener('click', function (e) { e.preventDefault(); logOn(); });
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = box.querySelector('input[name=nick]'), n = inp ? inp.value.trim() : '';
      if (inp) { if (n.length < 2) { inp.focus(); return; } try { localStorage.setItem('pondos-nick', n); } catch (err) {} }
      var btn = box.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Sending…';
      rpc('gry_arcade_submit', { p_game: game, p_nick: n, p_score: score, p_ms: Math.round(ms) }).then(function (r) {
        box.innerHTML = '<span class="grow">Saved as <b>' + esc(r.nick) + '</b>' + (r.verified ? ' <span class="hs-ok">✓</span>' : '') + '. Place #' + r.place + ' in ' + GAME_NAME[game] + '.</span><button type="button" class="app-btn hs-see">🏆 LEADERS</button>';
        box.querySelector('.hs-see').addEventListener('click', function () { highScores(game); });
        if (apps.hs) apps.hs.load(game);
      }, function (err) { btn.disabled = false; btn.textContent = 'Submit score'; box.querySelector('.hs-err') ? box.querySelector('.hs-err').textContent = err.message : box.appendChild(el('span', { class: 'hs-err' }, esc(err.message))); });
    });
  }
  // names in score tables: Discord players in bold with a small frog, guests in grey (to make logging on worth it)
  // Pepe Guesser: the host's own row comes back only to the host (marked hidden); others never get it
  function hostHidden(x) { return x && x.hidden ? ' <small class="wp-hidden" title="You are the host, so other players do not see your score">(hidden, only you see this)</small>' : ''; }
  // id (sent by the server only to Discord frens, for Discord players): the name opens that fren's Passport
  function who(nick, verified, id) {
    if (verified && id && FREN && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
      return '<button type="button" class="who who-ok who-pass" data-pass="' + esc(String(id).toLowerCase()) + '" data-nick="' + esc(nick) + '" title="Open the Fren Passport of ' + esc(nick) + '"><img src="img/pep-logo.webp" alt="" width="14" height="14">' + esc(nick) + '</button>';
    return verified ? '<b class="who who-ok" title="Discord player"><img src="img/pep-logo.webp" alt="" width="14" height="14">' + esc(nick) + '</b>'
      : '<span class="who who-guest" title="Guest">' + esc(nick) + '</span>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.who-pass'); if (!b) return;
    frenPassport(false, { id: b.getAttribute('data-pass'), nick: b.getAttribute('data-nick') || '' });
  });
  function whoLegend() { return '<p class="who-legend"><b class="who who-ok"><img src="img/pep-logo.webp" alt="" width="14" height="14">Bold</b> = Discord player · <span class="who-guest">grey</span> = guest. <a href="#" class="who-logon">Log on with Discord</a> to get the frog.</p>'; }
  function wireLegend(box) { var a = box.querySelector('.who-logon'); if (a) a.addEventListener('click', function (e) { e.preventDefault(); logOn(); }); }
  // LEADERS: every top 10 in one window (FUD Invaders, PEP Snake, YEET THE PEP, Pepe Guesser today and this week, Pepe Miner)
  var LEAD = [['fud', 'FUD Invaders'], ['snake', 'PEP Snake'], ['yeet', 'YEET THE PEP'], ['wp', "Pepe Guesser"], ['miner', 'Pepe Miner']];
  if (GOLDHOOK) LEAD.push(['goldhook', 'Pepe Gold Hook']);
  var LEAD_TIP = {
    fud: 'Best score per player. Scores run in your browser, so the server checks them for plausibility and rate.',
    snake: 'Best score per player, in blocks. The server checks every score against the length of the game.',
    yeet: 'Best flight per pilot. Guests add a flight with a nickname after landing.',
    wp: 'Points from the daily photo hunts. Guests count once per network.',
    miner: 'Blocks mined (10,000 game PEP each), from the cloud saves of Discord players. A guest’s mine stays in their browser.',
    goldhook: 'Best run per player: PEP dug up over up to 20 levels. The game sends the levels played and the server replays the whole run.'
  };
  function highScores(game) {
    var A = openApp('hs', 'LEADERS - top 10', 'leaders', function (A) {
      A.body.innerHTML = '<div class="lead-head"><img src="' + ico('leaders') + '" alt="" width="40" height="40"><div><b>LEADERS</b><span>The best frogs in the pond</span></div></div>' +
        '<div class="app-row hs-tabs" role="tablist">' + LEAD.map(function (g) { return '<button type="button" class="app-btn" data-g="' + g[0] + '" role="tab">' + g[1] + '</button>'; }).join('') + '</div>' +
        '<div class="lead-lists"></div>' + whoLegend() + '<p class="bin-tip lead-tip"></p>';
      wireLegend(A.body);
      var row = function (r, i, sc) { return '<li><span>' + (i + 1) + '.</span><span>' + who(r.nick, r.verified !== false, r.id) + '</span><small>' + sc + '</small></li>'; };
      var empty = '<li><span></span><span>No scores yet. Be the first frog.</span><small></small></li>';
      var fail = function (ol) { return function (err) { ol.innerHTML = '<li><span></span><span>' + (/function|PGRST/.test(err.message) ? 'Coming soon.' : esc(err.message)) + '</span><small></small></li>'; }; };
      var list = function (title) { return (title ? '<p class="lead-sub">' + title + '</p>' : '') + '<ol class="bin-list hs-list"><li>Loading…</li></ol>'; };
      A.load = function (g) {
        A.game = g;
        A.body.querySelectorAll('[data-g]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-g') === g)); });
        A.body.querySelector('.lead-tip').textContent = LEAD_TIP[g];
        var box = A.body.querySelector('.lead-lists');
        box.className = 'lead-lists' + (g === 'wp' ? ' two' : '');
        box.innerHTML = g === 'wp' ? '<div>' + list('Today') + '</div><div>' + list('This week') + '</div><div>' + list('Last 7 days') + '</div>' : list('');
        var ols = box.querySelectorAll('ol');
        if (g === 'fud' || g === 'snake' || g === 'goldhook') rpc('gry_arcade_top', { p_game: g }).then(function (rows) {
          ols[0].innerHTML = rows && rows.length ? rows.map(function (r, i) { return row(r, i, fmt.int(r.score) + (g === 'snake' ? ' blocks' : g === 'goldhook' ? ' pts' : '')); }).join('') : empty;
        }, fail(ols[0]));
        else if (g === 'yeet') rpc('gry_yeet_state', {}).then(function (r) {
          var rows = (r && r.top) || [];
          ols[0].innerHTML = rows.length ? rows.map(function (x, i) { return row(x, i, (x.score / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m'); }).join('') : empty;
        }, fail(ols[0]));
        else if (g === 'wp') ['day', 'week', 'last7'].forEach(function (sc, k) {
          rpc('gry_wp_top', { p_scope: sc }).then(function (rows) {
            ols[k].innerHTML = rows && rows.length ? rows.map(function (x, i) { return row(x, i, Number(x.points).toLocaleString('en-US') + ' pts' + hostHidden(x)); }).join('') : empty;
          }, fail(ols[k]));
        });
        else rpc('gry_miner_top', {}).then(function (rows) {
          ols[0].innerHTML = rows && rows.length ? rows.map(function (x, i) { return row(x, i, minerBlocks(x.score) + ' blocks'); }).join('') : empty;
        }, fail(ols[0]));
      };
      A.body.querySelectorAll('[data-g]').forEach(function (b) { b.addEventListener('click', function () { A.load(b.getAttribute('data-g')); }); });
    }, 560);
    A.load(game || A.game || 'fud');
  }

  // ---------- board games and Pepe Miner from PEP Games, as app windows ----------
  // a game window with two tabs: play the bot here, or "LAN Party" (open a table and invite a fren, or join one)
  function tabbedGame(id, title, icon, tabs, width) {
    var A = openApp(id, title, icon, function (A) {
      A.body.innerHTML = '<div class="tabs98" role="tablist">' + tabs.map(function (t, i) { return '<button type="button" role="tab" data-t="' + i + '" aria-selected="' + (i === 0) + '">' + t[0] + '</button>'; }).join('') + '</div>' +
        '<div class="tabpane"><div class="app-row tab-extra"></div><iframe class="app-frame" title="' + esc(title) + '"></iframe></div>';
      var fr = A.body.querySelector('iframe'), extra = A.body.querySelector('.tab-extra');
      var pick = function (i) {
        A.body.querySelectorAll('[role=tab]').forEach(function (b) { b.setAttribute('aria-selected', String(+b.getAttribute('data-t') === i)); });
        var t = tabs[i]; extra.innerHTML = ''; extra.hidden = !t[2];
        if (t[2]) t[2](extra, function (u) { fr.src = u; });
        fr.src = typeof t[1] === 'function' ? t[1]() : t[1];
      };
      A.body.querySelectorAll('[role=tab]').forEach(function (b) { b.addEventListener('click', function () { pick(+b.getAttribute('data-t')); }); });
      pick(0);
    }, width || 860);
    A.host.style.top = '12px'; A.host.style.setProperty('--app-top', '12px');
    return A;
  }
  // a PEP Games page opened as a full page (phones, new tab): it keeps the 98 look and leads back here
  function osPage(path) {
    var h = path.indexOf('#'), hash = h >= 0 ? path.slice(h) : ''; path = h >= 0 ? path.slice(0, h) : path;
    return BASE + 'games/' + path + (path.indexOf('?') >= 0 ? '&' : '?') + 'os=98&back=' + encodeURIComponent(location.pathname) + hash;
  }
  // Chess, Checkers, Connect Four, Sea Battle: first "vs the bot" or "with a fren".
  // Bot: difficulty, Start, then the board. Fren: one click makes a private table and shows the invite link to copy;
  // the board (with its chat) waits below until the fren opens the link.
  function boardGame(key, name, start) {   // start 'fren': straight to "who can sit at your table?" (the Pond Bulletin's invite)
    var G = BASE + 'games/', phone = window.innerWidth < 760;
    var A = openApp('bg-' + key, name, 'pond-playground', function (A) {
      var big = function (on) { A.host.classList.toggle('app-full', !!on); };
      var choose = function () {
        big(false);
        A.body.innerHTML = '<div class="bg-pick"><p>How do you want to play ' + esc(name) + '?</p>' +
          '<button type="button" class="bg-big" data-m="bot"><span aria-hidden="true">🤖</span><b>vs the bot</b><small>Right now, no account</small></button>' +
          '<button type="button" class="bg-big" data-m="fren"><span aria-hidden="true">👥</span><b>with a fren</b><small>Get a link to send them</small></button></div>';
        A.body.querySelector('[data-m=bot]').addEventListener('click', bot);
        A.body.querySelector('[data-m=fren]').addEventListener('click', fren);
      };
      var back = '<button type="button" class="app-btn bg-back">◀ Back</button>';
      var frame = function (url) { return phone ? '' : '<iframe class="app-frame bg-frame" src="' + url + '" title="' + esc(name) + '"></iframe>'; };
      var bot = function () {
        A.body.innerHTML = '<div class="app-row bg-row">' + back + '<span class="grow">Difficulty</span>' + ['easy', 'medium', 'hard'].map(function (l) { return '<button type="button" class="app-btn" data-l="' + l + '" aria-pressed="' + (l === 'medium') + '">' + l.charAt(0).toUpperCase() + l.slice(1) + '</button>'; }).join('') +
          '<button type="button" class="app-btn go bg-start">▶ Start</button></div><div class="bg-stage"><p class="bin-tip">Pick a difficulty and press Start.</p></div>';
        var lv = 'medium';
        A.body.querySelector('.bg-back').addEventListener('click', choose);
        A.body.querySelectorAll('[data-l]').forEach(function (b) { b.addEventListener('click', function () { lv = b.getAttribute('data-l'); A.body.querySelectorAll('[data-l]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }); });
        A.body.querySelector('.bg-start').addEventListener('click', function () {
          if (phone) { location.href = osPage('table.html?bot=' + key + '&level=' + lv); return; }
          big(true); A.body.querySelector('.bg-stage').innerHTML = frame(G + 'table.html?bot=' + key + '&level=' + lv + '&embed=1');
        });
      };
      var fren = function () {
        if (!anySession()) {
          A.body.innerHTML = '<div class="app-row bg-row">' + back + '</div><div class="bg-pick"><p>To play with a fren, log on first: as a guest (one click) or with Discord.</p><button type="button" class="app-btn go bg-logon">Log on</button></div>';
          A.body.querySelector('.bg-back').addEventListener('click', choose);
          A.body.querySelector('.bg-logon').addEventListener('click', function () { logOn(); });
          return;
        }
        // open (listed in the POND BULLETIN, any fren can sit down) or private (invite link only)
        A.body.innerHTML = '<div class="app-row bg-row">' + back + '</div><div class="bg-pick"><p>Who can sit at your table?</p>' +
          '<button type="button" class="app-btn go" data-v="open">🌐 Open table</button> <button type="button" class="app-btn" data-v="private">🔒 Private table</button>' +
          '<p class="bin-tip">Open: listed in the POND BULLETIN, any fren can sit down. Private: only the fren with your link.</p></div>';
        A.body.querySelector('.bg-back').addEventListener('click', choose);
        A.body.querySelectorAll('[data-v]').forEach(function (b) { b.addEventListener('click', function () { makeTable(b.getAttribute('data-v') === 'private'); }); });
      };
      var makeTable = function (priv) {
        A.body.innerHTML = '<div class="app-row bg-row">' + back + '<span class="grow bg-msg">Making your table…</span></div><div class="bg-stage"></div>';
        A.body.querySelector('.bg-back').addEventListener('click', choose);
        // no nickname first: a Discord player keeps the name on their profile (sending a nickname would rename it);
        // only a guest, whom the server asks for one, gets the nickname saved in this browser
        var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || localStorage.getItem('pondos-wp-nick') || ''; } catch (e) {}
        var make = function (n) { return wpRpc('gry_table_create', { p_game: key, p_nick: n, p_private: priv, p_spectators: true }); };
        make('').catch(function (err) { if (/nickname/i.test(err.message || '')) return make(nick || 'Frog'); throw err; }).then(function (code) {
          var link = 'https://pepecoinhub.com/games/table.html?t=' + encodeURIComponent(code);
          if (!phone) big(true);
          A.body.querySelector('.bg-msg').innerHTML = '<b>Send this link to your fren:</b>';
          A.body.querySelector('.bg-stage').innerHTML = '<div class="app-row bg-link"><input class="ac-in" readonly value="' + esc(link) + '" aria-label="Invite link"><button type="button" class="app-btn go bg-copy">Copy link</button></div>' +
            '<p class="bin-tip">The game starts when your fren opens the link.' + (priv ? ' Private: only frens with the link can sit down.' : ' Your table is also listed in the POND BULLETIN, so any fren can sit down.') + ' The board and the chat are below.</p>' + (phone ? '<a class="app-btn" href="' + osPage('table.html?t=' + encodeURIComponent(code)) + '">Open the table</a>' : frame(G + 'table.html?t=' + encodeURIComponent(code) + '&embed=1'));
          var inp = A.body.querySelector('.bg-link input');
          A.body.querySelector('.bg-copy').addEventListener('click', function () {
            inp.select();
            var ok = function () { A.body.querySelector('.bg-copy').textContent = 'Copied ✓'; };
            if (navigator.clipboard) navigator.clipboard.writeText(link).then(ok, function () { try { document.execCommand('copy'); ok(); } catch (e) {} }); else { try { document.execCommand('copy'); ok(); } catch (e) {} }
          });
        }, function (err) { A.body.querySelector('.bg-msg').textContent = err.message || 'Could not make a table. Try again.'; });
      };
      if (start === 'fren') fren(); else choose();
    }, 500);
  }
  // PEPaint.exe: the party room (Draw & Guess) in a paint-program window. It opens straight on its main menu
  // (new party room, quick join, join with a code, the open rooms); the rooms open in the same window.
  // The page inside tells the title bar where it is ("Room ABCDE - PEPaint") and File > Exit closes the window.
  function drawGuess(join) {
    join = typeof join === 'string' ? join : '';
    var G = BASE + 'games/', q = join ? '&join=' + encodeURIComponent(join) : '';
    if (window.innerWidth < 760) { location.href = osPage('pepaint.html' + (join ? '?join=' + encodeURIComponent(join) : '')); return; }
    var A = openApp('dg', 'Main menu - PEPaint', 'pepaint', function (A) {
      A.body.innerHTML = '<iframe class="app-frame pepaint-frame" src="' + G + 'pepaint.html?embed=1' + q + '" title="PEPaint" allow="clipboard-write"></iframe>';
      A.body.style.padding = '0';
      var fr = A.body.querySelector('iframe'), t = A.host.querySelector('.win-t');
      var onMsg = function (e) {
        if (e.source !== fr.contentWindow || e.origin !== location.origin || !e.data) return;
        if (e.data.type === 'pepaint-title' && typeof e.data.title === 'string') { t.textContent = e.data.title.slice(0, 60); A.host.setAttribute('aria-label', t.textContent); }
        else if (e.data.type === 'pepaint-close') A.close();
      };
      window.addEventListener('message', onMsg);
      A.stop = function () { window.removeEventListener('message', onMsg); };
    }, 1180);
    A.host.classList.add('pepaint-window');
    A.host.style.top = '12px'; A.host.style.setProperty('--app-top', '12px');
    return A;
  }
  // POND KING: rock, paper, scissors for the throne (games/pond-king.html); one frog reigns until a visitor beats it
  function pondKingApp() {
    pondBadge('king', 0);
    var A = openApp('pondking', 'POND KING', 'pond-king', function (A) {
      A.body.innerHTML = '<iframe class="app-frame fit-frame" src="' + BASE + 'games/pond-king.html?embed=1" title="POND KING" allow="web-share; clipboard-write"></iframe>';
    }, 720);
    return A;
  }
  // POND KING gadget: the game itself, small, already open when somebody lands on the PondOS home page. On a computer a
  // real PondOS window in the bottom-right corner (drag, minimize, close; closed, it stays away until tomorrow);
  // on a phone a card in the page under the "Things to do" doors, so it never covers anything.
  function gadgetClosedToday() { try { return localStorage.getItem('pk-gadget-closed') === new Date().toISOString().slice(0, 10); } catch (e) { return false; } }
  // tabs: POND KING (the duel itself), CURLING (your matches, open challenges) and GOLF (opens its window);
  // a fren on a POND KING cooldown starts on CURLING, so the window always offers something to play now
  var pondOpenN = 0, curlTodo = 0;
  function gadgetCount() {
    document.querySelectorAll('.gd-c').forEach(function (b) { b.textContent = curlTodo ? String(curlTodo) : ''; b.hidden = !curlTodo; });
    document.querySelectorAll('.gd-n').forEach(function (b) { b.textContent = pondOpenN ? String(pondOpenN) : ''; b.hidden = !pondOpenN; });
  }
  function gadgetBody(lilies) {
    var src = BASE + 'games/pond-king.html?embed=1&gadget=1', csrc = BASE + 'games/curling.html?embed=1&gadget=1';
    var box = el('div', { class: 'gd' },
      '<div class="gd-tabs" role="tablist" aria-label="Pond games">' +
        '<button type="button" role="tab" data-g="king"><img src="' + ico('pond-king') + '" alt="" width="16" height="16">Pond King</button>' +
        '<button type="button" role="tab" data-g="curling"><img src="' + ico('curling') + '" alt="" width="16" height="16">Curling <b class="gd-c" hidden></b></button>' +
        '<button type="button" role="tab" data-g="golf"><img src="' + ico('golf') + '" alt="" width="16" height="16">Golf</button>' +
      '</div>' +
      '<iframe class="app-frame gadget-frame" data-g="king" title="Pond King" allow="web-share; clipboard-write"></iframe>' +
      '<iframe class="app-frame gadget-frame" data-g="curling" title="Pond Curling" allow="web-share; clipboard-write"></iframe>');
    var urls = { king: src, curling: csrc };
    box.show = function (g) {
      box.querySelectorAll('[role="tab"]').forEach(function (t) { t.setAttribute('aria-selected', String(t.getAttribute('data-g') === g)); });
      box.querySelectorAll('iframe').forEach(function (f) {
        var on = f.getAttribute('data-g') === g; f.hidden = !on;
        if (on && !f.getAttribute('src')) f.setAttribute('src', urls[g]);
      });
      if (box.onshow) box.onshow();
    };
    // GOLF has no compact view: its tab opens the full POND GOLF window (owner, 2026-12-11: Golf replaces Lilies)
    box.querySelectorAll('[role="tab"]').forEach(function (t) { t.addEventListener('click', function () { if (t.getAttribute('data-g') === 'golf') golfApp(); else box.show(t.getAttribute('data-g')); }); });
    box.show(lilies ? 'curling' : 'king');
    setTimeout(gadgetCount, 0);
    return box;
  }
  function pondKingGadget(after, lilies) {
    if (window.innerWidth < 760) {
      if (!after || document.querySelector('.pk-card')) return;
      var card = el('section', { class: 'pk-card win active', 'aria-label': 'Pond games' },
        '<div class="win-bar"><img src="' + ico('pond-king') + '" alt="" width="16" height="16"><span class="win-t">POND DUELS</span></div>');
      card.appendChild(gadgetBody(lilies));
      after.parentNode.insertBefore(card, after.nextSibling);
      return;
    }
    if (apps.pkgadget || apps.pondking || gadgetClosedToday()) return;
    setTimeout(function () {
      if (apps.pkgadget || apps.pondking) return;
      var A = openApp('pkgadget', 'POND DUELS', 'pond-king', function (A) {
        A.body.textContent = ''; A.body.appendChild(gadgetBody(lilies));
      }, 300);
      A.host.classList.add('app-gadget');
      var place = function () {
        var r = A.host.getBoundingClientRect();
        A.host.style.left = Math.max(8, window.innerWidth - r.width - 18) + 'px';
        A.host.style.top = Math.max(40, window.innerHeight - r.height - 52) + 'px';
        A.host.style.setProperty('--app-top', A.host.style.top); A.host.style.transform = 'none';
      };
      place(); A.place = place;
      var gd = A.body.querySelector('.gd'); if (gd) gd.onshow = function () { if (!A.moved) setTimeout(place, 0); };
      A.host.querySelector('.win-bar').addEventListener('pointerdown', function () { A.moved = true; });   // dragged: stay where the fren put it
      var close = A.close;
      A.close = function () { try { localStorage.setItem('pk-gadget-closed', new Date().toISOString().slice(0, 10)); } catch (e) {} close(); };
      A.host.querySelector('.w-x').addEventListener('click', function () { try { localStorage.setItem('pk-gadget-closed', new Date().toISOString().slice(0, 10)); } catch (e) {} });
    }, 1200);
  }
  // ---------- pond news: what happened while the fren was away (no mail, no push: a balloon and a red dot) ----------
  // POND KING: the browser remembers the reign it saw you on; when another frog sits there now, the throne fell.
  function pondBadge(which, n) {
    document.querySelectorAll('.icons a[href="#' + which + '"]').forEach(function (a) {
      var b = a.querySelector('.pond-new');
      if (!b) { if (!n) return; b = el('span', { class: 'pond-new mail-badge', title: 'News from the pond' }); a.appendChild(b); }
      b.textContent = n; b.hidden = !n;
    });
  }
  var pondNotes = 0;   // one balloon after another, not on top of each other
  function pondNote(title, html, icon, go, prio) {
    autoNotice(prio == null ? 3 : prio, function () { setTimeout(function () {
      var t = balloon(title, html, icon);
      t.classList.add('is-link'); t.setAttribute('role', 'button'); t.tabIndex = 0;
      t.addEventListener('click', function (e) { if (e.target.closest('button')) return; go(); t.remove(); });
    }, 6500 * pondNotes++); });
  }
  function pondNews(st) {
    var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} } };
    var k = st && st.king;
    if (k) {
      var reign = store.get('pk-my-reign');
      if (k.you) store.set('pk-my-reign', String(k.id));
      else if (reign && reign !== String(k.id)) {
        store.set('pk-my-reign', null); pondBadge('king', 1);
        pondNote('POND KING', 'You lost the throne. <b>' + esc(k.nick) + '</b> rules the pond now. Take it back!', 'pond-king', pondKingApp);
      }
    }
    var tok = null;
    try { var ss = JSON.parse(localStorage.getItem(SB_STORE) || 'null'); if (ss && ss.access_token && ss.expires_at * 1000 > Date.now() + 30000) tok = ss.access_token; } catch (e) {}
    if (!tok) return;
    // POND CURLING: matches waiting for you (your shot, or a round you have not watched yet). The red dot counts
    // them all; a balloon only for what changed since the last visit (the browser remembers what it announced).
    fetch(SB_URL + '/rest/v1/rpc/gry_curl_my', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (r) {
        var todo = (r && r.matches || []).filter(function (m) { return m.your_turn || (m.rounds || []).length > (m.seen || 0); });
        pondBadge('curling', todo.length);
        curlTodo = todo.length; gadgetCount();
        var told = {}; try { told = JSON.parse(store.get('curl-told') || '{}') || {}; } catch (e) {}
        var now = {}, fresh = [];
        todo.forEach(function (m) { var k = m.id + ':' + m.round + ':' + m.status + ':' + (m.rounds || []).length; now[k] = 1; if (!told[k]) fresh.push(m); });
        store.set('curl-told', JSON.stringify(now));
        if (!fresh.length) return;
        var m = fresh[0], other = m.side === 0 ? m.opponent : m.creator;
        var line = m.status === 'completed' ? 'Your match with <b>' + esc(other || 'a fren') + '</b> is over. Watch the final round!'
          : m.status === 'playing' ? '<b>' + esc(other || 'A fren') + '</b> slid a frog. Round ' + m.round + ' of 3: your turn.' : 'Something happened on the pond.';
        pondNote('POND CURLING', line + (fresh.length > 1 ? ' (+' + (fresh.length - 1) + ' more)' : ''), 'curling', function () { curlingApp(m.id); });
      }).catch(function () {});
  }
  // POND CURLING (games/curling.html): two frogs, three rounds, never online together. id: a challenge to take
  // or a match of yours; 'new' opens a new challenge. An open window is pointed there.
  function curlingApp(id) {
    pondBadge('curling', 0);
    var q = id === 'new' ? '&tab=create' : id && /^[0-9a-f-]{36}$/i.test(id) ? '&m=' + id : '';
    var src = BASE + 'games/curling.html?embed=1' + q;
    var A = openApp('curling', 'POND CURLING.EXE', 'curling', function (A) {
      A.body.innerHTML = '<iframe class="app-frame fit-frame" src="' + src + '" title="Pond Curling" allow="web-share; clipboard-write"></iframe>';
    }, window.innerWidth > 760 ? 800 : 560);   // computer: wider, the controls stand beside the pond (owner 2026-12-12)
    var fr = A.body.querySelector('iframe'); if (q && fr && fr.getAttribute('src') !== src) fr.setAttribute('src', src);
    return A;
  }
  // POND GOLF (games/golf.html, owner 2026-12-07): 3 new holes every pond day. id: a round to play against (a challenge).
  function golfApp(id) {
    var q = id && /^[0-9a-f-]{36}$/i.test(id) ? '&r=' + id : '';
    var src = BASE + 'games/golf.html?embed=1' + q;
    var A = openApp('golf', 'POND GOLF.EXE', 'golf', function (A) {
      A.body.innerHTML = '<iframe class="app-frame fit-frame" src="' + src + '" title="Pond Golf" allow="web-share; clipboard-write"></iframe>';
    }, 600);
    var fr = A.body.querySelector('iframe'); if (q && fr && fr.getAttribute('src') !== src) fr.setAttribute('src', src);
    return A;
  }
  // The gift, desktop shortcut and legacy hash reuse the same window and resize logic.
  function pepstationApp() {
    return openApp('pepstation', 'PEP Boy 98', 'pepstation', function (A) {
      A.body.innerHTML = '<iframe class="app-frame pst-frame" src="/pepboy/" title="PEP Boy 98" allow="clipboard-write; web-share"></iframe>';
      var f = A.body.querySelector('iframe');
      // owner 2026-12-21: the window is the console and nothing else: no white around it, no maximize, no resizing.
      // The page draws the console 0.727 as wide as tall, with 6 px at the sides and 14 px above and below; the window
      // takes exactly that size, as large as the screen allows (at most 660 px wide).
      A.host.classList.add('pst-win');
      A.full = function () {};
      function fit() {
        if (!f.isConnected) { window.removeEventListener('resize', fit); return; }
        var host = A.host, phone = window.innerWidth <= 760;
        if (phone && !A.moved) { host.style.top = '4px'; host.style.setProperty('--app-top', '4px'); }   // all the height for the console
        var top = host.getBoundingClientRect().top, bar = host.offsetHeight - f.offsetHeight, side = host.offsetWidth - f.clientWidth;
        var room = Math.max(260, phone ? window.innerHeight - top - 48 - bar - 4 : window.innerHeight - 130 - bar);
        // since 27 Dec the console has a row of tabs and is a little taller: the page says its proportions itself
        var ratio = 0.727; try { ratio = parseFloat(f.contentDocument.documentElement.dataset.ratio) || ratio; } catch (e) {}
        var w = Math.min(660, (room - 28) * ratio, (phone ? host.clientWidth : window.innerWidth - 16) - side - 12);
        var h = Math.floor(w / ratio + 28);
        // phones: the page draws a taller console with bigger buttons; the window takes its real height
        if (phone) {
          f.style.height = room + 'px';
          // as tall as the console when the screen width limits it; a short screen keeps all the height (the console
          // then sizes itself to it), so the two never chase each other
          h = room;
          try { var m = f.contentDocument.querySelector('main'), mb = m && m.getBoundingClientRect(); if (mb && mb.height && mb.width >= f.clientWidth - 20) h = Math.min(room, Math.ceil(mb.height) + 16); } catch (e) {}
        }
        f.style.height = h + 'px';
        if (!phone) {
          host.style.width = Math.ceil(w + 12 + side) + 'px';
          if (!A.moved) host.style.left = Math.max(8, (window.innerWidth - host.offsetWidth) / 2) + 'px';
          fitAboveTaskbar(f);
        }
      }
      // keys go to the game: when it opens and whenever its window is clicked (also the title bar)
      var keysToGame = function () { try { if (!A.host.classList.contains('is-min')) f.contentWindow.focus(); } catch (e) {} };
      A.host.addEventListener('pointerup', function (e) { if (!e.target.closest('.win-ctl')) keysToGame(); });
      f.addEventListener('load', function () {
        try { var d = f.contentDocument; d.documentElement.style.background = 'transparent'; d.body.style.background = 'transparent'; } catch (e) {}
        keysToGame(); fit();
      });
      window.addEventListener('resize', fit);
      A.stop = function () { window.removeEventListener('resize', fit); };
      setTimeout(fit, 0);
    }, 520);
  }
  // PEP Boy challenges in LAN Party (owner, 2026-12-22): one short line in the chat with a button; the button opens the
  // same cartridge with the score to beat. The score comes from the player's own console, so it is for fun, never for PEP.
  var pepDuel = null;   // { cart, target, nick, at }: the challenge you took last, to answer it by name
  function pepCart(id) {
    if (id >= 10000 && SEASON !== 'nye' && Date.now() < new Date(2026, 11, 27).getTime()) return '';   // a surprise until 27 December
    return id >= 1 && id <= 9999 ? ['Lily Leap', 'Pond Tank', 'Fly Feast', 'Pond Rush', 'Pond Dive', 'Duck Duty'][(id - 1) % 6] + ' #' + ('000' + id).slice(-4)
      : { 10000: 'Brick Party', 10001: 'Firework Fren', 10002: 'The Morning After' }[id] || '';
  }
  function pepDuelOpen(id, score, nick) {
    if (!pepCart(id)) return;
    pepDuel = { cart: id, target: score, nick: nick || '', at: Date.now() };
    var A = pepstationApp(), f = A && A.body.querySelector('iframe');
    if (f) f.setAttribute('src', '/pepboy/?duel=PEP-' + ('000' + id).slice(-Math.max(4, String(id).length)) + '-' + score);
  }
  function pepPost(m, frame) {
    var id = Math.floor(m.cart), score = Math.floor(m.score), name = pepCart(id), cn = '';
    if (!name || !(score > 0 && score <= 999999)) return;
    var d = pepDuel && pepDuel.cart === id && m.beat === pepDuel.target && Date.now() - pepDuel.at < 3600000 ? pepDuel : null;
    try { cn = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
    var t = (d && d.nick ? '@' + d.nick + ' I beat your ' + d.target + ': ' : '\ud83c\udfae ') + score + ' pts in ' + name + '. ' + (d ? 'Your move, fren!' : 'Who beats that?') + ' [pep:' + id + ':' + score + ']';
    var say = function (x) { try { frame.postMessage(Object.assign({ type: 'pepboy-posted' }, x), location.origin); } catch (e) {} };
    say({ got: true });   // the console waits for this: an older PondOS tab never answers
    // a login that ran out is renewed first; a chat that does not answer in 15 s is an error, not a frozen button
    Promise.race([freshSession().then(function () { return chatRpc('gry_lobby_say', { p_text: t, p_nick: cn }); }),
      new Promise(function (x, no) { setTimeout(function () { no(new Error('NO ANSWER. CHECK THE CHAT')); }, 15000); })]).then(function (r) {
      if (r && r.error) throw new Error(r.error);
      if (d) pepDuel = null;
      say({ ok: true });
    }).catch(function (e) {
      var g = /nickname/i.test(e.message);
      say({ error: g ? 'PICK A NICKNAME IN LAN PARTY FIRST' : e.message });
      if (g) lanParty();
    });
  }
  // a Pond Golf round posted to LAN Party (from the game, or straight from the fren card): "beat my score" + a button
  var golfDuel = null;   // { nick, at }: the fren to @mention with the next round you post
  function golfPost(id, strokes) {
    var gd = golfDuel && Date.now() - golfDuel.at < 3600000 ? golfDuel : null; golfDuel = null;
    var cn = ''; try { cn = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
    var t = (gd ? '@' + gd.nick + ' ' : '') + '⛳ I shot ' + strokes + ' on today\u2019s Pond Golf. ' + (gd ? 'Beat me, fren!' : 'Who beats that?') + ' [golf:' + id + ']';
    return chatRpc('gry_lobby_say', { p_text: t, p_nick: cn });
  }
  // BATTLE OF THREE LILIES (games/lilies.html): 10 flies on 3 lily pads, two frens, no need to be online together.
  // id: a challenge to accept or a duel to show; 'new' opens "Create Challenge". An open window is pointed there.
  function liliesApp(id) {
    pondBadge('lilies', 0);
    var q = id === 'new' ? '&tab=create' : id && /^[0-9a-f-]{36}$/i.test(id) ? '&c=' + id : '';
    var src = BASE + 'games/lilies.html?embed=1' + q;
    var A = openApp('lilies', 'BATTLE OF THREE LILIES.EXE', 'lilies', function (A) {
      A.body.innerHTML = '<iframe class="app-frame fit-frame" src="' + src + '" title="Battle of Three Lilies" allow="web-share; clipboard-write"></iframe>';
    }, 720);
    var fr = A.body.querySelector('iframe'); if (q && fr && fr.getAttribute('src') !== src) fr.setAttribute('src', src);
    return A;
  }
  // PEP SPOTTED (owner idea, 28 Nov 2026): frens pin links where Pepecoin got a mention (a post on X, a Reddit
  // thread, a video, an article) and other frens tip the finder with Haze. The server (update_pep_spotted.sql)
  // checks every link, keeps 3 finds a day per Discord fren and writes one line in LAN Party for each find:
  // a Haze tip belongs to a chat message, so the 💚 Tip here is the tip on that line (open for 24 hours).
  var SPOT_SRC = { x: ['𝕏', 'Post on X'], reddit: ['r/', 'Reddit'], youtube: ['▶', 'Video'], tiktok: ['♪', 'TikTok'], telegram: ['✈', 'Telegram'], article: ['📰', 'Article'] };
  function spotAgo(t) {
    var s = Math.max(0, (Date.now() - Date.parse(t)) / 1000);
    return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' min ago' : s < 129600 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' d ago';
  }
  // what the link looks like in the list: host and a short path, never the raw string as HTML
  function spotShort(u) {
    var m = /^https:\/\/(?:www\.|m\.|mobile\.|old\.)?([^/?#]+)([^?#]*)/.exec(String(u || ''));
    if (!m) return '';
    var path = decodeURIComponent(m[2].replace(/%(?![0-9a-f]{2})/gi, '%25')).replace(/\/+$/, '');
    return m[1] + (path.length > 34 ? path.slice(0, 33) + '…' : path);
  }
  // NEW RAID: a red RAID badge on the PEP Spotted icon (and one balloon) while there is a find of the last 24 hours
  // that this browser has not seen in PEP Spotted yet. Opening PEP Spotted clears it.
  function spottedSeen(id) {
    var seen = 0; try { seen = +localStorage.getItem('sp-seen') || 0; } catch (e) {}
    if (id > seen) try { localStorage.setItem('sp-seen', String(id)); } catch (e) {}
    document.querySelectorAll('.icons a[href="#spotted"] .pond-new').forEach(function (b) { b.classList.remove('sp-raid-badge'); });
    helpBadge();
  }
  var spNoted = 0;
  function spottedPulse() {
    if (document.hidden || apps.spotted) return;
    rpc('gry_spotted_latest', {}).then(function (r) {
      spLive = (r && +r.live) || 0;
      var id = r && +r.id; if (!id || apps.spotted) { if (!apps.spotted) helpBadge(); return; }
      var seen = 0; try { seen = +localStorage.getItem('sp-seen') || 0; } catch (e) {}
      if (id <= seen) { helpBadge(); return; }
      pondBadge('spotted', 'RAID');
      document.querySelectorAll('.icons a[href="#spotted"] .pond-new').forEach(function (b) { b.classList.add('sp-raid-badge'); b.title = 'New raid in PEP Spotted'; });
      if (spNoted === id) return; spNoted = id;
      var src = SPOT_SRC[r.kind] || SPOT_SRC.article;
      pondNote('NEW RAID ⚔️', '<b>' + esc(r.nick) + '</b> spotted PEP (' + esc(src[1]) + '). Go say something of your own and press I raided ✅' +
        (r.live > 1 ? ' <small>(' + r.live + ' raids open)</small>' : ''), 'mentioned', function () { pepSpotted(); }, 1);
    }, function () {});
  }
  if (mainEl) { setTimeout(spottedPulse, 5000); every(300000, function () { if (!document.hidden) spottedPulse(); }); document.addEventListener('visibilitychange', function () { if (!document.hidden) spottedPulse(); }); }
  // a Pepecoin address: Base58Check (the last 4 bytes are the double SHA-256 of the rest), starts with P. Empty is fine.
  function pepAddrOk(a) {
    if (!a) return Promise.resolve(true);
    if (!/^P[1-9A-HJ-NP-Za-km-z]{25,34}$/.test(a)) return Promise.resolve(false);
    if (!(window.crypto && crypto.subtle)) return Promise.resolve(true);   // the server checks the shape anyway
    // plain numbers in bytes (no BigInt): base-58 digits multiplied into a byte array
    var ALPHA = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', bytes = [];
    for (var i = 0; i < a.length; i++) {
      var carry = ALPHA.indexOf(a[i]);
      for (var k = bytes.length - 1; k >= 0; k--) { carry += bytes[k] * 58; bytes[k] = carry & 255; carry >>= 8; }
      while (carry) { bytes.unshift(carry & 255); carry >>= 8; }
    }
    if (bytes.length !== 25) return Promise.resolve(false);
    var body = new Uint8Array(bytes.slice(0, 21)), sum = bytes.slice(21);
    return crypto.subtle.digest('SHA-256', body).then(function (h) { return crypto.subtle.digest('SHA-256', h); }).then(function (h2) {
      var v = new Uint8Array(h2); return v[0] === sum[0] && v[1] === sum[1] && v[2] === sum[2] && v[3] === sum[3];
    }, function () { return true; });
  }
  // HELP THE POND (owner, 9 Dec 2026): PEP Spotted is the "what can I do for PEP today" window. Raids as before,
  // DAILY VOTES on four coin sites and a one-time STARTER PACK. A vote on another site cannot be checked from here,
  // so "I voted" is a tick and earns nothing (no PEP, no points). Ticks live in this browser (hp-v1, per UTC day);
  // signed-in frens also tell the server (update_help_the_pond.sql) for the streak and the pond's numbers of the day.
  var HELP_VOTES = [
    { id: 'blockspot', name: 'Blockspot', url: 'https://blockspot.io/coin/pepecoin/#vote', login: 'no login', how: 'Click <b>Bullish</b> under the price. The 5 most bullish coins of the week get a spot on their homepage.' },
    { id: 'cmc', name: 'CoinMarketCap', url: 'https://coinmarketcap.com/currencies/pepecoin-org/', login: 'no login needed?', how: 'Top right, card <b>Social Insights</b> → green <b>Bullish</b> next to “24h Sentiment”. On a phone, scroll down a bit.' },
    { id: 'coingecko', name: 'CoinGecko', url: 'https://www.coingecko.com/en/coins/pepecoin-network', login: 'login: Google / email', how: 'Under the price chart: “How do you feel about PEP today?” → 🚀' },
    { id: 'capitoday', name: 'Capitoday', url: 'https://capitoday.com/meme/pepecoin-network?tab=votes', login: 'login: Google', how: 'Opens on the Votes tab: press <b>VOTE</b> at the top.' }
  ];
  var HELP_STARTER = [
    { id: 'cg-star', label: 'Add PEP to your CoinGecko watchlist (the ☆ star)', url: 'https://www.coingecko.com/en/coins/pepecoin-network' },
    { id: 'cmc-star', label: 'Add PEP to your CoinMarketCap watchlist', url: 'https://coinmarketcap.com/currencies/pepecoin-org/' },
    // the official Pepecoin account is back (owner, 9 Dec 2026)
    { id: 'x', label: 'Follow Pepecoin on X', url: 'https://x.com/PepecoinNetwork' },
    { id: 'reddit', label: 'Join r/pepecoin', url: 'https://www.reddit.com/r/pepecoin/' },
    { id: 'discord', label: 'Join the Pepecoin Discord', url: 'https://discord.gg/pepecoin' }
  ];
  function utcDay(t) { return new Date(t == null ? Date.now() : t).toISOString().slice(0, 10); }
  function helpGet() {
    var s = null; try { s = JSON.parse(localStorage.getItem('hp-v1') || 'null'); } catch (e) {}
    if (!s || typeof s !== 'object') s = {};
    if (s.day !== utcDay()) { s.day = utcDay(); s.opened = {}; s.done = {}; }
    s.opened = s.opened || {}; s.done = s.done || {}; s.starter = s.starter || {}; s.streak = s.streak || { last: '', n: 0 };
    return s;
  }
  function helpPut(s) { try { localStorage.setItem('hp-v1', JSON.stringify(s)); } catch (e) {} }
  // a UTC day with a vote or a raid keeps the streak going (this browser; the server counts its own for signed-in frens)
  function helpStreakTick(s) {
    var today = utcDay();
    if (s.streak.last === today) return;
    s.streak = { last: today, n: s.streak.last === utcDay(Date.now() - 864e5) ? s.streak.n + 1 : 1 };
  }
  function helpLocalStreak(s) { return s.streak.last === utcDay() || s.streak.last === utcDay(Date.now() - 864e5) ? s.streak.n : 0; }
  function helpVotesLeft() {
    var s = helpGet(), mine = helpServer && helpServer.day === s.day ? helpServer.mine || [] : [];
    return HELP_VOTES.filter(function (v) { return !s.done[v.id] && mine.indexOf(v.id) < 0; }).length;
  }
  function helpUntilReset() {
    var d = new Date(), m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - d.getTime();
    var h = Math.floor(m / 36e5), mi = Math.max(1, Math.round((m % 36e5) / 6e4)); if (mi === 60) { h++; mi = 0; }
    return (h ? h + ' h ' : '') + mi + ' min';
  }
  var helpServer = null;   // the last gry_help_state answer
  var spLive = 0;          // raids open right now (gry_spotted_latest)
  // the PEP Spotted icon: RAID while a new raid waits unseen, otherwise how many daily votes are left today
  function helpBadge() {
    var raid = false;
    document.querySelectorAll('.icons a[href="#spotted"] .pond-new').forEach(function (b) { if (!b.hidden && b.classList.contains('sp-raid-badge')) raid = true; });
    if (raid) return;
    // only for frens who have opened Help the Pond at least once: a new guest gets no number on the icon (owner, 9 Dec 2026)
    var known = false; try { known = !!localStorage.getItem('hp-v1'); } catch (e) {}
    var n = known ? helpVotesLeft() : 0;
    pondBadge('spotted', n || 0);
    document.querySelectorAll('.icons a[href="#spotted"] .pond-new').forEach(function (b) { b.title = n + (n === 1 ? ' daily vote' : ' daily votes') + ' left today'; });
  }
  function helpLoad(then) {
    chatRpc('gry_help_state', {}).then(function (d) { if (d && d.day) { helpServer = d; if (then) then(); } }, function () { /* before update_help_the_pond.sql: browser only */ });
  }
  function pepSpotted() {
    return openApp('spotted', 'PEP SPOTTED.EXE', 'mentioned', function (A) {
      A.body.classList.add('sp-body', 'hp-body');
      var openG = {}; try { openG = JSON.parse(localStorage.getItem('hp-groups') || '{}') || {}; } catch (e) {}
      var grp = function (id, title, inner, def) {
        var on = openG[id] == null ? def : !!openG[id];
        return '<section class="hp-grp" data-g="' + id + '"><button type="button" class="hp-gh" aria-expanded="' + on + '"><span class="hp-chev" aria-hidden="true"></span>' +
          '<span class="hp-gt">' + title + '</span><span class="hp-gs"></span></button><div class="hp-gb"' + (on ? '' : ' hidden') + '>' + inner + '</div></section>';
      };
      A.body.innerHTML = '<div class="sp-head hp-head"><img src="' + ico('mentioned') + '" alt="" width="64" height="64"><div><b>Help the Pond today</b>' +
        '<p>Raids, daily votes and a few one-time clicks. About 3 minutes.</p></div>' +
        '<div class="hp-prog"><p><b class="hp-done"></b><span class="hp-streak"></span></p><div class="hp-bar" role="progressbar" aria-label="Done today" aria-valuemin="0" aria-valuemax="100"><i></i></div></div></div>' +
        '<p class="sp-msg" role="status" aria-live="polite"></p>' +
        grp('raids', 'RAIDS',
          '<p class="sp-how"><b>Raid it:</b> open the link, like it, reply with something <i>of your own</i> (copy-paste replies look like bots), then press <b>I raided ✅</b>.</p>' +
          '<ol class="sp-list" aria-label="PEP sightings, newest first"><li class="sp-empty">Looking for PEP sightings…</li></ol>' +
          '<div class="sp-queue" hidden></div>' +
          '<p class="hp-sub"><b>Spotted PEP in the wild?</b> Pin the link: a post on X, a Reddit thread, a video, an article. Frens tip the best finds 💚</p>' +
          '<form class="sp-form" hidden><input class="ac-in sp-url" type="text" inputmode="url" maxlength="400" placeholder="https://x.com/…/status/…" aria-label="Link to the post or article" autocomplete="off" autocapitalize="off" spellcheck="false">' +
          '<input class="ac-in sp-note" type="text" maxlength="140" placeholder="What is in it? (optional)" aria-label="A short note (optional)" autocomplete="off">' +
          '<button type="submit" class="app-btn go sp-pin">📌 Pin it</button>' +
          '<input class="ac-in sp-addr" type="text" maxlength="40" placeholder="Your PEP address for tips (optional)" aria-label="Your PEP address for tips (optional)" autocomplete="off" autocapitalize="off" spellcheck="false" hidden>' +
          '<p class="sp-review" hidden>Guest finds go live after a quick check by the Editor. Then the 24-hour raid starts. Log on with Discord to skip the queue and get Haze tips.</p></form>' +
          '<div class="sp-gate app-row" hidden><span class="grow">Log on (Discord or guest) to pin a find. Everyone can read the links.</span><button type="button" class="app-btn go sp-logon">Log on</button></div>' +
          '<div class="sp-foot"><span class="sp-count"></span><span class="sp-haze"></span></div>', true) +
        grp('votes', 'DAILY VOTES', '<ol class="hp-list hp-votes" aria-label="Daily votes"></ol>', true) +
        grp('starter', 'STARTER PACK <small>once, then it goes away</small>', '<ol class="hp-list hp-starter" aria-label="One-time clicks"></ol>', window.innerWidth <= 760) +
        '<div class="hp-foot"><span class="hp-pond"></span><button type="button" class="app-btn hp-pin">📌 Pin a find</button></div>' +
        '<p class="sp-fine">Links come from frens, not from the editor. Never connect your wallet or type a seed phrase because a link asks you to.</p>';
      var $ = function (q) { return A.body.querySelector(q); };
      var list = $('.sp-list'), msg = $('.sp-msg'), form = $('.sp-form'), gate = $('.sp-gate');
      var tips = null, alive = true, last = null, busy = false;
      var discord = function () { var s = anySession(); return !!(s && s.user && !s.user.is_anonymous); };
      import(BASE + 'games/js/haze-tips.mjs?v=20261220link').then(function (m) {
        if (!alive) return;
        tips = m.createHazeTips({ rpc: chatRpc, session: anySession, login: logOn, invoke: hazeInvoke, messageTips: true,
          notify: function (t) { msg.textContent = t; } });
        if (!tips) return;
        // only "◇ Link Haze for tips" here: group drops belong to the LAN Party chat
        var tmp = el('div'); tips.mount(tmp); if (tmp.firstChild) $('.sp-haze').appendChild(tmp.firstChild);
        if (last) paint(last);
      }).catch(function () { /* the list works without tips */ });
      var act = function (label, cls, fn, title) {
        var b = el('button', { type: 'button', class: 'app-btn ' + cls }); b.textContent = label;
        if (title) b.title = title;
        b.addEventListener('click', fn); return b;
      };
      function item(x, mod) {
        var src = SPOT_SRC[x.kind] || SPOT_SRC.article;
        var li = el('li', { class: 'sp-item' + (x.featured ? ' is-featured' : '') + (x.mine ? ' is-mine' : '') });
        var badge = el('span', { class: 'sp-src sp-src-' + (SPOT_SRC[x.kind] ? x.kind : 'article'), title: src[1] }); badge.textContent = src[0]; li.appendChild(badge);
        var main = el('div', { class: 'sp-main' }), meta = el('p', { class: 'sp-meta' });
        var who = el('b'); who.textContent = x.nick; meta.appendChild(who);
        meta.appendChild(document.createTextNode(' · ' + spotAgo(x.at)));
        if (x.featured) { var f = el('span', { class: 'sp-star' }); f.textContent = '📰 In the Gazette'; meta.appendChild(f); }
        main.appendChild(meta);
        if (x.note) { var n = el('p', { class: 'sp-note-t' }); n.textContent = '“' + x.note + '”'; main.appendChild(n); }
        if (/^https:\/\//.test(x.url)) {
          var a = el('a', { class: 'sp-link', href: x.url, target: '_blank', rel: 'noopener noreferrer nofollow ugc' });
          a.textContent = spotShort(x.url) + ' ↗'; a.title = x.url; main.appendChild(a);
        }
        li.appendChild(main);
        var side = el('div', { class: 'sp-acts' });
        // the 💚 Tip and its receipts get their own full-width row under the find, so a receipt never squeezes the link
        var slot = el('div', { class: 'sp-tip' });
        var t = el('small', { class: 'sp-tips' });
        var open = !x.guest && x.tip_until && Date.parse(x.tip_until) > Date.now();
        t.textContent = (x.tips ? '💚 ' + x.tips + (x.tips === 1 ? ' tip' : ' tips') : open ? 'No tips yet' : '') +
          (open ? (x.tips ? ' · ' : ' · ') + 'open ' + Math.max(1, Math.round((Date.parse(x.tip_until) - Date.now()) / 36e5)) + ' h' : '');
        if (t.textContent) side.appendChild(t);
        // I raided ✅: one click per fren while the find is fresh (24 h), never on your own find
        var live = x.raid_until && Date.parse(x.raid_until) > Date.now();
        if (live && !x.mine) {
          var rb = act(x.raided ? '✅ Raided' : 'I raided ✅', 'sp-raid' + (x.raided ? ' is-done' : ''), function () { raid(x, rb); },
            x.raided ? 'You were there. Thanks, fren!' : 'Press after you liked it and wrote something of your own');
          rb.disabled = !!x.raided; side.appendChild(rb);
        }
        if (x.raids || live) { var rc = el('small', { class: 'sp-raids' }); rc.textContent = x.raids ? '⚔️ ' + x.raids + (x.raids === 1 ? ' fren raided' : ' frens raided') : 'Be the first raider'; side.appendChild(rc); }
        if (live) li.classList.add('is-live');
        // a guest's find: their own PEP address. Click it (or 💚 Tip with Haze) to tip through Haze from a linked
        // wallet (gry_haze_tip_spotted, owner 2 Dec 2026), or Copy it into any other wallet.
        if (x.guest && x.tip_address) {
          var ad = el('p', { class: 'sp-addr-t' });
          var canHaze = !x.mine && x.status === 'live' && /^P[1-9A-HJ-NP-Za-km-z]{33}$/.test(x.tip_address);
          var hz = function () {
            if (!tips) { msg.textContent = 'Haze tips are still loading. Try again in a second, or Copy the address.'; return; }
            tips.tipSpot(+x.id, x.nick);
          };
          var code = el(canHaze ? 'button' : 'code', canHaze ? { type: 'button', class: 'sp-addr-btn', title: 'Tip ' + x.nick + ' with Haze' } : {});
          code.textContent = x.tip_address; if (canHaze) code.addEventListener('click', hz);
          ad.appendChild(document.createTextNode('💚 Tip ' + x.nick + ': ')); ad.appendChild(code);
          if (canHaze) ad.appendChild(act('💚 Tip with Haze', 'sp-mini sp-hztip', hz, 'Send PEP to this address from your linked Haze wallet'));
          var cp = act('Copy', 'sp-mini sp-copy', function () {
            var done = function () { cp.textContent = 'Copied ✓'; setTimeout(function () { cp.textContent = 'Copy'; }, 1600); };
            if (navigator.clipboard) navigator.clipboard.writeText(x.tip_address).then(done, function () { msg.textContent = x.tip_address; });
            else msg.textContent = x.tip_address;
          }, 'Copy the address, then send PEP from any wallet');
          ad.appendChild(cp); main.appendChild(ad);
        }
        if (x.status === 'pending') { li.classList.add('is-pending'); var w8 = el('small', { class: 'sp-wait' }); w8.textContent = '⏳ Waiting for the Editor'; side.appendChild(w8); }
        if (mod && x.status === 'pending') {
          side.appendChild(act('✓ Approve', 'sp-mini sp-ok', function () { review(x, true); }, 'Goes live now: the 24-hour raid starts'));
          side.appendChild(act('✕ Reject', 'sp-mini', function () { review(x, false); }));
          li.appendChild(side); return li;
        }
        if (mod) side.appendChild(act(x.featured ? '★ Unmark' : '☆ Gazette', 'sp-mini', function () { feature(x); }, 'Mark this find as picked for the Gazette'));
        if (x.mine || mod) side.appendChild(act('Take down', 'sp-mini', function () { hide(x); }));
        li.appendChild(side); li.appendChild(slot);
        // the 💚 Tip: the Haze tip on this find's LAN Party line, for 24 hours (not on your own find)
        if (tips && open && !x.mine && x.chat_id && x.status !== 'pending') tips.bindMessage(slot, { id: x.chat_id, user_id: x.user_id, nick: x.nick, verified: true });
        return li;
      }
      function paint(d) {
        last = d;
        // a raid lives 24 hours after it was pinned, then it leaves the board (owner, 30 Nov 2026)
        var items = (d.items || []).filter(function (x) { return Date.parse(x.at) > Date.now() - 864e5; });
        spottedSeen((d.items || []).reduce(function (a, x) { return Math.max(a, +x.id || 0); }, 0));
        list.textContent = '';
        items.forEach(function (x) { list.appendChild(item(x, d.mod)); });
        if (!items.length) {
          var e = el('li', { class: 'sp-empty' });
          e.innerHTML = '<img src="img/peek.webp" alt="" width="72" height="54"><span><b>No raid right now.</b> Seen Pepecoin on X, Reddit or in an article? Pin it and start the next one.</span>';
          list.appendChild(e);
        }
        $('.sp-count').textContent = (items.length ? items.length + (items.length === 1 ? ' raid live' : ' raids live') + ' · ' : '') +
          (d.total ? fmt.int(d.total) + (d.total === 1 ? ' find' : ' finds') + ' so far' : '');
        // the 💚 Tip buttons ask the server once whether each finder has a receiving wallet linked; without this they stay on "Checking wallet…"
        if (tips) tips.sync();
        var can = !!d.can_pin;
        form.hidden = !can; gate.hidden = can;
        $('.sp-addr').hidden = !d.needs_review; $('.sp-review').hidden = !d.needs_review;
        // the Editor's queue (guest finds) and my own finds that wait for it
        var q = $('.sp-queue'), wait = (d.mod ? d.queue : d.waiting) || [];
        q.textContent = ''; q.hidden = !wait.length;
        if (wait.length) {
          var h = el('p', { class: 'sp-queue-h' }); h.textContent = d.mod ? '📥 Waiting for review (' + wait.length + ')' : '⏳ Your finds waiting for the Editor';
          var ql = el('ol', { class: 'sp-list sp-qlist' });
          wait.forEach(function (x) { ql.appendChild(item(x, d.mod)); });
          q.appendChild(h); q.appendChild(ql);
        }
        helpPaint();
      }
      // the votes, the starter pack, today's progress and the streak (repainted after every tick and every load)
      function helpPaint() {
        if (!alive) return;
        var s = helpGet(), srv = helpServer && helpServer.day === s.day ? helpServer : null;
        if (srv) (srv.mine || []).forEach(function (id) { s.done[id] = 1; });
        helpPut(s);
        var vl = $('.hp-votes'), vDone = 0; vl.textContent = '';
        HELP_VOTES.forEach(function (v) {
          var done = !!s.done[v.id]; if (done) vDone++;
          var li = el('li', { class: 'hp-row' + (done ? ' is-done' : '') });
          li.innerHTML = '<div class="hp-name"><b>' + esc(v.name) + '</b> <span class="hp-tag">' + esc(v.login) + '</span></div>' + (done ? '' : '<p class="hp-how">' + v.how + '</p>');
          var acts = el('div', { class: 'hp-acts' });
          if (done) { var ok = act('✓ Voted', 'sp-raid is-done', function () {}, 'Thanks, fren! Again tomorrow.'); ok.disabled = true; acts.appendChild(ok); }
          else {
            var a = el('a', { class: 'app-btn hp-open', href: v.url, target: '_blank', rel: 'noopener noreferrer' }); a.textContent = 'Open ↗';
            var vb = act('I voted', 'hp-voted', function () { vote(v); }, s.opened[v.id] ? 'Press after you voted' : 'Open the page first');
            vb.disabled = !s.opened[v.id];
            a.addEventListener('click', function () { var t = helpGet(); t.opened[v.id] = Date.now(); helpPut(t); vb.disabled = false; vb.title = 'Press after you voted'; });
            acts.appendChild(a); acts.appendChild(vb);
          }
          li.appendChild(acts); vl.appendChild(li);
        });
        $('[data-g="votes"] .hp-gs').textContent = vDone + ' / ' + HELP_VOTES.length + ' · new votes in ' + helpUntilReset() + ' (UTC)';
        var sl = $('.hp-starter'), sDone = 0; sl.textContent = '';
        HELP_STARTER.forEach(function (x) {
          var done = !!s.starter[x.id]; if (done) sDone++;
          var li = el('li', { class: 'hp-srow' + (done ? ' is-done' : '') });
          var t = el(done ? 's' : 'span', { class: 'hp-st' }); t.textContent = x.label; li.appendChild(t);
          if (!done) {
            var a = el('a', { class: 'app-btn hp-open', href: x.url, target: '_blank', rel: 'noopener noreferrer' }); a.textContent = 'Open ↗';
            var d = act('Done ✓', 'hp-sdone', function () { var u = helpGet(); u.starter[x.id] = 1; helpPut(u); msg.textContent = 'Nice one, fren. 🐸'; helpPaint(); });
            d.hidden = true; a.addEventListener('click', function () { d.hidden = false; });
            li.appendChild(a); li.appendChild(d);
          }
          sl.appendChild(li);
        });
        var sg = $('[data-g="starter"]'); sg.hidden = sDone === HELP_STARTER.length;
        sg.querySelector('.hp-gs').textContent = sDone + ' / ' + HELP_STARTER.length;
        // today: the open raids that are not mine, and the four votes
        var raids = ((last && last.items) || []).filter(function (x) { return x.raid_until && Date.parse(x.raid_until) > Date.now() && !x.mine && x.status !== 'pending'; });
        var rDone = raids.filter(function (x) { return x.raided; }).length;
        $('[data-g="raids"] .hp-gs').innerHTML = raids.length ? '<span class="hp-live">' + raids.length + ' LIVE</span> ' + rDone + ' / ' + raids.length : '';
        var total = raids.length + HELP_VOTES.length, done = rDone + vDone, pct = Math.round(done / total * 100);
        $('.hp-done').textContent = 'Today ' + done + ' / ' + total;
        var bar = $('.hp-bar'); bar.setAttribute('aria-valuenow', pct); bar.firstChild.style.width = pct + '%';
        var st = srv ? +srv.streak : helpLocalStreak(s);
        $('.hp-streak').textContent = st ? '🔥 Streak: ' + st + (st === 1 ? ' day' : ' days') : '';
        $('.hp-pond').innerHTML = srv && srv.pond ? '<b>The Pond today:</b> ' + fmt.int(+srv.pond.votes || 0) + (+srv.pond.votes === 1 ? ' vote' : ' votes') + ' · ' + fmt.int(+srv.pond.raids || 0) + (+srv.pond.raids === 1 ? ' raid' : ' raids') : '';
        helpBadge();
      }
      function vote(v) {
        var s = helpGet(); s.done[v.id] = 1; helpStreakTick(s); helpPut(s);
        msg.textContent = 'Thanks, fren! ' + v.name + ' is ticked for today. 🐸';
        helpPaint();
        if (anySession()) chatRpc('gry_help_vote', { p_target: v.id }).then(function (d) { if (d && d.day) { helpServer = d; helpPaint(); } }, function () {});
      }
      function review(x, ok) {
        if (busy) return; busy = true;
        chatRpc('gry_spotted_review', { p_id: x.id, p_ok: ok }).then(function () { msg.textContent = ok ? 'Approved: the raid is live for 24 hours. ⚔️' : 'Rejected.'; return load(); },
          function (e) { msg.textContent = e.message || 'That did not work.'; }).then(function () { busy = false; });
      }
      function load() {
        helpLoad(helpPaint);
        return chatRpc('gry_spotted_list', { p_limit: 30 }).then(function (d) { if (alive && d) paint(d); }, function (e) {
          if (!alive) return;
          list.innerHTML = '<li class="sp-empty">' + esc(/function|not find|404/i.test(e.message || '') ? 'PEP Spotted opens soon. Check back in a bit.' : 'The pond did not answer. Try again in a minute.') + '</li>';
          gate.hidden = discord(); form.hidden = true;
        });
      }
      function raid(x, b) {
        if (!anySession()) { msg.textContent = 'Log on first (Discord or guest), then press I raided ✅ again.'; logOn(); return; }
        b.disabled = true;
        chatRpc('gry_spotted_raid', { p_id: x.id }).then(function (r) {
          x.raided = true; x.raids = (r && r.raids) || (x.raids || 0) + 1; msg.textContent = 'Raid logged. Thanks, fren! ⚔️';
          var hs = helpGet(); helpStreakTick(hs); helpPut(hs); if (last) paint(last); helpLoad(helpPaint);
        }, function (e) { b.disabled = false; msg.textContent = e.message || 'That did not work. Try again.'; });
      }
      function hide(x) {
        if (busy) return; busy = true;
        chatRpc('gry_spotted_hide', { p_id: x.id }).then(function () { msg.textContent = 'Taken down.'; return load(); }, function (e) { msg.textContent = e.message; })
          .then(function () { busy = false; });
      }
      function feature(x) {
        if (busy) return; busy = true;
        chatRpc('gry_spotted_feature', { p_id: x.id, p_on: !x.featured }).then(load, function (e) { msg.textContent = e.message; }).then(function () { busy = false; });
      }
      form.addEventListener('submit', function (e) {
        e.preventDefault(); if (busy) return;
        var url = $('.sp-url').value.trim(), note = $('.sp-note').value.trim(), guest = !!(last && last.needs_review);
        var addr = guest ? $('.sp-addr').value.trim() : '';
        if (!/^https:\/\/\S+\.\S+/.test(url)) { msg.textContent = 'Paste a full link that starts with https://'; $('.sp-url').focus(); return; }
        busy = true; $('.sp-pin').disabled = true; msg.textContent = addr ? 'Checking your address…' : 'Pinning it to the board…';
        pepAddrOk(addr).then(function (good) {
          if (!good) throw new Error('That PEP address does not check out. Copy it again from your wallet (it starts with P).');
          // p_address only for guests: until update_pep_spotted_guests.sql runs, the old two-argument pin still answers Discord frens
          var args = { p_url: url, p_note: note }; if (guest) args.p_address = addr || null;
          return chatRpc('gry_spotted_pin', args);
        }).then(function (r) {
          $('.sp-url').value = ''; $('.sp-note').value = '';
          msg.textContent = r && r.status === 'pending' ? 'Sent! The Editor checks it soon, then the 24-hour raid starts. 🐸'
            : 'Pinned! LAN Party heard about it too. Frens can tip you for the next 24 hours. 💚';
          return load();
        }, function (err) { msg.textContent = err.message || 'That did not work. Try again.'; })
          .then(function () { busy = false; $('.sp-pin').disabled = false; });
      });
      $('.sp-logon').addEventListener('click', function () { logOn(); });
      A.body.querySelectorAll('.hp-gh').forEach(function (b) {
        b.addEventListener('click', function () {
          var on = b.getAttribute('aria-expanded') !== 'true', g = b.parentNode.getAttribute('data-g');
          b.setAttribute('aria-expanded', String(on)); b.nextElementSibling.hidden = !on;
          openG[g] = on; try { localStorage.setItem('hp-groups', JSON.stringify(openG)); } catch (e) {}
        });
      });
      $('.hp-pin').addEventListener('click', function () {
        var g = $('[data-g="raids"] .hp-gh'); if (g.getAttribute('aria-expanded') !== 'true') g.click();
        var target = !form.hidden ? $('.sp-url') : gate;
        if (target.scrollIntoView) target.scrollIntoView({ block: 'center' });
        if (target === gate) $('.sp-logon').focus(); else target.focus();
      });
      helpPaint();
      var vis = function () { if (!document.hidden && alive) load(); };
      document.addEventListener('visibilitychange', vis);
      var timer = setInterval(vis, 90000);
      A.stop = function () { alive = false; clearInterval(timer); document.removeEventListener('visibilitychange', vis); if (tips) tips.destroy(); };
      load();
    }, 640);
  }
  // POND BULLETIN (games/bulletin.html): open challenges and pond news, public metadata only
  function bulletinApp() {
    // already open: bring it up with fresh news (a duel may have just ended in another window)
    if (apps.bulletin) { var f0 = apps.bulletin.body.querySelector('iframe'); try { f0.contentWindow.location.reload(); } catch (e) {} }
    return openApp('bulletin', 'POND BULLETIN.EXE', 'bulletin', function (A) {
      A.body.innerHTML = '<iframe class="app-frame fit-frame" src="' + BASE + 'games/bulletin.html?embed=1" title="Pond Bulletin"></iframe>';
    }, 680);
  }
  // owner 2026-12-11: a pond game window (Curling, Golf, Pond King, Bulletin) must end above the taskbar, never
  // under it (the "Post challenge" row was hidden). Desktop only: a window that does not fit moves up; if it is
  // still too tall, the game is asked to fit (Curling shrinks its pond, it never scrolls). A window someone dragged or resized is left alone.
  function fitAboveTaskbar(f) {
    if (window.innerWidth <= 760) return;   // phones: the CSS already ends app windows above the taskbar
    var host = f.closest('.app-win');
    if (!host || host.classList.contains('is-max') || host.classList.contains('app-full') || host.classList.contains('is-sized')) return;
    var A = null; Object.keys(apps).forEach(function (k) { if (apps[k].host === host) A = apps[k]; });
    var floor = window.innerHeight - 44 - 4;   // the taskbar is 40px, plus a little air
    var chrome = host.offsetHeight - f.offsetHeight;
    var room = floor - 8 - chrome;            // the tallest a game can be with its window at the very top
    if (f.offsetHeight > room) {
      // too tall: first the game itself gets a chance to fit (Curling makes its pond smaller and tells the new
      // height); the frame is only cut as a last resort, for pages that cannot shrink (long lists scroll inside)
      try { f.contentWindow.dispatchEvent(new Event('resize')); } catch (e) {}
      f.style.height = Math.max(200, room) + 'px';
    }
    var r = host.getBoundingClientRect();
    if (r.bottom > floor && !(A && A.moved)) {
      var top = Math.max(8, floor - host.offsetHeight);
      host.style.top = top + 'px'; host.style.setProperty('--app-top', top + 'px');
    }
  }
  // the pond duel pages ask PondOS for other windows (a Fren Passport, Log On, another duel). Only our own
  // frames on this origin are listened to, and only these few requests are understood.
  window.addEventListener('message', function (e) {
    var m = e.data;
    // the gadget tells its height, so its window (or card) fits the game without a scroll bar
    if (e.origin === location.origin && m && m.type === 'pondos-size' && m.h > 100) {
      // the pond games' own windows fit their page too, up to what the screen has room for (then the page scrolls)
      document.querySelectorAll('iframe.gadget-frame, iframe.fit-frame').forEach(function (f) {
        if (f.contentWindow !== e.source) return;
        var fitDesk = f.classList.contains('fit-frame') && window.innerWidth > 760;   // desktop: fitAboveTaskbar caps it
        f.style.height = (fitDesk ? m.h : Math.min(m.h, f.classList.contains('fit-frame') ? Math.max(260, window.innerHeight - 130) : 640)) + 'px';
        if (fitDesk) fitAboveTaskbar(f);
        if (!f.hidden && apps.pkgadget && apps.pkgadget.place && apps.pkgadget.body.contains(f) && !apps.pkgadget.moved) apps.pkgadget.place();
      });
      return;
    }
    if (e.origin !== location.origin || !m || m.type !== 'pondos-open') return;
    var ok = false; document.querySelectorAll('.app-win iframe, .pk-card iframe').forEach(function (f) { if (f.contentWindow === e.source) ok = true; });
    if (!ok) return;
    if (m.open === 'passport' && FREN_ID.test(m.id || '')) frenPassport(false, { id: String(m.id).toLowerCase() });
    else if (m.open === 'logon') logOn();
    else if (m.open === 'ping') pingMeOn();
    else if (m.open === 'lilies') liliesApp(m.id);
    else if (m.open === 'curling') curlingApp(m.id);
    else if (m.open === 'golf') golfApp(m.id);
    else if (m.open === 'pepboy-post') pepPost(m, e.source);
    else if (m.open === 'pepboy') { var pq = /^(\d{1,5}):(\d{1,6}):(.{0,40})$/.exec(String(m.id || '')); if (pq) pepDuelOpen(+pq[1], +pq[2], pq[3]); }
    else if (m.open === 'frog') pondWarsApp(String(m.id || ''));
    else if (m.open === 'golf-post' && /^[0-9a-f-]{36}$/i.test(m.id || '') && m.strokes > 0 && m.strokes <= 30) golfPost(m.id, Math.round(m.strokes)).catch(function () {});
    else if (m.open === 'curl-made' && /^[0-9a-f-]{36}$/i.test(m.id || '') && curlDuel && Date.now() - curlDuel.at < 1200000) {
      var cd = curlDuel; curlDuel = null;
      var cn = ''; try { cn = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
      chatRpc('gry_lobby_say', { p_text: cd.nick ? '@' + cd.nick + ' 🥌 I challenge you to Pond Curling! [curl:' + m.id + ']' : '🥌 Pond Curling challenge: who takes it? [curl:' + m.id + ']', p_nick: cn }).catch(function () {});
    }
    else if (m.open === 'king') pondKingApp();
    else if (m.open === 'bulletin') bulletinApp();
    else if (m.open === 'pepaint' && CODE_OK.test(m.id || '')) drawGuess(m.id);
    else if ((m.open === 'room' || m.open === 'table') && CODE_OK.test(m.id || '')) gameTable(m.open, m.id);
    else if (m.open === 'pepaint' && !m.id) drawGuess();
    else if (m.open === 'newtable' && BOARD_NAME.hasOwnProperty(m.id)) boardGame(m.id, BOARD_NAME[m.id], 'fren');
  });
  // the board games a Pond Bulletin invite may start ("open a table with a fren")
  var curlDuel = null;   // { nick, at }: the fren to @mention when the Curling challenge you are making is posted
  var BOARD_NAME = { chess: 'Chess', checkers: 'Checkers', connect4: 'Connect Four', battleship: 'Sea Battle' };
  // a room (Pepe Pictures) or a board-game table opened from the Pond Bulletin: a window, or the page on a phone
  var CODE_OK = /^[A-Za-z0-9]{3,12}$/;
  function gameTable(kind, code) {
    var page = (kind === 'room' ? 'room.html?r=' : 'table.html?t=') + encodeURIComponent(code);
    if (window.innerWidth < 760) { location.href = osPage(page); return; }
    return openApp('gt-' + code, (kind === 'room' ? 'Pepe Pictures - room ' : 'Table ') + code, kind === 'room' ? 'unclesam' : 'pond-playground', function (A) {
      A.body.innerHTML = '<iframe class="app-frame" src="' + BASE + 'games/' + page + '&embed=1" title="' + (kind === 'room' ? 'Pepe Pictures room ' : 'Table ') + esc(code) + '" allow="clipboard-write"></iframe>';
    }, 860);
  }
  function yeetApp() {
    var A = openApp('yeet', 'YEET THE PEP', 'yeet', function (A) {
      A.body.innerHTML = '<iframe class="app-frame" src="' + BASE + 'games/yeet.html?embed=1" title="YEET THE PEP" allow="web-share; clipboard-write; fullscreen"></iframe>';
    }, 1000);
    A.host.classList.add('app-full');
  }
  // PEPEGOCHI.EXE: your frog on the server (one per Discord account)
  function pepegochiApp() {
    var A = openApp('pepegochi', 'PEPEGOCHI.EXE', 'pep-logo', function (A) {
      A.body.innerHTML = '<iframe class="app-frame" src="' + BASE + 'games/pepegochi-live.html?embed=1&amp;v=20261220tricks" title="PEPEGOCHI.EXE"></iframe>';
      var roomFrame = A.body.querySelector('iframe');
      A._roomTV = function (e) {
        if (GOCHI && e.origin === location.origin && e.source === roomFrame.contentWindow && roomFrame.isConnected &&
            !A.host.classList.contains('is-min') && e.data) {
          if (e.data.type === 'pondos:pepegochi-room-tv') pondTV();
          if (e.data.type === 'pondos:pepegochi-station') pepstationApp();
          if (e.data.type === 'pondos:pepboy-opened') pepboyRefresh();
        }
      };
      window.addEventListener('message', A._roomTV);
    }, 760);
    // closing or minimizing the window: the frog hops out of it onto the taskbar (pepegochi-taskbar.mjs)
    if (A && !A._hop) {
      A._hop = function () {
        var r = A.host.getBoundingClientRect();
        if (r.width) window.dispatchEvent(new CustomEvent('pondos:pepegochi-left', { detail: { left: r.left, top: r.top, width: r.width, height: r.height } }));
      };
      A.stop = function () { window.removeEventListener('message', A._roomTV); A._hop(); };
      var minBtn = A.host.querySelector('.w-min');
      if (minBtn) minBtn.addEventListener('click', A._hop, true);
    }
    return A;
  }
  // Read-only PepeGochi companion on the PondOS taskbar; beta gate stays in place.
  // The real game and server own the pet; this module never invents a local pet.
  var gochiReceive = null;
  function notifyGochi(kind, owner, ids) {
    var current = sbSession();
    if (!GOCHI || FREN_TEST || !gochiReceive || !current || !current.discord || !owner || current.userId !== owner) return;
    try { gochiReceive({ kind: kind, owner: owner, ids: ids }); } catch (e) { /* cosmetic only */ }
  }
  if (GOCHI && top && top.querySelector('.bar')) {
    import('./pepegochi-taskbar.mjs?v=20261220tricks').then(function (m) {
      m.mountTaskbarFrog({ bar: top.querySelector('.bar'), open: pepegochiApp,
        session: sbSession, rpc: rpc, base: BASE, rumorsEnabled: !FREN_TEST, openPassport: frenPassport, getQuote: function () { return gochiQuote; },
        commands: { games: gamesFolder, passport: frenPassport, news: bulletinApp, tv: pondTV,
          // Frog Post and the morning note (pepegochi-post.mjs): where each line of the note takes the fren
          lan: lanParty, table: gameTable, lilies: liliesApp, guesser: wheresPepe, gazette: function () { frogMail('gz'); }, spotted: pepSpotted },
        subscribeSiteEvents: function (receive) {
          gochiReceive = receive;
          return function () { if (gochiReceive === receive) gochiReceive = null; };
        } });
    }).catch(function () { /* optional decoration; the game still works */ });
  }
  // room: an online room code from an invite link (#frog=CODE), opened straight in the game
  function pondWarsApp(room) {
    var q = typeof room === 'string' && /^[A-HJ-NP-Z2-9]{6,8}$/.test(room) ? '&online=' + room : '';
    var src = BASE + 'games/pondwars-beta.html?embed=1' + q;
    var A = openApp('pondwars', 'FROGAGEDDON', 'pondwars', function (A) {
      A.body.innerHTML = '<iframe class="app-frame" src="' + src + '" title="FROGAGEDDON" allow="clipboard-write; web-share"></iframe>';
      A.host.querySelector('.w-min').addEventListener('click', function () {
        A.body.querySelector('iframe').contentWindow.postMessage('pondwars-pause', location.origin);
      });
      // EXIT in the game's main menu closes the window
      window.addEventListener('message', function (e) {
        var fr = A.body.querySelector('iframe');
        if (e.origin === location.origin && fr && e.source === fr.contentWindow && e.data && e.data.type === 'pondwars-close') A.close();
      });
    }, 1200);
    var fr = A.body.querySelector('iframe'); if (q && fr && fr.getAttribute('src') !== src) fr.setAttribute('src', src);
    A.host.classList.add('app-full', 'pondwars-window');
  }
  function pepeSweeperApp() {
    // a normal window that fits the board (the game reports its size), not a full-screen one
    var A = openApp('pepesweeper', 'PEPE SWEEPER', 'pepesweeper', function (A) {
      A.body.innerHTML = '<iframe class="app-frame sweep-frame" src="' + BASE + 'games/pepe-sweeper.html?embed=1" title="PEPE SWEEPER"></iframe>';
      A.body.style.padding = '0';
      var fr = A.body.querySelector('iframe'), lastW = 0;
      var onSize = function (e) {
        if (e.source !== fr.contentWindow || !e.data || e.data.type !== 'pepe-sweeper-size') return;
        fr.style.height = Math.max(200, e.data.h) + 'px';
        if (e.data.w !== lastW) {
          lastW = e.data.w;
          A.host.style.width = 'min(' + (e.data.w + 10) + 'px, calc(100vw - 16px))';
          if (window.innerWidth > 760) { A.host.style.left = Math.max(8, (window.innerWidth - A.host.offsetWidth) / 2) + 'px'; A.host.style.transform = 'none'; }
        }
      };
      window.addEventListener('message', onSize);
      A.stop = function () { window.removeEventListener('message', onSize); };
      A.host.querySelector('.w-min').addEventListener('click', function () {
        fr.contentWindow.postMessage('pepe-sweeper-pause', location.origin);
      });
    }, 590);
    return A;
  }
  // Pepe Gold Hook: a normal window that fits the game (the game reports its size), like PEPE SWEEPER.
  // Minimizing pauses it (pauseFrames sends 'pause'); scores go to the shared arcade table.
  function goldHookApp() {
    var A = openApp('goldhook', 'Pepe Gold Hook', 'goldhook16', function (A) {
      A.body.innerHTML = '<iframe class="app-frame sweep-frame" src="' + BASE + 'games/gold-hook.html?embed=1" title="Pepe Gold Hook"></iframe>';
      A.body.style.padding = '0';
      var fr = A.body.querySelector('iframe'), lastW = 0;
      var onSize = function (e) {
        if (e.source !== fr.contentWindow || !e.data || e.data.type !== 'gold-hook-size') return;
        fr.style.height = Math.max(240, e.data.h) + 'px';
        if (e.data.w !== lastW) {
          lastW = e.data.w;
          A.host.style.width = 'min(' + (e.data.w + 10) + 'px, calc(100vw - 16px))';
          if (window.innerWidth > 760) { A.host.style.left = Math.max(8, (window.innerWidth - A.host.offsetWidth) / 2) + 'px'; A.host.style.transform = 'none'; }
        }
      };
      window.addEventListener('message', onSize);
      A.stop = function () { window.removeEventListener('message', onSize); };
    }, 680);
    return A;
  }
  function minerApp() {
    var A = openApp('miner', 'Pepe Miner', 'pickaxe', function (A) {
      A.body.innerHTML = '<iframe class="app-frame" src="' + BASE + 'games/miner.html?embed=1" title="Pepe Miner"></iframe>';
    }, 1000);
    // the miner opens full screen (above the taskbar). Its progress is saved in this browser every few seconds
    // and when the window closes, so closing or minimizing never resets it.
    A.host.classList.add('app-full');
  }

  // ---------- Games folder ----------
  // ---------- Find: type a word, get the games, pages and tools that match ----------
  function findIndex() {
    var act = function (k) { return function () { if (DESK_ACT[k]) DESK_ACT[k](); }; };
    var page = function (p) { return function () { location.href = href(p); }; };
    var L = [
      ["Pepe Guesser", 'Daily photo hunt on the map', 'wheres-pepe', 'game geo guess guesser where map photo travel daily faucet free pep reward points', function () { wheresPepe(); }],
      ['LEADERS', 'Every top 10 in one place', 'leaders', 'scores high score top ranking leaderboard best winners', function () { highScores(); }],
      ['POND KING', 'Rock, paper, scissors for the throne', 'pond-king', 'game rock paper scissors king throne duel crown kamien papier nozyce', function () { pondKingApp(); }],
      ['POND GOLF', '3 new holes every day, beat the chat', 'golf', 'game golf mini minigolf putt holes par course daily challenge leaderboard ghost', function () { golfApp(); }],
      ['POND CURLING', 'Slide a frog, 3 rounds, 1 fren', 'curling', 'game curling slide frog lily pad target spin duel challenge two players async rounds', function () { curlingApp(); }],
      ['POND BULLETIN', 'Open duels and pond news', 'bulletin', 'bulletin board news challenges duels results notice', function () { bulletinApp(); }],
      ['PEP SPOTTED', 'Pepecoin in the wild: links from frens, tips for finders', 'mentioned', 'spotted mention mentions news article post tweet x twitter reddit youtube links share tip community press', function () { pepSpotted(); }],
      ['YEET THE PEP', 'Catapult a frog, three panic flaps', 'yeet', 'game catapult launch fly distance arcade', function () { yeetApp(); }],
      ['PEPE SWEEPER', 'Flag the wrong Pepe', 'pepesweeper', 'game minesweeper saper flags lily pads wrong pepe eth arcade', function () { pepeSweeperApp(); }],
      ['FUD Invaders', 'Shoot receipts at the FUD', 'gif-008-still', 'game arcade shooter invaders fud', invaders],
      ['PEP Snake', 'Eat blocks, not your tail', 'gif-027-still', 'game arcade snake blocks', snake],
      ['Pepe Miner', 'Click, mine, upgrade', 'pickaxe', 'game miner idle clicker mine blocks', minerApp],
      ['Chess', 'vs the bot or with a fren', 'pond-playground', 'game board chess bot friend multiplayer', function () { boardGame('chess', 'Chess'); }],
      ['Checkers', 'vs the bot or with a fren', 'pond-playground', 'game board checkers draughts warcaby bot friend', function () { boardGame('checkers', 'Checkers'); }],
      ['Connect Four', 'vs the bot or with a fren', 'pond-playground', 'game board connect four 4 bot friend', function () { boardGame('connect4', 'Connect Four'); }],
      ['Sea Battle', 'vs the bot or with a fren', 'pond-playground', 'game board battleship ships sea bot friend statki', function () { boardGame('battleship', 'Sea Battle'); }],
      ['PEPaint.exe', 'The party room: draw and guess with frens', 'pepaint', 'game draw guess charades kalambury paint party multiplayer room pepaint', drawGuess],
      ['Pepe Pictures', 'Weekly quiz night: host wanted', 'unclesam', 'game quiz pictures host night', pepePictures],
      ['Arcade folder', 'Games you play alone', 'games-folder', 'games play folder arcade solo single player', gamesFolder],
      ['Board Games folder', 'Chess, Checkers, Connect Four, Sea Battle', 'pond-playground', 'games board chess checkers connect four sea battle folder multiplayer', boardsFolder],
      ['LAN Party', 'The lobby chat', 'gif-085-still', 'chat talk frens online lobby messages', lanParty],
      ['Pond TV', 'Videos from the Pepecoin channel', 'pond-tv', 'tv video youtube channel watch', pondTV],
      ['PEP-TV Ads', 'Fake late-night infomercials', 'pep-tv-ads', 'ads tv commercials videos funny', adsFolder],
      ['NERDS ONLY', 'Charts, whales, math and receipts', 'nerds-folder', 'nerds folder tools data facts', act('#nerds')],
      ['AddressCheck.exe', 'Is this a real PEP address?', 'pepe-search', 'address check scam verify checksum wallet', addressCheck],
      ['Not PEP (0x)', 'PEPE and PEPECOIN are not PEP', 'wrongpep', 'pepe pepecoin ethereum erc20 token wrong scam', act('#notpep')],
      ['Frog Mail', 'The Pond Gazette', 'frog-mail', 'mail news gazette newsletter', frogMail],
      ['Official Store', 'Official Pepecoin store', 'shop-bag', 'shop merch buy store official', act('#shop')],
      ['HazeWallet', 'The wallet behind PEP tips in the pond', 'haze-folder', 'haze wallet hazewallet tips tip pay payout lewisbong', act('#haze')],
      ['How to link Haze', 'Step by step: link your wallet for tips', 'haze-folder', 'haze link linked linking connect wallet tips tip help howto keys', hazeHowto],
      ['Discord', 'The Pepecoin Discord', 'discord', 'discord chat community server invite', act('#discord')],
      ['About me', 'Who builds this pond (and how to support it)', 'night-shift', 'about me byl author tip donate support', aboutMe],
      ['Write a letter', 'Send an idea, a wish or a bug to the builder', 'frog-mail', 'write letter feedback contact message bug idea mail', function () { frogMail('write'); }],
      ['Log On', 'Guest or Discord', 'pep-logo', 'log on login sign in account discord guest', logOn],
      ['LaptopIndex.exe', 'The Legendary Laptop', 'gif-012-still', 'laptop legend 40 million ath', laptop],
      ['Recycle Bin', 'Paper hands and a strange note', 'recycle-bin', 'bin trash recycle paper hands', paperHands]
    ].concat(FREN ? [
      ['Fren Passport', 'Your Fren, achievements and secrets', 'pep-logo', 'passport profile achievements badges secrets items account', function () { frenPassport(); }],
      ['Create Your Fren', 'Avatar Maker for your Fren Passport', 'fresh-fren', 'avatar maker profile picture face hat outfit glasses look character fresh fren', function () { avatarMaker(); }]
    ] : []).concat(GOCHI ? [
      ['PEPEGOCHI.EXE', 'Your frog: feed it, clean it, keep it happy', 'pep-logo', 'pepegochi tamagotchi pet frog care feed egg hatch', function () { pepegochiApp(); }]
    ] : []).concat(GOLDHOOK ? [['Pepe Gold Hook', '20 levels, a shop, one hook', 'goldhook', 'game gold hook claw miner mine nugget crate arcade levels shop upgrades dynamite', function () { goldHookApp(); }]] : []).map(function (x) { return { name: x[0], desc: x[1], icon: x[2], kw: x[3], go: x[4] }; });
    NAV.forEach(function (g) { g[1].forEach(function (p) { L.push({ name: p[1], desc: p[2], icon: p[3], kw: 'page ' + g[0] + ' ' + p[0].replace(/[@\/-]/g, ' '), go: page(p[0]) }); }); });
    ADS.forEach(function (ad, i) { L.push({ name: ad.file, desc: 'PEP-TV ad: ' + ad.title, icon: ad.icon, kw: 'ad ads tv video ' + ad.title, go: function () { adPlayer(i); } }); });
    return L;
  }
  function finder(q0) {
    var A = openApp('find', 'Find: games, pages and tools', 'search', function (A) {
      A.body.innerHTML = '<form class="app-row find-form" role="search"><img src="' + ico('search') + '" alt="" width="28" height="28"><input class="ac-in find-in" type="search" placeholder="Type a word: chess, price, faucet, whales…" aria-label="Find" autocomplete="off" spellcheck="false"><button type="submit" class="app-btn">Find</button></form>' +
        '<ul class="find-list" role="listbox" aria-label="Results"></ul><p class="bin-tip find-tip"></p>';
      var IDX = findIndex(), inp = A.body.querySelector('.find-in'), ul = A.body.querySelector('.find-list'), tip = A.body.querySelector('.find-tip'), hits = [];
      var norm = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
      var run = function () {
        var words = norm(inp.value).split(/\s+/).filter(Boolean);
        hits = words.length ? IDX.filter(function (x) { var hay = norm(x.name + ' ' + x.desc + ' ' + x.kw); return words.every(function (w) { return hay.indexOf(w) >= 0; }); })
          .sort(function (a, b) { var w = words[0]; return (norm(b.name).indexOf(w) === 0) - (norm(a.name).indexOf(w) === 0); }).slice(0, 14)
          : IDX.slice(0, 8);
        ul.innerHTML = hits.map(function (x, i) { return '<li><button type="button" data-i="' + i + '"><img src="' + ico(x.icon) + '" alt="" width="28" height="28"><span><b>' + esc(x.name) + '</b><small>' + esc(x.desc) + '</small></span></button></li>'; }).join('');
        tip.textContent = words.length ? (hits.length ? hits.length + (hits.length === 1 ? ' match' : ' matches') + '. Enter opens the first one.' : 'Nothing found. Try another word: game, chat, price, mining, wallet…') : 'Popular right now. Type to find anything in the pond.';
      };
      var open = function (x) { if (x) { discoverSecret('find_fren'); x.go(); } };
      ul.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) open(hits[+b.getAttribute('data-i')]); });
      A.body.querySelector('.find-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var q = norm(inp.value).trim();
        if (/^format\s*c:?$/.test(q)) { bsod(); return; }
        if (magicWord(q)) return;
        if (mapOn() && /secrets?$/.test(q)) { tip.textContent = 'Try the map. It hangs behind the Golden Foot.'; return; }
        if (mapOn() && /\d{4}|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2}/.test(q)) { mapFind(q, function () { open(hits[0]); }); return; }
        open(hits[0]);
      });
      inp.addEventListener('input', run);
      A.run = function (q) { if (q != null) inp.value = q; run(); setTimeout(function () { inp.focus(); }, 30); };
    }, 460);
    A.run(q0);
  }

  // Pepe Pictures (the weekly quiz night) has no host yet: its icon plays the "host wanted" ad
  function pepePictures() { for (var k = 0; k < ADS.length; k++) if (ADS[k].file === 'host_wanted.mpg') { adPlayer(k); return; } }
  // a folder window of games: G = [[name, icon (ico name or an emoji), open], ...]
  function gameFolder(id, title, G, tip) {
    openApp(id, title, 'games-folder', function (A) {
      A.body.innerHTML = '<ul class="folder">' + G.map(function (g, i) { var ic = /^[a-z]/.test(g[1]) ? '<img src="' + ico(g[1]) + '" alt="" width="40" height="40">' : '<i class="emo" aria-hidden="true">' + g[1] + '</i>'; return '<li><button type="button" data-i="' + i + '">' + ic + '<span>' + g[0] + '</span></button></li>'; }).join('') + '</ul>' +
        '<p class="bin-tip">' + tip + '</p>';
      A.body.querySelectorAll('.folder button').forEach(function (b) {
        var go = function () { G[+b.getAttribute('data-i')][2](); };
        // Single click opens (desktop used to require double-click, which made FUD/Snake look broken).
        b.addEventListener('click', function () {
          A.body.querySelectorAll('.folder .sel').forEach(function (x) { x.classList.remove('sel'); });
          b.classList.add('sel');
          go();
        });
        b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      });
    }, 520);
  }
  // the ARCADE: games you play alone (the games with frens are on the desktop)
  function gamesFolder() {
    gameFolder('games', 'C:\\Pond\\Arcade', [['🏆 LEADERS', 'leaders', function () { highScores(); }],
      ['FROGAGEDDON', 'pondwars', function () { pondWarsApp(); }], ['YEET THE PEP', 'yeet', function () { yeetApp(); }], ['PEPE SWEEPER', 'pepesweeper', function () { pepeSweeperApp(); }],
      ['FUD Invaders', 'gif-008-still', invaders], ['PEP Snake', 'gif-027-still', snake], ['Pepe Miner', 'pickaxe', minerApp],
      ['Pepe Pictures', 'unclesam', pepePictures]].concat(GOLDHOOK ? [['Pepe Gold Hook', 'goldhook', function () { goldHookApp(); }]] : []),
      'Games you play alone. Click one to open it. 🏆 LEADERS has every top 10. The games with frens sit right on the desktop.');
  }
  // BOARD GAMES: with a fren (a link) or against the bot
  function boardsFolder() {
    gameFolder('boards', 'C:\\Pond\\Board Games', [['Chess', '♟️', function () { boardGame('chess', 'Chess'); }], ['Checkers', '⚫', function () { boardGame('checkers', 'Checkers'); }],
      ['Connect Four', '🔴', function () { boardGame('connect4', 'Connect Four'); }], ['Sea Battle', '🚢', function () { boardGame('battleship', 'Sea Battle'); }]],
      'Play the bot, or get a link for a fren.');
  }

  // ---------- Pond TV: a small video player window (YouTube, no-cookie embed, loads only when opened) ----------
  // Pond TV: a CRT set with channel buttons. CH 1 is the Pepecoin film; the next channels are the latest videos of the
  // official channel youtube.com/@pepecoin (data/youtube.json, refreshed by the hourly build); the last one is PEP-TV Ads.
  var TV_FIRST = { id: 'HnfR7KgQqRA', title: 'Pepecoin' };
  function pondTV() {
    var A = openApp('tv', 'Pond TV', 'pond-tv', function (A) {
      A.body.innerHTML = '<div class="crt"><div class="crt-face"><div class="crt-glass"><div class="crt-pic"></div><div class="crt-snow" hidden></div><div class="crt-osd" aria-hidden="true"></div></div>' +
        '<div class="crt-panel"><div class="crt-led" aria-live="polite">CH 01</div>' +
        '<button type="button" class="crt-btn crt-up" aria-label="Next channel">CH ▲</button><button type="button" class="crt-btn crt-dn" aria-label="Previous channel">CH ▼</button>' +
        '<div class="crt-grill" aria-hidden="true"></div><span class="crt-brand" aria-hidden="true">FROGTRON</span></div></div>' +
        '<div class="crt-feet" aria-hidden="true"><i></i><i></i></div></div>' +
        '<div class="app-row"><span class="grow crt-now">Now playing: Pepecoin</span><a class="app-btn crt-yt" target="_blank" rel="noopener">Open on YouTube</a><a class="app-btn" href="https://www.youtube.com/@pepecoin" target="_blank" rel="noopener">@pepecoin</a></div>';
      var pic = A.body.querySelector('.crt-pic'), snow = A.body.querySelector('.crt-snow'), osd = A.body.querySelector('.crt-osd'), led = A.body.querySelector('.crt-led'),
        now = A.body.querySelector('.crt-now'), yt = A.body.querySelector('.crt-yt'), cur = 0, t = 0;
      var CH = [TV_FIRST], ADS_CH = { ads: true, title: 'PEP-TV Ads' };
      var list = function () { return CH.concat([ADS_CH]); };
      var tune = function (k) {
        var L = list(); cur = (k + L.length) % L.length; var c = L[cur], n = ('0' + (cur + 1)).slice(-2);
        led.textContent = 'CH ' + n; osd.textContent = 'CH ' + n;
        clearTimeout(t); snow.hidden = REDUCE; pic.innerHTML = '';
        t = setTimeout(function () {
          snow.hidden = true;
          if (c.ads) {
            pic.innerHTML = '<div class="crt-card"><b>PEP-TV Ads</b><span>Late-night infomercials, recovered from an old VHS.</span><button type="button" class="app-btn">Open the tape folder</button></div>';
            pic.querySelector('button').addEventListener('click', adsFolder);
            now.textContent = 'CH ' + n + ' · PEP-TV Ads'; yt.hidden = true;
          } else {
            pic.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + c.id + '?rel=0&modestbranding=1" title="' + esc(c.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
            now.textContent = 'CH ' + n + ' · ' + c.title + (c.published ? ' (' + c.published + ')' : '');
            yt.hidden = false; yt.href = 'https://youtu.be/' + c.id;
          }
          osd.classList.remove('show'); void osd.offsetWidth; osd.classList.add('show');
        }, REDUCE ? 0 : 450);
      };
      A.body.querySelector('.crt-up').addEventListener('click', function () { tune(cur + 1); });
      A.body.querySelector('.crt-dn').addEventListener('click', function () { tune(cur - 1); });
      tune(0);
      fetch(DATA + 'youtube.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var v = d && d.videos || [];
        CH = [TV_FIRST].concat(v.filter(function (x) { return x && /^[A-Za-z0-9_-]{11}$/.test(x.id) && x.id !== TV_FIRST.id; }).map(function (x) { return { id: x.id, title: String(x.title || 'Pepecoin'), published: x.published }; }));
      }).catch(function () {});
      A.stop = function () { clearTimeout(t); };
    }, 760);
    return A;
  }

  // ---------- Log On: the PEP Games sign-in (Discord or a guest nickname), shared by chat and high scores ----------
  // Discord does not allow its login page inside a frame, so signing in happens on the PEP Games page,
  // which sends the visitor straight back here afterwards.
  // a lookalike letter the names do not take becomes its plain letter (Ᵽ→P, é→e, ｆｒｅｎ→fren) instead of vanishing
  var NICK_MAP = { 'Ᵽ': 'P', 'ᵽ': 'p', '₱': 'P', 'Ꝑ': 'P', 'ꝑ': 'p', 'Ꝓ': 'P', 'ꝓ': 'p', 'Ƥ': 'P', 'ƥ': 'p', 'Ø': 'O', 'ø': 'o', 'Đ': 'D', 'đ': 'd', 'Ħ': 'H', 'ħ': 'h', 'Ŧ': 'T', 'ŧ': 't', 'Ɨ': 'I', 'ɨ': 'i', 'Ƀ': 'B', 'ƀ': 'b', 'ß': 'ss', 'Æ': 'AE', 'æ': 'ae', 'Œ': 'OE', 'œ': 'oe', 'Þ': 'Th', 'þ': 'th', 'Ð': 'D', 'ð': 'd', 'ı': 'i' };
  function foldNick(v) {
    return Array.from(String(v || '')).map(function (c) {
      if (/[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]/.test(c)) return c;
      if (NICK_MAP[c]) return NICK_MAP[c];
      var d = ''; try { d = c.normalize('NFKD').replace(/[̀-ͯ]/g, ''); } catch (e) {}
      return /^[A-Za-z0-9]+$/.test(d) ? d : c;
    }).join('');
  }
  function whoAmI() {
    var s = anySession(); if (!s || !s.user) return null;
    var d = discordOf(s.user);
    var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
    return { discord: d.linked, name: d.name || nick || 'guest' };
  }
  function signInHref() { return BASE + 'games/?login=1&back=' + encodeURIComponent(location.pathname + location.search.replace(/[?&]signedin=1/, '')); }
  // Fren Passport: all durable player data comes from the server. The catalog
  // contains labels and hints only; it never awards anything.
  // The last snapshot stays in memory for the same Discord user, so the Avatar Maker can show the saved
  // look and refresh the Passport after a save without asking the server again.
  var passportCache = null; // { userId, state, catalog, opts }
  var PP_CATALOG = 'passport-catalog.json?v=20261219wave';
  function passportCss() {
    if (!document.getElementById('fren-passport-css')) {
      document.head.appendChild(el('link', {id:'fren-passport-css',rel:'stylesheet',href:'passport.css?v=20261219wave'}));
    }
  }
  // ?beta=fren test preview: while the passport functions are not on the server yet (or the tester is not
  // signed in with Discord), the Passport and the Avatar Maker run on a local copy kept in this browser only.
  // Nothing is sent to the server and no stamp is real; the Passport says so at the top.
  var FREN_LOCAL = 'pondos-fren-preview';
  var FREN_TEST_LOCAL = 'pondos-fren-owner-sandbox-v1:';
  var frenMissing = function (err) { return /PGRST202|could not find the function|does not exist/i.test((err && err.message) || ''); };
  function frenTestKey() {
    var s = sbSession();
    return FREN_TEST_LOCAL + (s && s.discord && s.userId ? s.userId : 'no-owner');
  }
  // The existing Frog Mail owner RPC checks games.owners on the server.
  // Never infer ownership from a URL, localStorage, or a client-supplied Discord ID.
  function frenTestAuthorize() {
    var s = sbSession();
    if (!s || !s.discord || !s.userId)
      return Promise.reject(new Error('Log on with the owner Discord account to use the test sandbox.'));
    return rpc('gry_letters', { p_limit: 1 }).then(function (j) {
      if (!j || !Array.isArray(j.letters)) throw new Error('Only the verified PondOS owner can use this sandbox.');
      return s;
    }, function () { throw new Error('Owner verification failed. Check your Discord login and try again.'); });
  }
  function frenLocal(v) {
    var key = FREN_TEST ? frenTestKey() : FREN_LOCAL;
    try {
      if (v) localStorage.setItem(key, JSON.stringify(v));
      return JSON.parse(localStorage.getItem(key) || 'null') || {};
    } catch (e) { return v || {}; }
  }
  function frenPreview(name, args) {
    var L = frenLocal(), now = new Date().toISOString();
    if (!L.since) { L.since = now; frenLocal(L); }
    if (name === 'gry_passport_avatar_save') {
      var first = !L.first_avatar;
      L.avatar = { schema_version: 2, bg: args.p_bg, clothing: args.p_clothing, mouth: args.p_mouth, eyes: args.p_eyes, hat: args.p_hat, accessory: args.p_accessory, special: args.p_special };
      if (first) L.first_avatar = now;
      frenLocal(L);
      return { preview: true, avatar: L.avatar, badge: { id: 'first_avatar', earned_at: L.first_avatar, new: first } };
    }
    if (name === 'gry_passport_discover' && FREN_TEST) {
      var id = String(args.p_secret || '');
      var allowed = ['wrong_frog','why_tho','magic_word','bsod_fren','midnight_fren','nerd_alert','bali_dreamer',
        'happy_fren','born_to_fren','find_fren','address_check'];
      if (allowed.indexOf(id) < 0) return {};
      L.secrets = Array.isArray(L.secrets) ? L.secrets : [];
      var old = L.secrets.some(function (x) { return x.id === id; });
      if (!old) L.secrets.push({ id: id, discovered_at: now });
      frenLocal(L);
      return { id: id, new: !old, discovered_at: now };
    }
    if (name === 'gry_passport_state') {
      var me = whoAmI(), badges = FREN_TEST && Array.isArray(L.achievements) ? L.achievements.slice() : [];
      if (L.first_avatar && !badges.some(function (x) { return x.id === 'first_avatar'; }))
        badges.push({ id: 'first_avatar', title: 'Fresh Fren', earned_at: L.first_avatar });
      return { signed_in: true, preview: true, nickname: (me && me.name) || 'Test fren', member_since: L.since, yeet_best: null,
        achievements: badges, secrets: FREN_TEST && Array.isArray(L.secrets) ? L.secrets.slice() : [],
        items: [], progress: {}, avatar: L.avatar || null, test_all_unlocked: FREN_TEST && !!L.all_unlocked };
    }
    return {};
  }
  // In owner test mode passport calls are ALWAYS local: no server award/save/discover RPC is reachable.
  // In ordinary beta mode preserve the existing fallback until migrations launch.
  function frenRpc(name, args) {
    var s = sbSession();
    if (!FREN_BETA) return rpc(name, args);
    if (FREN_TEST) return frenTestAuthorize().then(function () { return frenPreview(name, args || {}); });
    if (!s || !s.discord) return Promise.resolve(frenPreview(name, args));
    return rpc(name, args).catch(function (err) { if (frenMissing(err)) return frenPreview(name, args); throw err; });
  }
  function frenTestChange(action, id) {
    return frenTestAuthorize().then(function () {
      var d = passportMine();
      if (!d || !d.catalog || !d.opts) throw new Error('Open the Passport again to load the test catalog.');
      var L = frenLocal(), now = new Date().toISOString();
      var badges = d.catalog.achievements || [], secrets = d.catalog.secrets || [];
      var badge = badges.find(function (x) { return x.id === id && x.id !== 'bali'; });
      var secret = secrets.find(function (x) { return x.id === id; });
      if (action === 'reset') {
        localStorage.removeItem(frenTestKey());
      } else if (action === 'all') {
        L.all_unlocked = !L.all_unlocked;
        frenLocal(L);
      } else {
        if (action === 'avatar') {
          var av = (d.opts.options.special || []).find(function (x) { return x.id === id && x.unlock; });
          if (!av) throw new Error('Choose a special avatar.');
          id = av.unlock;
          badge = badges.find(function (x) { return x.id === id && x.id !== 'bali'; });
          secret = secrets.find(function (x) { return x.id === id; });
          action = badge ? 'stamp' : 'secret';
        }
        if (action === 'stamp' && badge) {
          L.achievements = Array.isArray(L.achievements) ? L.achievements : [];
          if (!L.achievements.some(function (x) { return x.id === id; }))
            L.achievements.push({ id: id, title: badge.title || id, earned_at: now });
          frenLocal(L);
        } else if (action === 'secret' && secret) {
          L.secrets = Array.isArray(L.secrets) ? L.secrets : [];
          if (!L.secrets.some(function (x) { return x.id === id; }))
            L.secrets.push({ id: id, discovered_at: now });
          frenLocal(L);
        } else throw new Error('Unknown test reward.');
      }
      return passportLoad(sbSession()).then(function () {
        if (apps.passport && apps.passport.render) apps.passport.render();
      });
    });
  }
  // one read: the server snapshot, plus two static files from this site (labels and avatar parts)
  function passportLoad(session) {
    return Promise.all([
      frenRpc('gry_passport_state', {}),
      fetch(PP_CATALOG).then(function (r) { if (!r.ok) throw new Error('catalog'); return r.json(); }).catch(function () { return null; }),
      avatarOptions().catch(function () { return null; }),
      wpStats(null)
    ]).then(function (r) {
      if (r[0] && r[3] && !r[0].preview) r[0].wp_stats = r[3];
      if (r[0] && r[0].signed_in) passportCache = { userId: session ? session.userId : 'preview', preview: !!r[0].preview, state: r[0], catalog: r[1], opts: r[2] };
      return r[0];
    });
  }
  function passportMine() {
    var s = sbSession();
    if (FREN_TEST) return s && s.discord && passportCache && passportCache.preview && passportCache.userId === s.userId ? passportCache : null;
    if (FREN_BETA && passportCache && passportCache.preview) return passportCache;
    return s && s.discord && passportCache && passportCache.userId === s.userId ? passportCache : null;
  }
  // another fren's passport, read only (games/supabase/update_passport_public.sql): the server answers only
  // a fren logged on with Discord, and never sends the owner's progress counters. No local preview here:
  // what you see of somebody else is always what the server has.
  var FREN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function passportOf(id) {
    return Promise.all([
      rpc('gry_passport_public', { p_user: id }),
      fetch(PP_CATALOG).then(function (r) { if (!r.ok) throw new Error('catalog'); return r.json(); }).catch(function () { return null; }),
      avatarOptions().catch(function () { return null; }),
      wpStats(id)
    ]).then(function (r) { var st = r[0] || {}; if (r[3]) st.wp_stats = r[3]; return { userId: id, state: st, catalog: r[1], opts: r[2] }; });
  }
  // Pepe Guesser records for the Passport (games/supabase/update_wheres_pepe_hall_of_fame.sql): Days at #1 and the
  // longest guessing streak, worked out by the server. Discord frens only; null when the migration is not there yet.
  function wpStats(id) {
    var s = sbSession();
    if (FREN_TEST || !s || !s.discord) return Promise.resolve(null);
    return rpc('gry_wp_stats', { p_user: id || null }).then(function (v) { return v && v.found ? v : null; }, function () { return null; });
  }

  // ---------- Fren Passport art (hand-drawn, cut by scripts/build_passport_art.py) ----------
  // passport-assets/stamps.webp is one row of 16 stamp tiles (15 drawn stamps, then the '?' slot);
  // passport-assets/icons.webp is one row of 12 small Win98-style icons. The art is pure decoration:
  // which stamps are earned comes from the server state alone (see A.render).
  var PP_ART = 'passport-assets/', PP_ART_V = '?v=20261106pp1';
  var PP_STAMPS = ['calendar', 'gamepad', 'pickaxe', 'duck', 'magnifier', 'folders', 'computer', 'people',
    'sprout', 'handshake', 'rocket', 'binoculars', 'deerstalker', 'moon', 'joystick', 'locked'];
  var PP_ICONS = ['plane', 'calendar', 'trophy', 'box', 'gamepad', 'star', 'gift', 'tab_home', 'tab_trophy', 'tab_stamp', 'tab_box', 'tab_stats'];
  // The legacy atlas is used only for the uniform locked stamp icon.
  // All earned stamp art must come from the approved V3 atlas or the neutral placeholder.
  function ppSprite(cls, names, name, label) {
    var i = Math.max(0, names.indexOf(name));
    var n = el('span', label ? { class: cls, role: 'img', 'aria-label': label } : { class: cls, 'aria-hidden': 'true' });
    n.style.backgroundPositionX = (i * 100 / (names.length - 1)) + '%';
    return n;
  }
  // Pond Pioneer is its own exclusive v3 asset; no fallback to the former Lily sprite.
  // Keep the former Share Fren tile in this sprite index to preserve every later tile position;
  // Share Fren is now a secret rather than a stamp.
  // the owner-approved v3 stamps (passport-assets/stamps-v3.webp, scripts/build_v3_stamps.py): same order as the script
  var PP_V3 = ['frog_of_the_week', 'moonwalker', 'vox_populi', 'certified_fren', 'old_frog', 'good_parent', 'first_avatar',
    'detective_fren', 'good_game', 'yeet_adept', 'fud_buster', 'long_snake', 'arcade_hopper', 'secret_starter',
    'i_voted', 'checkmate', 'picasso_fren',
    'first_fren', 'sharp_eye', 'community_fren', 'like_it_here', 'nasa_is_hiring', 'rookie_miner',
    'season_champion', 'bug_hunter', 'podium', 'game_night', 'quiz_master', 'frogmas',
    'treasure_hunter', 'interior_designer', 'pep_birthday', 'thanksgiving_fren',
    'welcome_back', 'first_words', 'hey_fren', 'dear_editor', 'junior_editor', 'senior_editor', 'streak_14', 'pepe_guesser', 'week_scout',
    'scout_fren', 'first_hatch', 'little_fren', 'grown_fren', 'share_fren', 'valentine_fren',
    'quiz_first', 'quiz_10', 'quiz_25', 'quiz_50', 'quiz_99',
    'long_live_the_king', 'frogageddon_beta',
    'lord_of_the_lilies', 'master_tactician', 'gold_digger', 'gold_rush', 'pond_sweeper', 'general_fren', 'super_parent',
    'tourist', 'globetrotter', 'moon_frog', 'golden_harvest', 'dear_diary', 'snoop', 'haze_linked', 'haze_first_tip',
    'curling_first_stone', 'curling_skip', 'golf_fore', 'golf_under_par', 'golf_hole_in_one', 'golf_regular', 'pepmas_regular', 'pepmas_marathon', 'raid_leader', 'scrypt_family', 'quiz_streak', 'quiz_professor', 'souvenir_collector', 'souvenir_full_shelf'];
  // the 20 places on the Passport's front page, in order: gold row, silver row, then the first steps
  // owner, 2026-11-12: Pond Pioneer opens the gold row; the rest moved one place on (Secret Starter is in the Stamps tab)
  var PP_FRONT = ['pond_pioneer', 'moonwalker', 'season_champion', 'frog_of_the_week', 'certified_fren',
    'treasure_hunter', 'old_frog', 'vox_populi', 'checkmate', 'detective_fren',
    'like_it_here', 'first_fren', 'first_avatar', 'welcome_back', 'pepe_guesser',
    'sharp_eye', 'good_game', 'rookie_miner', 'dear_editor', 'i_voted'];
  // Only owner-approved art (#257): missing art gets a neutral placeholder, never Lily or another stamp's drawing.
  function ppStamp(x, earned) {
    if (earned && x.id === 'pond_pioneer') return el('span', {class:'pp-art pp-art-stamp is-pioneer',role:'img','aria-label':'Pond Pioneer'});
    if (earned && x.id === 'pond_dominator') return el('span', { class: 'pp-art pp-art-stamp is-dominator', 'aria-hidden': 'true' });
    if (earned && x.id === 'crown_breaker') return el('span', { class: 'pp-art pp-art-stamp is-crown-breaker', 'aria-hidden': 'true' });
    if (earned && PP_V3.indexOf(x.id) >= 0) return ppSprite('pp-art pp-art-stamp is-v3', PP_V3, x.id);
    if (!earned) return ppSprite('pp-art pp-art-stamp', PP_STAMPS, 'locked');
    var pending = el('span', { class: 'pp-art pp-art-stamp is-pending', 'aria-hidden': 'true' });
    pending.textContent = '?';
    return pending;
  }
  function ppIcon(name) { return ppSprite('pp-art pp-art-icon', PP_ICONS, name); }

  // other: { id, nick } opens another fren's passport, read only (one window per fren); without it, your own
  function frenPassport(fromCache, other) {
    var mine = sbSession();
    if (other && (!FREN_ID.test(other.id || '') || (mine && mine.userId === other.id))) other = null;   // your own name opens your own
    var who = other ? other.nick || 'this fren' : '';
    var A = openApp(other ? 'passport:' + other.id.toLowerCase() : 'passport', other ? (other.nick ? 'Fren Passport - ' + other.nick : 'Fren Passport') : 'Fren Passport - Properties', 'pep-logo', function (A) {
      passportCss();
      A.host.classList.add('fren-win');
      A.body.innerHTML = '<div class="passport"><p class="passport-muted" role="status">' + (other ? 'Loading the Fren Passport of ' + esc(who) + '…' : 'Loading your Fren Passport…') + '</p></div>';
      function notice(message, needsLogin) {
        var box = A.body.querySelector('.passport');
        if (!box) return;
        box.replaceChildren();
        var p = el('p', {class:'passport-note',role:'status'}); p.textContent = message; box.appendChild(p);
        if (needsLogin) {
          var row = el('div', {class:'app-row'});
          var b = el('button', {type:'button',class:'app-btn'}); b.textContent = 'Log on with Discord';
          b.addEventListener('click', logOn); row.appendChild(b);
          var t = el('button', {type:'button',class:'app-btn'}); t.textContent = 'Try the Avatar Maker';
          t.addEventListener('click', function () { avatarMaker(); }); row.appendChild(t);
          box.appendChild(row);
        }
      }
      // The Passport is the hand-drawn open booklet inside the PondOS window chrome. The page art has
      // every sample value erased; the live layer on top fills in only real server data:
      //  - left page: the saved avatar shows through the photo window; Fren ID / nickname / member since / status
      //  - right page: the earned stamps (server earned_at only), then '?' slots; the BALI stamp is printed
      //    on the page and stays locked (future server-verified $0.01 condition, never awarded or priced here)
      //  - My Fren Journey and Next Milestone: factual counters only; no XP, levels or invented ranks
      // Tabs (Overview, Stamps, Collection, Stats) show the same data in list form.
      var tab = 0;
      A.render = function () {
        var d = other ? A.view : passportMine(), box = A.body.querySelector('.passport');
        if (!d || !box) return;
        var state=d.state, catalog=d.catalog;
        var earnedBadges = Array.isArray(state.achievements) ? state.achievements : [];
        var discovered = Array.isArray(state.secrets) ? state.secrets : [];
        var owned = Array.isArray(state.items) ? state.items : [];
        var find = function(list,id) { return list.find(function(x){return x.id===id;}); };
        var badges = catalog && Array.isArray(catalog.achievements) ? catalog.achievements : earnedBadges;
        var secrets = catalog && Array.isArray(catalog.secrets) ? catalog.secrets : discovered;
        var items = catalog && Array.isArray(catalog.items) ? catalog.items : owned;
        // honest earned test: present in server state with a real earned_at timestamp
        var earnedOf = function(id){ var e=find(earnedBadges,id); return e && e.earned_at ? e : null; };
        var MYTHIC_ID = 'bali';
        // Only what can be earned today is listed, plus the few catalog 'teaser' entries shown as '???' so
        // players know more is coming. Everything else that is planned stays out of sight until it goes live.
        var listed = function(x, got){ return x.status==='live' || x.teaser || !!got; };
        var regular = badges.filter(function(x){ return x.id!==MYTHIC_ID && (x.tier!=='mythic') && listed(x, earnedOf(x.id)); });
        var goal = regular.filter(function(x){ return x.status==='live' || !!earnedOf(x.id); }).length;
        secrets = secrets.filter(function(x){ var s = find(discovered, x.id); return listed(x, s && s.discovered_at); });
        items = items.filter(function(x){ return listed(x, find(owned, x.id)); });
        var secretsGoal = secrets.filter(function(x){ return x.status==='live'; }).length;
        var itemsGoal = items.filter(function(x){ return x.status==='live'; }).length;
        var earnedList = regular.filter(function(x){ return !!earnedOf(x.id); })
          .sort(function(a,b){ return String(earnedOf(b.id).earned_at).localeCompare(String(earnedOf(a.id).earned_at)); });
        var earnedCount = earnedList.length;
        var secretsCount = discovered.filter(function(s){ return !!s.discovered_at; }).length;
        var itemsCount = owned.length;
        // account age in whole days. This is NOT an activity counter (see the badge decisions doc).
        var days = state.member_since ? Math.max(0, Math.floor((Date.now() - new Date(state.member_since).getTime()) / 86400000)) : null;
        // games.yeet_records.best is stored in tenths of a metre (0..60000 = 0..6000 m), like the YEET high scores
        var yeetBest = typeof state.yeet_best === 'number' && isFinite(state.yeet_best) && state.yeet_best > 0 ? state.yeet_best / 10 : null;
        var metres = function(v){ return fmt.dec(v, 1) + ' m'; };
        function piece(tag,cls,value) { var n=el(tag,{class:cls}); n.textContent=value; return n; }
        function stampTitle(x, e) { return (x.title||x.id) + (e ? ' - earned ' + fmt.date(e.earned_at) : ' - locked'); }
        // stamps that cannot be earned yet keep their name to themselves: '???' and "Coming soon"
        function shown(x, e) { return e || x.status==='live' || x.id===MYTHIC_ID; }
        function nameOf(x, e) { return shown(x, e) ? (x.title||x.id) : '???'; }
        function stateOf(x) { return x.status!=='live' ? 'Coming soon' : x.limited ? 'Closed' : 'Locked'; }
        // the server's own counters (gry_passport_state.progress) for the stamps that have a count:
        // [now, goal, what is still missing]. Letters and chat have no counter on purpose, so nobody is
        // nudged to spam the editor or the lobby; those stamps can still be earned.
        var P = state.progress || {};
        var WPS = state.wp_stats || null;   // Pepe Guesser records (gry_wp_stats), when the server has them
        var wpDays = function(v){ var n = typeof v === 'number' && isFinite(v) ? v : 0; return fmt.int(n) + (n === 1 ? ' day' : ' days'); };
        var num = function(v){ return typeof v === 'number' && isFinite(v) ? v : 0; };
        var more = function(n, one, many){ return fmt.int(n) + ' more ' + (n === 1 ? one : many); };
        var PROG = {
          moonwalker: [yeetBest || 0, 6000, function(n){ return fmt.int(Math.ceil(n)) + ' m to go'; }],
          nasa_is_hiring: [num(P.yeet_5k_flights), 3, function(n){ return more(n, 'flight over 5000 m', 'flights over 5000 m'); }],
          detective_fren: [num(P.wp_perfect_days), 5, function(n){ return more(n, 'perfect 5000', 'perfect 5000s'); }],
          week_scout: [num(P.wp_streak), 7, function(n){ return more(n, 'day in a row', 'days in a row'); }],
          scout_fren: [num(P.wp_streak), 14, function(n){ return more(n, 'day in a row', 'days in a row'); }],
          streak_14: [num(P.login_streak), 14, function(n){ return more(n, 'day in a row', 'days in a row'); }],
          like_it_here: [num(P.login_streak), 30, function(n){ return more(n, 'day in a row', 'days in a row'); }]
        };
        // never suggested as the next goal: closed stamps, one-day chances, and anything that could invite spam
        var NOT_NEXT = { pond_pioneer: 1, welcome_back: 1, first_words: 1, hey_fren: 1, community_fren: 1, dear_editor: 1, junior_editor: 1, senior_editor: 1 };
        function openMaker() { avatarMaker(); }
        box.replaceChildren();

        // ---------- the booklet ----------
        var book = el('div', {class:'pp-book'});
        var left = el('section', {class:'pp-page pp-left','aria-label':'Fren identity'});
        var look = d.opts && avatarLook(d.opts, state.avatar);
        var photo = el('button', {type:'button',class:'pp-photo',title: other ? 'The Fren of ' + who : d.opts ? (look ? 'Edit your Fren' : 'Create your Fren') : 'Your Fren'});
        if (look) photo.appendChild(avatarStack(d.opts, look, (other ? 'The Fren of ' + who + ': ' : 'Your Fren: ') + avatarSay(d.opts, look)));
        else photo.appendChild(el('img',{src:'img/pep-logo.webp',alt:'PepecoinHub frog emblem',width:'64',height:'64'}));
        if (d.opts && !other) photo.addEventListener('click', openMaker); else photo.disabled = true;
        left.appendChild(photo);
        left.appendChild(el('img', {class:'pp-page-art',src:PP_ART+'page-left.webp'+PP_ART_V,alt:'',width:'360',height:'528',draggable:'false'}));
        var idcard = el('dl', {class:'pp-idcard'});
        function idrow(k,v,cls){ var r=el('div',{class:'pp-idrow'+(cls?' '+cls:'')}); r.appendChild(piece('dt','',k)); r.appendChild(piece('dd','',v)); idcard.appendChild(r); }
        idrow('Fren ID:', d.userId ? ('#'+String(d.userId).replace(/-/g,'').slice(0,8).toUpperCase()) : '—', 'is-id');
        idrow('Nickname:', state.nickname || 'Discord fren', 'is-nick');
        idrow('Member since:', state.member_since ? fmt.date(state.member_since) : 'unknown');
        idrow('Status:', state.preview ? 'Test preview' : 'Discord verified', 'is-status');
        left.appendChild(idcard);
        book.appendChild(left);

        var right = el('section', {class:'pp-page pp-right','aria-label':'Achievement stamps'});
        right.appendChild(el('img', {class:'pp-page-art',src:PP_ART+'page-right.webp'+PP_ART_V,alt:'',width:'360',height:'528',draggable:'false'}));
        right.appendChild(piece('p','sr','Achievement stamps: ' + earnedCount + ' of ' + goal + ' collected.'));
        // the front page is a showcase with a fixed place for each of the 20 key stamps (owner, 2026-11-09):
        // row 1 gold, row 2 silver, rows 3-4 first steps. Every other stamp lives in the Stamps tab.
        var grid = el('div', {class:'pp-grid'});
        PP_FRONT.forEach(function (fid, gi) {
          var gx = find(badges, fid) || { id: fid, title: fid };
          var ge = earnedOf(fid), tier = gi < 5 ? 'gold' : gi < 10 ? 'silver' : 'plain';
          var tip = ge ? stampTitle(gx, ge) : gx.title + ' (' + (tier === 'plain' ? '' : tier + ', ') + 'not yet): ' + (gx.description || '');
          var gc = el('div', {class:'pp-slot is-' + tier + (ge ? ' is-earned' : ' is-locked'), title: tip});
          gc.appendChild(ppStamp(gx, !!ge));
          gc.appendChild(piece('span','sr', tip));
          grid.appendChild(gc);
        });
        right.appendChild(grid);
        var baliE = earnedOf(MYTHIC_ID);
        var baliBtn = baliE
          ? el('button', {type:'button',class:'pp-bali is-earned','aria-label':'BALI: $0.01 - BALI. Mythic stamp, earned ' + fmt.date(baliE.earned_at) + '.',
              title:'BALI - earned ' + fmt.date(baliE.earned_at)})
          : el('button', {type:'button',class:'pp-bali','aria-label':'BALI: $0.01 - BALI. Reserved mythic stamp for every fren when Pepecoin reaches $0.01 USD. Locked.',
              title:'Reserved mythic stamp - every fren gets it when Pepecoin reaches $0.01 USD'});
        if (baliE) baliBtn.appendChild(baliMark(baliE));
        baliBtn.addEventListener('click', function(){ baliTouch(!!baliE, other); });
        right.appendChild(baliBtn);
        book.appendChild(right);

        // ---------- side panels: My Fren Journey + Next Milestone ----------
        var side = el('aside', {class:'pp-side'});
        var journey = el('section', {class:'pp-panel'});
        var jh = el('h3', {class:'pp-panel-h'}); jh.appendChild(ppIcon('plane')); jh.appendChild(document.createTextNode(other ? 'Fren Journey' : 'My Fren Journey')); journey.appendChild(jh);
        var jl = el('dl', {class:'pp-jlist'});
        [
          ['calendar', 'Days registered:', days==null?'—':fmt.int(days)],
          ['trophy', 'Stamps:', earnedCount+' / '+goal],
          ['box', 'Items collected:', itemsGoal ? itemsCount+' / '+itemsGoal : fmt.int(itemsCount)],
          ['star', 'Secrets found:', secretsCount+' / '+secretsGoal],
          ['gamepad', 'YEET best:', yeetBest==null?'—':metres(yeetBest)]
        ].concat(WPS ? [
          ['trophy', 'Days at #1:', fmt.int(num(WPS.days_at_1))],
          ['calendar', 'Longest Guessing Streak:', wpDays(WPS.longest_streak)]
        ] : []).forEach(function(v){
          var r = el('div', {class:'pp-jrow'}); r.appendChild(ppIcon(v[0])); r.appendChild(piece('dt','',v[1])); r.appendChild(piece('dd','',v[2])); jl.appendChild(r);
        });
        journey.appendChild(jl);
        side.appendChild(journey);

        // Next Milestone: the unearned LIVE stamp the player is closest to (catalog order breaks ties);
        // a progress bar only where the server state gives a true measure (PROG above).
        var near = function(x){ var p = PROG[x.id]; return p ? Math.min(p[0] / p[1], 0.999) : 0; };
        var next = regular.filter(function(x){ return x.status==='live' && !x.limited && !NOT_NEXT[x.id] && !earnedOf(x.id); })
          .reduce(function(best, x){ return !best || near(x) > near(best) ? x : best; }, null);
        var soon = !next;
        var mile = el('section', {class:'pp-panel pp-mile'});
        mile.appendChild(piece('h3','pp-panel-h is-blue','Next Milestone'));
        var mb = el('div', {class:'pp-mile-body'});
        if (next) {
          mb.appendChild(ppIcon('gift'));
          var mt = el('div', {class:'pp-mile-text'});
          var head = el('p', {class:'pp-mile-title'}); head.appendChild(piece('strong','',next.title||next.id));
          var pg = PROG[next.id], prog = pg && pg[1] > 1 ? [Math.min(pg[0], pg[1]), pg[1], pg[2]] : null;
          if (prog) head.appendChild(piece('span','pp-mile-n', prog[2](prog[1] - prog[0])));
          mt.appendChild(head);
          mt.appendChild(piece('p','pp-mile-desc', next.description || 'A server-verified stamp.'));
          mb.appendChild(mt);
          mile.appendChild(mb);
          if (prog) {
            var bar = el('div', {class:'pp-bar',role:'progressbar','aria-valuemin':'0','aria-valuemax':String(prog[1]),'aria-valuenow':String(prog[0]),'aria-label':(next.title||next.id)+' progress'});
            var fill = el('span'); fill.style.width = (prog[0] / prog[1] * 100).toFixed(1) + '%'; bar.appendChild(fill); mile.appendChild(bar);
          }
        } else {
          mb.appendChild(piece('p','pp-mile-desc', soon && regular.some(function(x){ return x.status!=='live'; })
            ? 'Every stamp you can earn today is yours. More are coming soon.' : 'Every stamp collected. Legend.'));
          mile.appendChild(mb);
        }
        // another fren's passport: no Next Milestone (the server does not send their counters) and no editing
        if (!other) side.appendChild(mile);
        if (other && GOCHI && FREN_ID.test(d.userId || other.id || '')) {
          // Frog Post (owner, 13 Dec 2026): a small passport page that says plainly it is a tip, not a big grey button
          var tipName = state.nickname || who;
          var postBox = el('section', {class:'pp-panel pp-postbox'});
          postBox.appendChild(piece('h3','pp-panel-h is-blue','💚 Tip this fren'));
          postBox.appendChild(piece('p','pp-postbox-t','Send ' + tipName + ' a little PEP from your Haze wallet. Your PepeGochi delivers it as a parcel.'));
          var post = el('button', {type:'button',class:'app-btn pp-post',title:'Your PepeGochi carries native PEP to ' + tipName + ' (Haze)'});
          post.textContent = '🐸 Send PEP';
          post.addEventListener('click', function () { frogPost(d.userId || other.id, tipName); });
          postBox.appendChild(post);
          side.appendChild(postBox);
        }
        if (d.opts && !other) {
          var make = el('button', {type:'button',class:'app-btn pp-make'});
          make.textContent = look ? 'Edit your Fren' : 'Create your Fren';
          make.addEventListener('click', openMaker);
          side.appendChild(make);
        }

        // ---------- tabs ----------
        var TABS = [['Overview','tab_home'],['Stamps','tab_stamp'],['Avatars','tab_trophy'],['Collection','tab_box'],['Stats','tab_stats']];
        var bar98 = el('div', {class:'tabs98 pp-tabs',role:'tablist','aria-label':'Passport sections'});
        var panes = [];
        TABS.forEach(function(t, i){
          var b = el('button', {type:'button',role:'tab',id:'pp-tab-'+i,'aria-controls':'pp-pane-'+i,'aria-selected':String(i===tab),tabindex:i===tab?'0':'-1'});
          b.appendChild(ppIcon(t[1])); b.appendChild(piece('span','',t[0]));
          b.addEventListener('click', function(){ pick(i); });
          b.addEventListener('keydown', function(ev){
            var k = ev.key==='ArrowRight' ? 1 : ev.key==='ArrowLeft' ? -1 : 0; if (!k) return;
            ev.preventDefault(); var j = (i + k + TABS.length) % TABS.length; pick(j); bar98.children[j].focus();
          });
          bar98.appendChild(b);
          panes.push(el('div', {class:'tabpane pp-pane',role:'tabpanel',id:'pp-pane-'+i,'aria-labelledby':'pp-tab-'+i}));
        });
        function pick(i) {
          tab = i;
          [].forEach.call(bar98.children, function(b, j){ b.setAttribute('aria-selected', String(j===i)); b.tabIndex = j===i ? 0 : -1; });
          panes.forEach(function(p, j){ p.hidden = j!==i; });
        }

        // Overview: the booklet, the side panels, and the most recent real stamps
        var over = el('div', {class:'pp-over'}); over.appendChild(book); over.appendChild(side);
        panes[0].appendChild(over);
        var recent = el('section', {class:'pp-panel pp-recent'});
        recent.appendChild(piece('h3','pp-panel-h','Recent Stamps'));
        var rl = el('ul', {class:'pp-recent-list'});
        for (var ri = 0; ri < 4; ri++) {   // the last 4, big enough to see (owner, 2026-11-12)
          var rx = earnedList[ri], li = el('li', {class: rx ? 'is-earned' : 'is-locked'});
          li.appendChild(ppStamp(rx || {}, !!rx));
          li.appendChild(piece('b','', rx ? (rx.title||rx.id) : '???'));
          if (rx) li.appendChild(piece('small','', fmt.date(earnedOf(rx.id).earned_at)));
          rl.appendChild(li);
        }
        recent.appendChild(rl);
        panes[0].appendChild(recent);

        // PepeGochi: the frog's card (read-only gry_pepegochi_state, once per Passport window). Only on your OWN
        // Passport: the state RPC answers for the viewer, so on a fren's Passport it showed the viewer's frog.
        if (other) {
          // another fren's Passport: no PepeGochi panel at all until the game is public
        } else if (GOCHI) {
          var gc = el('section', {class:'pp-panel pp-gochi'});
          gc.appendChild(piece('h3','pp-panel-h','PepeGochi'));
          var gs = A.gochi;
          if (gs === undefined) {
            A.gochi = null;
            rpc('gry_pepegochi_state', {}).then(function (r) { A.gochi = r || false; if (A.render) A.render(); },
              function () { A.gochi = false; if (A.render) A.render(); });
            gc.appendChild(piece('p','pp-muted','Looking for your frog…'));
          } else if (!gs) {
            gc.appendChild(piece('p','pp-muted','Your frog could not be loaded right now.'));
          } else {
            var gp = gs.pet, gsum = gs.summary || {};
            if (!gp) gc.appendChild(piece('p','', 'No frog yet. Adopt an egg in PEPEGOCHI.EXE: its first care hatches it (First Hatch).'));
            else if (gp.status === 'departed') gc.appendChild(piece('p','', gp.name + ' moved out. GOODBYE.TXT is waiting for you in PEPEGOCHI.EXE.'));
            else {
              gc.appendChild(piece('p','pp-gochi-name', gp.name + ' · ' + gp.stage + ' · day ' + gp.life_day + (gp.generation > 1 ? ' · fren #' + gp.generation : '')));
              var gmood = { healthy:'Doing fine.', neglected:'Misses you: something is overdue.', packing:'Packing a tiny suitcase. Go now!', recovering:'Still upset. Come back on another day.' };
              gc.appendChild(piece('p', gp.status === 'packing' ? 'pp-gochi-warn' : '', gmood[gp.status] || gp.status));
              gc.appendChild(piece('p','pp-muted','Care days: ' + gp.care_days + ' · Good care days: ' + gp.good_days + ' / ' + (gp.good_days_goal || 30) + ' for Good Parent'));
            }
            if (gsum.former_frens) gc.appendChild(piece('p','pp-muted','Former frens: ' + gsum.former_frens + ' · Longest friendship: ' + gsum.longest_friendship_days + ' days'));
          }
          var go = el('button', {type:'button',class:'app-btn'}); go.textContent = 'Open PEPEGOCHI.EXE';
          go.addEventListener('click', function () { pepegochiApp(); });
          gc.appendChild(go);
          panes[0].appendChild(gc);
        } else {
          // PepeGochi comes after the Passport (owner, 2026-11-09): its place in the Passport is kept
          var gw = el('section', {class:'pp-panel pp-gochi is-soon'});
          gw.appendChild(piece('h3','pp-panel-h','PepeGochi'));
          var gr = el('div', {class:'pp-gochi-soon'});
          gr.appendChild(el('img', {src: BASE + 'games/img/pepegochi/pepegochi_egg_idle.png', alt: '', width: '48', height: '48'}));
          gr.appendChild(piece('p','', 'Coming soon: your own frog to hatch and look after. Its stamps will be in this Passport.'));
          gw.appendChild(gr);
          panes[0].appendChild(gw);
        }

        // Stamps: the album on passport paper. Tap a stamp to read how it is earned (no hover on phones).
        var sheet = el('div', {class:'pp-sheet'});
        sheet.appendChild(piece('h3','pp-sheet-h','Achievement Stamps'));
        sheet.appendChild(piece('p','pp-sheet-count', earnedCount+' of '+goal+' stamps earned'));
        var album = el('div', {class:'pp-album'});
        var info = el('p', {class:'pp-sheet-info','aria-live':'polite'});
        info.textContent = 'Tap a stamp to see how to earn it.';
        regular.forEach(function(x){
          var e = earnedOf(x.id);
          var c = el('button', {type:'button',class:'pp-stamp'+(e?' is-earned':' is-locked'), title: shown(x, e) ? x.description || '' : 'Coming soon'});
          c.appendChild(ppStamp(x, !!e));
          c.appendChild(piece('b','pp-stamp-name', nameOf(x, e)));
          // Frog of the Week can be won again: the server counts the wins (times)
          c.appendChild(piece('small','pp-stamp-sub', e ? (e.times > 1 ? '×' + e.times + ' · ' : '') + fmt.date(e.earned_at) : stateOf(x)));
          c.addEventListener('click', function(){
            [].forEach.call(album.children, function(n){ n.classList.toggle('is-picked', n===c); });
            info.textContent = nameOf(x, e) + ': ' + (shown(x, e) ? x.description || '' : 'A new stamp is on its way.');
          });
          album.appendChild(c);
        });
        sheet.appendChild(album);
        sheet.appendChild(info);
        var mythic = el('div', {class:'pp-mythic ' + (baliE ? 'is-earned' : 'is-locked'), role:'button', tabindex:'0',
          title: baliE ? 'BALI - earned ' + fmt.date(baliE.earned_at) : 'Reserved mythic stamp - every fren gets it when Pepecoin reaches $0.01 USD'});
        mythic.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); baliTouch(!!baliE); } });
        var ticket = el('div', {class:'pp-mythic-ticket'});
        ticket.appendChild(el('img', {src:PP_ART+'bali-ticket.webp'+PP_ART_V, alt: baliE ? 'BALI, $0.01 - BALI. Earned.' : 'BALI, $0.01 - BALI. Locked.', width:'310', height:'114', draggable:'false'}));
        if (baliE) ticket.appendChild(baliMark(baliE));
        mythic.appendChild(ticket);
        mythic.appendChild(piece('small','', baliE ? 'Pepecoin reached $0.01. Welcome to Bali, fren. Stamped ' + fmt.date(baliE.earned_at) + '.'
          : 'Reserved for every fren when Pepecoin reaches $0.01 USD. Locked until then.'));
        mythic.addEventListener('click', function(){ baliTouch(!!baliE); });
        sheet.appendChild(mythic);
        panes[1].appendChild(sheet);

        // Avatars: the special avatars of Create Your Fren, and what opens each one
        if (d.opts) {
          var ownsAv = function (u) { return !!(FREN_TEST && state.test_all_unlocked) || !!earnedOf(u) || discovered.some(function (x) { return x.id === u && x.discovered_at; }); };
          var avs = (d.opts.options.special || []).filter(function (p) { return p.id !== AV_PLAIN; });
          var avOpen = avs.filter(function (p) { return !p.unlock || ownsAv(p.unlock); }).length;
          var avSec = el('section', {class:'pp-panel pp-avatars'});
          avSec.appendChild(piece('h3','pp-panel-h','Special Avatars  ' + avOpen + ' / ' + avs.length));
          var avGrid = el('ul', {class:'pp-av-grid'});
          avs.forEach(function (p) {
            var open = !p.unlock || ownsAv(p.unlock), worn = look && look.special === p.id;
            var li = el('li', {class:'pp-av' + (open ? ' is-open' : ' is-locked') + (worn ? ' is-worn' : '')});
            var pic = el('span', {class:'pp-av-pic'});
            pic.appendChild(el('img', {src: d.opts.paths.layer_template.replace('{id}', p.id), alt:'', loading:'lazy', width:'96', height:'96', draggable:'false'}));
            if (!open) pic.appendChild(piece('i','pp-av-lock','🔒'));
            li.appendChild(pic);
            li.appendChild(piece('b','', avName(p)));
            li.appendChild(piece('small','', open ? (worn ? 'Wearing it now' : 'Unlocked') : avHow(p.unlock)));
            if (open && !other) {   // another fren's passport: look only, the buttons would open your own maker
              var wear = el('button', {type:'button',class:'app-btn pp-av-btn'});
              wear.textContent = worn ? 'Edit your Fren' : 'Wear it';
              wear.addEventListener('click', function () { avatarMaker(); });
              li.appendChild(wear);
            }
            avGrid.appendChild(li);
          });
          avSec.appendChild(avGrid);
          avSec.appendChild(piece('p','pp-muted', other ? 'The special avatars ' + who + ' has opened. Each fren picks theirs in Create Your Fren.'
            : 'A special avatar covers your Fren\'s parts (not the background). Pick one in Create Your Fren, under Special.'));
          panes[2].appendChild(avSec);
        } else {
          panes[2].appendChild(piece('p','pp-muted','The avatar list did not load. Close the Passport and open it again.'));
        }

        // Collection: items and secrets, as the server lists them
        function collect(title, list, has, sub) {
          var sec = el('section', {class:'pp-panel'});
          sec.appendChild(piece('h3','pp-panel-h', title));
          var ul = el('ul', {class:'pp-list'});
          list.forEach(function(x){
            var got = has(x), li = el('li', {class:'pp-row'+(got?' is-earned':'')});
            li.appendChild(got && x.id === 'pond_archivist' ? el('img', { class: 'pp-secret-art', src: 'passport-assets/pond-archivist.webp', alt: '', width: '46', height: '50' }) : ppIcon(got ? 'box' : 'gift'));
            var tx = el('div'); tx.appendChild(piece('b','', got || x.status==='live' && x.hint ? (x.title||x.id) : '???'));
            tx.appendChild(piece('small','', got ? (x.description||'') : (x.hint || x.description || '')));
            li.appendChild(tx);
            li.appendChild(piece('span','pp-tag'+(got?' is-on':''), got ? sub(got) : (x.status==='live' ? 'Not found yet' : 'Coming soon')));
            ul.appendChild(li);
          });
          sec.appendChild(ul);
          return sec;
        }
        var cgrid = el('div', {class:'pp-cols'});
        cgrid.appendChild(collect('Items  ' + (itemsGoal ? itemsCount + ' / ' + itemsGoal : itemsCount), items, function(x){ return find(owned, x.id); }, function(){ return 'Owned'; }));
        cgrid.appendChild(collect('Secrets  ' + secretsCount + ' / ' + secretsGoal, secrets,
          function(x){ var s = find(discovered, x.id); return s && s.discovered_at ? s : null; }, function(s){ return 'Found ' + fmt.date(s.discovered_at); }));
        panes[3].appendChild(cgrid);

        // Stats: factual numbers from the server snapshot
        var stSec = el('section', {class:'pp-panel pp-statsheet'});
        stSec.appendChild(piece('h3','pp-panel-h','Fren Stats'));
        var st = el('dl', {class:'pp-stats'});
        [
          ['Member since', state.member_since ? fmt.date(state.member_since) : 'unknown'],
          ['Days registered (account age)', days==null?'—':fmt.int(days)],
          ['Stamps earned', earnedCount+' / '+goal],
          ['Secrets found', secretsCount+' / '+secretsGoal],
          ['Items collected', itemsGoal ? itemsCount+' / '+itemsGoal : fmt.int(itemsCount)],
          ['Best YEET flight', yeetBest==null?'—':metres(yeetBest)],
          ['Avatar saved', look ? 'Yes' : 'Not yet']
        ].concat(WPS ? [
          ['Days at #1 (Pepe Guesser)', fmt.int(num(WPS.days_at_1))],
          ['Longest Guessing Streak', wpDays(WPS.longest_streak)]
        ] : []).forEach(function(v){ var r=el('div'); r.appendChild(piece('dt','',v[0])); r.appendChild(piece('dd','',v[1])); st.appendChild(r); });
        stSec.appendChild(st);
        stSec.appendChild(piece('p','pp-muted','Days registered counts calendar days since ' + (other ? 'this fren' : 'you') + ' joined; it is not an activity counter.'));
        panes[4].appendChild(stSec);

        box.appendChild(bar98);
        panes.forEach(function(p){ box.appendChild(p); });
        pick(tab);
        if (state.preview) {
          var pv = el('p', { class: 'passport-note fren-preview', role: 'note' });
          pv.textContent = FREN_TEST
            ? 'OWNER SANDBOX (?beta=fren-test): simulated stamps, secrets and avatar looks exist only in this browser. No real rewards are awarded.'
            : 'TEST PREVIEW (?beta=fren): kept in this browser only. Nothing is saved on the server and no stamp here is real.';
          box.insertBefore(pv, box.firstChild);
        }
        if (FREN_TEST && !other && state.preview && d.opts && catalog) {
          var sandbox = el('section', { class: 'pp-test-tools', 'aria-label': 'Owner test sandbox' });
          sandbox.appendChild(piece('h3', 'pp-test-heading', 'Owner test sandbox'));
          sandbox.appendChild(piece('p', 'pp-test-info', 'Simulate unlocks to inspect every avatar and stamp. Stored in this browser only; no Supabase writes.'));
          var status = piece('p', 'pp-test-status', '');
          function runTest(action, id, button) {
            button.disabled = true;
            frenTestChange(action, id).catch(function (err) {
              if (status.isConnected) status.textContent = (err && err.message) || 'Could not update the local test sandbox.';
            }).then(function () { button.disabled = false; });
          }
          function testRow(title, values, buttonText, action) {
            var row = el('div', { class: 'pp-test-row' });
            var sel = el('select', { class: 'pp-test-select', 'aria-label': title });
            values.forEach(function (v) {
              var option = el('option', { value: v.id });
              option.textContent = v.label || v.title || v.id;
              sel.appendChild(option);
            });
            var button = el('button', { type: 'button', class: 'app-btn' });
            button.textContent = buttonText;
            button.disabled = !values.length;
            button.addEventListener('click', function () { runTest(action, sel.value, button); });
            row.appendChild(sel); row.appendChild(button); sandbox.appendChild(row);
          }
          testRow('Special avatar', (d.opts.options.special || []).filter(function (x) { return x.unlock; }),
            'Unlock avatar', 'avatar');
          testRow('Stamp', (catalog.achievements || []).filter(function (x) { return x.id !== 'bali'; }),
            'Simulate stamp', 'stamp');
          testRow('Secret or event', catalog.secrets || [], 'Simulate secret', 'secret');
          var actions = el('div', { class: 'pp-test-row' });
          var all = el('button', { type: 'button', class: 'app-btn' });
          all.textContent = state.test_all_unlocked ? 'Disable all-unlocked preview' : 'Preview all avatars unlocked';
          all.addEventListener('click', function () { runTest('all', '', all); });
          var reset = el('button', { type: 'button', class: 'app-btn' });
          reset.textContent = 'Reset sandbox';
          reset.addEventListener('click', function () {
            if (window.confirm('Reset only the local owner test sandbox? Real achievements will not change.'))
              runTest('reset', '', reset);
          });
          actions.appendChild(all); actions.appendChild(reset);
          sandbox.appendChild(actions); sandbox.appendChild(status);
          box.insertBefore(sandbox, box.firstChild);
        }
        if (other) {
          var ro = el('p', { class: 'passport-note pp-other', role: 'note' });
          ro.textContent = 'The Fren Passport of ' + who + ', as the server has it. Only they can change it.';
          box.insertBefore(ro, box.firstChild);
        }
      };
      var session = sbSession();
      if (other) {
        if (!session || !session.discord) { notice('Log on with Discord to look at the Fren Passports of other frens.', true); return; }
        passportOf(other.id).then(function (v) {
          if (!v.state.signed_in) { notice('Your Discord session expired. Please log on again.', true); return; }
          if (!v.state.found) { notice(who + ' has no Fren Passport. Only frens logged on with Discord have one.', false); return; }
          if (!other.nick && (v.state.nick || v.state.nickname)) {   // opened from a link: the name comes from the server
            who = v.state.nick || v.state.nickname;
            var wt = A.host.querySelector('.win-t'); if (wt) wt.textContent = 'Fren Passport - ' + who;
            A.host.setAttribute('aria-label', 'Fren Passport - ' + who);
          }
          A.view = v; A.render();
        }).catch(function (err) {
          notice(frenMissing(err) ? 'Looking at the Fren Passports of other frens is waiting for its database update.'
            : 'Could not load this Fren Passport. Please try again later.', false);
        });
        return;
      }
      if (!FREN_BETA && (!session || !session.discord)) {
        notice('Log on with Discord to see your private passport. Guest scores do not create a permanent collection.', true);
        return;
      }
      // back from the Avatar Maker: the snapshot it just updated is enough
      if (fromCache === true && passportMine()) { A.render(); return; }
      passportLoad(session).then(function (state) {
        if (!state || !state.signed_in) { notice('Your Discord session expired. Please log on again.', true); return; }
        A.render();
      }).catch(function(err){
        notice(/PGRST202|could not find the function|does not exist/i.test(err.message||'')
          ? 'Fren Passport is waiting for its database update.'
          : FREN_TEST ? (err.message || 'Owner sandbox access denied.') : 'Could not load your profile. Please try again later.',false);
      });
    }, 1000);
    return A;
  }

  // ---------- Create Your Fren: the Avatar Maker of the Fren Passport ----------
  // The player's own hand-drawn Fren, stacked from aligned 512×512 hand-drawn WebP layers in avatar-assets/layers/
  // (listed in avatar-options.json, schema_version 2). Every layer shares one 0 0 512 512 canvas with the
  // same head/eye/mouth/shoulder geometry, so the parts stack with no per-part offsets. The editable slots
  // are bg, clothing, mouth, eyes, hat and accessory; base (defaults.base) is an implied constant layer that
  // is always painted between bg and clothing and is never a choice. Options carrying an 'unlock' key are
  // reward parts: they open once the server state holds that stamp; until then the maker shows them with a lock
  // (not pickable), and the save RPC checks the stamp again on its own.
  // Picking parts and Randomize only change this preview, with no server traffic. Save Look is the one write
  // (gry_passport_avatar_save, six ids bg/clothing/mouth/eyes/hat/accessory): only its answer counts as saved,
  // and the server alone awards Fresh Fren (first_avatar) for the first look it saves.
  var AV_SLOTS = [['bg', 'Background'], ['clothing', 'Clothing'], ['mouth', 'Mouth'], ['eyes', 'Eyes'], ['hat', 'Hat'], ['accessory', 'Accessory'], ['special', 'Special']];
  // Special avatars: a whole character drawn by Lily for a big milestone. When one is picked it covers every
  // part layer except the background; the parts stay saved underneath.
  var AV_PLAIN = 'special_none';
  function avatarSpecial(look) { return !!look && !!look.special && look.special !== AV_PLAIN; }
  var avOpts = null;
  function avatarOptions() {
    if (!avOpts) {
      avOpts = fetch('avatar-options.json?v=20261219wave').then(function (r) { if (!r.ok) throw new Error('avatar options'); return r.json(); });
      avOpts.catch(function () { avOpts = null; });
    }
    return avOpts;
  }
  // the offerable (selectable) options for a slot: the free parts, plus reward parts whose stamp the player has
  // (owns(stampId) reads the server state). The save RPC rejects a reward part without its stamp anyway.
  function avatarPicks(o, k, owns) { return (o.options[k] || []).filter(function (p) { return !p.unlock || (owns && owns(p.unlock)); }); }
  // a clean copy of a look, or null unless every slot holds a known part
  function avatarLook(o, x) {
    if (!o || !o.options || !x || typeof x !== 'object') return null;
    var look = {};
    for (var i = 0; i < AV_SLOTS.length; i++) {
      var k = AV_SLOTS[i][0], id = x[k];
      if (k === 'special' && id == null) id = AV_PLAIN;   // looks saved before special avatars existed
      if (!(o.options[k] || []).some(function (p) { return p.id === id; })) return null;
      look[k] = id;
    }
    return look;
  }
  function avatarSame(a, b) { return !!a && !!b && AV_SLOTS.every(function (s) { return a[s[0]] === b[s[0]]; }); }
  // base is the one constant layer (defaults.base); every editable layer resolves to its chosen id
  function avatarSrc(o, layer, look) {
    if (layer === 'base') return o.paths.base || o.paths.layer_template.replace('{id}', o.defaults.base);
    return o.paths.layer_template.replace('{id}', look[layer]);
  }
  function avatarStack(o, look, label) {
    var cls = 'fa-stack' + (avatarSpecial(look) ? ' is-special' : '');
    var s = el('span', label ? { class: cls, role: 'img', 'aria-label': label } : { class: cls, 'aria-hidden': 'true' });
    o.layers_order.forEach(function (layer) { s.appendChild(el('img', { src: avatarSrc(o, layer, look), alt: '', 'data-layer': layer, draggable: 'false' })); });
    avatarFit(o, s, look);
    return s;
  }
  // a cigarette or pipe (option with in_mouth) goes under the mouth layer and moves to that mouth's corner,
  // so every mouth holds it; any other accessory stays on top at its own place
  function avatarFit(o, stack, look) {
    var pick = function (k) { return (o.options[k] || []).filter(function (p) { return p.id === look[k]; })[0] || {}; };
    var acc = stack.querySelector('img[data-layer="accessory"]'), mouth = stack.querySelector('img[data-layer="mouth"]');
    if (!acc || !mouth) return;
    var a = pick('accessory').in_mouth, c = pick('mouth').corner;
    if (a && c) {
      acc.style.translate = ((c[0] - a[0]) / 5.12) + '% ' + ((c[1] - a[1]) / 5.12) + '%';   // 'translate', not 'transform': the maker frame already centres its layers with a transform
      if (acc.nextSibling !== mouth) stack.insertBefore(acc, mouth);
    } else {
      acc.style.translate = '';
      var after = stack.querySelector('img[data-layer="hat"]');
      if (after && after.nextSibling !== acc) stack.insertBefore(acc, after.nextSibling);
    }
  }
  function avatarSay(o, look) {
    var name = function (k) { var p = o.options[k].filter(function (x) { return x.id === look[k]; })[0]; return p ? p.label : look[k]; };
    if (avatarSpecial(look)) return name('special') + ', ' + name('bg');
    return AV_SLOTS.filter(function (s) { return s[0] !== 'special'; }).map(function (s) { var p = o.options[s[0]].filter(function (x) { return x.id === look[s[0]]; })[0]; return p ? p.label : look[s[0]]; }).join(', ');
  }
  // the maker window art (scripts/build_maker_art.py) and its icon row: one 48px cell per icon
  var FA_V = '?v=20261106mk1';
  var FA_ICONS = ['mouth', 'eyes', 'hat', 'clothing', 'accessory', 'dice', 'floppy', 'check', 'passport'];
  function faIcon(name) {
    var n = el('span', { class: 'fa-ico', 'aria-hidden': 'true' });
    n.style.backgroundPositionX = (Math.max(0, FA_ICONS.indexOf(name)) * 100 / (FA_ICONS.length - 1)) + '%';
    return n;
  }
  // rows in the mockup's order (slot, label, icon); the background row comes last
  var FA_ROWS = [['mouth', 'Mouth', 'mouth'], ['eyes', 'Eyes', 'eyes'], ['hat', 'Hat', 'hat'], ['clothing', 'Clothing', 'clothing'],
    ['accessory', 'Accessory', 'accessory'], ['bg', 'Background', null], ['special', 'Special', null]];
  // which stamp opens a reserved part (catalog titles)
  // (only stamps that can be earned today are named; the others stay "a future stamp", like '???' in the Passport)
  var FA_UNLOCK = { detective_fren: 'Detective Fren', rookie_miner: 'Happy Mining!', scout_fren: 'Scout Fren', good_game: 'Good Game',
    yeet_adept: 'Adept', arcade_hopper: 'Arcade Hopper', secret_starter: 'Secret Starter', dear_editor: 'Dear Editor',
    senior_editor: 'Senior Editor', frogmas: 'Pepmas 2026', old_frog: 'Old Frog', welcome_back: 'Welcome Back',
    streak_14: '14-day streak', like_it_here: 'I Like It Here', certified_fren: 'Certified Fren', nasa_is_hiring: 'NASA Is Hiring', fud_buster: 'FUD Buster',
    long_live_the_king: 'Long Live the King', crown_breaker: 'Crown Breaker' };
  // event days: open to every fren who visits PondOS on that day (the check-in gives them)
  var FA_EVENT = { pep_birthday: 'visit PondOS on 30 January, Pepecoin\'s birthday', thanksgiving_fren: 'visit PondOS on Thanksgiving weekend',
    valentine_fren: 'visit PondOS on 14 February, Valentine\'s Day' };
  // how a locked special avatar opens, in a few words (secrets keep their hiding place to themselves)
  // two backgrounds open with a legendary souvenir from a PepeGochi trip (owner, 2026-12-19)
  var FA_SOUV = { souv_dragon_scale: 'Opens when your PepeGochi brings the dragon scale home from Kraków.',
    souv_moon_dust: 'Opens when your PepeGochi brings moon dust home from the Moon.' };
  function avHow(u) {
    if (FA_SOUV[u]) return FA_SOUV[u];
    if (FA_EVENT[u]) return 'Opens when you ' + FA_EVENT[u] + '.';
    if (FA_SECRET[u]) return 'Hidden behind a secret somewhere in PondOS.';
    if (u === 'frogmas') return 'Earn the Pepmas 2026 stamp: log on with Discord during Pepmas (2–31 December).';
    return 'Earn the ' + (FA_UNLOCK[u] || 'matching') + ' stamp.';
  }
  function avName(p) { return String(p.label || p.id).replace(/\s*\([^)]*\)\s*$/, ''); }
  // special avatars hidden behind a secret: the lock says only that (no hint where)
  var FA_SECRET = { why_tho: 1, midnight_fren: 1, happy_fren: 1, nerd_alert: 1, born_to_fren: 1, bali_dreamer: 1, find_fren: 1, address_check: 1, share_fren: 1 };
  function avatarMaker() {
    return openApp('avatar', 'Create Your Fren - Avatar Maker', 'pep-logo', function (A) {
      passportCss();
      A.host.classList.add('fren-win');
      A.body.innerHTML = '<div class="fa-load"><p class="passport-muted" role="status">Loading the Avatar Maker…</p></div>';
      var session = sbSession(), signed = FREN_BETA || !!(session && session.discord && session.userId);
      // opened from the Passport: its snapshot already has the saved look; otherwise read it once
      var loading = FREN_TEST
        ? frenTestAuthorize().then(function () { return Promise.all([avatarOptions(), passportLoad(session)]); })
        : Promise.all([avatarOptions(), signed && !passportMine() ? passportLoad(session).catch(function () { return null; }) : null,
            // the PepeGochi souvenirs open two backgrounds (the save RPC checks them again)
            signed ? rpc('gry_pepegochi_life', {}).catch(function () { return null; }) : null]);
      loading.then(function (r) {
        if (signed && r[1] && !r[1].signed_in) signed = false;
        build(r[0], signed, r[2] && Array.isArray(r[2].souvenirs) ? r[2].souvenirs : []);
      }, function (err) {
        var box = A.body.querySelector('.fa-load');
        if (box) box.replaceChildren(piece('p', 'passport-note', FREN_TEST ? (err.message || 'Owner verification failed.') : 'Could not load the Fren parts. Please try again later.'));
      });
      function build(o, signed, souvenirs) {
        var d = signed ? passportMine() : null;
        var souv = (souvenirs || []).map(function (x) { return x && x.id; });
        // a stamp the server says this player has earned (reward parts open with it)
        var owns = function (id) {
          if (FA_SOUV[id]) return !!(FREN_TEST && d && d.state.test_all_unlocked) || souv.indexOf(id) >= 0;
          var l = d && Array.isArray(d.state.achievements) ? d.state.achievements : [], s = d && Array.isArray(d.state.secrets) ? d.state.secrets : [];
          return !!(FREN_TEST && d && d.state.test_all_unlocked) ||
            l.some(function (b) { return b.id === id && !!b.earned_at; }) || s.some(function (x) { return x.id === id && !!x.discovered_at; });
        };
        var saved = d ? avatarLook(o, d.state.avatar) : null;
        var start = saved || avatarLook(o, o.defaults);
        var look = Object.assign({}, start), pending = false, msg = '', strips = [];
        // Layout of the owner's mockup: title band, the Fren in a taped photo frame on the left, one row
        // per part on the right (arrows scroll the row), then Randomize / Save Look / Use in Passport.
        // Each row shows the part itself; the player picks every part on their own.
        var wrap = el('div', { class: 'fa' });
        var head = el('img', { class: 'fa-head', src: 'avatar-assets/maker/header.webp' + FA_V, width: '880', height: '104',
          alt: 'Fren Passport, PepecoinHub. Avatar Maker: create your custom Pepe for your Fren Passport.' });
        var main = el('div', { class: 'fa-main' }), side = el('div', { class: 'fa-side' }), frame = el('div', { class: 'fa-frame' });
        var big = avatarStack(o, look, 'Preview');
        frame.appendChild(big);
        frame.appendChild(el('img', { class: 'fa-frame-art', src: 'avatar-assets/maker/frame.webp' + FA_V, alt: '', width: '296', height: '364', draggable: 'false' }));
        side.appendChild(frame);
        var who = el('p', { class: 'fa-who' }); who.textContent = d && d.state.nickname ? d.state.nickname : signed ? 'Discord fren' : 'Guest preview';
        var said = el('p', { class: 'fa-state', role: 'status' });
        side.appendChild(who); side.appendChild(said);
        if (FREN_TEST && d && d.preview) {
          // Put the test unlock on the Maker itself; on phones the Passport may be minimized behind it.
          // Owner authorization and all test awards remain in the existing isolated QA engine.
          var qaTag = el('p', { class: 'fa-owner-tag' });
          qaTag.textContent = 'OWNER SANDBOX · Local test only';
          side.appendChild(qaTag);
          var qaUnlock = el('button', { type: 'button', class: 'app-btn fa-owner-unlock' });
          qaUnlock.textContent = d.state.test_all_unlocked ? 'Relock test rewards' : 'Unlock all (test only)';
          qaUnlock.addEventListener('click', function () {
            if (pending) return;
            qaUnlock.disabled = true;
            frenTestChange('all', '').then(function () {
              // Rebuild the radio options: each option's locked state and change handler
              // is created once. Reopening uses the saved local avatar and fresh QA flags.
              A.close();
              avatarMaker();
            }, function (err) {
              msg = (err && err.message) || 'Could not change test unlocks.';
              qaUnlock.disabled = false;
              status();
            });
          });
          side.appendChild(qaUnlock);
        }
        main.appendChild(side);
        var parts = el('div', { class: 'fa-parts' });
        FA_ROWS.forEach(function (row) {
          var k = row[0];
          var fs = el('fieldset', { class: 'fa-group' }), lg = el('legend', { class: 'fa-legend' }), strip = el('div', { class: 'fa-opts' });
          lg.appendChild(!row[2] ? el('img', { class: 'fa-rowicon is-bg', src: o.paths.thumb_template.replace('{id}', k === 'bg' ? o.defaults.bg : 'special_explorer'), alt: '' }) : faIcon(row[2]));
          lg.appendChild(document.createTextNode(row[1] + ':'));
          fs.appendChild(lg);
          // the arrows are a mouse/touch shortcut; keyboard users move through a row with the arrow keys
          // (the focused part scrolls into view), and Tab goes to the next row
          var prev = el('button', { type: 'button', class: 'fa-arr is-prev', tabindex: '-1', 'aria-hidden': 'true' });
          var next = el('button', { type: 'button', class: 'fa-arr is-next', tabindex: '-1', 'aria-hidden': 'true' });
          // a reward part already on the saved look is not locked (the server agrees)
          (o.options[k] || []).forEach(function (p) {
            var locked = !!p.unlock && !owns(p.unlock) && !(saved && saved[k] === p.id), stamp = locked && FA_UNLOCK[p.unlock] || 'a future stamp';
            var lab = el('label', { class: 'fa-opt' + (locked ? ' is-locked' : ''), title: locked ? (FA_SECRET[p.unlock] || FA_EVENT[p.unlock] || FA_SOUV[p.unlock] ? p.label + ' - locked: ' + avHow(p.unlock) : p.label + ' - locked: earn the ' + stamp + ' stamp') : p.label });
            var inp = el('input', { type: 'radio', name: 'fa-' + k, value: p.id });
            // reserved parts are shown with a lock and cannot be picked; the save RPC rejects them too
            if (locked) inp.disabled = true;
            inp.checked = look[k] === p.id;
            inp.addEventListener('change', function () {
              if (!inp.checked || locked) return;
              look[k] = p.id;
              // picking a part shows the parts again (a special avatar would hide it)
              if (k !== 'bg' && k !== 'special') look.special = AV_PLAIN;
              msg = ''; paint();
            });
            var t = el('span', { class: 'fa-thumb' + (k === 'bg' ? ' is-bg' : '') });
            t.appendChild(el('img', { src: o.paths.thumb_template.replace('{id}', p.id), alt: '', draggable: 'false', loading: 'lazy' }));
            var name = el('span', { class: 'fa-lab' }); name.textContent = p.label + (locked ? ' (locked: ' + stamp + ' stamp)' : '');
            lab.appendChild(inp); lab.appendChild(t); lab.appendChild(name); strip.appendChild(lab);
          });
          var ends = function () {
            prev.disabled = strip.scrollLeft <= 1;
            next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
          };
          prev.addEventListener('click', function () { strip.scrollBy({ left: -strip.clientWidth * 0.8, behavior: 'smooth' }); });
          next.addEventListener('click', function () { strip.scrollBy({ left: strip.clientWidth * 0.8, behavior: 'smooth' }); });
          strip.addEventListener('scroll', ends, { passive: true });
          fs.appendChild(prev); fs.appendChild(strip); fs.appendChild(next);
          parts.appendChild(fs);
          setTimeout(ends, 0);
          strips.push({ strip: strip, ends: ends, k: k });
        });
        main.appendChild(parts);
        var foot = el('div', { class: 'fa-foot' });
        var note = el('p', { class: 'fa-note' });
        note.appendChild(faIcon('passport'));
        note.appendChild(el('span', {}, signed ? 'This avatar is used in your <b>Fren Passport</b>. Every part is free; changes stay here until you press Save Look.'
          : 'Every part is free. Try any look as a guest; log on with Discord to save it to your <b>Fren Passport</b>.'));
        var bar = el('div', { class: 'app-row fa-actions' });
        var btn = function (cls, icon, text) {
          var b = el('button', { type: 'button', class: 'app-btn ' + cls }); b.appendChild(faIcon(icon));
          var tx = el('span', { class: 'fa-btn-t' }); tx.textContent = text; b.appendChild(tx); return b;
        };
        var rnd = btn('fa-random', 'dice', 'Randomize');
        var saveB = btn('fa-save', 'floppy', signed ? 'Save Look' : 'Log on to save');
        var useB = btn('fa-use', 'check', 'Use in Passport');
        var setBtn = function (b, text) { b.querySelector('.fa-btn-t').textContent = text; };
        bar.appendChild(rnd); bar.appendChild(saveB); bar.appendChild(useB);
        foot.appendChild(note); foot.appendChild(bar);
        wrap.appendChild(head); wrap.appendChild(main); wrap.appendChild(foot);
        A.body.replaceChildren(wrap);
        // keep the chosen part in view in its row
        function showPicked() {
          strips.forEach(function (s) {
            var on = s.strip.querySelector('input:checked');
            if (on) { var l = on.parentNode, r = l.offsetLeft - s.strip.offsetLeft; if (r < s.strip.scrollLeft || r + l.offsetWidth > s.strip.scrollLeft + s.strip.clientWidth) s.strip.scrollLeft = r - 8; }
            s.ends();
          });
        }
        var setSrc = function (img, src) { if (img.getAttribute('src') !== src) img.setAttribute('src', src); };
        function paint() {
          big.querySelectorAll('img').forEach(function (img) { setSrc(img, avatarSrc(o, img.getAttribute('data-layer'), look)); });
          avatarFit(o, big, look);
          big.setAttribute('aria-label', 'Preview: ' + avatarSay(o, look));
          big.classList.toggle('is-special', avatarSpecial(look));
          parts.querySelectorAll('input').forEach(function (inp) { inp.checked = look[inp.name.slice(3)] === inp.value; });
          status();
        }
        function status() {
          var dirty = !avatarSame(look, saved);
          said.textContent = pending ? 'Saving…' : msg ? msg : !signed ? 'Preview only. Log on with Discord to save.'
            : !saved ? (avatarSame(look, start) ? 'Not saved yet.' : 'Unsaved changes') : dirty ? 'Unsaved changes'
              : FREN_TEST ? 'Saved locally in owner sandbox (not a real reward).' : d && d.preview ? 'Saved in this browser (test preview).' : 'Saved in your Fren Passport.';
          said.classList.toggle('is-dirty', !pending && (!!msg || said.textContent === 'Unsaved changes'));
          saveB.disabled = pending || (signed && !!saved && !dirty);
          useB.disabled = !signed || pending;
          rnd.disabled = pending;
        }
        function failText(err) {
          var m = (err && err.message) || '';
          if (/PGRST202|could not find the function|does not exist/i.test(m)) return 'Saving is waiting for its database update. Your look was not saved.';
          if (/Log on with Discord|JWT/i.test(m)) return 'Your Discord session expired. Log on again to save.';
          if (/^(Saving too fast|Daily save limit)/.test(m)) return m;
          if (/Unknown avatar option/.test(m)) return 'One of those parts is not available. Reload the page and try again.';
          if (/That part is locked/.test(m)) return 'One of those parts is still locked: earn its stamp first. Your look was not saved.';
          return 'Could not save. Check your connection and try again. Your look was not saved.';
        }
        // Save Look: one RPC; the look counts as saved only when the server confirms it
        function save() {
          if (pending || !signed) return Promise.reject(new Error('not now'));
          var sent = Object.assign({}, look), awardOwner = sbSession();
          pending = true; msg = ''; setBtn(saveB, 'Saving…'); status();
          return frenRpc('gry_passport_avatar_save', { p_bg: sent.bg, p_clothing: sent.clothing, p_mouth: sent.mouth, p_eyes: sent.eyes, p_hat: sent.hat, p_accessory: sent.accessory, p_special: sent.special }).then(function (r) {
            var conf = r && avatarLook(o, r.avatar);
            if (!conf) throw new Error('The server did not confirm the save.');
            pending = false; setBtn(saveB, 'Save Look');
            saved = conf;
            if (avatarSame(look, sent)) look = Object.assign({}, conf);
            var pc = passportMine();
            if (pc) {
              pc.state.avatar = Object.assign({ schema_version: r.avatar.schema_version }, conf);
              if (r.badge && r.badge.earned_at) {
                var list = Array.isArray(pc.state.achievements) ? pc.state.achievements : (pc.state.achievements = []);
                var hit = list.filter(function (b) { return b.id === 'first_avatar'; })[0];
                if (hit) hit.earned_at = r.badge.earned_at; else list.push({ id: 'first_avatar', title: 'Fresh Fren', earned_at: r.badge.earned_at });
              }
              if (apps.passport && apps.passport.render) apps.passport.render();
            }
            paint();
            // the Save button is disabled now; keep keyboard users in the window
            if (!document.activeElement || document.activeElement === document.body) useB.focus();
            if (r.badge && r.badge.new) {
              balloon('Fresh Fren unlocked!', 'You saved your first Fren. The achievement is in your Fren Passport now.', 'fresh-fren');
              if (!r.preview && r.badge.new === true && awardOwner && awardOwner.discord && r.badge.id === 'first_avatar') notifyGochi('stamp', awardOwner.userId, [r.badge.id]);
            }
            return conf;
          }, function (err) {
            pending = false; setBtn(saveB, 'Save Look');
            msg = failText(err); status();
            throw err;
          });
        }
        function toPassport() { A.close(); frenPassport(true); }
        rnd.addEventListener('click', function () {
          var next;
          do {
            next = {};
            AV_SLOTS.forEach(function (s) { var l = avatarPicks(o, s[0], owns); next[s[0]] = l[Math.floor(Math.random() * l.length)].id; });
            next.special = AV_PLAIN;   // Randomize mixes parts; a special avatar is picked on purpose
          } while (avatarSame(next, look));
          look = next; msg = ''; paint(); showPicked();
        });
        saveB.addEventListener('click', function () { if (!signed) logOn(); else save().catch(function () {}); });
        useB.addEventListener('click', function () {
          if (!signed || pending) return;
          if (saved && avatarSame(look, saved)) { toPassport(); return; }
          osDialog('Create Your Fren', '<div class="dlg-row"><div class="fa-dlg-face">' + avatarStack(o, look).outerHTML + '</div><div><h3>Save this look first?</h3><p>' +
            (saved ? 'Your Fren Passport shows the last look you saved.' : 'You have not saved a Fren yet, so your Passport still shows the logo.') + '</p></div></div>', [
            { label: 'Save', go: true, fn: function () { save().then(toPassport, function () {}); } },
            { label: 'Discard', fn: function () { look = Object.assign({}, saved || start); msg = ''; paint(); toPassport(); } },
            { label: 'Cancel' }
          ], 'pep-logo');
        });
        paint();
        setTimeout(showPicked, 0);
      }
    }, 900);
  }

  // Only cosmetic, low-stakes discoveries are claimable by a browser.
  // This is intentionally NOT the pathway for YEET Moon Rock or care-day badges.
  // touching the locked BALI stamp: not yet, but it finds the secret "Bali Dreamer" (the straw-hat avatar)
  function baliTouch(earned, other) {
    if (earned) balloon('BALI!', other ? 'Pepecoin reached $0.01 and this fren was here for it.' : 'Pepecoin reached $0.01 and you were here for it. Straw hat on, fren.', 'gif-045-still');
    else balloon('Not yet, fren', 'BALI opens when Pepecoin reaches $0.01. Pack the straw hat anyway.', 'gif-045-still');
    discoverSecret('bali_dreamer');
  }
  // the postmark over the BALI ticket once it is earned
  function baliMark(e) {
    var m = el('span', {class:'pp-bali-mark','aria-hidden':'true'});
    m.appendChild(el('b')).textContent = 'ARRIVED';
    m.appendChild(el('i')).textContent = 'BALI';
    m.appendChild(el('small')).textContent = new Date(e.earned_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();
    return m;
  }
  // ---------- Pond Map: six pieces behind the Golden Foot painting (games/supabase/update_pond_map.sql) ----------
  // The server decides everything: whether the map is on for this player and every code and word. Nothing here
  // knows an answer. Before the launch (map_config.open) only hosts and testers see these little doors at all.
  var mapSt = null, mapP = null;
  function mapState() {
    var s = sbSession();
    if (!s || !s.discord) return Promise.resolve(null);
    if (!mapP) mapP = rpc('gry_map_state', {}).then(function (st) { mapSt = st; window.__pondMapOn = !!(st && st.allowed); return st; }, function () { mapP = null; return null; });
    return mapP;
  }
  function mapOn(st) { st = st === undefined ? mapSt : st; return !!(st && (st.allowed || st.reason === 'locked')); }
  setTimeout(mapState, 1500);
  function mapWord(title, how, word) {
    osDialog(title, '<div class="dlg-row"><img src="img/pepe-search.webp" alt="" width="96" height="96"><div><h3>' + esc(how) + '</h3>' +
      '<p class="map-word">' + esc(word) + '</p><p class="src">A word for a slot somewhere in the pond. Remember it.</p></div></div>', [{ label: 'OK', go: true }]);
  }
  // Recycle Bin > map_piece.zip: the password is a number the PondOS clock shows (checked by the server, new every day)
  function mapZip() {
    mapState().then(function (st) {
      if (!mapOn(st)) { osDialog('map_piece.zip', '<p>The archive is damaged and cannot be opened.</p>', [{ label: 'OK', go: true }]); return; }
      var d = osDialog('map_piece.zip - Password', '<div class="dlg-row"><img src="img/zipper.webp" alt="" width="96" height="96"><div><h3>This archive is password protected.</h3>' +
        '<p>Password hint, in very old handwriting: <i>how long have we been holding?</i></p>' +
        '<form class="app-row map-zip"><input class="ac-in" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="Password"><button type="submit" class="app-btn go">Extract</button></form>' +
        '<p class="bin-tip map-say" aria-live="polite"></p></div></div>', [{ label: 'Close' }], 'recycle-bin');
      var f = d.querySelector('.map-zip'), say = d.querySelector('.map-say'), inp = f.querySelector('input');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = inp.value.replace(/\D/g, ''); if (!v) return;
        rpc('gry_map_unlock', { p_piece: 2, p_answer: v }).then(function (r) {
          if (r && r.ok && r.word) { d.close(); mapWord('map_piece.zip', 'Extracted: piece_2.txt. It says one word:', r.word); return; }
          say.textContent = r && r.wait ? 'Too many wrong passwords. The archive locks itself for 10 minutes.' : r && r.reason === 'locked' ? 'The archive will not open for you yet. Find more PondOS secrets first.' : 'Wrong password.';
          inp.select();
        }, function () { say.textContent = 'The archive did not answer. Try again in a moment.'; });
      });
      setTimeout(function () { inp.focus(); }, 30);
    });
  }
  // Find: a day typed into the search box goes to the server; only the right day gives a map piece
  function mapFind(q, otherwise) {
    rpc('gry_map_unlock', { p_piece: 3, p_answer: q }).then(function (r) {
      if (r && r.ok && r.word) mapWord('Find', 'Find found something that is not in any folder:', r.word); else otherwise();
    }, otherwise);
  }

  function discoverSecret(id) {
    if (!FREN) return;
    var session=sbSession();
    if(!session||!session.discord||!session.userId) return;
    var k='pondos-passport-secret-v1:'+session.userId+':'+id;
    // Test mode does not read or write the production discovery suppression marker.
    if (!FREN_TEST) {
      try { if(localStorage.getItem(k)==='1') return; } catch(e) {}
    }
    frenRpc('gry_passport_discover',{p_secret:id}).then(function(result){
      if(!result||result.id!==id) return;
      // public beta: the server keeps no secrets yet, so this browser must not remember it as claimed
      if(result.beta) { balloon('Nice find, fren!','Secrets start counting on Monday. Find it again then and it goes into your Fren Passport.','gif-045-still'); return; }
      if (!FREN_TEST) { try { localStorage.setItem(k,'1'); } catch(e) {} }
      if (FREN_TEST) passportLoad(sbSession()).then(function () {
        if (apps.passport && apps.passport.render) apps.passport.render();
      }).catch(function () {});
      if(result.new) {
        if (!FREN_TEST) notifyGochiSecret(session.userId);
        var names={wrong_frog:'The Wrong Frog',why_tho:'Why Do You Need This?',magic_word:'The Magic Word',bsod_fren:'Blue Screen of Fren',midnight_fren:'Midnight Fren',nerd_alert:'Nerds Only',bali_dreamer:'Bali Dreamer',find_fren:'Looking Glass',address_check:'Trust, But Verify'};
        var av={why_tho:1,midnight_fren:1,nerd_alert:1,bali_dreamer:1,find_fren:1,address_check:1};
        rewardNotice({ bar: 'Fren Passport - Secret Found', title: 'Secret discovered: ' + (names[id] || 'A mysterious find'),
          text: 'It is in your Fren Passport now.' + (av[id] ? ' A special avatar is waiting for you in Create Your Fren.' : ''),
          img: ico('gif-045-still'), go: av[id] ? 'Open Create Your Fren' : 'Open Fren Passport', open: av[id] ? avatarMaker : frenPassport });
        if (result.new === true) notifyGochi('secret', session.userId, [id]);
      }
    },function(){ /* Migration may not be installed yet; retry on next discovery. */ });
  }

  // May animate the companion after a confirmed read/write response, never grants a secret.
  function notifyGochiSecret(owner) {
    var s = sbSession();
    if (GOCHI && !FREN_TEST && s && s.discord && s.userId === owner)
      window.dispatchEvent(new CustomEvent('pondos:secret-found', { detail: { owner: owner } }));
  }

  // Chat secrets (Happy Fren for a smiley, Born to Fren for the word "fren") are given by the server's chat trigger,
  // so nothing on the page knew about them. After a message that could earn one, ask the server once and show the
  // same Windows 98 notice as every other secret. Only for a find made just now: an old one stays quiet.
  function chatSecretCheck(text) {
    if (!FREN || FREN_TEST) return;
    var s = sbSession(); if (!s || !s.discord || !s.userId) return;
    var want = [];
    if (/(:-?\)|\(:)/.test(text)) want.push('happy_fren');
    if (/(^|[^a-z])frens?([^a-z]|$)/i.test(String(text).replace(/@\S+/g, ''))) want.push('born_to_fren');
    want = want.filter(function (id) { try { return localStorage.getItem('pondos-passport-secret-v1:' + s.userId + ':' + id) !== '1'; } catch (e) { return true; } });
    if (!want.length) return;
    var sent = Date.now();
    setTimeout(function () {
      rpc('gry_passport_state', {}).then(function (st) {
        var current = sbSession();
        if (!current || current.userId !== s.userId || !current.discord) return;
        var got = (st && Array.isArray(st.secrets)) ? st.secrets : [];
        var info = { happy_fren: 'Happy Fren', born_to_fren: 'Born to Fren' };
        var fresh = [];
        want.forEach(function (id) {
          var x = got.find(function (g) { return g.id === id; }); if (!x) return;
          try { localStorage.setItem('pondos-passport-secret-v1:' + s.userId + ':' + id, '1'); } catch (e) {}
          if (sent - Date.parse(x.discovered_at) > 5 * 60000) return;   // found long ago: no notice now
          fresh.push(id);
          rewardNotice({ bar: 'Fren Passport - Secret Found', title: 'Secret discovered: ' + info[id],
            text: 'It is in your Fren Passport now. A special avatar is waiting for you in Create Your Fren.',
            img: ico('gif-045-still'), go: 'Open Create Your Fren', open: avatarMaker });
        });
        if (fresh.length) { notifyGochiSecret(s.userId); notifyGochi('secret', s.userId, fresh); passportLoad(sbSession()).then(function () { if (apps.passport && apps.passport.render) apps.passport.render(); }).catch(function () {}); }
      }, function () {});
    }, 1200);
  }
  // Share Fren is a small secret, not a stamp or proof of posting on X.
  // The server checks the player's own finished Pepe Guesser round.
  function passportShare() {
    if (!FREN) return;
    var session = sbSession();
    if (!session || !session.discord || !session.userId) return;
    var k = 'pondos-passport-share-v2:' + session.userId;
    try { if (localStorage.getItem(k) === '1') return; } catch (e) {}
    frenRpc('gry_passport_share', {}).then(function (r) {
      if (!r || !r.found) return;
      try { localStorage.setItem(k, '1'); } catch (e) {}
      if (passportCache && passportCache.userId === session.userId) passportCache = null;
      if (!r['new']) return;
      notifyGochiSecret(session.userId);
      rewardNotice({ bar: 'Fren Passport - Secret Found', title: 'Secret discovered: Share Fren',
        text: 'You found a little PondOS secret by sharing a Pepe Guesser result. It is in your collection now.',
        img: ico('gif-045-still'), go: 'Open Fren Passport', open: frenPassport });
      if (r['new'] === true && !r.beta) notifyGochi('secret', session.userId, ['share_fren']);
    }, function () { /* the migration may not be installed yet */ });
  }

  function logOn() {
    openApp('logon', 'Log On to the Pond', 'pep-logo', function (A) {
      var paint = function () {
        var me = whoAmI();
        A.body.innerHTML = '<div class="tip"><img src="img/' + (me ? 'gif-045' : 'gif-085') + '.webp" alt="" width="96" height="96"><div>' +
          (me ? '<b>Signed in as ' + esc(me.name) + (me.discord ? ' <span class="hs-ok" title="Verified with Discord">✓</span>' : ' (guest)') + '</b><p>' + (me.discord ? 'Your reserved name shows with a ✓ in LAN Party and on the High Scores.' : 'Guests can chat and submit scores. Log in with Discord to get the ✓ verified badge.') + '</p>'
            : '<b>Who goes there, fren?</b><p>Sign in once and use it everywhere: LAN Party chat, High Scores, PEPaint and the other PEP Games.</p>') +
          '</div></div>' +
          '<div class="app-row">' + (me && me.discord ? '' : '<a class="app-btn logon-discord" href="' + signInHref() + '">' + (me ? 'Log in with Discord' : 'Log in with Discord or as a guest') + '</a>') +
          (me ? '<button type="button" class="app-btn logon-out">Log off</button>' : '') + '</div>' +
          '<p class="hs-note">You sign in on the PEP Games page and come straight back here. Discord shares your username and email with our login service (Supabase); the site does not show or use the email. PondOS never asks for a seed phrase or a password.</p>';
        var out = A.body.querySelector('.logon-out');
        if (out) out.addEventListener('click', function () {
          try { Object.keys(localStorage).forEach(function (k) { if (/^sb-azbwciqfbsdpwubznncg-auth-token/.test(k)) localStorage.removeItem(k); }); } catch (e) {}
          paintLogon(); paint();
          window.dispatchEvent(new Event('pondos:auth-changed'));
        });
      };
      paint();
    }, 440);
  }
  function paintLogon() {
    var me = whoAmI();
    document.querySelectorAll('.logon-name').forEach(function (e) { e.textContent = me ? me.name : 'Log on…'; });
    document.querySelectorAll('.logon-ok').forEach(function (e) { e.hidden = !(me && me.discord); });
  }
  if (mainEl) {
    var tLog = el('button', { type: 'button', class: 'tray-logon', title: 'Log On to the Pond' }, '<span aria-hidden="true">👤</span><span class="sr">Log on</span>');
    tLog.addEventListener('click', logOn);
    var trayEl3 = document.querySelector('.tray'); if (trayEl3) trayEl3.insertBefore(tLog, trayEl3.firstChild);
    paintLogon();
    if (/[?&]signedin=1/.test(location.search)) {
      try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]signedin=1/, '').replace(/^&/, '?') + location.hash); } catch (e) {}
      var linkNote = '';
      try { linkNote = sessionStorage.getItem('pepgry-oauth-note') || ''; if (linkNote) sessionStorage.removeItem('pepgry-oauth-note'); } catch (e) {}
      var me0 = whoAmI();
      if (me0 || linkNote) setTimeout(function () {
        balloon('Welcome to the pond, ' + (me0 ? me0.name : 'fren'),
          linkNote || (me0 && me0.discord ? 'Signed in with Discord ✓. LAN Party and High Scores now use your name.' : 'Signed in as a guest. You can chat and submit scores.'),
          'gif-045-still');
      }, 900);
    }
  }

  // ---------- Fren Passport check-in (games/supabase/update_passport_awards.sql) ----------
  // A Discord player's PondOS page asks once (at most every 5 minutes per tab). The server notes the UTC day
  // for Welcome Back! and the 14- and 30-day runs, and returns the stamps it has not announced yet; each one is announced only once.
  // The browser sends nothing but the request itself.
  if (mainEl) (function () {
    var s = sbSession();
    if (!FREN || !s || !s.discord || !s.userId) return;
    var k = 'pondos-checkin:' + s.userId, now = Date.now();
    try { if (now - (+sessionStorage.getItem(k) || 0) < 300000) return; sessionStorage.setItem(k, String(now)); } catch (e) {}
    setTimeout(function () {
      var current = sbSession();
      if (!current || !current.discord || current.userId !== s.userId) return;
      frenRpc('gry_passport_checkin', {}).then(function (r) {
        var fresh = r && Array.isArray(r.new_badges) ? r.new_badges : [];
        if (!fresh.length) return;
        if (passportCache && passportCache.userId === s.userId) passportCache = null;   // the next Passport opens fresh
        return fetch(PP_CATALOG).then(function (x) { return x.ok ? x.json() : null; }).catch(function () { return null; }).then(function (c) {
          var stamps = fresh.map(function (b) {
            return c && Array.isArray(c.achievements) ? c.achievements.filter(function (a) { return a.id === b.id; })[0] : null;
          }).filter(Boolean);
          stamps.forEach(function (x) {
            rewardNotice({ bar: 'Fren Passport - New Stamp', stamp: x, title: x.title, text: x.description || 'It is in your Fren Passport now.' });
          });
          notifyGochi('stamp', s.userId, fresh.map(function (b) { return b && b.id; }));
        });
      }, function () { /* the migration may not be installed yet; nothing to show */ });
    }, 2500);
  })();
  // ?fren=<user id> opens that fren's passport (a verified name in the PEP Games lobby chat links here). Beta only.
  if (mainEl && FREN) (function () {
    var id = ''; try { id = new URLSearchParams(location.search).get('fren') || ''; } catch (e) {}
    if (!FREN_ID.test(id)) return;
    try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]fren=[^&]*/, '').replace(/^&/, '?') + location.hash); } catch (e) {}
    setTimeout(function () { frenPassport(false, { id: id.toLowerCase() }); }, 600);
  })();

  // ---------- counter.exe: a tiny 90s visitor counter. One number from the server (people counted once a day,
  // no cookie, no IP; the same data as the owner's statistics). Hidden if the server does not answer.
  if (mainEl) (function () {
    fetch(SB_URL + '/rest/v1/rpc/gry_counter', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j || !(j.frogs > 0)) return;
        var n = String(j.frogs); while (n.length < 6) n = '0' + n;
        var since = j.since ? new Date(j.since + 'T12:00:00').toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
        var b = el('button', { type: 'button', class: 'hitc', title: 'Visitor counter: ' + j.frogs + ' frogs so far' },
          '<span class="hitc-d">' + n.split('').map(function (c) { return '<i>' + c + '</i>'; }).join('') + '</span><span class="hitc-l">frogs visited</span>');
        b.addEventListener('click', function () {
          osDialog('counter.exe', '<div class="dlg-row"><img src="img/peek.webp" alt="" width="96" height="96"><div><h3>' + fmt.int(j.frogs) + ' frogs and counting</h3>' +
            '<p>Every visitor counts once a day' + (since ? ', since ' + esc(since) : '') + '. No cookies, no IP address, no tracking pixels: just a frog with a tally sheet.</p>' +
            '<p>Best viewed in 800×600. Sign the guestbook in <b>Frog Mail</b>.</p></div></div>', [{ label: 'Write a letter', fn: function () { frogMail('write'); } }, { label: 'OK' }], 'pep-logo');
        });
        // on a computer it sits in the taskbar tray (instead of WEN MOON), so it never covers a window's buttons;
        // on a phone a copy sits in the page flow right under the desktop icons, so it never covers an icon
        // (FROGAGEDDON) or a window's close button
        var tr = document.querySelector('.tray'), mo = tr && tr.querySelector('.tray-moon');
        if (tr) { b.classList.add('hitc-tray'); if (mo) tr.insertBefore(b, mo); else tr.appendChild(b); }
        var b2 = b.cloneNode(true); b2.classList.remove('hitc-tray'); b2.classList.add('hitc-page');
        b2.addEventListener('click', function () { b.click(); });
        var dk = document.querySelector('nav.desk');
        if (dk && dk.parentNode) dk.parentNode.insertBefore(b2, dk.nextSibling); else document.body.appendChild(b2);
      }, function () {});
  })();

  // ---------- About me: who builds the pond, the support addresses (same as the footer) and a small task ----------
  var SHARE_TEXT = 'Pepecoin $PEP: a frog with its own proof-of-work blockchain. No premine, no token on someone else\'s chain. 🐸 #Pepecoin';
  function aboutMe() {
    openApp('about', 'About me.txt', 'night-shift', function (A) {
      var ADDR = [['Pepecoin (PEP)', 'PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3t'], ['Litecoin (LTC)', 'ltc1qs05pfynke7ekd66cywkh235rvnykdqrnn4r58j'], ['Dogecoin (DOGE)', 'DHLfH7Zk4nRLc41KpuDQNazY3qyNnjnT9v'], ['Bitcoin (BTC)', 'bc1q4uxmuqrpg4znmmj3ccnt0ezf9mx6augrxuet5p']];
      var url = 'https://pepecoinhub.com/meme/';
      A.body.innerHTML = '<div class="tip about"><img src="img/night-shift.webp" alt="Pepe at the computer late at night" width="120" height="84"><div><b>Byl.</b>' +
        '<p>Just a regular anon from the internet with way too much free time and years of shitposting experience.</p><p>That\'s the whole bio. Nothing interesting here…</p></div></div>' +
        '<p class="about-q">Like what you see? The site, the work, the effort? Got too much money and no idea what to do with it? <b>Good lord.</b> Then you can support me:</p>' +
        '<ul class="tip-list">' + ADDR.map(function (a) { return '<li><span>' + a[0] + '</span><code>' + a[1] + '</code><button type="button" class="app-btn" data-a="' + a[1] + '">Copy</button></li>'; }).join('') + '</ul>' +
        '<p class="bin-tip tip-msg">Tips go one way only. This site never asks for a seed phrase or a password.</p>' +
        '<div class="tip about-task"><img src="img/unclesam.webp" alt="Pepe pointing at you" width="96" height="96"><div>' +
        '<p>Answered <b>"no"</b> to any of those? Then you have a task: post about Pepecoin on X or Reddit, or tell a friend. <b>Today. Now.</b></p>' +
        '<div class="app-row"><a class="app-btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(SHARE_TEXT + '\n' + url) + '">Post on X</a>' +
        '<a class="app-btn" target="_blank" rel="noopener" href="https://www.reddit.com/submit?url=' + encodeURIComponent(url) + '&title=' + encodeURIComponent('Pepecoin $PEP: a frog with its own PoW chain') + '">Reddit</a>' +
        '<button type="button" class="app-btn about-mail">✏️ Write to me</button></div></div></div>';
      var m = A.body.querySelector('.tip-msg');
      A.body.querySelector('.about-mail').addEventListener('click', function () { frogMail('write'); });
      A.body.querySelectorAll('[data-a]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = b.getAttribute('data-a');
          var ok = function () { m.textContent = 'Copied. The frog thanks you. Double-check the first and last characters after pasting.'; discoverSecret('why_tho'); };
          if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, function () { m.textContent = 'Copy blocked by the browser. Select the address and copy it by hand.'; });
          else m.textContent = 'Select the address and copy it by hand.';
        });
      });
    }, 580);
  }
  var tipJar = aboutMe;   // old links and the "tip" easter egg open About me now

  // ---------- AddressCheck.exe: is this really a PEP address? Format and checksum only, in this browser ----------
  // PEP: version byte 56 (starts with P) for normal addresses, 22 (starts with 9 or A) for script/multisig addresses.
  // Checked against the addresses of the daily rich list snapshot.
  var B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  function b58decode(s) {
    var n = BigInt(0), i;
    for (i = 0; i < s.length; i++) { var k = B58.indexOf(s[i]); if (k < 0) return null; n = n * BigInt(58) + BigInt(k); }
    var bytes = [];
    while (n > BigInt(0)) { bytes.unshift(Number(n % BigInt(256))); n = n / BigInt(256); }
    for (i = 0; i < s.length && s[i] === '1'; i++) bytes.unshift(0);
    return new Uint8Array(bytes);
  }
  function addrVerdict(a) {
    if (!a) return Promise.resolve(null);
    if (/^0x[0-9a-fA-F]{40}$/.test(a)) return Promise.resolve(['bad', 'This is an Ethereum-style 0x address. Not PEP.', 'PEPE and other ERC-20 tokens use these. Sending PEP here is impossible, and sending an Ethereum token to a PEP address loses it.']);
    if (/^(bc1|ltc1|tb1)[0-9a-z]{8,87}$/i.test(a)) return Promise.resolve(['bad', 'This is a ' + (/^ltc1/i.test(a) ? 'Litecoin' : 'Bitcoin') + ' SegWit address. Not PEP.', 'PEP addresses start with P.']);
    if (a.length < 26 || a.length > 36) return Promise.resolve(['bad', 'Wrong length for a PEP address.', 'A PEP address is 34 characters long and starts with P. Check that you copied all of it.']);
    var b = b58decode(a);
    if (!b) return Promise.resolve(['bad', 'This contains characters a PEP address never has.', 'Addresses use no 0 (zero), O, I or l. Copy and paste the address instead of typing it.']);
    if (b.length !== 25 || !(window.crypto && crypto.subtle)) return Promise.resolve(['bad', 'This is not a valid address.', 'The length after decoding is wrong. Check that you copied all of it.']);
    var body = b.slice(0, 21);
    return crypto.subtle.digest('SHA-256', body).then(function (h) { return crypto.subtle.digest('SHA-256', h); }).then(function (h2) {
      var c = new Uint8Array(h2), ok = c[0] === b[21] && c[1] === b[22] && c[2] === b[23] && c[3] === b[24];
      if (!ok) return ['bad', 'Checksum failed: one or more characters are wrong.', 'This is how a typo or a changed character shows up. Do not send anything to it. Copy the address again from the wallet.'];
      var v = b[0];
      if (v === 56) return ['ok', 'Valid PEP address.', 'Format and checksum are correct (version 56, starts with P). This says nothing about who owns it: check the first and last characters with the person you are paying.'];
      if (v === 22) return ['warn', 'Valid script (multisig) address format.', 'PEP uses this format (starting with 9 or A) for script addresses, and so does Dogecoin. Make sure the person meant PEP.'];
      if (v === 30) return ['bad', 'This is a Dogecoin address (starts with D). Not PEP.', 'Same family of coins, different chain. Send DOGE here, not PEP.'];
      if (v === 48 || v === 50) return ['bad', 'This is a Litecoin address. Not PEP.', 'PEP addresses start with P.'];
      if (v === 0 || v === 5) return ['bad', 'This is a Bitcoin address. Not PEP.', 'PEP addresses start with P.'];
      return ['bad', 'Valid checksum, but not a PEP address (version ' + v + ').', 'PEP addresses start with P.'];
    });
  }
  function addressCheck() {
    openApp('addr', 'AddressCheck.exe', 'pepe-search', function (A) {
      A.body.innerHTML = '<p class="bin-tip">Paste an address before you send PEP to it. AddressCheck checks the format and the checksum, right here in your browser.</p>' +
        '<form class="app-row ac-form"><input class="ac-in" name="a" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Address to check" placeholder="P…"><button type="submit" class="app-btn">Check</button></form>' +
        '<div class="ac-out" role="status" aria-live="polite"></div>' +
        '<p class="bin-tip">It cannot see balances or owners. Big amount? Send a small test first.</p>';
      var f = A.body.querySelector('.ac-form'), inp = f.querySelector('.ac-in'), out = A.body.querySelector('.ac-out');
      var run = function () {
        var a = inp.value.replace(/\s+/g, '');
        addrVerdict(a).then(function (r) {
          if (!r) { out.innerHTML = ''; return; }
          if (r[0] === 'ok') discoverSecret('address_check');   // checked a real PEP address before using it
          out.innerHTML = '<div class="sc-verdict sc-' + r[0] + '"><b>' + (r[0] === 'ok' ? '✓ ' : r[0] === 'warn' ? '! ' : '✗ ') + r[1] + '</b><p>' + r[2] + '</p>' +
            (r[0] === 'ok' ? '<p class="ac-more"><a href="' + BASE + 'rich-list.html#addr=' + a + '">Is it on the rich list? Check its rank →</a></p>' : '') + '</div>';
        });
      };
      f.addEventListener('submit', function (e) { e.preventDefault(); run(); });
      inp.addEventListener('input', function () { if (inp.value.replace(/\s+/g, '').length >= 26) run(); else out.innerHTML = ''; });
    }, 520);
  }

  // ---------- Pepe Guesser: a daily guess-the-place game (games/supabase/update_wheres_pepe.sql) ----------
  // The server holds the answers, starts the clock, hands out the picture and the hints, and scores the guess.
  // The page only shows them. The map is Leaflet (games/vendor) with OpenStreetMap tiles.
  var WP_README = [
    "PEPE GUESSER - README.TXT",
    '',
    'A daily guessing game. Pepe is travelling the world and',
    'every day he sends ONE photo from somewhere. Your job:',
    'find the place on the map. Fast and close = more points.',
    '',
    '== HOW TO PLAY ==',
    '1. Open PepeGuesser.exe and press Start.',
    '   No account needed: a quick bot check, and you play',
    '   as a guest (or log on with Discord first).',
    '2. The photo shows up and the 2-minute clock starts.',
    '3. Click the map where you think Pepe is.',
    '4. Press GUESS!  One guess a day, so think first.',
    '5. See how far you were, where Pepe really was,',
    '   your points, and the ranking.',
    '',
    '== TIME: 2 MINUTES ==',
    '0:00 - 1:00   photo only            max 5000 points',
    '1:00 - 1:30   + continent           max 4000 points',
    '1:30 - 2:00   + country flag        max 3000 points',
    '2:00          time is up (no pin = 0 points)',
    'The clock runs on the server: closing the window',
    'does not stop it.',
    '',
    '== POINTS ==',
    'Within 1 km: full points (from 10 Nov;',
    'it used to be 10 km).',
    'Further away: fewer points.',
    'Left the tab? 1st time a warning, then -1000 each time.',
    '',
    '== NEW PEPE ==',
    'Every day at 00:00 UTC.',
    'Play every day to grow your streak (the fire badge).',
    '',
    '== RANKING ==',
    'Today and This week, everyone. Discord players: bold with a frog.',
    'Guests: grey, one per network.',
    'Under it: how many frens played today.',
    'The week runs Monday 00:00 to Sunday 23:59:59 UTC.',
    '',
    '== HALL OF FAME ==',
    'Only Discord players count (guests: no Passport).',
    'Weekly Champion: #1 when the week ends (Frog of the',
    '  Week stamp). A tie at the top = no winner.',
    'Days at #1: every day at 23:59:59 UTC the one player',
    '  leading the week gets +1. A tie = nobody.',
    'Pond Dominator: lead the week alone on all 7 days.',
    'Longest Guessing Streak: most days in a row with a',
    '  guess. It stays when a streak breaks.',
    'Open Hall of Fame in this folder to see them all.',
    '',
    '== PEP FAUCET (free PEP) ==',
    'After your guess, the yellow PEP Faucet box tells you',
    'what you can claim. Leave a PEP address, that is all.',
    '1 PEP for every 50 points.',
    '',
    '             a day     a week    starts',
    'Discord      100 PEP   500 PEP   day 1',
    'Guest         50 PEP   200 PEP   day 2 of your streak',
    '',
    '- Guests: one reward per internet connection a day.',
    '- Guest streaks live in your browser: play on the same',
    '  phone or computer to keep them.',
    '- One PEP address per player.',
    '- The game has a weekly PEP budget. When it is gone,',
    '  rewards come back next week.',
    '- Paid once a week by the host, from the host\'s own wallet.',
    '- Super fast top scores (over 4700 in under 5 seconds)',
    '  are checked by hand before they are paid.',
    '- Cheating (extra accounts, shared answers) = no reward.',
    '',
    'We never ask for a seed phrase or a password.',
    'You only ever leave an address.',
    '',
    '== PHOTOS ==',
    'Free photos from Wikimedia Commons, with Pepe added.',
    'You see the author and the licence after your guess.',
    'Map: OpenStreetMap.',
    '',
    'gl hf, fren'
  ];
  function wpReadme() {
    openApp('wp-readme', 'README.TXT - Notepad', 'wp-folder', function (A) {
      A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
      A.body.querySelector('.notepad').textContent = WP_README.join('\n');
    }, 560);
  }
  function wpFolder() {
    openApp('wp-folder', "C:\\Pond\\Pepe Guesser", 'wp-folder', function (A) {
      var F = [['PepeGuesser.exe', 'wheres-pepe', wheresPepe], ['README.TXT', 'wp-folder', wpReadme], ['Hall of Fame', 'hall-of-fame', wpHallOfFame]];
      A.body.innerHTML = '<ul class="folder">' + F.map(function (f, i) { return '<li><button type="button" data-i="' + i + '"><img src="' + ico(f[1]) + '" alt="" width="40" height="40"><span>' + f[0] + '</span></button></li>'; }).join('') + '</ul>' +
        '<p class="bin-tip">A new photo from Pepe\'s travels every day. Read the README first, then ' + (matchMedia('(hover: hover) and (pointer: fine)').matches ? 'double-click' : 'tap') + ' PepeGuesser.exe.</p>';
      A.body.querySelectorAll('.folder button').forEach(function (b) {
        var go = function () { F[+b.getAttribute('data-i')][2](); };
        b.addEventListener('dblclick', go);
        b.addEventListener('click', function () { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) go(); else { A.body.querySelectorAll('.folder .sel').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); } });
        b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      });
    }, 440);
  }
  // Hall of Fame (games/supabase/update_wheres_pepe_hall_of_fame.sql): settled weeks and the all-time boards.
  // Everything comes from gry_wp_hof(); the page only draws it. A name opens that fren's Passport, read only
  // (the server sends ids only to frens logged on with Discord, and the Passport stays behind its beta flag).
  var HOF_CATS = [['weeks', 'Weeks won', function (n) { return fmt.int(n) + (n === 1 ? ' week' : ' weeks'); }],
    ['days', 'Days at #1', function (n) { return fmt.int(n) + (n === 1 ? ' day' : ' days'); }],
    ['streak', 'Longest streak', function (n) { return fmt.int(n) + (n === 1 ? ' day' : ' days'); }]];
  function wpHallOfFame() {
    openApp('wp-hof', 'Hall of Fame - Pepe Guesser', 'hall-of-fame', function (A) {
      passportCss();   // the Fren avatars use the Passport's layer styles
      A.body.innerHTML = '<div class="hof"><div class="tabs98 hof-tabs" role="tablist" aria-label="Hall of Fame">' +
        '<button type="button" role="tab" aria-selected="true" data-t="weeks">Weekly Champions</button>' +
        '<button type="button" role="tab" aria-selected="false" data-t="legends">All-Time Legends</button></div>' +
        '<div class="hof-pane" role="tabpanel"><p class="bin-tip">Polishing the trophies…</p></div>' +
        '<p class="hof-note"></p></div>';
      var pane = A.body.querySelector('.hof-pane'), note = A.body.querySelector('.hof-note');
      var H = null, opts = null, tab = 'weeks', cat = 'weeks';
      var canOpen = function (c) { return FREN && c && c.id && FREN_ID.test(c.id); };
      var dateShort = function (iso) { var d = new Date(iso + 'T00:00:00Z'); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); };
      var face = function (c) {
        var box = el('span', { class: 'hof-face' }), look = opts && c && avatarLook(opts, c.avatar);
        if (look) box.appendChild(avatarStack(opts, look, 'The Fren of ' + (c.nick || 'this fren')));
        else box.appendChild(el('img', { src: 'img/pep-logo.webp', alt: '', width: '28', height: '28' }));
        return box;
      };
      // the name (and the face) open the Passport when they can; otherwise plain text
      var person = function (c) {
        var wrap = el('span', { class: 'hof-who' });
        if (canOpen(c)) {
          var b = el('button', { type: 'button', class: 'hof-open', title: 'Open the Fren Passport of ' + c.nick });
          b.appendChild(face(c)); b.appendChild(el('span', { class: 'hof-nick' })).textContent = c.nick;
          b.addEventListener('click', function () { frenPassport(false, { id: c.id.toLowerCase(), nick: c.nick }); });
          wrap.appendChild(b);
        } else {
          wrap.appendChild(face(c)); wrap.appendChild(el('span', { class: 'hof-nick' })).textContent = (c && c.nick) || 'fren';
        }
        return wrap;
      };
      var paintWeeks = function () {
        var weeks = (H && H.weeks) || [];
        pane.replaceChildren();
        if (!weeks.length) {
          pane.appendChild(el('p', { class: 'bin-tip' })).textContent = H && H.since
            ? 'No finished week yet. The first Hall of Fame week starts on ' + dateShort(H.since) + ' (Monday, 00:00 UTC). The champion is crowned after Sunday 23:59:59 UTC.'
            : 'No finished week yet.';
          return;
        }
        var ol = el('ol', { class: 'hof-list hof-weeks' });
        weeks.forEach(function (w) {
          var li = el('li', { class: 'hof-row' + (w.winner ? '' : ' is-empty') });
          var when = el('span', { class: 'hof-when' });
          when.appendChild(el('b')).textContent = 'Week ' + w.week + ', ' + w.year;
          when.appendChild(el('small')).textContent = dateShort(w.week_start) + ' – ' + dateShort(w.week_end);
          li.appendChild(when);
          if (w.winner) {
            li.appendChild(person(w.winner));
            var pts = el('span', { class: 'hof-val' }); pts.textContent = fmt.int(w.points) + ' pts';
            if (w.dominator) { var dm = el('small', { class: 'hof-dom', title: 'Led the week alone on all 7 days' }); dm.textContent = 'Pond Dominator'; pts.appendChild(dm); }
            li.appendChild(pts);
          } else {
            li.appendChild(el('span', { class: 'hof-none' })).textContent = w.tied ? 'No Winner - Tie' : 'No Winner - no games';
            li.appendChild(el('span', { class: 'hof-val' })).textContent = w.tied ? fmt.int(w.points) + ' pts' : '';
          }
          ol.appendChild(li);
        });
        pane.appendChild(ol);
      };
      var paintLegends = function () {
        pane.replaceChildren();
        var bar = el('div', { class: 'app-row hof-cats', role: 'group', 'aria-label': 'Category' });
        HOF_CATS.forEach(function (c) {
          var b = el('button', { type: 'button', class: 'app-btn', 'aria-pressed': String(c[0] === cat) }); b.textContent = c[1];
          b.addEventListener('click', function () { cat = c[0]; paintLegends(); });
          bar.appendChild(b);
        });
        pane.appendChild(bar);
        var C = HOF_CATS.filter(function (c) { return c[0] === cat; })[0];
        var rows = (H && H.legends && H.legends[cat]) || [];
        if (!rows.length) { pane.appendChild(el('p', { class: 'bin-tip' })).textContent = 'Nobody here yet. Be the first legend of the pond!'; return; }
        var ol = el('ol', { class: 'hof-list hof-legends' });
        rows.forEach(function (r) {
          var li = el('li', { class: 'hof-row' });
          li.appendChild(el('span', { class: 'hof-rank' })).textContent = '#' + r.rank;
          li.appendChild(person(r));
          li.appendChild(el('span', { class: 'hof-val' })).textContent = C[2](Number(r.value) || 0);
          ol.appendChild(li);
        });
        pane.appendChild(ol);
      };
      var paint = function () {
        A.body.querySelectorAll('.hof-tabs [role=tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-t') === tab)); });
        if (tab === 'weeks') paintWeeks(); else paintLegends();
        var s = sbSession();
        note.textContent = 'Discord players only. Weeks run Monday 00:00 to Sunday 23:59:59 UTC; a tie at the top has no winner. ' +
          (H && H.since ? 'Counted from ' + dateShort(H.since) + ', older weeks are not rebuilt. ' : '') +
          (FREN ? (s && s.discord ? 'Tap a name to open that Fren Passport.' : 'Log on with Discord to open Fren Passports.') : '');
      };
      A.body.querySelectorAll('.hof-tabs [role=tab]').forEach(function (b) { b.addEventListener('click', function () { tab = b.getAttribute('data-t'); paint(); }); });
      Promise.all([wpRpc('gry_wp_hof', { p_limit: 20 }), avatarOptions().catch(function () { return null; })]).then(function (r) {
        H = r[0] || {}; opts = r[1]; paint();
      }, function () { pane.replaceChildren(el('p', { class: 'bin-tip' })); pane.firstChild.textContent = 'The Hall of Fame could not be loaded. Try again later.'; });
    }, 560);
  }
  // a signed-in session that is still valid; an expired one is refreshed once (the PEP Games pages do the same)
  var wpRefreshing = null;
  function freshSession() {
    var s = anySession(); if (s) return Promise.resolve(s);
    var raw = null; try { raw = JSON.parse(localStorage.getItem(SB_STORE) || 'null'); } catch (e) {}
    if (!raw || !raw.refresh_token) return Promise.resolve(null);
    if (!wpRefreshing) wpRefreshing = fetch(SB_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: raw.refresh_token }) })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        wpRefreshing = null;
        if (!j || !j.access_token) return null;
        var s2 = Object.assign({}, raw, j); if (!s2.expires_at && j.expires_in) s2.expires_at = Math.floor(Date.now() / 1000) + j.expires_in;
        try { localStorage.setItem(SB_STORE, JSON.stringify(s2)); } catch (e) {}
        return s2;
      }, function () { wpRefreshing = null; return null; });
    return wpRefreshing;
  }
  // a guest player made right here (the same Supabase guest sign-in as PEP Games, with the same bot check)
  var TS_KEY = '0x4AAAAAAFUZHXoXT2P6KI_s';   // the public Turnstile site key from games/js/config.js
  // Turnstile tokens fetched early (while the player pastes the address) and used once, within 4 minutes (they last 5)
  var tsEarly = {};
  function tsToken(key, action) {
    var k = key + action, e = tsEarly[k]; delete tsEarly[k];
    if (e && Date.now() - e.t < 240000) return e.p.catch(function () { return tsToken(key, action); });
    return import(new URL(BASE + 'games/js/human.js', location.href).href).then(function (m) { return m.humanToken(key, action); });
  }
  function tsPrefetch(key, action) {
    var k = key + action, e = tsEarly[k];
    if (e && Date.now() - e.t < 240000) return;
    var p = import(new URL(BASE + 'games/js/human.js', location.href).href).then(function (m) { return m.humanToken(key, action); });
    p.catch(function () { if (tsEarly[k] && tsEarly[k].p === p) delete tsEarly[k]; });
    tsEarly[k] = { t: Date.now(), p: p };
  }
  function guestSignIn() {
    return tsToken(TS_KEY, 'guest').then(function (tok) {
      return fetch(SB_URL + '/auth/v1/signup', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: {}, gotrue_meta_security: { captcha_token: tok } }) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j.access_token) throw new Error((j && (j.msg || j.message || j.error_description)) || 'Could not make a guest player. Try again, or log on with Discord.');
        if (!j.expires_at && j.expires_in) j.expires_at = Math.floor(Date.now() / 1000) + j.expires_in;
        try {
          localStorage.setItem(SB_STORE, JSON.stringify(j));
          // a name for Pepe Guesser only; the chat keeps asking guests to pick their own nickname
          if (!(localStorage.getItem('pondos-wp-nick') || '').trim()) localStorage.setItem('pondos-wp-nick', 'Frog' + (1000 + Math.floor(Math.random() * 9000)));
        } catch (e) {}
        paintLogon();
        return j;
      });
    });
  }
  // PEP Drop human check (owner, 2026-12-04): Cloudflare Turnstile widget "PondOS Pepmas" (action gdrop), checked by
  // the edge function human-pass, which gives the player a 30-minute pass for gry_gdrop_join. games.gdrop_human says
  // who needs it (off / guests / all); the drop state tells the page ("human").
  var DROP_TS_KEY = '0x4AAAAAAGgQsRG3EgAb1woc';
  function dropHumanPass(say) {
    if (say) say('One quick human check…');
    return tsToken(DROP_TS_KEY, 'gdrop').then(function (tok) {
      return freshSession().then(function (s) {
        if (!s || !s.access_token) throw new Error('Your login expired. Reload the page and try again.');
        return fetch(SB_URL + '/functions/v1/human-pass', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok }) });
      });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error((j && j.message) || 'The human check did not pass. Try again, or log on with Discord.'); return j; });
    });
  }
  // payout lines for a Discord tip bot, e.g. "send 12.5 PEPE to P..." for Filippy
  var WP_PAYOUT_TEMPLATE = 'send {amount} PEPE to {address}';   // Filippy's word for PEP
  // Start of the Pepe Guesser reward week (Monday 00:00 UTC), as on the server.
  function wpWeekStart(t) { var d = new Date(t == null ? Date.now() : t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7); }
  function wpTpl() { var t = ''; try { t = localStorage.getItem('wp-payout-template') || ''; } catch (e) {} return t || WP_PAYOUT_TEMPLATE; }
  function wpPayoutLines(sum, tpl) {
    tpl = tpl && tpl.indexOf('{address}') >= 0 && tpl.indexOf('{amount}') >= 0 ? tpl : WP_PAYOUT_TEMPLATE;
    return Object.keys(sum).map(function (a) {
      var amt = String(Math.round(Number(sum[a]) * 100) / 100);
      return tpl.split('{amount}').join(amt).split('{address}').join(a);
    });
  }
  function wpRpc(name, args) { return freshSession().then(function () { return chatRpc(name, args || {}); }); }
  var leafletReady = null;
  function loadLeaflet() {
    if (window.L && window.L.map) return Promise.resolve();
    if (!leafletReady) leafletReady = new Promise(function (res, rej) {
      var dir = BASE + 'games/vendor/leaflet-1.9.4/';
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = dir + 'leaflet.css'; document.head.appendChild(css);
      var sc = document.createElement('script'); sc.src = dir + 'leaflet.js'; sc.onload = res; sc.onerror = function () { leafletReady = null; rej(new Error('The map could not be loaded')); }; document.head.appendChild(sc);
    });
    return leafletReady;
  }
  function flagOf(cc) { return /^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) : ''; }
  function fmtKm(k) { return k == null ? '–' : k < 10 ? k.toFixed(1) + ' km' : Math.round(k).toLocaleString('en-US') + ' km'; }
  // dare: { num, pts } from a fren's shared result (#wp=<num>-<points>). It is only a friendly banner: the
  // number comes from the link, nobody checks it and nothing is paid for it.
  function wheresPepe(dare) {
    if (!dare || typeof dare.num !== 'number' || typeof dare.pts !== 'number' || !(dare.num > 0)) dare = null;   // click handlers pass an event
    var A = openApp('wp', "Pepe Guesser", 'wheres-pepe', function (A) {
      A.body.innerHTML = '<div class="wp"><div class="wp-top"><b class="wp-title">Pepe Guesser</b><span class="wp-streak" hidden></span><span class="grow"></span><span class="wp-clock" aria-live="polite"></span></div>' +
        '<p class="wp-dare" hidden></p><div class="wp-main"><p class="bin-tip">Packing the backpack…</p></div><p class="wp-msg" role="status" aria-live="polite"></p></div>';
      var main = A.body.querySelector('.wp-main'), msg = A.body.querySelector('.wp-msg'), clock = A.body.querySelector('.wp-clock'), streakEl = A.body.querySelector('.wp-streak');
      var T = null, play = null, map = null, pin = null, tick = 0, offset = 0, hintAt = {}, leaveT = 0, warned = false, alive = true, sending = false;
      var say = function (t, bad) { msg.textContent = t || ''; msg.classList.toggle('bad', !!bad); };
      var nextIn = function () { if (!T) return ''; var ms = Date.parse(T.next_at) - (Date.now() + offset); if (ms < 0) ms = 0; var h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return h + ':' + ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2); };
      var stopTick = function () { clearInterval(tick); tick = 0; };
      var countdownOnly = function () { stopTick(); clock.textContent = 'Next Pepe in ' + nextIn(); tick = setInterval(function () { clock.textContent = 'Next Pepe in ' + nextIn(); }, 1000); };
      var dareEl = A.body.querySelector('.wp-dare');
      var paintDare = function (mine) {
        if (!dare || !T) return;
        var n = function (x) { return (x || 0).toLocaleString('en-US'); };
        var s = '🐸 A fren scored <b>' + n(dare.pts) + '/5000</b> on Pepe Guesser #' + dare.num + '.';
        if (dare.num === T.num && mine && mine.num === dare.num) {
          var d = (mine.points || 0) - dare.pts;
          s += d > 0 ? ' You beat them by <b>' + n(d) + '</b> points! 🏆 Send it back.' : d === 0 ? ' A perfect tie. Spooky.' : ' They win this one by ' + n(-d) + '. Revenge tomorrow.';
        } else if (dare.num === T.num) s += ' Same photo, your turn. Beat it!';
        else s += ' That photo is gone, but #' + T.num + ' is waiting. Set a score they have to beat.';
        dareEl.innerHTML = s; dareEl.hidden = false;
      };
      var paintStreak = function () { if (T && T.streak > 0) { streakEl.hidden = false; streakEl.textContent = '🔥 Streak: ' + T.streak + (T.streak === 1 ? ' day' : ' days'); } else streakEl.hidden = true; };

      var load = function () {
        say('');
        return wpRpc('gry_wp_today').then(function (t) {
          T = t; offset = Date.parse(t.now) - Date.now(); paintStreak(); paintDare(null);
          if (!t.live) return closed();
          if (t.mine && t.mine.done) return result(t.mine);
          if (t.mine && !t.mine.done) return start();      // came back to a running guess: the clock kept going
          intro();
        }, function (e) { main.innerHTML = '<p class="bin-tip">' + esc(e.message) + '</p>'; });
      };
      var hostBtn = function () { return T && T.is_host ? '<button type="button" class="app-btn wp-host">Host tools</button>' : ''; };
      var wireHost = function () { var b = main.querySelector('.wp-host'); if (b) b.addEventListener('click', hostTools); };
      var closed = function () {
        countdownOnly();
        main.innerHTML = '<div class="wp-intro"><img src="img/wp-pepe.webp" alt="Pepe the explorer with binoculars" width="180" height="169"><div><h3>Pepe is still packing.</h3><p>No photo today yet. Come back soon!</p>' +
          '<div class="app-row"><button type="button" class="app-btn wp-readme">README.TXT</button>' + hostBtn() + '</div><div class="wp-board"></div></div></div>';
        main.querySelector('.wp-readme').addEventListener('click', wpReadme); wireHost(); board(main.querySelector('.wp-board'));
      };
      var intro = function () {
        countdownOnly();
        var me = whoAmI();
        main.innerHTML = '<div class="wp-intro"><img src="img/wp-pepe.webp" alt="Pepe the explorer with binoculars" width="180" height="169"><div><h3>Pepe Guesser #' + T.num + '</h3>' +
          '<p>Pepe sent a new photo. Where is he? You have <b>2 minutes</b> and <b>one guess</b>. The faster, the more points: 5000 in the first minute, then the continent and the flag show up and the maximum drops.</p>' +
          '<p class="wp-small">Leaving the tab during the guess: one warning, then −1000 each time.</p>' +
          (T.signed_in ? '<div class="app-row"><button type="button" class="app-btn wp-start go">▶ Start</button><button type="button" class="app-btn wp-readme">README.TXT</button>' + hostBtn() + '</div>' +
              (T.verified ? '' : '<p class="wp-small">Playing as a guest (' + esc(me ? me.name : 'guest') + '). <a href="#" class="wp-logon">Log on with Discord</a> for a bold name with a frog in the ranking and bigger PEP rewards.</p>')
            : '<div class="app-row"><button type="button" class="app-btn wp-start go">▶ Start</button><button type="button" class="app-btn wp-readme">README.TXT</button></div><p class="wp-small">No account needed: Start makes a guest player for you (after a quick bot check). Or <a href="#" class="wp-logon">log on with Discord</a> for the ranking and bigger PEP rewards.</p>') +
          '<div class="wp-board"></div></div></div>';
        var s = main.querySelector('.wp-start'); if (s) s.addEventListener('click', start);
        main.querySelectorAll('.wp-logon').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); logOn(); }); });
        main.querySelector('.wp-readme').addEventListener('click', wpReadme); wireHost();
        board(main.querySelector('.wp-board'));
      };
      var start = function () {
        say('Opening the photo…');
        if (REF) countOpen('ref-' + REF + '-start');
        var myNick = function () { try { return localStorage.getItem('pepgry-nick') || localStorage.getItem('pondos-wp-nick') || ''; } catch (e) { return ''; } };
        var nick = myNick();
        freshSession().then(function (sess) {
          if (sess) return sess;
          say('Making you a guest player…');
          return guestSignIn().then(function (s2) { nick = myNick(); return s2; });
        }).then(function () { return Promise.all([wpRpc('gry_wp_start', { p_nick: nick }), loadLeaflet()]); }).then(function (r) {
          play = r[0]; offset = Date.parse(play.now) - Date.now();
          if (play.done) return result(play);
          say(''); playing();
        }, function (e) { say(e.message, true); });
      };
      var elapsed = function () { return (Date.now() + offset - Date.parse(play.started_at)) / 1000; };
      var makeMap = function (box) {
        if (map) { map.remove(); map = null; }
        map = L.map(box, { worldCopyJump: true, minZoom: 1, zoomControl: true, attributionControl: true }).setView([25, 10], 1);
        // Esri World Street Map: place names in English, no key (note the {y}/{x} order). If its tiles fail to load
        // (several errors before any tile arrives, or nothing after 8 s), the map switches to OpenStreetMap's own
        // tiles (local place names). CARTO's free tiles needed an API key, so they are gone.
        var loaded = 0, failed = 0, switched = false, m0 = map;
        // If BOTH tile providers fail (zero tiles ever load, only errors), the
        // tiles are almost certainly blocked by the player's network — a VPN,
        // ad/tracker blocker or a restricted network often block arcgisonline.com
        // and tile.openstreetmap.org. Show a plain note on the map box instead of
        // a silent grey square. It clears the moment any tile loads.
        var noteShown = false;
        var mapBlockedNote = function () {
          if (noteShown || loaded || !map || map !== m0) return; noteShown = true;
          var n = el('div', { class: 'wp-map-blocked', role: 'status' },
            '<b>The map could not load.</b><span>A VPN, ad/tracker blocker or your network is probably blocking the map tile servers (OpenStreetMap / Esri). Turn the VPN or blocker off for this page, then reopen the game. You can still place your pin on the grey map.</span>');
          box.appendChild(n);
        };
        var clearNote = function () { var n = box.querySelector('.wp-map-blocked'); if (n) n.remove(); };
        var tileOk = function () { loaded++; clearNote(); };
        var osm = function () {
          var o = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' });
          var oErr = 0;
          o.on('tileload', tileOk);
          // OSM is the fallback; if it ALSO only errors, the network is blocking tiles.
          o.on('tileerror', function () { oErr++; if (!loaded && oErr >= 3) mapBlockedNote(); });
          setTimeout(function () { if (!loaded) mapBlockedNote(); }, 8000);
          return o;
        };
        var esri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 18, attribution: 'Tiles © <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> · Sources: Esri, HERE, Garmin, USGS, © OpenStreetMap contributors and the GIS user community' });
        var fallback = function () {
          if (switched || map !== m0) return; switched = true;
          m0.removeLayer(esri); osm().addTo(m0);
        };
        esri.on('tileload', tileOk);
        esri.on('tileerror', function () { failed++; if (!loaded && failed >= 3) fallback(); });
        setTimeout(function () { if (!loaded) fallback(); }, 8000);
        esri.addTo(map);
        setTimeout(function () { if (map) map.invalidateSize(); }, 60);
        return map;
      };
      var playing = function () {
        stopTick();
        main.innerHTML = '<div class="wp-play"><div class="wp-photo"><img alt="Today\'s photo: Pepe somewhere in the world" src="' + play.image + '"><button type="button" class="wp-zoom" aria-label="Show the photo bigger">⤢</button></div>' +
          '<div class="wp-side"><div class="wp-hints"><span class="wp-max"></span><span class="wp-h1">🌍 Continent at 1:00</span><span class="wp-h2">🏳️ Flag at 1:30</span></div>' +
          '<div class="wp-map" aria-label="World map: click to put your pin"></div>' +
          '<div class="app-row"><span class="grow wp-pinmsg">Click the map to put your pin.</span><button type="button" class="app-btn wp-guess go" disabled>GUESS!</button></div></div></div>';
        var m = makeMap(main.querySelector('.wp-map')), gb = main.querySelector('.wp-guess'), pm = main.querySelector('.wp-pinmsg');
        pin = null;
        m.on('click', function (e) {
          var ll = e.latlng.wrap();
          if (!pin) pin = L.marker(ll).addTo(m); else pin.setLatLng(ll);
          gb.disabled = false; pm.textContent = 'Pin at ' + ll.lat.toFixed(2) + ', ' + ll.lng.toFixed(2) + '. Move it, or guess.';
        });
        gb.addEventListener('click', function () { guess(false); });
        var ph = main.querySelector('.wp-photo');
        main.querySelector('.wp-zoom').addEventListener('click', function () { ph.classList.toggle('big'); setTimeout(function () { m.invalidateSize(); }, 60); });
        main.querySelector('.wp-photo img').addEventListener('click', function () { ph.classList.toggle('big'); setTimeout(function () { m.invalidateSize(); }, 60); });
        hintAt = {}; paintHints(play);
        var maxEl = main.querySelector('.wp-max');
        var step = function () {
          var el = elapsed(), left = Math.max(0, 120 - el);
          clock.textContent = '⏱ ' + Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2);
          clock.classList.toggle('low', left <= 15);
          maxEl.textContent = 'Max ' + (el < 60 ? 5000 : el < 90 ? 4000 : 3000) + ' pts';
          if (el >= 60 && !hintAt[60]) { hintAt[60] = 1; wpRpc('gry_wp_hint').then(paintHints, function () {}); }
          if (el >= 90 && !hintAt[90]) { hintAt[90] = 1; wpRpc('gry_wp_hint').then(paintHints, function () {}); }
          if (left <= 0) { stopTick(); guess(true); }
        };
        step(); tick = setInterval(step, 250);
      };
      var paintHints = function (h) {
        if (!main.querySelector('.wp-hints')) return;
        if (h.continent) main.querySelector('.wp-h1').innerHTML = '🌍 <b>' + esc(h.continent) + '</b>';
        if (h.country_code) main.querySelector('.wp-h2').innerHTML = '<span class="wp-flag">' + flagOf(h.country_code) + '</span> <b>flag</b>';
      };
      var guess = function (timeUp) {
        if (sending || !play) return; sending = true; stopTick();
        var ll = pin ? pin.getLatLng() : null;
        say(timeUp ? 'Time is up!' : 'Checking…');
        wpRpc('gry_wp_guess', ll ? { p_lat: ll.lat, p_lon: ll.lng } : { p_lat: null, p_lon: null }).then(function (r) {
          sending = false; play = null; r.image = r.image || (main.querySelector('.wp-photo img') || {}).src; say('');
          return wpRpc('gry_wp_today').then(function (t) { T = t; paintStreak(); result(r); }, function () { result(r); });
        }, function (e) { sending = false; say(e.message, true); if (timeUp) setTimeout(load, 12000); });
      };
      var shareText = function (r) {
        // the last line says, without the word "faucet", that good guesses pay a little PEP
        var pts = r.points || 0;
        return "🐸 Pepe Guesser #" + r.num + '\n' + (r.g_lat == null ? '📍 no guess' : '📍 ' + fmtKm(r.km)) + ' · ' + pts.toLocaleString('en-US') + '/5000' +
          (T && T.streak > 1 ? ' · 🔥' + T.streak : '') + '\n🎁 Find the frog, earn a little $PEP. Real Pepecoin, in your pocket\nBeat me: https://pepecoinhub.com/meme/?ref=wp#wp=' + r.num + '-' + pts;
      };
      var result = function (r) {
        countdownOnly(); paintDare(r);
        var a = r.answer || {};
        var img = r.image ? '<div class="wp-photo"><img alt="" src="' + r.image + '"></div>' : '';
        main.innerHTML = '<div class="wp-play wp-done">' + (img || '<div class="wp-photo wp-nophoto"></div>') +
          '<div class="wp-side"><div class="wp-score"><b class="wp-pts">' + (r.points || 0).toLocaleString('en-US') + '</b><span>/ 5000 points</span><span class="wp-km">' + (r.g_lat == null ? 'No guess' : fmtKm(r.km) + ' away') + '</span></div>' +
          '<p class="wp-place">Pepe was at <b>' + esc(a.title || '?') + '</b>, ' + esc(a.country || '') + ' ' + flagOf(a.country_code) + (a.wiki_url ? ' · <a href="' + esc(a.wiki_url) + '" target="_blank" rel="noopener">Wikipedia</a>' : '') + '</p>' +
          '<div class="wp-map"></div>' +
          '<p class="wp-small">Photo: ' + esc(a.credit || '') + ', <a href="' + esc(a.source_url || '#') + '" target="_blank" rel="noopener">' + esc(a.license || 'licence') + '</a>, cropped, Pepe added.' + (r.leaves ? ' Tab left ' + r.leaves + '×.' : '') + '</p>' +
          '<div class="app-row">' + (navigator.share ? '<button type="button" class="app-btn go wp-share">Share…</button>' : '') + '<button type="button" class="app-btn wp-copy">Copy result</button><a class="app-btn wp-x" target="_blank" rel="noopener">Post on X</a><span class="grow"></span><button type="button" class="app-btn wp-readme">README.TXT</button>' + hostBtn() + '</div>' +
          '<div class="wp-reward"></div></div><div class="wp-board"></div></div>';
        main.querySelector('.wp-readme').addEventListener('click', wpReadme); wireHost();
        var txt = shareText(r);
        main.querySelector('.wp-x').href = 'https://x.com/intent/post?text=' + encodeURIComponent(txt);
        main.querySelector('.wp-x').addEventListener('click', function () { passportShare(); });
        var shb = main.querySelector('.wp-share');
        if (shb) shb.addEventListener('click', function () { navigator.share({ text: txt }).then(passportShare, function () {}); });
        main.querySelector('.wp-copy').addEventListener('click', function () {
          var ok = function () { say('Copied. Paste it on Discord or X.'); passportShare(); };
          if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, function () { say('Copy blocked by the browser.', true); }); else say('Copy blocked by the browser.', true);
        });
        loadLeaflet().then(function () {
          var m = makeMap(main.querySelector('.wp-map'));
          if (a.lat == null) return;
          var real = L.latLng(a.lat, a.lon);
          L.marker(real, { title: 'Pepe was here' }).addTo(m).bindTooltip('🐸 Pepe was here', { permanent: true, direction: 'top', offset: [0, -30] });
          if (r.g_lat != null) {
            var g = L.latLng(r.g_lat, r.g_lon);
            L.circleMarker(g, { radius: 7, color: '#b3261e', fillColor: '#ff5a4e', fillOpacity: 1 }).addTo(m).bindTooltip('Your pin', { direction: 'bottom' });
            L.polyline([g, real], { color: '#b3261e', weight: 2, dashArray: '6 6' }).addTo(m);
            m.fitBounds(L.latLngBounds([g, real]).pad(0.3), { maxZoom: 9 });
          } else m.setView(real, 5);
        }, function (e) { say(e.message, true); });
        reward(main.querySelector('.wp-reward'), r);
        board(main.querySelector('.wp-board'));
      };
      var reward = function (box, r) {
        if (r.claim) return rewardBox(box, r, null);
        // the reward rules for this player (Discord or guest), then the form
        wpRpc('gry_wp_rewards').then(function (rw) { rewardBox(box, r, rw); }, function () {
          var rw = T && T.rewards; if (rw) rewardBox(box, r, Object.assign({ verified: T.verified, streak: T.streak, guest_streak: 3, discord_max_day: rw.max_day, budget_left: 1 }, rw));
        });
      };
      var rewardBox = function (box, r, rw) {
        box.className = 'wp-reward wp-faucet';
        var title = '<p class="wp-ftitle">🎁 PEP Faucet <a href="#" class="wp-frules">rules</a></p>';
        var inner = document.createElement('div'); inner.className = 'wp-fbody';
        box.innerHTML = title; box.appendChild(inner);
        box.querySelector('.wp-frules').addEventListener('click', function (e) { e.preventDefault(); wpReadme(); });
        rewardInner(inner, r, rw, box);
      };
      var rewardInner = function (box, r, rw, outer) {
        if (r.claim) {
          box.innerHTML = '<div class="wp-claim"><b>🎁 ' + r.claim.pep + ' PEP</b> ' + (r.claim.status === 'paid' ? 'paid ✓ <a href="https://pepeblocks.com/tx/' + esc(r.claim.txid) + '" target="_blank" rel="noopener">see the transaction</a>' : r.claim.status === 'held' ? 'on hold: the host is checking it' : 'waiting for the weekly payout') + '</div>';
          return;
        }
        if (!rw.open) { box.innerHTML = '<p class="wp-small">PEP rewards are paused right now.</p>'; return; }
        var pep = Math.min(rw.max_day, Math.floor((r.points || 0) / 50) * rw.per_50);
        if (pep <= 0) { box.innerHTML = '<p class="wp-small">No PEP reward this time: it starts at 50 points.</p>'; return; }
        if (rw.budget_left <= 0) { box.innerHTML = '<p class="wp-small">🎁 This week\'s PEP budget is used up. More next week!</p>'; return; }
        var discordLink = ' <a href="#" class="wp-logon">Log on with Discord</a>';
        var wire = function () { var l = box.querySelector('.wp-logon'); if (l) l.addEventListener('click', function (e) { e.preventDefault(); logOn(); }); };
        if (!rw.verified && rw.streak < rw.guest_streak) {
          box.innerHTML = '<p class="wp-small" style="margin:0">Guest rewards start on <b>day ' + rw.guest_streak + ' of your streak</b> (you are on day ' + rw.streak + '). Come back tomorrow! Or' + discordLink + ' for up to ' + rw.discord_max_day + ' PEP from day one.</p>';
          wire(); return;
        }
        box.innerHTML = '<form class="wp-claim"><b>🎁 Your reward: up to ' + pep + ' PEP</b><span class="wp-small">' + (rw.verified ? '' : 'Guest reward: one per network a day.' + discordLink + ' for up to ' + rw.discord_max_day + ' PEP. ') +
          'Paid once a week by the host from the host\'s own wallet. Leave only an address: never a seed phrase or a password.' +
          (rw.budget_left > 0 ? ' Left in this week\'s budget: ' + Math.floor(rw.budget_left).toLocaleString('en-US') + ' PEP.' : '') + '</span>' +
          '<span class="app-row"><input class="ac-in wp-addr" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your PEP address" placeholder="Your PEP address (P…)"><button type="submit" class="app-btn">Claim</button></span></form>';
        var f = box.querySelector('form'), inp = f.querySelector('.wp-addr');
        try { inp.value = localStorage.getItem('pondos-wp-addr') || ''; } catch (e) {}
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var ad = inp.value.replace(/\s+/g, '');
          addrVerdict(ad).then(function (v) {
            if (!v || v[0] !== 'ok') { say(v ? v[1] : 'Paste your PEP address first.', true); return; }
            try { localStorage.setItem('pondos-wp-addr', ad); } catch (err) {}
            wpRpc('gry_wp_claim', { p_address: ad }).then(function (c) {
              r.claim = { pep: c.pep, status: 'open' }; reward(outer, r); say('Claimed. It goes out with the weekly payout.');
            }, function (err) { say(err.message, true); });
          });
        });
      };
      var board = function (box) {
        if (!box) return;
        box.innerHTML = '<div class="tabs98 wp-tabs" role="tablist"><button type="button" role="tab" aria-selected="true" data-s="day">Today</button><button type="button" role="tab" aria-selected="false" data-s="week">This week</button><button type="button" role="tab" aria-selected="false" data-s="last7">7 days</button></div><ol class="wp-top10"><li class="wp-small">Loading…</li></ol>' + whoLegend();
        wireLegend(box);
        var ol = box.querySelector('ol');
        var show = function (s) {
          box.querySelectorAll('[data-s]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-s') === s)); });
          wpRpc('gry_wp_top', { p_scope: s }).then(function (rows) {
            ol.innerHTML = rows.length ? rows.map(function (x) { return '<li><span>' + who(x.nick, x.verified !== false, x.id) + hostHidden(x) + '</span><b>' + Number(x.points).toLocaleString('en-US') + '</b></li>'; }).join('')
              : '<li class="wp-small">Nobody yet. Be the first!</li>';
          }, function () { ol.innerHTML = '<li class="wp-small">The ranking could not be loaded.</li>'; });
        };
        box.querySelectorAll('[data-s]').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-s')); }); });
        show('day');
        var cnt = document.createElement('p'); cnt.className = 'wp-small wp-count'; box.appendChild(cnt);
        wpRpc('gry_wp_count').then(function (c) {
          if (c && c.players) cnt.textContent = '🐸 ' + c.players + (c.players === 1 ? ' player' : ' players') + ' today (' + c.discord + ' on Discord)';
        }, function () {});
      };
      // leaving during a guess: hiding the tab, or moving focus out of the page (another window, the browser's
      // side panel such as an image search). A short blink under 2 s, like a notification, does not count.
      var away = function () { return document.hidden || !document.hasFocus(); };
      var onVis = function () {
        if (!play || play.done) return;
        if (away()) { if (leaveT > 0) return; clearTimeout(leaveT); leaveT = setTimeout(function () { if (!away() || !play || play.done) { leaveT = 0; return; } leaveT = -1; wpRpc('gry_wp_leave').then(function (x) { play.leaves = x.leaves; }, function () {}); }, 2000); }
        else {
          if (leaveT === -1) { say(play.leaves <= 1 && !warned ? '👀 Pepe saw you leave! Next time it costs 1000 points.' : '👀 You left the game: −1000 points.', true); warned = true; }
          clearTimeout(leaveT); leaveT = 0;
        }
      };
      document.addEventListener('visibilitychange', onVis);
      window.addEventListener('blur', onVis);
      window.addEventListener('focus', onVis);
      A.stop = function () { alive = false; stopTick(); clearTimeout(leaveT); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('blur', onVis); window.removeEventListener('focus', onVis); if (map) { map.remove(); map = null; } };
      load();
    }, 1100);
    if (window.innerWidth > 760) { A.host.style.top = '12px'; A.host.style.setProperty('--app-top', '12px'); }
    return A;
  }
  // Host tools: approve the robot's puzzles before they go live, and pay the PEP rewards
  function hostTools() {
    openApp('wp-host', "Pepe Guesser - Host tools", 'wheres-pepe', function (A) {
      A.body.innerHTML = '<div class="tabs98" role="tablist"><button type="button" role="tab" aria-selected="true" data-t="q">Photo queue</button><button type="button" role="tab" aria-selected="false" data-t="p">Payouts</button></div><div class="wp-hostbody"></div><p class="wp-msg" role="status"></p>';
      var body = A.body.querySelector('.wp-hostbody'), msg = A.body.querySelector('.wp-msg');
      var say = function (t, bad) { msg.textContent = t || ''; msg.classList.toggle('bad', !!bad); };
      var queue = function () {
        body.innerHTML = '<p class="wp-small">Loading…</p>';
        wpRpc('gry_wp_host_queue').then(function (rows) {
          if (!rows.length) { body.innerHTML = '<p class="wp-small">The queue is empty. The robot adds new photos every morning (05:23 UTC).</p>'; return; }
          body.innerHTML = '<p class="wp-small">Approved photos go live one per day, oldest approval first. Only you can see this list.</p><ul class="wp-queue">' + rows.map(function (q) {
            return '<li data-id="' + q.id + '"><button type="button" class="wp-thumb" aria-label="Show the photo">🖼️ Show photo</button><div><b>' + esc(q.title) + '</b>, ' + esc(q.country) + ' · ' + esc(q.continent) +
              '<br><span class="wp-small">' + (q.status === 'pending' ? '⏳ waiting for you' : q.day ? '📅 live on ' + q.day : '✓ approved, waiting for its day') + ' · <a href="https://www.openstreetmap.org/?mlat=' + q.lat + '&mlon=' + q.lon + '#map=12/' + q.lat + '/' + q.lon + '" target="_blank" rel="noopener">map</a>' +
              (q.wiki_url ? ' · <a href="' + esc(q.wiki_url) + '" target="_blank" rel="noopener">wiki</a>' : '') + ' · <a href="' + esc(q.source_url) + '" target="_blank" rel="noopener">' + esc(q.license) + '</a></span></div>' +
              (q.day ? '' : '<span class="wp-dec">' + (q.status === 'pending' ? '<button type="button" class="app-btn" data-ok="1">✓ Approve</button>' : '') + '<button type="button" class="app-btn" data-ok="0">✗ Reject</button></span>') + '<div class="wp-qimg"></div></li>';
          }).join('') + '</ul>';
          body.querySelectorAll('.wp-queue li').forEach(function (li) {
            var id = +li.getAttribute('data-id');
            li.querySelector('.wp-thumb').addEventListener('click', function () {
              var box = li.querySelector('.wp-qimg'); if (box.innerHTML) { box.innerHTML = ''; return; }
              box.textContent = 'Loading…';
              wpRpc('gry_wp_host_image', { p_id: id }).then(function (src) { box.innerHTML = src ? '<img alt="" src="' + src + '">' : 'No picture.'; }, function (e) { box.textContent = e.message; });
            });
            li.querySelectorAll('[data-ok]').forEach(function (b) {
              b.addEventListener('click', function () {
                wpRpc('gry_wp_host_decide', { p_id: id, p_ok: b.getAttribute('data-ok') === '1' }).then(function () { say(b.getAttribute('data-ok') === '1' ? 'Approved.' : 'Rejected: the robot will find another one.'); queue(); }, function (e) { say(e.message, true); });
              });
            });
          });
        }, function (e) { body.innerHTML = '<p class="wp-small">' + esc(e.message) + '</p>'; });
      };
      var payouts = function () {
        body.innerHTML = '<p class="wp-small">Loading…</p>';
        wpRpc('gry_wp_host_claims').then(function (d) {
          // Finished weeks are a fixed list (no new rewards can join them); this week's rewards wait until Monday.
          var wk0 = wpWeekStart(), allOpen = d.claims.filter(function (c) { return c.status === 'open'; }), sum = {};
          var open = allOpen.filter(function (c) { return new Date(c.at).getTime() < wk0; }), running = allOpen.filter(function (c) { return new Date(c.at).getTime() >= wk0; });
          var runPep = Math.round(running.reduce(function (t, c) { return t + Number(c.pep); }, 0) * 100) / 100;
          var weeks = {}; open.forEach(function (c) { weeks[wpWeekStart(c.at)] = 1; });
          var weekNames = Object.keys(weeks).sort().map(function (w) { return new Date(+w).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); });
          open.forEach(function (c) { sum[c.address] = Math.round(((sum[c.address] || 0) + Number(c.pep)) * 100) / 100; });
          var total = Object.keys(sum).reduce(function (t, k) { return t + sum[k]; }, 0);
          var st = d.settings;
          body.innerHTML = '<h4 class="wp-h">To pay · ' + (weekNames.length ? 'week of ' + weekNames.join(', ') + ' (finished, fixed list)' : 'no finished week waiting') + ': ' + open.length + ' claims, ' + Object.keys(sum).length + ' addresses, ' + total.toLocaleString('en-US') + ' PEP</h4>' +
            '<p class="wp-small">This week so far: ' + running.length + ' claims, ' + runPep.toLocaleString('en-US') + ' PEP. It is still changing and moves up here on Monday 00:00 UTC (' + new Date(wk0 + 7 * 864e5).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }) + ' your time).</p>' +
            '<p class="wp-small">Budget left this week: <b>' + Number(d.budget_left).toLocaleString('en-US') + ' PEP</b>. ⚠ marks are worth a look before you pay; Hold keeps a reward out of the payout.</p>' +
            (open.length ? '<h4 class="wp-h">💚 Pay with Haze Wallet</h4><p class="wp-small">One payment to every address on the list (up to 200, at least 1 PEP each). It opens in the LAN Party chat: you check the list and the network fee, then approve in Haze. After 2 confirmations these rewards are marked as paid with the transaction id, by themselves.</p>' +
              '<div class="app-row"><button type="button" class="app-btn wp-haze">💚 Pay with Haze</button></div>' +
              '<h4 class="wp-h">Copy the list</h4><p class="wp-small">One line per address: address,amount. Paste it into a spreadsheet, a wallet with multi-send, or keep it as the week\'s record.</p>' +
              '<textarea class="sc-in wp-csv" rows="4" readonly></textarea><div class="app-row"><button type="button" class="app-btn wp-copycsv">Copy address,amount</button></div>' +
              '<h4 class="wp-h">Pay with the tip bot</h4><p class="wp-small">Tap <b>Copy</b>, paste it to the bot (e.g. Filippy in a DM), then tap <b>Paid</b>. One line per address.</p>' +
              '<ol class="wp-bot">' + wpPayoutLines(sum, wpTpl()).map(function (l, i) { var a = Object.keys(sum)[i]; return '<li data-a="' + esc(a) + '"><code>' + esc(l) + '</code><button type="button" class="app-btn" data-copy>Copy</button><button type="button" class="app-btn" data-paid>Paid</button></li>'; }).join('') + '</ol>' +
              '<details class="wp-tplbox"><summary class="wp-small">Bot command pattern</summary><div class="app-row"><input class="ac-in wp-tpl" type="text" spellcheck="false" aria-label="Bot command pattern"><button type="button" class="app-btn wp-tplsave">Save</button></div><p class="wp-small">{amount} and {address} are filled in.</p></details>' +
              '<h4 class="wp-h">All open rewards</h4>' : '') +
            '<ol class="wp-claims">' + d.claims.map(function (c) {
              var fl = [];
              if (!c.verified) fl.push('guest');
              if (c.other_players_on_address) fl.push('⚠ address used by ' + c.other_players_on_address + ' other player(s)');
              if (c.accounts_on_network > 1) fl.push('⚠ ' + c.accounts_on_network + ' accounts on one network');
              if (c.secs != null && c.secs < 5 && c.points > 4700) fl.push('⚠ ' + c.points + ' pts in ' + c.secs + ' s');
              return '<li data-id="' + c.id + '"><span>' + esc(c.nick) + (c.verified ? ' ✓' : '') + ' · #' + c.num + ' · ' + c.points + ' pts · <b>' + c.pep + ' PEP</b><br><code>' + esc(c.address) + '</code>' + (fl.length ? '<br><b class="bad">' + fl.join(' · ') + '</b>' : '') + '</span><button type="button" class="app-btn" data-hold="' + (c.status === 'held' ? 0 : 1) + '">' + (c.status === 'held' ? 'Release' : 'Hold') + '</button></li>'; }).join('') + '</ol>' +
            (open.length ? '<p class="wp-small">1. Send from your own wallet: in Pepecoin Core, the Send tab, one recipient per address (Add Recipient), the amounts from the list. Or in the console: <code>sendmany ""</code> followed by the list. 2. Check the total before you confirm. 3. Paste the transaction id here and mark the rewards as paid.</p>' +
              '<h4 class="wp-h">Or all at once from Pepecoin Core (sendmany)</h4>' +
              '<textarea class="sc-in wp-many" rows="3" readonly></textarea><div class="app-row"><button type="button" class="app-btn wp-copymany">Copy the list</button><input class="ac-in wp-txid" type="text" spellcheck="false" placeholder="Transaction id (64 characters)" aria-label="Transaction id"><button type="button" class="app-btn wp-paid">Mark as paid</button></div>' : '<p class="wp-small">Nothing to pay right now.</p>') +
            '<h4 class="wp-h">Settings</h4><form class="app-row wp-set"><label>PEP per 50 pts <input class="ac-in" name="a" type="number" step="0.01" min="0" value="' + st.per_50 + '"></label>' +
              '<label>Discord: max a day <input class="ac-in" name="b" type="number" min="0" value="' + st.max_day + '"></label><label>a week <input class="ac-in" name="c" type="number" min="0" value="' + st.max_week + '"></label>' +
              '<label>Guests: max a day <input class="ac-in" name="e" type="number" min="0" value="' + st.guest_max_day + '"></label><label>a week <input class="ac-in" name="f" type="number" min="0" value="' + st.guest_max_week + '"></label>' +
              '<label>from streak day <input class="ac-in" name="g" type="number" min="1" max="30" value="' + st.guest_streak + '"></label>' +
              '<label>Budget for all, a week <input class="ac-in" name="h" type="number" min="0" value="' + st.week_budget + '"></label>' +
              '<label><input type="checkbox" name="d"' + (st.open ? ' checked' : '') + '> Rewards on</label><button type="submit" class="app-btn">Save</button></form>' +
            (d.paid.length ? '<h4 class="wp-h">Last payouts</h4><ul class="wp-paidlist">' + d.paid.map(function (p) { return '<li>' + new Date(p.at).toLocaleDateString() + ' · ' + p.n + ' claims · ' + p.pep + ' PEP · ' + (p.txid ? '<a href="https://pepeblocks.com/tx/' + esc(p.txid) + '" target="_blank" rel="noopener">' + esc(p.txid.slice(0, 12)) + '…</a>' : 'tip bot, all so far') + '</li>'; }).join('') + '</ul>' : '');
          var many = body.querySelector('.wp-many');
          if (many) {
            many.value = JSON.stringify(sum);
            var copyBox = function (box) { box.select(); if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(function () { say('Copied.'); }, function () { say('Select the text and copy it.', true); }); };
            body.querySelector('.wp-copymany').addEventListener('click', function () { copyBox(many); });
            var csv = body.querySelector('.wp-csv');
            csv.value = Object.keys(sum).map(function (a) { return a + ',' + String(Math.round(sum[a] * 100) / 100); }).join('\n');
            body.querySelector('.wp-copycsv').addEventListener('click', function () { copyBox(csv); });
            var hz = body.querySelector('.wp-haze');
            // A player with two addresses this week: the server names them; the host may confirm paying all of their
            // rewards to their newest address (owner, 2026-11-23).
            var payHaze = function (merge) {
              hz.disabled = true; say('Preparing the Haze payout…');
              var old = body.querySelector('.wp-merge'); if (old) old.remove();
              wpRpc('gry_wp_host_haze_payout', { p_ids: open.map(function (c) { return c.id; }), p_merge: !!merge }).then(function (r) {
                say('Haze payout ready: ' + r.addresses + ' addresses, ' + r.pep + ' PEP. Opening the LAN Party chat to review it…'); lanReviewGroup(r.id);
              }, function (e) {
                hz.disabled = false; var m = String(e.message || '');
                if (/^TWO_ADDRESSES:/.test(m)) {
                  say(m.replace(/^TWO_ADDRESSES:\s*/, ''), true);
                  var box = el('div', { class: 'app-row wp-merge' }, '<button type="button" class="app-btn">I know. Pay their rewards to the newest address</button>');
                  hz.parentNode.after(box); box.querySelector('button').addEventListener('click', function () { payHaze(true); });
                  return;
                }
                say(m + (/already waiting/.test(m) ? ' Open the LAN Party chat: Community drops → Review payout.' : ''), true);
              });
            };
            hz.addEventListener('click', function () { payHaze(false); });
            var tpl = body.querySelector('.wp-tpl');
            tpl.value = wpTpl();
            body.querySelector('.wp-tplsave').addEventListener('click', function () { try { localStorage.setItem('wp-payout-template', tpl.value); } catch (e) {} payouts(); });
            body.querySelectorAll('.wp-bot li').forEach(function (li) {
              var line = li.querySelector('code').textContent, a = li.getAttribute('data-a');
              li.querySelector('[data-copy]').addEventListener('click', function (ev) {
                var b = ev.currentTarget, done = function () { b.textContent = 'Copied ✓'; li.classList.add('is-copied'); };
                if (navigator.clipboard) navigator.clipboard.writeText(line).then(done, function () { say('Hold the line and copy it by hand.', true); });
                else say('Hold the line and copy it by hand.', true);
              });
              li.querySelector('[data-paid]').addEventListener('click', function () {
                var ids = open.filter(function (c) { return c.address === a; }).map(function (c) { return c.id; });
                wpRpc('gry_wp_host_paid', { p_ids: ids, p_txid: '' }).then(function (n) { say(n + ' reward(s) marked as paid.'); payouts(); }, function (e) { say(e.message, true); });
              });
            });
            body.querySelector('.wp-paid').addEventListener('click', function () {
              var tx = body.querySelector('.wp-txid').value.trim();
              wpRpc('gry_wp_host_paid', { p_ids: open.map(function (c) { return c.id; }), p_txid: tx }).then(function (n) { say(n + ' claims marked as paid.'); payouts(); }, function (e) { say(e.message, true); });
            });
          }
          body.querySelectorAll('[data-hold]').forEach(function (b) {
            b.addEventListener('click', function () { wpRpc('gry_wp_host_hold', { p_id: +b.closest('li').getAttribute('data-id'), p_hold: b.getAttribute('data-hold') === '1' }).then(payouts, function (e) { say(e.message, true); }); });
          });
          body.querySelector('.wp-set').addEventListener('submit', function (e) {
            e.preventDefault(); var f = e.target;
            wpRpc('gry_wp_host_settings2', { p: { per_50: +f.a.value, max_day: +f.b.value, max_week: +f.c.value, open: f.d.checked, guest_max_day: +f.e.value, guest_max_week: +f.f.value, guest_streak: +f.g.value, week_budget: +f.h.value } }).then(function () { say('Saved.'); }, function (err) { say(err.message, true); });
          });
        }, function (e) { body.innerHTML = '<p class="wp-small">' + esc(e.message) + '</p>'; });
      };
      A.body.querySelectorAll('[data-t]').forEach(function (b) {
        b.addEventListener('click', function () { A.body.querySelectorAll('[data-t]').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); }); say(''); if (b.getAttribute('data-t') === 'q') queue(); else payouts(); });
      });
      queue();
    }, 820);
  }

  // ---------- Frog Mail: the Pond Gazette, a weekly paper in a mailbox in the tray ----------
  var MAIL_ISSUE = 13, MAIL_KEY = 'pondos-mail-read';
  var WP_LAUNCH = Date.parse('2026-11-03T00:00:00Z');   // Pepe Guesser opens for everyone (the Gazette and the PEP-TV ad count down to it)
  function launchText() {
    var ms = WP_LAUNCH - Date.now();
    if (ms <= 0) return '🟢 <b>It\'s live!</b> A new Pepe every day at 00:00 UTC.';
    var d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
    var at = new Date(WP_LAUNCH).toLocaleString('en-US', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
    return '⏳ Starts in <b class="gz-clock">' + (d ? d + 'd ' : '') + h + 'h ' + ('0' + m).slice(-2) + 'm ' + ('0' + sec).slice(-2) + 's</b> (' + at + ' your time)';
  }
  function mailRead() { try { return +(localStorage.getItem(MAIL_KEY) || -1) >= gzLatest(); } catch (e) { return false; } }
  function paintMail() {
    var gz = !mailRead() ? 1 : 0, lt = (letterBox && letterBox.unread) || 0, n = gz + lt;
    var t = lt ? 'Frog Mail: ' + lt + (lt === 1 ? ' new letter' : ' new letters') + ' for you' : gz ? 'Frog Mail: 1 unread, a new Pond Gazette' : 'Frog Mail';
    document.querySelectorAll('.tray-mail').forEach(function (b) { b.classList.toggle('has-mail', n > 0); b.title = t; b.setAttribute('aria-label', b.title); });
    document.querySelectorAll('.mail-new').forEach(function (e) { e.hidden = !n; e.textContent = n + ' new'; });
  }
  // Letters from visitors to the site owner. Anyone can write (guests after one quick bot check),
  // only the owner's Discord account can read them (games.owners on the server).
  var letterBox = null;   // the owner's last inbox answer, or null for everyone else
  function checkLetters() {
    var s = sbSession(); if (!s || !s.discord) { letterBox = null; return Promise.resolve(null); }
    return rpc('gry_letters', { p_limit: 200 }).then(function (j) { letterBox = j && j.letters ? j : null; paintMail(); return letterBox; }, function () { return null; });
  }
  if (mainEl) setTimeout(checkLetters, 1500);
  // Issue #13 (Saturday 21 Nov 2026): the last day of Pepe Guesser week 1 (4 frens can still win), the first Crown Breaker,
  // the small ads right under it (a joke today; one day frens will remember them), and a light-or-dark poll (gz13_theme). (#12 is the Newsroom special; Newsroom issues continue at #14.)
  // The kingslayer box prints only once GZ13_KS has a name (checked in Supabase: pk_kings + passport_badges).
  var GZ13_KS = { nick: 'PepeChad', id: '86c71e16-a2a8-467a-9a37-c2dc6b6400ee', stamp: true, avatar: false };
  function gazette13() {
    var wk = [['Lemon', 29996], ['PepeChad', 29820], ['Grandma_Toad', 28751], ['cHaY', 27735], ['Maatsu', 24557]];
    var gap = function (x) { return x[1] === wk[0][1] ? 'leads' : fmt.int(wk[0][1] - x[1]) + ' behind'; };
    var ks = GZ13_KS.nick ? '<section class="gz-wp"><p class="gz-kick">Pond King</p><h4>🗡️ The first Crown Breaker</h4>' +
      '<div class="gz-wpbox"><img src="passport-assets/crown-breaker.webp" alt="The Crown Breaker stamp" width="110" height="110"><div>' +
      '<p>Remember the reign record from issue #11? Dissection\'s 13 lasted two days. Then the editor himself sat on the throne for <b>13 hours</b> and beat back <b>18 challengers</b>. Embarrassing, frankly. Somebody had to do something.</p>' +
      '<p>On Saturday at 05:19 UTC somebody did: ' + who(GZ13_KS.nick, true, GZ13_KS.id) + ' took the crown, logged in with Discord this time, and became the <b>first frog ever to earn the Crown Breaker stamp</b>' +
      (GZ13_KS.avatar ? ', and the <b>Crown Breaker Knight</b> avatar is already on.' : '. The <b>Crown Breaker Knight</b> avatar is waiting in the Avatar Maker.') + ' The editor salutes you. Through gritted teeth.</p>' +
      '<p>And he is not done: tomorrow he chases Lemon for the Pepe Guesser title, <b>176 points</b> behind. A crown on Saturday, a trophy on Sunday?</p></div></div>' +
      '<p class="gz-avarow"><img src="avatar-assets/thumbs/special_crown_breaker.webp" alt="The Crown Breaker Knight avatar" width="72" height="72"><span>The Crown Breaker Knight: wanted, one brave fren. Found!</span></p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-king">Challenge the Pond King →</button><button type="button" class="app-btn gz-pass">Open your Fren Passport</button></div></section>' : '';
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #13</span><span>Price: 0 PEP</span><span>Weekend edition</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">Final day</p><h4>Tomorrow decides it: 4 frens can still win week 1</h4>' +
      '<p>Pepe Guesser week 1 ends when <b>Sunday 22 November</b> ends, at <b>23:59 UTC</b>. One photo left, up to <b>5,000 points</b>, and <b>5,000 PEP</b> for the Weekly Champion.</p>' +
      '<p>The board as the presses rolled on Saturday evening (UTC):</p>' +
      '<ol class="gz-top5">' + wk.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span>' + fmt.int(x[1]) + ' · ' + gap(x) + '</span></li>'; }).join('') + '</ol>' +
      '<p><b>Lemon</b> leads by just 176 points. <b>PepeChad</b> needs one good pin, <b>Grandma_Toad</b> one great pin, and <b>cHaY</b> a near-perfect day and a little luck. Maatsu is more than one photo away, so it is a four-frog race.</p>' +
      '<p>And remember: <b>a tie at the top means no winner</b>. Every point counts. Today\'s photo still counts too, so if you have not played it yet, go.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s photo →</button><button type="button" class="app-btn gz-hof">Hall of Fame</button></div></section>' +
      ks +
      '<section class="gz-small"><p class="gz-kick">Classifieds</p><h4>Small ads</h4>' +
      '<p>Lost: one fly, answers to Gary. Last seen near the reeds. Reward: a slightly smaller fly.</p>' +
      '<p>In search of a hat that fits a frog head. Not a bucket. I have tried the bucket.</p>' +
      '<p>Leaf for rent, quiet neighbours, view of the water. No toads, the landlord had a bad experience.</p>' +
      '<p>Yeet coach available. 3000 m guaranteed or your gravity back.</p>' +
      '<p>Pickaxe, barely used. The miner found Pepe Miner and never went outside again.</p>' +
      '<p>Anyone seen my seed phrase? Joking. Never share it. This ad was a test and you passed.</p>' +
      '<p>Diamond hands, two pairs, never sold. Not for sale. Obviously.</p></section>' +
      '<section class="gz-pollsec"><p class="gz-kick">Pond Poll</p><h4>Light or dark? Settle it.</h4>' +
      '<p>PondOS has both: the classic grey Windows 98 look and a dark mode for night owls. The editor wants to know which one you actually use, so he knows which one to polish first.</p>' +
      '<div class="gz-poll" data-poll="gz13_theme" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div>' +
      '<p class="gz-fine">One vote per account; guests one per network. The poll closes on Sunday 29 November, 00:00 UTC.</p></section>' +
      '<p class="gz-foot">Good luck tomorrow, frens. See you in the pond. 🐸 The Editor</p></article>';
  }
  // Issue #11 (Thursday 19 Nov 2026): Dissection's 13-defense Pond King record, the guest kingslayer and the Crown Breaker
  // stamp, Naux finds all 12 secrets (+ Jack's letter), the new-game poll (15 YES opens Pepe Gold Hook), Pepe Guesser week 1
  var GZ11_KING = { bg: 'bg_snow', hat: 'hat_crown', eyes: 'eyes_angry', mouth: 'mouth_tongue', special: 'special_king', clothing: 'clothing_blue', accessory: 'accessory_none', schema_version: 2 };
  var GZ11_NAUX = { bg: 'bg_night', hat: 'hat_none', eyes: 'eyes_classic', mouth: 'mouth_flat', special: 'special_vampire', clothing: 'clothing_black_hoodie', accessory: 'accessory_none', schema_version: 2 };
  function gazette11() {
    var ava = function (k, nick) { return '<span class="gz-ava" data-ava="' + k + '" data-nick="' + esc(nick) + '"></span>'; };
    var wk = [['Lemon', 14996], ['cHaY', 14985], ['PepeChad', 14954], ['Grandma_Toad', 13973], ['Maatsu', 13276]];
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #11</span><span>Price: 0 PEP</span><span>Thursday edition</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">New record</p><h4>👑 13 in a row! The longest reign the pond has ever seen</h4>' +
      '<div class="gz-wpbox gz-who-box">' + ava('king', 'Dissection') + '<div>' +
      '<p>' + who('Dissection', true, '14eb7cf5-3b89-4a6f-aa51-86d7dd1bef81') + ' sat on the Pond King throne for about <b>12 and a half hours</b> on Wednesday and beat back <b>13 challengers in a row</b>. Thirteen!</p>' +
      '<p>Honestly, the editor is amazed. When we made Long Live the King for 10 defenses, we thought it would take weeks. It took one day. The king even got his own crown-wearing <b>King Fren</b> avatar for it, and he wears it well.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-king">Challenge the Pond King →</button></div></section>' +
      '<section class="gz-wp"><p class="gz-kick">The kingslayer</p><h4>Who took the crown? A guest!</h4>' +
      '<div class="gz-wpbox"><img src="passport-assets/crown-breaker.webp" alt="The Crown Breaker stamp" width="110" height="110"><div>' +
      '<p>At 21:19 UTC the reign ended. The frog who did it was <b>ContractileProteins</b>, and we checked twice: a <b>guest</b>, no Discord, no Passport. What a pity. A deed like that deserves a stamp.</p>' +
      '<p>So it inspired a brand new one: 🗡️ <b>Crown Breaker</b>. End the reign of a king with <b>13 or more defenses</b> while logged in with Discord, and the stamp plus the <b>Crown Breaker Knight</b> avatar are yours. Only for frens with a Passport. Guests, you know what to do.</p></div></div>' +
      '<p class="gz-avarow"><img src="avatar-assets/thumbs/special_crown_breaker.webp" alt="The Crown Breaker Knight avatar" width="72" height="72"><span>The Crown Breaker Knight: wanted, one brave fren.</span></p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-pass">Open your Fren Passport →</button><button type="button" class="app-btn gz-king2">Pond King</button></div></section>' +
      '<section class="gz-cover"><p class="gz-kick">Secret hunters</p><h4>All 12 secrets: Naux did it first</h4>' +
      '<div class="gz-wpbox gz-who-box">' + ava('naux', 'Naux') + '<div>' +
      '<p>' + who('Naux', true, '009cb648-7f07-4632-a147-0b6206e5065d') + ' is the first fren to find <b>all 12 secrets</b> hidden in PondOS. Lemon is a couple of hours behind and will probably join him any minute now.</p>' +
      '<p><b>Congratulations!</b> Especially for you two, and for every other puzzle fan: something special is on the way. A few more brain teasers. Better keep your eyes open.</p></div></div>' +
      '<figure class="gz-letter"><p class="gz-letter-from"><b>Jack</b> ✓ <span class="gz-letter-ok">🖨️ OK to print</span></p>' +
      '<blockquote>you rock Fren! Secrets are really hard to find for a non tech-fren!</blockquote><figcaption>18 November, 11:00</figcaption></figure>' +
      '<p><b>The editor replies:</b> Thank you, Jack! Hard is the point. But a secret nobody finds is no fun either, so the next ones will not all need a tech degree. 🐸</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button></div></section>' +
      '<section class="gz-pollsec"><p class="gz-kick">Pond Poll</p><h4>Do you want a new game?</h4>' +
      '<p>Something new is waiting in the back room. <b>15 YES votes and it opens for everyone, automatically.</b> No waiting for the editor: the 15th YES unlocks it.</p>' +
      '<p class="gz-ng"></p>' +
      '<div class="gz-poll" data-poll="gz11_new_game" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div>' +
      '<p class="gz-fine">One vote per account; guests one per network. The poll closes on Thursday 26 November, 00:00 UTC.</p></section>' +
      '<section class="gz-market"><p class="gz-kick">Pepe Guesser, week 1</p><h4>11 points. That is the gap at the top.</h4>' +
      '<p>Three days of seven are done (Wednesday night, UTC) and the race is tight:</p>' +
      '<ol class="gz-top5">' + wk.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span>' + fmt.int(x[1]) + '</span></li>'; }).join('') + '</ol>' +
      '<p>Remember what is on the line: <b>5,000 PEP for the Weekly Champion.</b> A tie at the top has no winner, so every point counts.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s photo →</button><button type="button" class="app-btn gz-hof">Hall of Fame</button></div></section>' +
      '<p class="gz-foot">See you in the pond. 🐸 The Editor</p></article>';
  }
  // Issue #10 (Tuesday 17 Nov 2026): the official start, 10 secrets already found, a hooked reader with QR cards,
  // Pond Dominator gone for week 1 on day 2, and the new duels (Pond King loved, Three Lilies underrated)
  function gazette10() {
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #10</span><span>Price: 0 PEP</span><span>Day 2 edition</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">It\'s official</p><h4>🐸 We are LIVE!</h4>' +
      '<div class="gz-wpbox"><img src="img/happy.webp" alt="A happy Pepe" width="110" height="110"><div>' +
      '<p>The beta is over. Stamps count, the Pepe Guesser season is running and the Hall of Fame has opened its books. From now on, everything you do in the pond goes on the record.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-pass">Open your Fren Passport →</button><button type="button" class="app-btn gz-wpgo">Play today\'s Pepe Guesser</button></div></section>' +
      '<section class="gz-wp"><p class="gz-kick">Rumour mill</p><h4>10 secrets found already?!</h4>' +
      '<div class="gz-wpbox"><img src="img/pepe-search.webp" alt="Pepe with a magnifying glass" width="110" height="96"><div>' +
      '<p>Word in the pond is that some lunatics have already dug up <b>10 of the secrets</b> hidden in PondOS. On day two.</p>' +
      '<p>The editorial office is in despair: at this pace we will have to invent more of them. More secrets, that is. We have enough lunatics.</p></div></div>' +
      '<p class="gz-fine">Still no list, still no hints. Poke at things. Read the fine print. Stay up late.</p></section>' +
      '<section class="gz-letters"><p class="gz-kick">Heard in LAN Party</p><h4>“I\'m hooked on one of your games”</h4>' +
      '<figure class="gz-reddit gz-discord"><p class="gz-rd-top"><b>LAN Party</b> · #pond</p>' +
      '<p class="gz-rd-title"><b>Slightly Stoopid</b> ✓: @Byl I\'m hooked on one of your games</p>' +
      '<p class="gz-rd-title"><b>Slightly Stoopid</b> ✓: I want to make a few cards that say something like are you bored and need some time to fly by? And add a QR code to the game channel. I could leave them in the waiting rooms where I work</p>' +
      '<figcaption>16 November, 20:16</figcaption></figure>' +
      '<p>We are glad to have real game addicts among us. And let\'s be clear: there is nothing wrong with it, <b>as long as the games come from PepecoinHub.</b></p>' +
      '<p>QR cards in waiting rooms? That is the most frog thing we have heard all week. Bored patients of the world, welcome to the pond.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-lan">Join LAN Party →</button><button type="button" class="app-btn gz-write">✏️ Confess to the Editor</button></div></section>' +
      '<section class="gz-market"><p class="gz-kick">Pepe Guesser, week 1</p><h4>Pond Dominator: over before it began</h4>' +
      '<div class="gz-wpbox"><img src="img/tired.webp" alt="A tired Pepe" width="110" height="94"><div>' +
      '<p>Pond Dominator goes to whoever leads the week alone on all 7 days. It is only day 2, and already <b>nobody can win it this week.</b> The pond is simply too crowded at the top.</p>' +
      '<p>Next week, maybe? Weekly Champion, Days at #1 and the double prize are still very much up for grabs.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo2">Play today\'s photo →</button><button type="button" class="app-btn gz-hof">Hall of Fame</button></div></section>' +
      '<section class="gz-cover"><p class="gz-kick">Games desk</p><h4>Pond King: the throne barely stays warm</h4>' +
      '<p>We are happy to see you like the new games. <b>Pond King</b> caught on better than anyone expected: the throne barely stays warm.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-king">Challenge the Pond King →</button></div></section>' +
      '<p class="gz-foot">See you in the pond. 🐸 The Editor</p></article>';
  }
  // Issue #4 (5 Nov 2026): the third issue this week, hence "Almost weekly"
  function gazette4() {
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #4</span><span>Price: 0 PEP</span><span>Almost weekly*</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">🚨 Breaking news 🚨</p><h4>LEAKED: the right answer to Pepe Guesser!</h4>' +
      '<figure class="gz-reddit"><p class="gz-rd-top"><b>r/pepecoin</b> · u/drivingyou17</p><p class="gz-rd-title">I like this game! 🐸👍</p>' +
      '<p class="gz-rd-shot">Pepe was at <b>Statue of Liberty</b>, United States 🇺🇸<br><span>4,539</span> / 5000 points · 155 km away</p>' +
      '<figcaption>“Nice daily challenge before going to sleep 😴💤”</figcaption></figure>' +
      '<p>A player posted their result on r/pepecoin, answer and all. The pond did what ponds do: everybody came to look. The result is a new record, <b>32 players in one day</b>, and the count can still go up.</p>' +
      '<p class="gz-count gz-live"></p>' +
      '<p>Our investigative desk has looked into the leak and calls it harmless: at 00:00 UTC Pepe packs his backpack and goes somewhere new. Keep posting your scores, we love it.</p>' +
      '<p><b>PS: the game has a new name.</b> Where\'s Pepe? is now <b>Pepe Guesser</b>. Same photo, same map, same free PEP.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s Pepe Guesser →</button></div></section>' +
      '<section class="gz-letters"><p class="gz-kick">Letters to the Editor</p><h4>The first honest confessions</h4>' +
      '<p>The mailbox has started to fill with letters from poor, addicted players. We print the first one with permission and without edits:</p>' +
      '<blockquote class="gz-quote"><p>“Im a lemom and I have a pepeminer addiction”</p><cite>Lemon 🍋 Ᵽ <span class="hs-ok" title="Verified with Discord">✓</span>, 4 Nov</cite></blockquote>' +
      '<p><i>The Editor replies:</i> Dear Lemon, the first step is admitting it. The second step is the next pickaxe upgrade. Stay strong.</p>' +
      '<p>Hooked too? Write in, tick <b>“OK to print”</b> and your confession could be in the next issue.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Confess to the Editor</button><button type="button" class="app-btn gz-miner">Open Pepe Miner (no cure included)</button></div></section>' +
      '<section class="gz-market"><p class="gz-kick">Markets</p><h4>The price dips as CoinEx sells. Good.</h4>' +
      '<p>PEP slipped after CoinEx started selling. The editor\'s view: let them sell. Once they are done, it gets easier for us to grow.</p>' +
      '<p class="gz-count gz-price"></p>' +
      '<p class="gz-fine">Not financial advice. The frog does not know wen moon.</p></section>' +
      '<section class="gz-cover"><p class="gz-kick">Cover story</p><h4>FROGAGEDDON: Zord\'s foot, explosions and plot twists</h4>' +
      '<img class="gz-hero" src="../games/img/pondwars/title.jpg" alt="FROGAGEDDON title screen" loading="lazy">' +
      '<p>Turn-based frog artillery on a pond you can blow to pieces. Four maps (Pond Island, Split Decision, Croak Canyon and Last Lily), nine weapons and one very famous foot.</p>' +
      '<p>The star of the show is Zord\'s <b>Golden Foot</b>: throw it, wait three seconds and it bursts into five exploding golden toes. Add bazookas, land mines, a grapple rope, a jetpack and a teleport, and no match ends the way it started.</p>' +
      '<p>Play the CPU or a fren on one device, with a mouse or the new touch controls.</p>' +
      '<p class="gz-ask"><b>Test it and tell us: do you want online mode?</b> Write to the Editor or say it in LAN Party. Your answers decide what we build next.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-frog">Play FROGAGEDDON →</button><button type="button" class="app-btn gz-online">✉️ I want online mode!</button><button type="button" class="app-btn gz-lan">Tell LAN Party</button><button type="button" class="app-btn gz-frogad">Watch the PEP-TV ad</button></div></section>' +
      '<section class="gz-soon"><p class="gz-kick">Coming up</p><h4>More big changes are on the way</h4>' +
      '<p>This was just the warm-up. Big changes are coming to the pond soon. Keep an eye on the flag on the mailbox.</p></section>' +
      '<p class="gz-foot">*Almost weekly: this is the third issue this week. We are still working on the “weekly” part.</p></article>';
  }
  // Issue #5 (Friday 6 Nov 2026): the outage confession, CoinEx, and the first Pond Poll
  function gazette5() {
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #5</span><span>Price: 0 PEP</span><span>Almost weekend*</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">🚨 Disaster 🚨</p><h4>A frog tried to improve the site and locked the games out</h4>' +
      '<div class="gz-wpbox"><img src="img/gz5-oops.webp" alt="Pepe crying at his computer" width="110" height="110"><div>' +
      '<p>This week the editor fitted the pond with a shiny new security lock. Great idea, bad aim. First the Pepe Guesser map went blank, then Pond TV and the guest log-on, and in the end every game window opened empty: YEET THE PEP, PEPE SWEEPER, Pepe Miner, FROGAGEDDON and Draw &amp; Guess.</p>' +
      '<p><b>It is all fixed now</b> and everything should work again. If something still looks broken, write to the Editor and it gets fixed.</p></div></div>' +
      '<p>Sorry for the beta bumps. We will make it up to you somehow. Chill. 🐸</p>' +
      '<p class="gz-ask">New house rule, pinned above the editor\'s desk: <b>if it works, don\'t touch it.</b></p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play Pepe Guesser →</button><button type="button" class="app-btn gz-yeet">YEET THE PEP</button><button type="button" class="app-btn gz-write">🐛 Something still broken?</button></div></section>' +
      '<section class="gz-market"><p class="gz-kick">Markets</p><h4>Did CoinEx just dump everything it had?</h4>' +
      '<figure class="gz-reddit gz-discord"><p class="gz-rd-top"><b>Pepecoin Discord</b> · Zordiak ✓</p><p class="gz-rd-title">Wow we\'re recovering nicely</p>' +
      '<p class="gz-rd-title">I spoke to Coinex, they\'re done selling on Kraken</p><figcaption>🔥 10 · 💚 6 · 🧢 5 · 🗑️ 4</figcaption></figure>' +
      '<p>Word in the pond: CoinEx has finished selling its PEP on Kraken. A lot of fear, not much pain? We will see.</p>' +
      '<p class="gz-count gz-price"></p>' +
      '<p class="gz-fine">Heard on Discord, not confirmed by CoinEx. Not financial advice. The frog still does not know wen moon.</p></section>' +
      '<section class="gz-pollsec"><p class="gz-flash gz-new">New! Pond Poll</p><h4>Do you like polls?</h4>' +
      '<div class="gz-poll" data-poll="like_polls" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div>' +
      '<p class="gz-fine">Yes, this is a test poll. It is open for 2 days. Everyone can vote, Discord players and guests: one vote each, and a vote is final. You see the results after you vote; everyone sees them when the poll closes.</p></section>' +
      '<p class="gz-foot">*Almost weekend: issue #5 lands on a Friday. The next one comes when it is ready.</p></article>';
  }
  // Issue #6 (Monday 9 Nov 2026): X unblocks the site, the first faucet payout, 1 km from tomorrow, the poll result
  function gazette6() {
    var xText = '🐸 Pepe Guesser: one photo a day, 2 minutes, one pin. Find the frog, get some free PEP.\nhttps://pepecoinhub.com/meme/';
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #6</span><span>Price: 0 PEP</span><span>Almost weekly*</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">Breaking</p><h4>Twitter unblocked PepecoinHub!</h4>' +
      '<div class="gz-wpbox"><img src="img/wow.webp" alt="Pepe with his mouth wide open" width="110" height="110"><div>' +
      '<p>For weeks X would not take a single link to this site. Today the wall came down: links to pepecoinhub.com go through again.</p>' +
      '<p><b>So the button works now.</b> Finish today\'s Pepe Guesser and hit <b>Post on X</b>: your distance, your points and your streak, ready to post. Show the timeline who knows their geography.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s photo →</button><a class="app-btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(xText) + '">Post on X</a></div></section>' +
      '<section class="gz-wp"><p class="gz-kick">The pond faucet</p><h4>The first weekly payout is done</h4>' +
      '<div class="gz-wpbox"><img src="img/rich.webp" alt="Pepe reading How to be rich" width="110" height="110"><div>' +
      '<p>Today the host paid out the first full week of Pepe Guesser rewards: <b>4,704 PEP to 24 addresses</b>, for 76 good guesses. Real coins, sent straight to your wallets. Check yours.</p>' +
      '<p>The weekly pot is fresh again: it now resets every Monday, so a new week means a new 5,000 PEP to play for.</p></div></div></section>' +
      '<section class="gz-market"><p class="gz-kick">Heads up 👀</p><h4>From tomorrow, the frog hides better</h4>' +
      '<p>Up to now, a pin within 10 km of Pepe got the full 5,000 points. <b>From tomorrow\'s photo it has to be within 1 km.</b> Close is no longer close enough: zoom in, read the street signs, find the exact spot.</p>' +
      '<p class="gz-fine">Points still fall off gently further away, so a good guess still pays almost as much. The perfect 5,000 is what gets hard.</p></section>' +
      '<section class="gz-soon"><p class="gz-kick">From the editor</p><h4>Big changes are on the horizon</h4>' +
      '<div class="gz-wpbox"><img src="img/hardhat.webp" alt="Pepe in a hard hat with a hammer" width="110" height="110"><div>' +
      '<p>PepecoinHub is at the very start of the road, and you can help build it: post your scores on X, bring a fren to the pond, and write to the Editor when something breaks or when you have an idea. Every letter is read.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button></div></section>' +
      '<section class="gz-pollsec"><p class="gz-kick">Pond Poll results</p><h4>Do you like polls?</h4>' +
      '<p>Thank you to all <b>5 of you</b> (yes, five) who voted. Now we know at least someone reads the Gazette to the very end.</p>' +
      '<div class="gz-poll" data-poll="like_polls" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div></section>' +
      '<section class="gz-letters"><p class="gz-kick">Fact of the day, from a loyal reader</p>' +
      '<figure class="gz-letter"><p class="gz-letter-from"><b>Smolpepewithaquestion</b> (guest) <span class="gz-letter-ok">🖨️ OK to print</span></p>' +
      '<blockquote>Hello have you heard of Pepecoin? Is gud.</blockquote><figcaption>Sent from /meme/.</figcaption></figure>' +
      '<p class="gz-fine">The editor checked. It is gud.</p></section>' +
      '<p class="gz-foot">*Almost weekly: three days after issue #5. Close enough.</p></article>';
  }
  // Issue #7 (12 Nov 2026): the Fren Passport public beta, Thursday to Sunday; the season starts Monday 16 XI
  function gazette7() {
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #7</span><span>Price: 0 PEP</span><span>Special edition</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">Breaking</p><h4>🐸 The Pond goes BETA</h4>' +
      '<div class="gz-wpbox"><img src="img/wow.webp" alt="Pepe with his mouth wide open" width="110" height="110"><div>' +
      '<p>Frens, it\'s here. Passports, stamps, avatars, all of it, live in the Pond right now.</p>' +
      '<p>But hold your lily pads: <b>this is a BETA until Sunday night.</b> Poke around, click everything, try to break it. That\'s literally the job this weekend.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-pass">Open your Fren Passport →</button><button type="button" class="app-btn gz-fren">Create Your Fren</button></div></section>' +
      '<section class="gz-market"><p class="gz-kick">About the Avatar Maker</p><h4>Yes, it\'s ugly. On purpose.</h4>' +
      '<p>Those basic avatars are just the starting point. The good stuff has to be earned. Want a better face in the Pond? Go unlock one.</p></section>' +
      '<section class="gz-wp"><p class="gz-kick">The rules</p><h4>Nothing counts yet</h4>' +
      '<p>Stamps, secrets, avatars to unlock, Pepe Guesser records: all of it starts from zero on Monday. Everyone lines up at the same starting line. No head starts, no early grinders, old records included.</p>' +
      '<p><b>Except one thing.</b> 🏅 <b>Pond Pioneer</b> is the only stamp you can grab this weekend. Already logged in with Discord? It\'s yours. Not yet? Log in with Discord before <b>Sunday 23:59 CET</b>. After that it\'s gone. Forever. No second chances, no "I was busy".</p></section>' +
      '<section class="gz-soon"><p class="gz-kick">Found a bug?</p><h4>Tell us anywhere. We\'ll find you. 👀</h4>' +
      '<div class="gz-wpbox"><img src="img/hardhat.webp" alt="Pepe in a hard hat with a hammer" width="110" height="110"><div>' +
      '<p>Something broke, looks weird, or just feels off? Shout it in the LAN Party chat, write a letter to the Gazette, or ping us on Discord. Every bug you find now is one less bug ruining Monday.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button><button type="button" class="app-btn gz-lan">LAN Party →</button></div></section>' +
      '<section class="gz-letters"><p class="gz-kick">Monday 16 November</p><h4>The games begin</h4>' +
      '<p>Stamps unlock. Pepe Guesser Season 1 kicks off, with Days at #1, the Weekly Champion, Pond Dominator and the Hall of Fame. The first Weekly Champion is crowned on Monday 23 November. A tie at the top? No winner. Play to win.</p>' +
      '<div class="app-row"><button type="button" class="app-btn gz-betaad">Watch the PEP-TV ad</button></div></section>' +
      '<p class="gz-foot">See you in the Pond. 🐸 The Editor</p></article>';
  }
  // Issue #8 (14 Nov 2026): the poll goes on the FRONT page (at the end almost nobody reads it).
  // 10 YES votes = week 1 of Pepe Guesser gets a 10,000 PEP faucet pot and 5,000 PEP for the Weekly Champion
  // (games/supabase/update_poll_week1_prize.sql; the poll closes when the week starts, Monday 16 XI 00:00 UTC).
  // Issue #9 (15 Nov 2026): the poll passed, week 1 pays double from tomorrow, and the first PEPaint night
  function gazette9() {
    var xText = '🐸 The pond voted YES: week 1 of Pepe Guesser pays double. A 10,000 PEP faucet and 5,000 PEP for the Weekly Champion. Stamps, secrets and the Hall of Fame start Monday 16 November, 00:00 UTC.\nhttps://pepecoinhub.com/meme/';
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #9</span><span>Price: 0 PEP</span><span>Season opener</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking gz-pollsec"><p class="gz-flash">Goal reached</p><h4>You did it: week 1 pays double!</h4>' +
      '<div class="gz-wpbox"><img src="img/rich.webp" alt="Pepe reading How to be rich" width="110" height="110"><div>' +
      '<p>We needed <b>10 YES votes</b>. You gave us more. So the first official Pepe Guesser week, starting <b>tomorrow</b>, gets:</p>' +
      '<ul><li>💧 <b>a 10,000 PEP faucet</b> for the week, double the usual 5,000</li><li>🏆 <b>5,000 PEP for the Weekly Champion</b>, on top of the gold Frog of the Week stamp</li></ul>' +
      '<p>Thank you to every frog who voted. The pond asked, the pond answered.</p></div></div>' +
      '<div class="gz-poll" data-poll="week1_prize" aria-live="polite"><p class="gz-poll-msg">Counting the votes…</p></div>' +
      '<p class="gz-fine">The week runs Monday 16 November, 00:00 UTC, to Sunday 22 November, 23:59 UTC. The champion is whoever ends the week alone at #1, with Discord: a tie at the top has no winner. Prizes are paid by the host, like the faucet.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Open Pepe Guesser →</button><a class="app-btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(xText) + '">Tell your frens on X</a></div></section>' +
      '<section class="gz-wp"><p class="gz-kick">Last night in the party room</p><h4>The first PEPaint night</h4>' +
      '<div class="gz-wpbox"><img src="img/hug.webp" alt="Two frogs hugging" width="110" height="110"><div>' +
      '<p>Yesterday the first PEPaint test night took place: frogs drew, frogs guessed, and some drawings will haunt us for a long time. <b>Thank you to everyone who joined!</b> Every round showed us something to fix, and the fixes are already in.</p>' +
      '<p>New since then: on a phone the chat sits right under the canvas, open tables show up in the Pond Bulletin, and the host can let <b>whoever volunteers</b> draw next.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-paint">Open PEPaint →</button><button type="button" class="app-btn gz-lan">Find frens in LAN Party →</button></div></section>' +
      '<section class="gz-soon"><p class="gz-kick">Monday 16 November, 00:00 UTC</p><h4>Tomorrow, everything starts</h4>' +
      '<p>This is it. The bell rings at midnight UTC and the whole pond goes live at once:</p>' +
      '<ul><li>🛂 <b>Stamps start counting</b>, for everyone from zero. 52 achievements to collect in your Fren Passport.</li>' +
      '<li>🔍 <b>19 secrets</b> hidden around the pond. No list, no hints. Poke at things. Read the fine print. Stay up late.</li>' +
      '<li>🖼️ <b>Pepe Guesser week 1</b>: one photo a day, 2 minutes, one pin, and the double prize above.</li>' +
      '<li>👑 <b>Days at #1, Pond Dominator and the Hall of Fame</b> open their books.</li>' +
      '<li>⚔️ <b>Pond King</b>: the longest reigns and the best streaks go on the record.</li></ul>' +
      '<p>Last call for 🏅 <b>Pond Pioneer</b>: log in with Discord before <b>tonight, 23:59 CET</b>. After that, it is gone for good.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-pass">Open your Fren Passport →</button><a class="app-btn" target="_blank" rel="noopener" href="https://discord.gg/pepecoin">Join the Discord</a></div></section>' +
      '<p class="gz-foot">Sleep well tonight. Tomorrow we play. 🐸 The Editor</p></article>';
  }
  function gazette8() {
    var xText = '🐸 PondOS: a little internet for frogs. Daily Pepe Guesser, a Fren Passport full of stamps, games and free PEP. The first Frog of the Week is crowned 23 November.\nhttps://pepecoinhub.com/meme/';
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #8</span><span>Price: 0 PEP</span><span>Weekend edition</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking gz-pollsec"><p class="gz-flash">Pond Poll · vote now</p><h4>10 frens say YES and week 1 pays double</h4>' +
      '<div class="gz-wpbox"><img src="img/rich.webp" alt="Pepe reading How to be rich" width="110" height="110"><div>' +
      '<p>On Monday the first official Pepe Guesser week begins. If <b>10 frens vote YES</b> before it starts, week 1 gets:</p>' +
      '<ul><li>💧 <b>a 10,000 PEP faucet</b> for the week, double the usual 5,000</li><li>🏆 <b>5,000 PEP for the Weekly Champion</b>, on top of the gold Frog of the Week stamp</li></ul>' +
      '<p>Fewer than 10? Then week 1 runs like any other week: the usual faucet and the stamp. Your vote is the difference.</p></div></div>' +
      '<div class="gz-poll" data-poll="week1_prize" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div>' +
      '<p class="gz-fine">One vote per account; guests one per network. The poll closes when the week starts: Monday 16 November, 00:00 UTC. The champion is whoever ends the week (Monday to Sunday, UTC) alone at #1, with Discord: a tie at the top has no winner. Prizes are paid by the host, like the faucet.</p></section>' +
      '<section class="gz-letters"><p class="gz-kick">Letters to the Editor</p><h4>“I really like it!”</h4>' +
      '<figure class="gz-letter"><p class="gz-letter-from"><b>Jack</b> ✓ <span class="gz-letter-ok">🖨️ OK to print</span></p>' +
      '<blockquote>Hey Fren, The passport update is amazing! I really like it!</blockquote><figcaption>12 November, 15:18.</figcaption></figure>' +
      '<p><b>The editor replies:</b> Thank you, Jack. Letters like this one are why the lights in the pond stay on after midnight. Now go fill that passport. 🐸</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button></div></section>' +
      '<section class="gz-soon"><p class="gz-kick">From the editor</p><h4>I build this for you</h4>' +
      '<div class="gz-wpbox"><img src="img/night-shift.webp" alt="Pepe at the computer late at night" width="120" height="84"><div>' +
      '<p>No ads, no token, no seed phrase, nothing to buy. The pond is made at night, after work, for you.</p>' +
      '<p>I only ask two things back. <b>From Monday, collect stamps.</b> And <b>tell your frens about this site.</b> A pond is only as fun as the frogs in it.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-pass">Open your Fren Passport →</button><a class="app-btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(xText) + '">Tell your frens on X</a></div></section>' +
      '<section class="gz-wp"><p class="gz-kick">Monday 16 November, 00:00 UTC</p><h4>The bell rings</h4>' +
      '<p>Stamps start counting, for everyone from zero. Pepe Guesser week 1 opens: one photo a day, 2 minutes, one pin. Days at #1, Pond Dominator and the Hall of Fame all begin. Last call for 🏅 <b>Pond Pioneer</b>: log in with Discord before <b>Sunday 23:59 CET</b>.</p>' +
      '<div class="app-row"><button type="button" class="app-btn gz-wpgo">Open Pepe Guesser →</button></div></section>' +
      '<p class="gz-foot">See you in the Pond on Monday. 🐸 The Editor</p></article>';
  }
  // Share row at the end of every Gazette issue: post on X, copy the link, or the phone's own share sheet.
  // The link opens PondOS straight on that issue (#gazette=11).
  function gzShare(pane, num) {
    var art = pane.querySelector('article.gazette'); if (!art || !num || art.querySelector('.gz-share')) return;
    var it = gzInfo(num);
    var url = 'https://pepecoinhub.com/meme/#gazette=' + num;
    var text = (it.leaf ? 'Pepmas leaflet ' + it.label.replace('🎄 ', '') + ' from The Pond Gazette' : 'The Pond Gazette ' + it.label + ', news from the Pepecoin pond') + (it.title ? ': ' + it.title : '') + (it.leaf ? ' 🎄🐸' : ' 🐸📰');
    var box = el('section', { class: 'gz-share' });
    box.innerHTML = '<p class="gz-kick">Share this issue</p><div class="app-row">' +
      '<a class="app-btn go" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url) + '">Post on X</a>' +
      '<a class="app-btn" target="_blank" rel="noopener" href="https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text) + '">Telegram</a>' +
      '<button type="button" class="app-btn gz-copy">Copy link</button>' +
      (navigator.share ? '<button type="button" class="app-btn gz-native">Share…</button>' : '') + '</div><p class="gz-fine gz-copied" aria-live="polite"></p>';
    var foot = art.querySelector('.gz-foot'); art.insertBefore(box, foot || null);
    var msg = box.querySelector('.gz-copied');
    box.querySelector('.gz-copy').addEventListener('click', function () {
      var done = function () { msg.textContent = 'Copied! Paste it anywhere: Discord, Telegram, Reddit…'; };
      var all = text + ' ' + url;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(done, function () { msg.textContent = all; });
      else msg.textContent = all;
    });
    var nat = box.querySelector('.gz-native');
    if (nat) nat.addEventListener('click', function () { navigator.share({ title: it.leaf ? 'Pepmas leaflet' : 'The Pond Gazette ' + it.label, text: text, url: url }).catch(function () {}); });
  }
  // Pond Poll in the Gazette (games/supabase/update_polls.sql): the server counts; the page only shows its answer
  function paintPoll(box) {
    var id = box.getAttribute('data-poll');
    var say = function (t) { box.innerHTML = '<p class="gz-poll-msg">' + t + '</p>'; };
    var left = function (iso) {
      var ms = Date.parse(iso) - Date.now(); if (!(ms > 0)) return 'Closed';
      var h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60;
      return 'Closes in ' + (h >= 24 ? Math.floor(h / 24) + 'd ' + (h % 24) + 'h' : h + 'h ' + m + 'm');
    };
    var show = function (p) {
      if (!p || !Array.isArray(p.options)) return say('The ballot box opens soon. Come back in a bit.');
      var html = '<p class="gz-poll-when">' + (p.open ? left(p.closes_at) : 'Closed') + (p.total != null ? ' · ' + fmt.int(p.total) + (p.total === 1 ? ' vote' : ' votes') : '') + '</p>';
      if (p.show_results) {
        var max = Math.max(1, p.total || 0);
        var top = Math.max.apply(null, p.options.map(function (o) { return o.votes || 0; }));
        // the bigger the result, the bigger the row: --s (0…1) is the option's share and scales the label, bar and number
        html += '<ul class="gz-bars">' + p.options.map(function (o) {
          var n = o.votes || 0, pc = Math.round(n * 100 / max);
          var cls = (o.id === p.my_choice ? 'mine' : '') + (top > 0 && n === top ? ' lead' : '');
          return '<li style="--s:' + (n / max).toFixed(3) + '"' + (cls.trim() ? ' class="' + cls.trim() + '"' : '') + '><b>' + esc(o.label) + (o.id === p.my_choice ? ' ✓' : '') + '</b><span class="gz-bar"><i style="width:' + pc + '%"></i></span><span>' + pc + '% (' + fmt.int(n) + ')</span></li>';
        }).join('') + '</ul>';
        if (p.my_choice) html += '<p class="gz-poll-msg">Thanks for voting, fren.</p>';
      } else if (p.open) {
        // everyone votes: with no session yet, a click makes a guest player first (one quick bot check)
        html += '<div class="app-row gz-votes">' + p.options.map(function (o) { return '<button type="button" class="app-btn go gz-vote" data-c="' + esc(o.id) + '">' + esc(o.label) + '</button>'; }).join('') + '</div>';
        if (!anySession()) html += '<p class="gz-poll-msg">No account needed: your vote starts a guest log-on with a quick bot check.</p>';
      }
      box.innerHTML = html;
      box.querySelectorAll('.gz-vote').forEach(function (b) {
        b.addEventListener('click', function () {
          box.querySelectorAll('.gz-vote').forEach(function (x) { x.disabled = true; });
          var c = b.getAttribute('data-c');
          freshSession().then(function (s) { if (s) return s; say('Quick bot check…'); return guestSignIn(); })
            .then(function () { return chatRpc('gry_poll_vote', { p_poll: id, p_choice: c }); }).then(show, function (e) {
              var m = (e && e.message) || '';
              say(/closed/i.test(m) ? 'This poll is closed.' : /network has already voted/.test(m) ? esc(m) : /guest player|captcha|bot/i.test(m) ? 'The bot check did not pass. Try again, or log on with Discord.' : 'Your vote did not go through. Try again in a moment.');
            });
        });
      });
    };
    wpRpc('gry_poll', { p_poll: id }).then(show, function () { say('The ballot box opens soon. Come back in a bit.'); });
  }
  // ---------- The Gazette archive: issues #2–#10 live in this file, newer ones come from the Newsroom (Supabase) ----------
  // update_gazette_newsroom.sql: gry_gazette_list (numbers, titles, ads), gry_gazette_issue (one issue).
  var GZ_BUILTIN = [
    { num: 13, title: 'Final day: 4 frens can still win', at: '2026-11-21' },
    { num: 11, title: '13 in a row, 12 secrets, a new game?', at: '2026-11-19' }, { num: 10, title: 'We are live', at: '2026-11-17' }, { num: 9, title: 'Week 1 pays double', at: '2026-11-15' },
    { num: 8, title: 'The week 1 poll', at: '2026-11-14' }, { num: 7, title: 'The Pond goes BETA', at: '2026-11-12' },
    { num: 6, title: 'X unblocked us, the first faucet payout, 1 km', at: '2026-11-09' },
    { num: 5, title: 'The lockout, CoinEx and the first Pond Poll', at: '2026-11-06' }, { num: 4, title: 'The Pepe Guesser leak', at: '2026-11-05' },
    { num: 3, title: 'An internet in your internet', at: '' }, { num: 2, title: 'Pepe Guesser is coming', at: '' }
  ];
  var GZ_STORE = SB_URL + '/storage/v1/object/public/gazette/', GZ_CACHE = 'pondos-gz-index';
  var GZ_LOOKS = ['news', 'tabloid', 'shop', 'travel', 'fight', 'telethon', 'psychic', 'gameshow'];
  var gzRemote = { issues: [], ads: [], t: 0 };
  try { var gzc = JSON.parse(localStorage.getItem(GZ_CACHE) || 'null'); if (gzc && Array.isArray(gzc.issues) && Array.isArray(gzc.ads)) gzRemote = gzc; } catch (e) {}
  // what a Gazette button may open (the Newsroom offers this list; anything else is dropped)
  var GZ_GO = {
    write: ['Letter to the Editor', function () { frogMail('write'); }], lan: ['LAN Party chat', function () { lanParty(); }],
    wpgo: ['Pepe Guesser', function () { wheresPepe(); }], hof: ['Hall of Fame', function () { wpHallOfFame(); }],
    pass: ['Fren Passport', function () { frenPassport(); }], fren: ['Avatar Maker', function () { avatarMaker(); }],
    paint: ['PEPaint', function () { drawGuess(); }], king: ['Pond King', function () { pondKingApp(); }],
    miner: ['Pepe Miner', function () { minerApp(); }],
    yeet: ['YEET THE PEP', function () { yeetApp(); }], frog: ['FROGAGEDDON', function () { pondWarsApp(); }],
    sweep: ['PEPE SWEEPER', function () { pepeSweeperApp(); }], tv: ['PEP-TV Ads folder', function () { adsFolder(); }],
    laptop: ['Laptop Index', function () { laptop(); }], notify: ['Notifications', function () { notifyApp(); }],
    spotted: ['PEP Spotted', function () { pepSpotted(); }], curl: ['Pond Curling', function () { curlingApp(); }], golf: ['Pond Golf', function () { golfApp(); }],
    gochi: ['PepeGochi', function () { pepegochiApp(); }]
  };
  function gzLatest() { return Math.max(MAIL_ISSUE, gzRemote.issues.length ? +gzRemote.issues[0].num || 0 : 0); }
  // Pepmas leaflets (owner, 2026-12-04): daily December flyers next to the Gazette. A leaflet is an issue whose label
  // (edition) says "Pepmas leaflet · …"; it keeps its row number inside, but the regular issues are counted without
  // the leaflets, so the next Gazette is #17 again. Leaflets show "🎄 Day 3" instead of a number.
  function gzIsLeaf(ed) { return /pepmas leaflet/i.test(String(ed || '')); }
  function gzAll() {
    var seen = {}, out = [];
    gzRemote.issues.concat(GZ_BUILTIN).forEach(function (x) { var n = +x.num; if (n >= 2 && !seen[n]) { seen[n] = 1; out.push({ num: n, title: String(x.title || ''), at: String(x.at || '').slice(0, 10), edition: String(x.edition || ''), leaf: gzIsLeaf(x.edition) }); } });
    out.sort(function (a, b) { return a.num - b.num; });
    // leaflets started after #16; a leaflet left as a draft is not in the list, so the issues after #16 are counted one
    // by one (No. 17, 18, ...) instead of subtracting the leaflets we can see (games.push_on_gazette names the same number)
    var regular = 16;
    out.forEach(function (x) {
      if (x.leaf) { x.disp = 0; x.label = '🎄 ' + (x.edition.split('·')[1] || 'Pepmas leaflet').trim(); }
      else { x.disp = x.num <= 16 ? x.num : ++regular; x.label = '#' + x.disp; }
    });
    return out.reverse();
  }
  function gzInfo(num) { return gzAll().filter(function (x) { return x.num === num; })[0] || { num: num, disp: num, label: '#' + num, leaf: false }; }
  function gzLoadIndex(force) {
    if (!force && gzRemote.t && Date.now() - gzRemote.t < 6e5) return Promise.resolve(gzRemote);
    return rpc('gry_gazette_list', {}).then(function (j) {
      if (!j || !Array.isArray(j.issues)) return gzRemote;
      gzRemote = { issues: j.issues.filter(function (x) { return +x.num > 11 && +x.num !== 13; }), ads: Array.isArray(j.ads) ? j.ads : [], t: Date.now() };
      try { localStorage.setItem(GZ_CACHE, JSON.stringify(gzRemote)); } catch (e) {}
      gzAddAds(); paintMail();
      if (apps.mail && apps.mail.paintDial) apps.mail.paintDial();
      return gzRemote;
    }, function () { return gzRemote; });
  }
  if (mainEl) setTimeout(function () { gzLoadIndex(); }, 2500);
  // Gazette #11 poll: at 15 YES the server says the new game (Pepe Gold Hook) is open; remember it and say so once
  if (mainEl) setTimeout(function () {
    rpc('gry_new_game', {}).then(function (r) {
      if (!r || !r.open) return;
      var was = false; try { was = localStorage.getItem('pondos-goldhook-live') === '1'; localStorage.setItem('pondos-goldhook-live', '1'); } catch (e) {}
      if (was || GOLDHOOK) return;
      rewardNotice({ bar: 'PondOS - New game unlocked', title: 'Pepe Gold Hook is open!', text: fmt.int(r.yes) + ' frens voted YES. From your next visit it sits in the games menu, with its own Leaders board. Or grab the hook right now.',
        img: ico('goldhook'), go: 'Play Pepe Gold Hook', open: function () { goldHookApp(); } });
    }, function () {});
  }, 4000);
  // a picture: one of this site's own images, or one the owner uploaded to the "gazette" bucket
  function gzImg(src) {
    src = String(src || '');
    if (/^(?:ico\/|chars\/)?[a-z0-9_-]+\.(?:webp|png|gif|jpg)$/.test(src)) return 'img/' + src;
    if (src.indexOf(GZ_STORE) === 0 && /^[A-Za-z0-9_-]+\.(?:webp|png|gif|jpe?g)$/.test(src.slice(GZ_STORE.length))) return src;
    return '';
  }
  // the Newsroom's small text format: **bold**, *italic*, [words](link); "- " lines make a list, "> " lines a quote
  function gzInline(t) {
    return esc(String(t || '')).replace(/\[([^\]\n]{1,120})\]\(((?:https:\/\/|\.\.\/)?[^\s()<>"]{1,300})\)/g, function (m, a, u) {
      if (!/^(?:https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/|$)|(?:\.\.\/)?[a-z0-9-]+(?:\/[a-z0-9-]+)*\.html(?:#[a-z0-9-]*)?$)/i.test(u)) return a;
      return '<a href="' + u + '"' + (/^https:/.test(u) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + a + '</a>';
    }).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*\n]*)\*/g, '$1<i>$2</i>');
  }
  function gzBody(t, ulClass) {
    var out = [], para = [], list = [], quote = [];
    var flush = function () {
      if (para.length) out.push('<p>' + para.map(gzInline).join('<br>') + '</p>');
      if (list.length) out.push('<ul' + (ulClass ? ' class="' + ulClass + '"' : '') + '>' + list.map(function (x) { return '<li>' + gzInline(x) + '</li>'; }).join('') + '</ul>');
      if (quote.length) out.push('<blockquote class="gz-quote"><p>' + quote.map(gzInline).join('<br>') + '</p></blockquote>');
      para = []; list = []; quote = [];
    };
    String(t || '').replace(/\r/g, '').split('\n').forEach(function (ln) {
      var s = ln.trim(), m;
      if (!s) return flush();
      if ((m = /^(?:-|•)\s+(.*)$/.exec(s))) { if (para.length || quote.length) flush(); list.push(m[1]); }
      else if ((m = /^>\s?(.*)$/.exec(s))) { if (para.length || list.length) flush(); quote.push(m[1]); }
      else { if (list.length || quote.length) flush(); para.push(s); }
    });
    flush();
    return out.join('');
  }
  function gzGoBtn(x, cls) {
    if (!x || !String(x.label || '').trim()) return '';
    var go = String(x.go || ''), lab = esc(String(x.label).trim().slice(0, 60));
    if (go === 'url') {
      var u = String(x.url || '').trim();
      if (!/^(?:https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s"<>]*)?|(?:\.\.\/)?[a-z0-9-]+(?:\/[a-z0-9-]+)*\.html(?:#[a-z0-9-]*)?)$/i.test(u)) return '';
      return '<a class="' + cls + '" href="' + esc(u) + '"' + (/^https:/.test(u) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + lab + '</a>';
    }
    if (!GZ_GO[go] && !/^ad:[a-z0-9][a-z0-9_]{1,40}\.mpg$/.test(go)) return '';
    return '<button type="button" class="' + cls + '" data-go="' + esc(go) + '">' + lab + '</button>';
  }
  function gzRun(go) {
    if (go.indexOf('ad:') === 0) { var i = adByFile(go.slice(3)); if (i >= 0) adPlayer(i); return; }
    if (GZ_GO[go]) GZ_GO[go][1]();
  }
  function gzWire(root) {
    root.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); gzRun(b.getAttribute('data-go')); }); });
  }
  var GZ_STYLE = { story: '', breaking: 'gz-breaking', letters: 'gz-letters', notes: 'gz-board', facts: 'gz-facts', poll: 'gz-pollsec' };
  function gzBlock(b) {
    b = b || {};
    var st = GZ_STYLE.hasOwnProperty(b.style) ? b.style : 'story', src = gzImg(b.img), alt = esc(String(b.alt || '').slice(0, 120));
    var body = gzBody(b.body, st === 'notes' ? 'gz-notes' : ''), main = body;
    if (src && b.imgSize === 'wide') main = '<img class="gz-hero" src="' + esc(src) + '" alt="' + alt + '" loading="lazy">' + body;
    else if (src) main = '<div class="gz-wpbox"><img src="' + esc(src) + '" alt="' + alt + '" width="110" loading="lazy"><div>' + body + '</div></div>';
    if (st === 'poll' && b.poll && /^gz[0-9]{2,4}_[a-z0-9]{3,12}$/.test(b.poll.id)) main += '<div class="gz-poll" data-poll="' + b.poll.id + '" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div>';
    var btns = (Array.isArray(b.btns) ? b.btns : []).slice(0, 3).map(function (x, i) { return gzGoBtn(x, 'app-btn' + (i ? '' : ' go')); }).join('');
    return '<section' + (GZ_STYLE[st] ? ' class="' + GZ_STYLE[st] + '"' : '') + '>' +
      (b.kicker ? '<p class="' + (st === 'breaking' ? 'gz-flash' : 'gz-kick') + '">' + gzInline(String(b.kicker).slice(0, 80)) + '</p>' : '') +
      (b.heading ? '<h4>' + gzInline(String(b.heading).slice(0, 160)) + '</h4>' : '') + main +
      (b.fine ? '<p class="gz-fine">' + gzInline(String(b.fine).slice(0, 300)) + '</p>' : '') +
      (btns ? '<div class="app-row">' + btns + '</div>' : '') + '</section>';
  }
  function gzIssueHtml(is) {
    var ed = String(is.edition || 'Weekly').slice(0, 40), sp = /special/i.test(ed), leaf = gzIsLeaf(ed);   // "Special edition": red ribbon, screenshots shown whole
    if (leaf) return '<article class="gazette gz-leaflet"><header><p class="gz-lights" aria-hidden="true"></p><p class="gz-top"><span>🎄 Pepmas leaflet</span><span>Free, like the PEP</span><span>' + esc((ed.split('·')[1] || '').trim() || 'December') + '</span></p><h3>Happy Pepmas</h3><p class="gz-sub">A little flyer from The Pond Gazette · 2 to 31 December</p></header>' +
      (is.draft ? '<p class="gz-stop">DRAFT · only you can see this until you publish it</p>' : '') +
      (Array.isArray(is.blocks) ? is.blocks : []).map(gzBlock).join('') +
      '<p class="gz-foot">' + gzInline(is.foot || 'Happy Pepmas, frens. 🎄🐸 The Editor') + '</p></article>';
    return '<article class="gazette' + (sp ? ' gz-special' : '') + '"><header><p class="gz-top"><span>Issue #' + (+is.disp || +is.num || '?') + '</span><span>Price: 0 PEP</span><span>' + esc(ed) + '</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      (sp ? '<p class="gz-ribbon">★ Special edition ★</p>' : '') +
      (is.draft ? '<p class="gz-stop">DRAFT · only you can see this until you publish it</p>' : '') +
      (Array.isArray(is.blocks) ? is.blocks : []).map(gzBlock).join('') +
      '<p class="gz-foot">' + gzInline(is.foot || 'See you in the pond. 🐸 The Editor') + '</p></article>';
  }
  // one PEP-TV scene from the Newsroom: kicker, big words (*word* glows), a picture, small print, one button
  function gzScene(s) {
    s = s || {};
    var src = gzImg(s.img), big = String(s.big || '').slice(0, 120);
    return (s.burst ? adBurst(esc(String(s.burst).slice(0, 16)), 'b-tr') : '') +
      (s.kick ? '<p class="ad-kick">' + esc(String(s.kick).slice(0, 120)) + '</p>' : '') +
      (big ? '<h3 class="ad-big">' + esc(big).replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>') + '</h3>' : '') +
      (src ? '<img class="ad-pic" src="' + esc(src) + '" alt="">' : '') +
      (s.sub ? '<p class="ad-sub">' + gzInline(String(s.sub).slice(0, 300)).replace(/\n/g, '<br>') + '</p>' : '') +
      (s.fine ? '<p class="ad-fine">' + esc(String(s.fine).slice(0, 200)) + '</p>' : '') + gzGoBtn(s.btn, 'ad-cta');
  }
  function gzAd(a) {
    return { file: a.id, remote: true, added: String(a.at || '').slice(0, 10), title: String(a.title || a.id).slice(0, 80), ch: esc(String(a.ch || 'CH 7 · PEP-TV').slice(0, 80)),
      look: GZ_LOOKS.indexOf(a.look) >= 0 ? a.look : '', kitsch: !!a.kitsch, iconSrc: gzImg(a.icon) || ico('pep-tv-ads'),
      scenes: (Array.isArray(a.scenes) ? a.scenes : []).slice(0, 10).map(gzScene) };
  }
  // published Newsroom ads join the PEP-TV folder (newest first), with the red "new" dot like the others
  function gzAddAds() {
    if (!ADS) return;
    for (var k = ADS.length - 1; k >= 0; k--) if (ADS[k].remote) ADS.splice(k, 1);
    gzRemote.ads.forEach(function (a) {
      if (!a || !/^[a-z0-9][a-z0-9_]{1,40}\.mpg$/.test(a.id) || adByFile(a.id) >= 0 || !Array.isArray(a.scenes) || !a.scenes.length) return;
      ADS.unshift(gzAd(a));
    });
    adBadges();
  }
  // the owner's Newsroom (games.owners on the server decides; the page only hides the button from everyone else)
  var newsroomLoad = null;
  function newsroom() {
    if (!letterBox) { balloon('Newsroom', 'Only the site owner can open the Newsroom.', 'frog-mail'); return; }
    if (!newsroomLoad) newsroomLoad = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = 'newsroom.js?v=20261119special'; sc.onload = res; sc.onerror = function () { newsroomLoad = null; rej(); }; document.head.appendChild(sc);
    });
    newsroomLoad.then(function () {
      window.PondNewsroom({
        openApp: openApp, esc: esc, rpc: wpRpc, session: freshSession, sbUrl: SB_URL, sbKey: SB_KEY, store: GZ_STORE,
        issueHtml: gzIssueHtml, sceneHtml: gzScene, img: gzImg, wire: function (root) { gzWire(root); root.querySelectorAll('.gz-poll').forEach(paintPoll); },
        go: Object.keys(GZ_GO).map(function (k) { return [k, GZ_GO[k][0]]; }), looks: GZ_LOOKS,
        builtinAds: function () { return ADS.filter(function (a) { return !a.remote; }).map(function (a) { return [a.file, a.title]; }); },
        latest: gzLatest, all: gzAll,
        previewAd: function (a) {
          for (var k = ADS.length - 1; k >= 0; k--) if (ADS[k].preview) ADS.splice(k, 1);
          var ad = gzAd(a); ad.preview = true; ad.added = ''; ADS.push(ad);
          if (apps['ad-' + (ADS.length - 1)]) apps['ad-' + (ADS.length - 1)].close();
          var P = adPlayer(ADS.length - 1), close = P && P.close;
          if (close) P.close = function () { close(); for (var j = ADS.length - 1; j >= 0; j--) if (ADS[j].preview) ADS.splice(j, 1); };
        },
        refresh: function () { return gzLoadIndex(true).then(function () { if (apps.mail && apps.mail.show) apps.mail.show('gz'); }); },
        say: function (t) { balloon('Newsroom', t, 'frog-mail'); }
      });
    }, function () { balloon('Newsroom', 'The Newsroom did not load. Check the connection and try again.', 'frog-mail'); });
  }
  function frogMail(view) {
    try { localStorage.setItem(MAIL_KEY, String(gzLatest())); } catch (e) {}
    paintMail();
    var A = openApp('mail', 'Frog Mail - Inbox', 'frog-mail', function (A) {
      // Letter to the Editor, the owner's desk, then the issue counter: ◀ / ▶ step through the issues,
      // a tap on the number opens the whole archive (a scrolling list, newest first)
      A.body.innerHTML = '<div class="mail"><div class="mail-top"><ul class="mail-list">' +
        '<li><button type="button" data-v="write" title="Ideas, bugs, wishes, notices">✏️ Letter to the Editor</button></li>' +
        '<li class="ml-owner" hidden><button type="button" data-v="box" title="Editor\'s desk: only you can see these" aria-label="Editor\'s desk">📥 <span class="ml-n"></span></button></li>' +
        '<li class="ml-owner" hidden><button type="button" class="ml-news" title="Newsroom: write and publish the Gazette and PEP-TV ads">📰 Newsroom</button></li></ul>' +
        '<div class="gz-dial" role="group" aria-label="The Pond Gazette issues"><button type="button" class="gz-step gz-older" aria-label="Older issue" title="Older issue">◀</button>' +
        '<button type="button" class="gz-odo" aria-expanded="false" aria-controls="gz-arch" title="All issues"><span class="gz-odo-l">No.</span><span class="gz-odo-n" aria-hidden="true"></span><span class="sr gz-odo-sr"></span><span class="gz-odo-t"></span><span class="gz-odo-v" aria-hidden="true">▾</span></button>' +
        '<button type="button" class="gz-step gz-newer" aria-label="Newer issue" title="Newer issue">▶</button></div></div>' +
        '<ol class="gz-arch" id="gz-arch" hidden></ol><div class="mail-pane"></div></div>';
      var pane = A.body.querySelector('.mail-pane'), ct = 0, cur = 0, odoBuilt = 0;
      var arch = A.body.querySelector('.gz-arch'), odo = A.body.querySelector('.gz-odo');
      var paintDial = function () {
        var all = gzAll(), i = -1, k;
        for (k = 0; k < all.length; k++) if (all[k].num === cur) i = k;
        var it0 = gzInfo(cur || gzLatest()), n = A.body.querySelector('.gz-odo-n'), digits = String(it0.leaf ? 0 : it0.disp), w = Math.max(3, digits.length);
        digits = ('000' + digits).slice(-w);
        A.body.querySelector('.gz-dial').classList.toggle('leaf', !!it0.leaf);
        A.body.querySelector('.gz-odo-l').textContent = it0.leaf ? '🎄' : 'No.';
        if (it0.leaf) { odoBuilt = -1; n.innerHTML = '<span class="gz-leaf-tag">' + esc(it0.label.replace('🎄 ', '')) + '</span>'; }
        else if (odoBuilt !== w) { odoBuilt = w; n.innerHTML = digits.split('').map(function () { return '<span class="odo-d"><span class="odo-roll">' + '0123456789'.split('').map(function (d) { return '<i>' + d + '</i>'; }).join('') + '</span></span>'; }).join(''); }
        n.querySelectorAll('.odo-roll').forEach(function (r, j) { r.style.setProperty('--d', digits.charAt(j)); });
        var it = i >= 0 ? all[i] : null;
        A.body.querySelector('.gz-odo-sr').textContent = (it0.leaf ? 'Pepmas leaflet ' + it0.label.replace('🎄 ', '') : 'Issue ' + it0.disp) + (it && it.title ? ': ' + it.title : '') + '. Show all issues';
        A.body.querySelector('.gz-odo-t').textContent = it ? it.title + (cur === gzLatest() ? ' · latest' : '') : '';
        A.body.querySelector('.gz-older').disabled = !cur || i < 0 || i >= all.length - 1;
        A.body.querySelector('.gz-newer').disabled = !cur || i <= 0;
        if (!arch.hidden) paintArch();
      };
      var paintArch = function () {
        arch.innerHTML = gzAll().map(function (x) {
          return '<li' + (x.leaf ? ' class="gz-arch-leaf"' : '') + '><button type="button" data-n="' + x.num + '"' + (x.num === cur ? ' aria-current="true"' : '') + '><b>' + esc(x.leaf ? '🎄' : x.label) + '</b><span>' + esc(x.title) + '</span><small>' +
            (x.at ? new Date(x.at + 'T12:00:00Z').toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) : '') + '</small></button></li>';
        }).join('');
        arch.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { toggleArch(false); show('gz' + b.getAttribute('data-n')); }); });
        var on = arch.querySelector('[aria-current]'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
      };
      var toggleArch = function (open) { arch.hidden = !open; odo.setAttribute('aria-expanded', String(open)); if (open) paintArch(); };
      odo.addEventListener('click', function () { toggleArch(arch.hidden); });
      var step = function (d) {
        var all = gzAll(), i = 0, k; for (k = 0; k < all.length; k++) if (all[k].num === cur) i = k;
        var to = all[i + d]; if (to) show('gz' + to.num);
      };
      A.body.querySelector('.gz-older').addEventListener('click', function () { step(1); });
      A.body.querySelector('.gz-newer').addEventListener('click', function () { step(-1); });
      A.body.querySelector('.gz-dial').addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { e.preventDefault(); step(1); } else if (e.key === 'ArrowRight') { e.preventDefault(); step(-1); } });
      A.body.querySelector('.ml-news').addEventListener('click', function () { newsroom(); });
      A.paintDial = paintDial;
      var stopClock = function () { clearInterval(ct); ct = 0; };
      A.stop = stopClock;
      var paintOwner = function () {
        A.body.querySelectorAll('.ml-owner').forEach(function (li) { li.hidden = !letterBox; });
        if (letterBox) A.body.querySelector('.ml-n').textContent = letterBox.unread ? letterBox.unread + ' new' : '';
      };
      var show = function (v) {
        stopClock();
        A.body.querySelectorAll('.mail-list button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === v); });
        A.body.querySelector('.gz-dial').classList.toggle('on', /^gz/.test(v));
        if (v === 'write' || v === 'box') { toggleArch(false); return v === 'write' ? writeLetter(pane) : letterInbox(pane, paintOwner); }
        var issue = +String(v).replace(/^gz/, '') || gzLatest();
        if (issue < 2) issue = gzLatest();
        cur = issue; paintDial();
        if (issue > MAIL_ISSUE || issue === 12) {   // from the Newsroom (#12 is a Newsroom special between built-in #11 and #13)
          pane.innerHTML = '<article class="gazette"><p class="gz-foot">Fetching issue #' + issue + ' from the printing press…</p></article>';
          rpc('gry_gazette_issue', { p_num: issue }).then(function (is) {
            if (cur !== issue) return;
            // the issue number readers see needs the index (leaflets are not counted); a deep link can beat the index here
            var paint = function () {
              if (cur !== issue) return;
              if (is && is.num) is.disp = gzInfo(issue).disp;
              pane.innerHTML = is && is.num ? gzIssueHtml(is) : '<article class="gazette"><p class="gz-foot">Issue #' + issue + ' is not on the stands (yet).</p></article>';
              wire();
            };
            if (is && is.num && !gzAll().some(function (x) { return x.num === issue; })) gzLoadIndex(true).then(paint, paint); else paint();
          }, function () { if (cur === issue) pane.innerHTML = '<article class="gazette"><p class="gz-foot">The printing press is not answering. Try again in a minute.</p></article>'; });
          return;
        }
        pane.innerHTML = issue === 13 ? gazette13() : issue === 11 ? gazette11() : issue === 10 ? gazette10() : issue === 9 ? gazette9() : issue === 8 ? gazette8() : issue === 7 ? gazette7() : issue === 6 ? gazette6() : issue === 5 ? gazette5() : issue === 4 ? gazette4() : issue === 2 ? '<article class="gazette"><header><p class="gz-top"><span>Issue #2</span><span>Price: 0 PEP</span><span>Weekly, soon</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
        '<p class="gz-stop">🚧 Under construction. The presses are still warming up.</p>' +
        '<section><p class="gz-kick">Front page</p><h4>Hello world!</h4>' +
        '<p>Welcome to the very first Pond Gazette. This pond is being built while you read this: new apps, games and pages land almost every day, and we are just getting started.</p>' +
        '<p><b>Got an idea, a wish or a bug?</b> Write a letter right here in Frog Mail. It goes straight to the editor, every letter is read, and the best ideas get built.</p>' +
        '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write a letter</button><button type="button" class="app-btn gz-lan">Or say it in LAN Party →</button></div></section>' +
        '<section class="gz-wp"><p class="gz-kick">Extra! Extra!</p><h4>Pepe packs his backpack: Pepe Guesser starts soon</h4>' +
        '<div class="gz-wpbox"><img src="img/wp-pepe.webp" alt="Pepe the explorer with binoculars" width="110" height="104"><div>' +
        '<p>Every day Pepe sends one photo from somewhere in the world. You get 2 minutes and one pin on the map. The closer you get, the more points: up to 5000 a day.</p>' +
        '<p><b>And free PEP for everyone!</b> 1 PEP for every 50 points, paid by the host every week. Discord players get up to 100 PEP a day, guests up to 50.</p>' +
        '<p class="gz-count"></p></div></div>' +
        '<div class="app-row"><button type="button" class="app-btn gz-wpgo">Open Pepe Guesser →</button><button type="button" class="app-btn gz-wpad">Watch the PEP-TV ad</button></div></section>' +
        '<section class="gz-lead"><p class="gz-kick">Classifieds</p><h4>HELP WANTED: a frog to run game night</h4>' +
        '<div class="gz-frame ptv"><div class="ptv-top"><span class="ptv-live">LIVE</span><b>PEP-TV</b><span class="ptv-ch">CH 1 · PEPE PICTURES PRIME TIME</span></div><div class="ptv-stage"><div class="ptv-scene on"><h3 class="ad-big">WANTED:<br>a frog to run<br><em>game night!</em></h3></div></div></div>' +
        '<p>Pepe Pictures, the weekly quiz night, needs a host: set the date, pick the pictures, start the rounds and crown the winner. All in the chat.</p>' +
        '<button type="button" class="app-btn gz-tv">More on PEP-TV →</button></section>' +
        '<section class="gz-soon"><p class="gz-kick">Coming in the weekly issues</p><ul><li><b>The week in numbers:</b> price, hashrate, new blocks and supply, with sources.</li><li><b>Pond Picks:</b> the best posts and memes, picked by the community.</li><li><b>Game night winners</b> and the best Pepe Miner runs.</li></ul></section>' +
        '<p class="gz-foot">When a new issue lands, the flag on the mailbox goes up.</p></article>' : '<article class="gazette"><header><p class="gz-top"><span>Issue #3</span><span>Price: 0 PEP</span><span>Weekly</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
          '<section><p class="gz-kick">Front page</p><h4>Yo dawg, we put an internet in your internet</h4>' +
          '<div class="gz-wpbox"><img src="img/laptop.webp" alt="Pepe at a laptop" width="120" height="96"><div>' +
          '<p>The pond is growing up. Not one more crypto dashboard you check once and forget: a small internet inside the internet, a place you actually want to come back to.</p>' +
          '<p><b>Every day:</b> a new Pepe Guesser photo and free PEP for good guesses, games with a Leaders board, the LAN Party chat. <b>Every week:</b> a fresh Gazette with your letters and notices. <b>Every time:</b> weird facts and PEP-TV.</p></div></div>' +
          '<p>You read it, you play it, and from now on you shape it.</p></section>' +
          '<section class="gz-wp"><p class="gz-kick">Extra! Extra!</p><h4>Pepe Guesser is open for everyone</h4>' +
          '<div class="gz-wpbox"><img src="img/wp-pepe.webp" alt="Pepe the explorer with binoculars" width="110" height="104"><div>' +
          '<p>One photo a day, 2 minutes, one pin on the map. Up to 5000 points, and 1 PEP for every 50 points, paid weekly. Call it the pond faucet: you just have to know your geography.</p>' +
          '<p class="gz-count"></p></div></div>' +
          '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s photo →</button></div></section>' +
          '<section class="gz-letters"><p class="gz-kick">New column</p><h4>Letters to the Editor</h4>' +
          '<p>Our editor-in-chief is fully licensed (the licence is a sticky note on the monitor) and reads every single letter. Ideas, bugs, wishes, complaints about the frogs: send it in.</p>' +
          '<p>Tick <b>“OK to print”</b> and the best letters land right here in the next issue.</p>' +
          '<button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button></section>' +
          '<section class="gz-board"><p class="gz-kick">Notice board</p><ul class="gz-notes">' +
          '<li><b>📌 The editor is listening.</b> Frog Mail → Letters to the Editor. Up to 3 letters a day.</li>' +
          '<li class="gz-tvnote"></li>' +
          '<li><b>📌 HELP WANTED:</b> a frog to run game night (Pepe Pictures). <a href="#" class="gz-tv">Details on PEP-TV</a></li>' +
          '<li><b>📌 Your notice here.</b> Selling a meme, looking for a chess rival, starting a Pepe club? Send it as a letter, tick “OK to print”.</li>' +
          '</ul></section>' +
          '<section class="gz-facts"><p class="gz-kick">Did you know?</p><ul>' +
          '<li>PEP has its own blockchain. There was no premine: every coin in existence came from mining.</li>' +
          '<li>Since block 600,000 every block pays a fixed 10,000 PEP. No more halvings.</li>' +
          '<li>The Pond Gazette has exactly one editor and zero fact-checkers. The facts above came with receipts anyway.</li></ul></section>' +
          '<p class="gz-foot">When a new issue lands, the flag on the mailbox goes up.</p></article>';
        wire();
      };
      var wire = function () {
        var on = function (sel, fn) { var x = pane.querySelector(sel); if (x) x.addEventListener('click', function (e) { e.preventDefault(); fn(); }); };
        gzWire(pane);
        gzShare(pane, cur);
        on('.gz-write', function () { show('write'); });
        on('.gz-pass', function () { frenPassport(); });
        on('.gz-fren', function () { avatarMaker(); });
        on('.gz-betaad', function () { adPlayer(Math.max(0, adByFile('pond_beta.mpg'))); });
        on('.gz-lan', function () { lanParty(); });
        on('.gz-paint', function () { drawGuess(); });
        on('.gz-wpgo', wheresPepe);
        on('.gz-king', function () { pondKingApp(); });
        on('.gz-wpgo2', wheresPepe);
        on('.gz-hof', function () { wpHallOfFame(); });
        on('.gz-king2', function () { pondKingApp(); });
        on('.gz-wpad', function () { adPlayer(Math.max(0, adByFile('pepe_guesser.mpg'))); });
        on('.gz-tv', function () { adPlayer(Math.max(0, adByFile('host_wanted.mpg'))); });
        var tvn = pane.querySelector('.gz-tvnote');
        if (tvn) {
          var ai = adByFile('internet_in_your_internet.mpg');
          tvn.innerHTML = ai >= 0 ? '<b>📌 New on PEP-TV:</b> “An internet in your internet”. <a href="#" class="gz-newad">Watch the ad</a>' : '<b>📌 ' + (function () { var at = new Date(Date.parse('2026-11-04T20:00:00+01:00')); return (at.toDateString() === new Date().toDateString() ? 'Today' : 'Tomorrow') + ' at ' + at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); })() + ' on PEP-TV:</b> a new ad about where the pond is heading. Stay tuned.';
          on('.gz-newad', function () { adPlayer(ai); });
        }
        on('.gz-frog', pondWarsApp);
        on('.gz-frogad', function () { adPlayer(Math.max(0, adByFile('frogageddon.mpg'))); });
        on('.gz-miner', minerApp);
        on('.gz-yeet', function () { yeetApp(); });
        pane.querySelectorAll('.gz-poll').forEach(paintPoll);
        var avas = pane.querySelectorAll('.gz-ava');   // Gazette #11: the frens' own Fren avatars
        if (avas.length) avatarOptions().then(function (o) {
          passportCss();
          avas.forEach(function (x) { var look = x.getAttribute('data-ava') === 'king' ? GZ11_KING : GZ11_NAUX; x.replaceChildren(avatarStack(o, look, 'The Fren of ' + x.getAttribute('data-nick'))); });
        }, function () {});
        var ng = pane.querySelector('.gz-ng');   // how far the new-game poll is from 15 YES
        if (ng) rpc('gry_new_game', {}).then(function (r) {
          if (!r || r.yes == null) { ng.remove(); return; }
          ng.innerHTML = r.open ? '🎉 <b>' + fmt.int(r.yes) + ' YES: it is open!</b> Look in the games menu.' : '<b>' + fmt.int(r.yes) + ' / ' + fmt.int(r.need) + ' YES</b> so far.';
        }, function () { ng.remove(); });
        on('.gz-online', function () {
          show('write');
          var lb = pane.querySelector('.lt-body'); if (lb) { lb.value = 'Dear Editor, I want FROGAGEDDON online! '; lb.dispatchEvent(new Event('input')); lb.focus(); }
        });
        var live = pane.querySelector('.gz-live');   // today's real Pepe Guesser count, next to the record
        if (live) rpc('gry_wp_count').then(function (c) { if (c && c.players) live.innerHTML = 'Today so far: <b>' + fmt.int(c.players) + (c.players === 1 ? ' player' : ' players') + '</b> 🐸'; else live.remove(); }, function () { live.remove(); });
        var gp = pane.querySelector('.gz-price');   // the live PEP price, same source as the tray
        if (gp) {
          if (!window.PepPrices) gp.remove();
          else window.PepPrices.pepQuote().then(function (q) {
            if (!q || q.usd == null) { gp.remove(); return; }
            gp.innerHTML = 'PEP now: <b>' + fmt.usd(q.usd) + '</b>' + (q.change_24h == null ? '' : ' (' + (q.change_24h < 0 ? '▼ ' : '▲ ') + fmt.pct(Math.abs(q.change_24h)) + ' in 24 h)');
          }, function () { gp.remove(); });
        }
        var cnt = pane.querySelector('.gz-count:not(.gz-live):not(.gz-price)');
        if (cnt) { var paintCount = function () { cnt.innerHTML = launchText(); }; paintCount(); ct = setInterval(paintCount, 1000); }
      };
      A.body.querySelectorAll('.mail-list button').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-v')); }); });
      A.show = show;
      paintOwner();
      checkLetters().then(paintOwner);
      show('gz');
    }, 760);
    if (view && A && A.show) A.show(view);
  }
  function writeLetter(pane) {
    var me = whoAmI(), nick = ''; try { nick = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
    pane.innerHTML = '<form class="letter"><p class="lt-head"><b>To:</b> The Editor-in-chief, The Pond Gazette<br><b>From:</b> ' +
      (me && me.discord ? esc(me.name) + ' <span class="hs-ok" title="Verified with Discord">✓</span>'
        : '<input class="ac-in lt-name" maxlength="40" placeholder="Your nickname (optional)" value="' + esc(nick) + '">') + '</p>' +
      '<textarea class="ac-in lt-body" rows="7" maxlength="1500" placeholder="Dear Editor, … An idea, a bug, a game you want, a notice for the board, anything."></textarea>' +
      '<label class="lt-print"><input type="checkbox" class="lt-ok"> OK to print my letter (and name) in the Gazette</label>' +
      '<div class="app-row"><button type="submit" class="app-btn go lt-send">✉️ Send</button><span class="lt-left hs-note"></span></div>' +
      '<p class="hs-note lt-msg">' + (me ? 'Only the editor reads letters. Up to 3 a day.' : 'Sending takes a quick log on: one click as a guest (after a short bot check) or with Discord. Only the editor reads letters. Up to 3 a day.') + '</p></form>';
    var f = pane.querySelector('form'), body = f.querySelector('.lt-body'), left = f.querySelector('.lt-left'), msg = f.querySelector('.lt-msg'), btn = f.querySelector('.lt-send');
    var count = function () { left.textContent = (1500 - body.value.length) + ' left'; };
    var hint = msg.textContent;
    body.addEventListener('input', function () { count(); if (msg.classList.contains('err')) { msg.classList.remove('err'); msg.textContent = hint; } }); count();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = body.value.trim(), nm = f.querySelector('.lt-name');
      if (text.length < 2) { msg.textContent = 'Write a few words first.'; msg.classList.add('err'); body.focus(); return; }
      btn.disabled = true; msg.classList.remove('err'); msg.textContent = 'Sending…';
      freshSession().then(function (s) { return s || (msg.textContent = 'Quick bot check…', guestSignIn()); })
        .then(function () { return chatRpc('gry_letter_send', { p_body: text, p_name: nm ? nm.value.trim() : '', p_page: location.pathname, p_print: !!f.querySelector('.lt-ok').checked }); })
        .then(function () {
          pane.innerHTML = '<div class="tip lt-done"><img src="img/gif-045.webp" alt="" width="96" height="96"><div><b>Letter sent! 🐸</b><p>It landed on the editor\'s desk. If you ticked “OK to print”, watch the next issue of the Gazette.</p><button type="button" class="app-btn lt-again">Write another</button></div></div>';
          pane.querySelector('.lt-again').addEventListener('click', function () { writeLetter(pane); });
        }, function (err) { btn.disabled = false; msg.textContent = err.message || 'The mailbox cannot be reached right now. Try again in a minute.'; msg.classList.add('err'); });
    });
    setTimeout(function () { body.focus(); }, 50);
  }
  function letterInbox(pane, after) {
    pane.innerHTML = '<p class="hs-note">Opening the mailbox…</p>';
    checkLetters().then(function (box) {
      if (after) after();
      if (!box) { pane.innerHTML = '<p class="hs-note">Only the site owner can open this mailbox.</p>'; return; }
      if (!box.letters.length) { pane.innerHTML = '<div class="letters"><p class="hs-note">No letters yet. When someone writes, the flag on the mailbox goes up.</p></div>'; return; }
      // Passport owner tools (only with the Passport beta on, until its migrations run on launch day):
      // the "Printed" mark (Junior Editor 1, Senior Editor 5, Vox Populi 10) and BALI.
      var tools = function (l) {
        if (!FREN) return '';
        var t = '';
        if (l.print) t += '<button type="button" class="app-btn lt-printed" aria-pressed="' + !!l.printed + '" title="Printed in The Pond Gazette. Counts for Junior Editor (1), Senior Editor (5) and Vox Populi (10).">' +
          (l.printed ? '✅ Printed' : '🖨 Mark printed') + '</button>';
        return t;
      };
      var printedNote = function (l) { return l.discord && l.printed_count ? 'Printed letters from this fren: ' + l.printed_count + '. ' : ''; };
      pane.innerHTML = '<div class="letters">' + (FREN ? '<div class="app-row lt-bali"><span class="grow">BALI mythic stamp: <b>' + (box.bali_open ? 'open' : 'closed') + '</b></span>' +
          '<button type="button" class="app-btn lt-bali-btn">' + (box.bali_open ? 'Close BALI' : '🏝 PEP hit $0.01? Open BALI…') + '</button></div>' : '') + box.letters.map(function (l) {
        return '<details class="lt-item' + (l.read ? '' : ' new') + '" data-id="' + l.id + '"><summary><b>' + (l.discord ? esc(l.name) + ' <span class="hs-ok" title="Discord">✓</span>' : esc(l.name) + ' <small>(guest)</small>') + '</b>' +
          '<small>' + esc(new Date(l.at).toLocaleString('en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</small>' +
          (l.print ? '<span class="lt-tag">' + (l.printed ? '✅ Printed' : '🖨 OK to print') + '</span>' : '') + '<span class="lt-peek">' + esc(l.body.slice(0, 70)) + '</span></summary>' +
          '<p class="lt-text">' + esc(l.body) + '</p><p class="hs-note lt-note">' + (l.page ? 'Sent from ' + esc(l.page) + '. ' : '') + esc(printedNote(l)) + '</p>' +
          '<div class="app-row">' + tools(l) + '<button type="button" class="app-btn lt-del">🗑 Delete</button></div></details>';
      }).join('') + '</div>';
      var baliBtn = pane.querySelector('.lt-bali-btn');
      if (baliBtn) baliBtn.addEventListener('click', function () {
        var opening = !box.bali_open;
        // opening hands the mythic stamp to every fren who visits, so it takes a second click
        if (opening && !baliBtn.classList.contains('armed')) {
          baliBtn.classList.add('armed');
          baliBtn.textContent = 'Only if PEP is really at $0.01: click again to give BALI to every fren';
          setTimeout(function () { if (baliBtn.classList.contains('armed')) { baliBtn.classList.remove('armed'); baliBtn.textContent = '🏝 PEP hit $0.01? Open BALI…'; } }, 6000);
          return;
        }
        baliBtn.classList.remove('armed');
        baliBtn.disabled = true;
        rpc('gry_passport_bali', { p_open: opening }).then(function (r) {
          box.bali_open = !!(r && r.bali_open);
          baliBtn.disabled = false;
          baliBtn.textContent = box.bali_open ? 'Close BALI' : '🏝 PEP hit $0.01? Open BALI…';
          baliBtn.previousSibling.innerHTML = 'BALI mythic stamp: <b>' + (box.bali_open ? 'open' : 'closed') + '</b>' + (box.bali_open ? ' · every fren gets it on their next visit' : '');
        }, function (e) { baliBtn.disabled = false; alert(e.message); });
      });
      pane.querySelectorAll('.lt-item').forEach(function (d) {
        var id = +d.getAttribute('data-id');
        d.addEventListener('toggle', function () {
          if (!d.open || !d.classList.contains('new')) return;
          d.classList.remove('new');
          rpc('gry_letter_mark', { p_id: id }).then(function () { if (letterBox && letterBox.unread) letterBox.unread--; paintMail(); if (after) after(); }, function () {});
        });
        var l = box.letters.find(function (x) { return x.id === id; }) || {};
        var pr = d.querySelector('.lt-printed');
        if (pr) pr.addEventListener('click', function () {
          pr.disabled = true;
          rpc('gry_letter_printed', { p_id: id, p_printed: !l.printed }).then(function (r) {
            l.printed = !!(r && r.printed);
            if (r && typeof r.printed_count === 'number') {
              l.printed_count = r.printed_count;
            }
            pr.disabled = false;
            pr.setAttribute('aria-pressed', String(l.printed));
            pr.textContent = l.printed ? '✅ Printed' : '🖨 Mark printed';
            var tag = d.querySelector('.lt-tag'); if (tag) tag.textContent = l.printed ? '✅ Printed' : '🖨 OK to print';
            d.querySelector('.lt-note').textContent = (l.page ? 'Sent from ' + l.page + '. ' : '') + printedNote(l);
          }, function (e) { pr.disabled = false; alert(e.message); });
        });
        d.querySelector('.lt-del').addEventListener('click', function () {
          if (!confirm('Delete this letter for good?')) return;
          rpc('gry_letter_mark', { p_id: id, p_delete: true }).then(function () { d.remove(); }, function (e) { alert(e.message); });
        });
      });
    });
  }

  // ---------- Recycle Bin: the paper-hands files and a note with the easter egg codes ----------
  function paperHands() {
    openApp('bin', 'Recycle Bin', 'recycle-bin', function (A) {
      var FILES = [
        ['📄', 'sold_at_the_bottom.txt', '2 KB', 'Opened 400 times. Still says the same thing.'],
        ['🔑', 'seed_phrase_for_support.txt', '0 KB', 'Empty. Good. Nobody legit asks for a seed phrase, so you never wrote one here.'],
        ['📈', 'wen_moon_prediction.xls', '1 KB', 'Corrupted. The frog does not do price predictions.'],
        ['🐸', 'PEPE_not_PEP.lnk', '1 KB', 'Shortcut to the wrong frog. PEP has its own chain; PEPE is an ERC-20 token.', function () { discoverSecret('wrong_frog'); }],
        ['📸', 'screenshot_of_someone_elses_gains.png', '3 MB', 'Not your keys, not your coins, not your screenshot.'],
        ['💻', 'legendary_laptop_receipt.pdf', '40M PEP', 'Receipt for one laptop, paid in PEP. Double-click to see what it costs today.'],
        ['🧻', 'paper_hands.exe', '∞ KB', 'Runs automatically during every dip.'],
        ['📝', 'notes.txt', '1 KB', 'A crumpled note. Somebody wrote down secrets. Double-click (or tap) to read it.', notes]
      ].concat(mapOn() ? [['🗜️', 'map_piece.zip', '1 KB', 'An old archive. It is locked. Double-click (or tap) to try a password.', mapZip]] : []);
      A.body.innerHTML = '<ul class="bin-list">' + FILES.map(function (f, i) { return '<li data-i="' + i + '"><span aria-hidden="true">' + f[0] + '</span><span>' + f[1] + '</span><small>' + f[2] + '</small></li>'; }).join('') + '</ul>' +
        '<p class="bin-tip">Click a file to see what is inside.</p><div class="app-row"><span class="grow">' + FILES.length + ' object(s)</span><button type="button" class="app-btn bin-empty">Empty Recycle Bin</button></div>';
      var tip = A.body.querySelector('.bin-tip');
      A.body.querySelectorAll('.bin-list li').forEach(function (li) {
        var f = FILES[+li.getAttribute('data-i')];
        li.addEventListener('click', function () { var was = li.classList.contains('sel'); A.body.querySelectorAll('.bin-list li').forEach(function (x) { x.classList.toggle('sel', x === li); }); tip.textContent = f[3]; if (f[4] && (was || !matchMedia('(hover: hover) and (pointer: fine)').matches)) f[4](); });
        li.addEventListener('dblclick', function () { if (f[4]) f[4](); });
      });
      A.body.querySelector('.bin-empty').addEventListener('click', function () { tip.textContent = 'Cannot empty the Recycle Bin: the paper hands already sold themselves. Diamond hands are in another folder.'; });
    }, 420);
  }

  // notes.txt in the Recycle Bin: every easter egg, written down by a frog who keeps forgetting them
  function notes() {
    var L = [
      'NOTES.TXT - do NOT share (ok maybe with frens)',
      '',
      'keyboard, anywhere on the desktop:',
      '  type  wen      -> ask the eternal question',
      '  type  seed     -> security lesson',
      '  type  moon     -> look for the moon',
      '  type  laptop   -> the legendary 40M PEP laptop',
      '  type  tip      -> about me (and the tip addresses)',
      '  up up down down left right left right B A',
      '',
      'mouse / finger:',
      '  click Start 7 times, fast',
      '  click the PEP price in the tray (bottom right)',
      '  click the clock',
      '  right-click the wallpaper',
      '  Start > Shut down > Touch grass',
      '  do nothing for 2 minutes',
      '  green bar at the very right = show desktop',
      '',
      'with frens (on the desktop): Pond Curling, Pond King,',
      '  PEPaint, board games (chess, checkers, connect four,',
      '  sea battle). no need to be online together',
      '  for curling: shoot, go to bed, watch the replay later.',
      'arcade folder (solo): FROGAGEDDON, YEET THE PEP,',
      '  PEPE SWEEPER, FUD Invaders, PEP Snake, Pepe Miner.',
      'Pond Bulletin = every open challenge and every result.',
      'Pepe Guesser = a new photo every day (and free PEP).',
      'LEADERS = every top 10 in one place.',
      'high score or it did not happen.',
      '',
      'P.S. nobody legit ever asks for your seed phrase.'
    ];
    var A = openApp('notes', 'notes.txt - Notepad', 'recycle-bin', function (A) {
      A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
      A.body.querySelector('.notepad').textContent = L.join('\n');
    }, 460);
    return A;
  }


  // ---------- Shop: the official Pepecoin shop, in a new tab ----------
  var SHOP = 'https://shop.pepecoin.com/';

  // ---------- live numbers, for the PEP-TV crawl ----------
  function liveFacts() {
    var items = [];
    var q = window.PepPrices ? window.PepPrices.pepQuote().catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([q, json('ticker.json').catch(function () { return null; }), json('network.json').catch(function () { return null; })]).then(function (r) {
      var pq = r[0], t = r[1], n = r[2];
      var price = pq && pq.usd != null ? pq : (t && t.price);
      if (price && price.usd != null) items.push(['PEP', fmt.usd(price.usd) + (price.change_24h == null ? '' : ' ' + (price.change_24h < 0 ? '▼' : '▲') + fmt.pct(Math.abs(price.change_24h)))]);
      if (t && t.hashrate) items.push(['HASHRATE', fmt.hash(t.hashrate.hs)]);
      var last = n && n.rows && n.rows[n.rows.length - 1];
      if (last) { items.push(['BLOCK', fmt.int(last[1])]); items.push(['SUPPLY', fmt.compact(last[2]) + ' PEP']); }
      if (t && t.tops && t.tops['10'] != null) items.push(['TOP 10', fmt.pct(t.tops['10']) + ' of supply']);
      items.push(['NFA', 'the frog is not a financial advisor']);
      return items;
    });
  }

  // ---------- PEP-TV Ads: a folder of fake late-night infomercials, played in a TV window ----------
  // Every claim in them is a fact from this site; the "offers" are jokes, and every ad says so.
  // New ads: give them "added" (YYYY-MM-DD). For 21 days an ad nobody has played here yet gets a red dot,
  // on the PEP-TV Ads desktop icon and on the ad in the folder (like a Win98 "new" mark). Playing it clears the dot.
  // a Fren from the Avatar Maker's own layers, for the ads (same paint order as avatar-options.json:
  // layers_order [bg, base, clothing, mouth, eyes, hat, accessory]). Reward parts appear only to show what a stamp opens.
  function adFren(c, m, e, h, a) {
    return '<span class="ad-fren" aria-hidden="true">' + ['bg_forest', 'base_frog', c, m, e, h, a].map(function (id) { return '<img src="avatar-assets/layers/' + id + '.webp" alt="">'; }).join('') + '</span>';
  }
  // one stamp from the Passport's own v3 sheet (passport-assets/stamps-v3.webp), by its id
  function adStamp(id, cls) {
    var k = Math.max(0, PP_V3.indexOf(id));
    return '<span class="ad-stamp' + (cls ? ' ' + cls : '') + '" style="background-position-x:' + (k * 100 / (PP_V3.length - 1)).toFixed(4) + '%" aria-hidden="true"></span>';
  }
  // the cheap stuff late-night TV was made of: starburst stickers, glitter, a blinking phone number, a "real customer"
  function adBurst(text, pos, color) { return '<span class="ad-burst ' + pos + (color ? ' ' + color : '') + '" aria-hidden="true">' + text + '</span>'; }
  function adGlitter() { return '<span class="ad-glitter" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✶</i><i>✧</i><i>✦</i><i>✶</i><i>✧</i></span>'; }
  function adPhone(text) { return '<p class="ad-phone">' + text + '</p>'; }
  function adTesti(face, quote, who) { return '<div class="ad-testi"><span class="ad-testi-pic">' + face + '<small>REAL FROG*</small></span><div><p class="ad-testi-q">“' + quote + '”</p><p class="ad-testi-who">' + who + '</p></div></div>'; }
  // the pond duels' own pixel art (docs/games/img/pond/), scaled up in whole steps, never smoothed
  function adGochi(name, cls) { return '<img class="ad-px' + (cls ? ' ' + cls : '') + '" src="../games/img/pepegochi/' + name + '.png" alt="">'; }
  function adPx(name, cls) { return '<img class="ad-px' + (cls ? ' ' + cls : '') + '" src="../games/img/pond/' + name + '.png" alt="">'; }
  function adLiliesUnused() { return '<span class="ad-lilies" aria-hidden="true">' + ['a', 'b', 'c'].map(function (k) { return '<span>' + adPx('lily-pad-' + k) + '<i>?</i></span>'; }).join('') + '</span>'; }
  // a special avatar (one picture over a background), as the online list shows it
  function adSpecial(bg, id) { return '<span class="ad-fren" aria-hidden="true"><img src="avatar-assets/layers/' + bg + '.webp" alt=""><img src="avatar-assets/layers/' + id + '.webp" alt=""></span>'; }
  // LAN Party's "Frens online" list in miniature: a face (an avatar) or a plain green dot, a name, the ✓
  function adOnline(rows, more) {
    return '<div class="ad-online" aria-hidden="true"><p class="ad-online-h">▾ Frens online (' + rows.length + ')</p>' + rows.map(function (r) {
      return '<p class="ad-online-r' + (r[2] ? ' is-you' : '') + '">' + (r[0] ? '<span class="ad-online-av">' + r[0] + '</span>' : '<span class="ad-online-dot"></span>') + '<b>' + r[1] + '</b><i>✓</i></p>';
    }).join('') + (more ? '<p class="ad-online-more">' + more + '</p>' : '') + '</div>';
  }
  var ADS = [
    // Scrypt Family Giveaway (owner + chromatic, December 2026): 16 free ebooks of "Dogecoin Tricks", 2 for every Scrypt
    // community, entries until 25 Dec 8 PM PT on pepecoinhub.com/scrypt. Real facts only; the draw comes from a PEP block hash.
    { file: 'free_book_for_frens.mpg', added: '2026-12-18', ms: 4600, title: 'Free books for the whole Scrypt family', ch: 'CH 101 · THE MIDNIGHT BOOK CLUB', iconSrc: 'img/dogecoin-tricks.jpg', scenes: [
      adBurst('FREE!', 'b-tr', 'b-red') + '<p class="ad-kick ad-blink">Calling all Scrypt frens!</p><img class="ad-pic" src="img/dogecoin-tricks.jpg" alt=""><h3 class="ad-big">16 free<br><em>ebooks!</em></h3>',
      '<p class="ad-kick">Written by chromatic, a Dogecoin Core dev</p><h3 class="ad-big">Dogecoin<br><em>Tricks!</em></h3><p class="ad-sub">101 short, practical tricks: run your own node, keep your wallet safe, tip, build, even make art. Most of them work on every Scrypt coin.</p>',
      '<p class="ad-kick">LTC? DOGE? PEP? BELLS? You too!</p><h3 class="ad-big">2 copies for<br><em>every community!</em></h3><p class="ad-coins"><img src="../assets/coins/ltc.png" alt=""><img src="../assets/coins/doge.png" alt=""><img src="img/pep-logo.webp" alt=""><img src="../assets/coins/bells.png" alt=""><img src="../assets/coins/lky.png" alt=""><img src="../assets/coins/jkc.png" alt=""><img src="../assets/coins/dingo.png" alt=""><img src="../assets/coins/shic.png" alt=""></p><p class="ad-sub">Pick your coin and watch the leaderboard: which family shows up the most?</p>',
      '<p class="ad-kick">How hard is it?</p><h3 class="ad-big">One question.<br><em>30 seconds.</em></h3><p class="ad-sub">Your favorite Scrypt coin and why. Then share your own link: every fren who enters through it gives you +1 ticket, up to +5.</p>',
      '<p class="ad-kick ad-blink">Entries open now, until 25 December</p><h3 class="ad-big">A PEP block<br><em>picks the winners!</em></h3><p class="ad-fine">Free. No wallet, no purchase. Entries close 25 December, 8 PM PT; then Pepecoin block #1,351,100 picks the winners, and anyone can check it. Pepmas drop frens: tick the box in the drop for 1 extra book.</p><a class="ad-cta" href="../scrypt/" target="_blank" rel="noopener">Enter the giveaway →</a>'
    ] },
    // 13 December (owner): FROGAGEDDON goes online. A recruitment spot in the spirit of 80s action films and artillery
    // classics: camo, stencil letters, orders in steps. Real facts only: rooms, invite link, record, match stats, bug reports.
    { file: 'frogageddon_online.mpg', added: '2026-12-13', from: '2026-12-13T19:00:00+01:00', look: 'army', kitsch: true, ms: 5000, title: 'FROGAGEDDON ONLINE: the pond needs YOU', ch: 'CH 1988 · FREN SOFTWARE WAR ROOM', icon: 'pondwars', scenes: [
      adBurst('NOW<br>ONLINE!', 'b-tr', 'b-red') + '<p class="ad-kick ad-blink">Attention, frog!</p><img class="ad-hero" src="../games/img/pondwars/title.jpg" alt=""><h3 class="ad-big">FROGAGEDDON<br><em>goes online!</em></h3><p class="ad-sub">Your phone. Your fren\'s laptop. One pond. Two armies.</p>',
      '<p class="ad-kick">Order no. 1: recruit</p><h3 class="ad-big">Find a fren.<br><em>Any fren!</em></h3><p class="ad-sub">Your cousin. Your coworker. That frog in LAN Party who says he is "pretty good at artillery games". Open FROGAGEDDON → MULTIPLAYER → ONLINE, create a room, send the link.</p>',
      '<p class="ad-kick">Order no. 2: deploy</p><h3 class="ad-big">Two devices.<br><em>One war.</em></h3><p class="ad-sub">Bazookas. Grenades. Land mines. A grapple rope. A jetpack. The Golden Foot. Turns go back and forth live, and you both watch every blast.</p>',
      '<p class="ad-kick">Order no. 3: glory</p><h3 class="ad-big">Every win goes<br><em>on your record.</em></h3><ul class="ad-tape"><li><b>W</b>wins</li><li><b>L</b>losses</li><li><b>🔥</b>win streak</li><li><b>📋</b>match stats</li></ul><p class="ad-sub">After every war: a full battle report. Damage, knockouts, the best shot and the score in your room.</p>',
      adBurst('BUG?<br>TELL US!', 'b-br', 'b-red') + '<p class="ad-kick"><span class="ad-classified">FIELD TEST</span></p><h3 class="ad-big">Found a bug?<br><em>Report it, soldier!</em></h3><p class="ad-sub">Frog stuck in a wall? Fren vanished mid-turn? Write it in LAN Party or on the Pepecoin Discord. Every report makes the pond stronger.</p>',
      '<p class="ad-kick ad-blink">The pond needs YOU</p><h3 class="ad-big">Grab a fren.<br><em>Go to war!</em></h3><p class="ad-fine">Free. No PEP, no stakes, no prizes: only glory and your win/loss record. Log on as a guest or with Discord. Single player vs the CPU and two players on one device still work too.</p><button type="button" class="ad-cta ad-frogbtn">Play FROGAGEDDON →</button>'
    ] },
    // 7 December (owner): faces in LAN Party's online list. Set your avatar in the Fren Passport and it stands next to
    // your name; during Pepmas every fren who logs on gets Santa Fren, and the daily Pepmas PEP drop runs in LAN Party.
    // A Christmas look (owner: not pink), Santa Fren by the second scene. Names in the list are made up.
    { file: 'faces_not_dots.mpg', added: '2026-12-07', look: 'pepmas', ms: 4800, title: 'Faces, not dots: show the pond who you are', ch: 'CH 25 · PEPMAS SPECIAL', icon: 'fresh-fren', scenes: [
      '<div class="ad-row">' + adOnline([[adFren('clothing_shirt_tie', 'mouth_smile', 'eyes_happy', 'hat_crown', 'accessory_shades'), 'SirCroaksALot'], [null, 'frog_4417'], [adSpecial('bg_snow', 'special_santa'), 'RibbitRose'], [null, 'guest_frog'], [adFren('clothing_camo', 'mouth_smirk', 'eyes_side', 'hat_explorer', 'accessory_none'), 'LilyPadLarry']], '+ 6 frens reading quietly') + '<div><p class="ad-kick">Peek at LAN Party\'s online list…</p><h3 class="ad-big">Some frogs have<br><em>faces.</em></h3><p class="ad-sub">Others are just a little green dot. Which one would you say gm to?</p></div></div>',
      adBurst('FREE<br>GIFT!', 'b-br', 'b-red') + '<div class="ad-row">' + adSpecial('bg_snow', 'special_santa') + '<div><p class="ad-kick">Happy Pepmas special!</p><h3 class="ad-big">Santa Fren,<br><em>on the house!</em></h3><p class="ad-sub">Log on with Discord any day of Pepmas (2–31 December) and you get the Pepmas 2026 stamp. It opens the Santa Fren avatar. Cocoa included.</p></div></div>',
      '<p class="ad-kick">Your look, your vibe, your frog</p><h3 class="ad-big">Express<br><em>yourself!</em></h3><div class="ad-frens">' + adSpecial('bg_snow', 'special_santa') + adFren('clothing_black_hoodie', 'mouth_tongue', 'eyes_3d', 'hat_beanie', 'accessory_headphones') + adFren('clothing_purple_hoodie', 'mouth_teeth', 'eyes_hypno', 'hat_pep_cap', 'accessory_round') + '</div><p class="ad-sub">Santa hat, crown, camo, 3D glasses… Thousands of free looks. The one you save stands next to your name in the chat.</p>',
      '<p class="ad-kick">Step 1. Open your Fren Passport</p><h3 class="ad-big">Pick a look.<br><em>Hit save.</em></h3><p class="ad-sub">In your Passport, open your avatar and dress your frog up. Stamps open rarer looks: Batman, a vampire, a knight, a king…</p><p class="ad-sub">From then on your face shows in LAN Party\'s online list, on your fren card and in your Passport.</p>',
      adTesti(adFren('clothing_suit', 'mouth_laugh', 'eyes_happy', 'hat_detective', 'accessory_round'), 'For weeks I was a green dot. Then I put on a detective hat. Now frens ask me to solve their bugs.', 'A former dot, illustrated') + '<p class="ad-fine">*A drawing. The hat is real.</p>',
      adBurst('GET A<br>FACE!', 'b-tr') + '<p class="ad-kick ad-blink">Dots! Lurkers! Frogs!</p><h3 class="ad-big">Show the pond<br><em>who you are!</em></h3><p class="ad-drop">🎁 While you are in LAN Party: the <b>Pepmas Drop</b>. Free PEP every day until New Year, 1,000,000 PEP in all. Join with your PEP address.</p><p class="ad-fine">Free. No NFTs, no rarity, nothing to buy. Log on with Discord to save a look; guests can try every look and stay a dot.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-frenbtn">Make my avatar →</button><button type="button" class="ad-cta ad-lanbtn">Join the drop →</button></div>'
    ] },
    // 1 December: POND CURLING opens on the PondOS desktop. A big-fight style sports promo for the first Cup.
    { file: 'pond_curling.mpg', added: '2026-12-01', look: 'fight', kitsch: true, ms: 4800, title: 'Pond Curling Cup: tonight, live from the lily pad', ch: 'CH 5 · POND SPORTS, LIVE', icon: 'curling', scenes: [
      adBurst('NEW<br>SPORT!', 'b-tr', 'b-pink') + '<p class="ad-kick">Live from the lily pad stadium…</p><div class="ad-row"><img class="ad-px ad-px-xl ad-shine" src="../games/img/curling.svg" alt=""><h3 class="ad-big">The POND<br><em>CURLING CUP!</em></h3></div><p class="ad-sub">A brand-new duel on your PondOS desktop. Slide a frog at the lily pad. Your rival slides at the very same moment.</p>',
      '<div class="ad-row"><img class="ad-px ad-px-xl" src="../games/img/curling.svg" alt=""><div><p class="ad-kick">Rule number one: aim in secret</p><h3 class="ad-big">Pull back.<br><em>Let go!</em></h3><p class="ad-sub">Drag back like a slingshot, pick a spin, slide. Nobody sees your shot until both frogs are in. Then BOTH frogs hit the water at once.</p></div></div>',
      adBurst('BONK!', 'b-br', 'b-red') + '<p class="ad-kick">Three rounds. Every frog stays on the water.</p><h3 class="ad-big">Knock them off.<br><em>Curl around!</em></h3><p class="ad-sub">Bump their frog off the pad. Curl past a blocker with spin. Nudge your own into the pink middle: 5 points, and +2 for the frog closest to it.</p>',
      '<p class="ad-kick">The sport for busy frogs</p><h3 class="ad-big">No need to be<br><em>online together!</em></h3><p class="ad-sub">Shoot and go to bed. Next time you open PondOS you watch the replay of both shots first, then aim the next round. 48 hours per round.</p>',
      adTesti(adFren('clothing_shirt_tie', 'mouth_teeth', 'eyes_happy', 'hat_none', 'accessory_none'), 'I curled my frog around TWO blockers into the pink. My rival watched the replay four times. Then asked for a rematch.', 'Pond Curling Cup contender, illustrated') + '<p class="ad-fine">*A drawing. The replays are real.</p>',
      adBurst('SLIDE<br>NOW!', 'b-tr') + '<p class="ad-kick ad-blink">Frogs, take your stones!</p><h3 class="ad-big">Come on,<br><em>slide!</em></h3>' + adPhone('☎ NO PHONE · IT\'S ON YOUR DESKTOP') + '<p class="ad-fine">Free. No PEP, no stakes: only glory, a scoreboard and your name on the Pond Bulletin. Discord frogs and guests welcome.</p><button type="button" class="ad-cta ad-curlbtn">Play Pond Curling →</button>'
    ] },
    // 30 November, PepeGochi day: PEPEGOCHI.EXE opens for everyone. A 90s toy commercial, with the frog's own art.
    { file: 'pepegochi.mpg', added: '2026-11-30', look: 'toy', kitsch: true, ms: 4800, title: 'PepeGochi: a frog of your own', ch: 'CH 98 · SATURDAY MORNING TOYS', icon: 'pep-logo', scenes: [
      adBurst('NEW!', 'b-tr', 'b-pink') + '<div class="ad-row">' + adGochi('pepegochi_egg_idle', 'ad-px-xl ad-wobble') + '<div><p class="ad-kick">Tired of frogs that never need you?</p><h3 class="ad-big">Meet your<br><em>PepeGochi!</em></h3><p class="ad-sub">A real frog egg on your PondOS desktop. One per Discord fren. It is waiting for you right now.</p></div></div>',
      '<p class="ad-kick">Collect all four stages!*</p><div class="ad-gochi-stages">' + adGochi('pepegochi_egg_idle') + '<b>→</b>' + adGochi('pepegochi_tadpole_idle') + '<b>→</b>' + adGochi('pepegochi_froglet_idle') + '<b>→</b>' + adGochi('pepegochi_adult_idle') + '</div><h3 class="ad-big">It hatches. It grows.<br><em>It judges you.</em></h3><p class="ad-sub">Feed it, clean it, play with it, let it sleep. Your very first care hatches the egg.</p><p class="ad-fine">*You get one frog. The stages come with good care, not with your wallet.</p>',
      '<div class="ad-row"><img class="ad-gochi-card" src="' + '../games/img/pepegochi/a12/postcard_moon.png" alt=""><div><p class="ad-kick">What does it do while you are away?</p><h3 class="ad-big">It has a<br><em>life of its own!</em></h3><p class="ad-sub">It keeps a diary. It goes on trips and sends postcards. It paints, it knocks on your screen, it hides in the Recycle Bin. Keep an eye on your taskbar.</p></div></div>',
      adBurst('CAUTION!', 'b-br', 'b-red') + '<div class="ad-row">' + adGochi('pepegochi_adult_packing', 'ad-px-xl') + '<div><p class="ad-kick">Warning: batteries not included. Feelings are.</p><h3 class="ad-big">Forget it too long and…<br><em>it packs a suitcase.</em></h3><p class="ad-sub">How long is too long? Nobody will tell you. Your frog will. In a letter.</p></div></div>',
      adTesti(adFren('clothing_shirt_tie', 'mouth_flat', 'eyes_bloodshot', 'hat_beanie', 'accessory_none'), 'I went to my cousin\'s wedding for a few days. My frog wrote about it in his diary. It was not kind.', 'A forgetful parent, illustrated') + '<p class="ad-fine">*A drawing. The diary is real.</p>',
      adGlitter() + '<div class="ad-row"><img class="ad-gochi-stamp ad-shine" src="' + '../games/img/pepegochi/a12/stamp_tourist.png" alt=""><div><p class="ad-kick">And that is not all, folks!</p><h3 class="ad-big">17 new stamps<br>for your <em>Passport!</em></h3><p class="ad-sub">First Hatch, Good Parent, Tourist, Golden Harvest… plus a question from your frog every day, with a ranking. 99 right answers make you Keeper of the Pond.</p></div></div>',
      adBurst('ADOPT<br>NOW!', 'b-tr') + '<p class="ad-kick ad-blink">Kids! Grown-ups! Frogs!</p><h3 class="ad-big">Get yours<br><em>today!</em></h3>' + adPhone('☎ NO PHONE · IT\'S IN THE GAMES MENU') + '<p class="ad-fine">Free. No PEP, nothing to buy, nothing to win but stamps. Log on with Discord to adopt. Your frog will never ask for your seed phrase, and neither will anyone honest.</p><button type="button" class="ad-cta ad-gochibtn">Adopt an egg →</button>'
    ] },
    // 28 November: PEP SPOTTED.EXE, frens pin PEP mentions and tip the finder. A wildlife documentary, filmed in the reeds.
    { file: 'pep_spotted.mpg', added: '2026-11-28', look: 'nature', kitsch: false, ms: 4800, title: 'PEP Spotted: in the wild', ch: 'CH 12 · THE POND WILDLIFE CHANNEL', icon: 'mentioned', scenes: [
      '<p class="ad-kick">Shhh… we are filming in the wild</p><h3 class="ad-big">A rare sight:<br><em>PEP, spotted!</em></h3><p class="ad-sub">Somewhere on X, a post about Pepecoin. It blends into the feed. Most frogs scroll right past it.</p>',
      '<div class="ad-row"><img class="ad-spot-ico" src="img/ico/mentioned.webp" alt=""><div><p class="ad-kick">Not this frog. Watch closely.</p><h3 class="ad-big">PEP<br><em>Spotted</em></h3><p class="ad-sub">A new app on your desktop. Seen PEP on X, Reddit, YouTube or in an article? Paste the link, add a few words, pin it.</p></div></div>',
      '<p class="ad-kick">Nature rewards the patient</p><h3 class="ad-big">Good finds<br>get <em>tips!</em></h3><p class="ad-sub">Every find also lands in LAN Party. For 24 hours, frens can tip the finder real PEP with Haze Wallet. 💚</p><p class="ad-fine">Tips are real PEP from real frens. You approve every tip yourself, in Haze. Nobody will ever ask for your seed phrase.</p>',
      adTesti(adFren('clothing_camo', 'mouth_smirk', 'eyes_happy', 'hat_explorer', 'accessory_round'), 'I waited three days in the reeds for one tweet about PEP. I pinned it. Two frens tipped me. Worth every mosquito.', 'A patient frog watcher, illustrated') + '<p class="ad-fine">*A drawing. The tips are real.</p>',
      '<p class="ad-kick ad-blink">● REC · Your turn, explorer</p><h3 class="ad-big">Go<br><em>spotting!</em></h3>' + adPhone('☎ NO PHONE · IT\'S ON YOUR DESKTOP') + '<p class="ad-fine">Up to 3 finds a day. Log on with Discord to pin. Everyone can read and open the links. A link from a fren is not advice: never connect your wallet because a page asks you to.</p><button type="button" class="ad-cta ad-spotbtn">Open PEP Spotted →</button>'
    ] },
    // Gazette #11 poll: Pepe Gold Hook, the honest miner. Shown only once Gold Hook is open (15 YES votes or the beta flag).
    { file: 'gold_hook.mpg', added: '2026-11-19', goldhook: true, look: 'fight', kitsch: false, ms: 4800, title: 'Pepe Gold Hook: a REAL miner simulator', ch: 'CH 6 · THE MINING CHANNEL', icon: 'goldhook', scenes: [
      adBurst('NEW<br>GAME!', 'b-tr') + '<p class="ad-kick">Mining games that play themselves?</p><img class="ad-gh-logo" src="../games/img/gold-hook/ui/pm-logo-goldhook.png" alt="Pepe Gold Hook"><h3 class="ad-big">A <em>REAL</em><br>miner simulator.</h3><p class="ad-sub">No idle clicking. No offline progress. One frog, one hook and a whole lot of dirt.</p>',
      '<div class="ad-row"><img class="ad-gh-miner" src="../games/img/gold-hook/ad/miner-strain.png" alt=""><div><p class="ad-kick">Warning: honest work ahead</p><h3 class="ad-big">Swing. Drop.<br><em>Pray.</em></h3><p class="ad-sub">The hook swings by itself, you pick the moment. Gold comes up fast. Rocks come up slow. Your pride comes up last.</p></div></div>',
      adBurst('OUCH!', 'b-br', 'b-red') + '<div class="ad-row"><img class="ad-gh-miner" src="../games/img/gold-hook/ad/miner-sad.png" alt=""><div><p class="ad-kick">Let\'s be honest: it is NOT easy</p><h3 class="ad-big">Miss the goal.<br><em>Run over.</em></h3><p class="ad-sub">20 levels, and every level has a PEP goal. Miss one and the whole run ends. Our test frog cried on level 3. Twice.</p></div></div>',
      adBurst('WAIT!<br>THERE\'S<br>MORE!', 'b-tr') + '<div class="ad-row"><img class="ad-gh-miner" src="../games/img/gold-hook/ad/miner-boom.png" alt=""><div><p class="ad-kick">Pulled up a giant rock?</p><h3 class="ad-big">Bad catch?<br><em>Blow it up!</em></h3><p class="ad-sub">Press D while reeling in. Up to 3 sticks. Between levels the shop sells faster reels, stronger arms and a bigger clock.</p></div></div>',
      adTesti(adFren('clothing_blue', 'mouth_shout', 'eyes_bloodshot', 'hat_hardhat', 'accessory_none'), 'I thought gold mining would be relaxing. Then a rock took forever to come up. I aged. My frens beat my score.', 'A humbled miner, illustrated') + '<p class="ad-fine">*A drawing. The rock was real (in the game).</p>',
      adGlitter() + '<div class="ad-row"><img class="ad-gh-miner" src="../games/img/gold-hook/ad/miner-cheer.png" alt=""><div><p class="ad-kick ad-blink">Think you can do better?</p><h3 class="ad-big">Check your<br><em>frens\' scores!</em></h3><p class="ad-sub">The server replays every run, so the Leaders board does not lie. Find out who in the pond can actually dig.</p></div></div>' + adPhone('☎ NO PHONE · IT\'S IN THE GAMES MENU') + '<p class="ad-fine">Free. Game PEP are points, never real coins.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-ghbtn">Grab the hook →</button><button type="button" class="ad-cta ad-ghlead">Frens\' scores</button></div>'
    ] },
    // 14 November: POND DUELS (Pond King; Three Lilies retired 2026-12-11) open on the PondOS desktop
    { file: 'pond_duels.mpg', added: '2026-11-14', look: 'gameshow', kitsch: true, ms: 4800, title: 'POND DUELS: the game show', ch: 'CH 3 · POND DUELS, THE GAME SHOW', icon: 'pond-king', scenes: [
      adBurst('NEW<br>SHOW!', 'b-tr', 'b-pink') + '<p class="ad-kick">The only game show where nobody has to be online at the same time!</p><div class="ad-vs">' + adPx('king-stamp') + '<b>VS</b>' + adPx('king-stamp') + '</div><h3 class="ad-big">It\'s time for<br><em>POND DUELS!</em></h3><p class="ad-sub">Duels sitting right on your PondOS desktop. Play now. Your rival plays whenever.</p>',
      '<div class="ad-row">' + adPx('king-stamp', 'ad-px-xl ad-shine') + '<div><p class="ad-kick">Round one: POND KING</p><h3 class="ad-big">Rock. Paper. Scissors.<br><em>For the THRONE!</em></h3><p class="ad-sub">The king hides a pattern of three moves. Guess it round by round. Win more rounds and the crown is yours. A tie keeps the king.</p></div></div>',
      adBurst('OUCH!', 'b-br', 'b-red') + '<div class="ad-row"><span class="ad-anim" aria-hidden="true"></span><div><p class="ad-kick">The rules are brutal, folks</p><h3 class="ad-big">One duel<br>every <em>4 hours!</em></h3><p class="ad-sub">Lose and your frog is bruised: rest, come back in 4 hours. Then try again, or send a fren with the moves you saw.</p></div></div>',
      adTesti(adFren('clothing_shirt_tie', 'mouth_shout', 'eyes_bloodshot', 'hat_crown', 'accessory_none'), 'I held the throne for THREE DAYS. Then Kevin threw scissors. I don\'t talk to Kevin anymore.', 'Former Pond King, still bruised') + '<p class="ad-fine">*A drawing. The bruises are a figure of speech.</p>',
      adGlitter() + '<div class="ad-row">' + adPx('king-stamp', 'ad-px-xl ad-shine') + '<div><p class="ad-kick">And our grand prize…</p><h3 class="ad-big">Long Live<br>the <em>King!</em></h3><p class="ad-sub">Defend the throne 10 times in a row and this stamp lands in your Fren Passport (Discord players). The pond keeps score: Longest on the throne, the Hall of flies, your win streaks.</p></div></div>',
      adBurst('PLAY<br>NOW!', 'b-tr') + '<p class="ad-kick ad-blink">Contestants, take your places!</p><h3 class="ad-big">Come on<br><em>down!</em></h3>' + adPhone('☎ NO PHONE · IT\'S ON YOUR DESKTOP') + '<p class="ad-fine">Not a real game show. No PEP, no prizes, no stakes: only glory and a cosmetic stamp. Nobody sees your moves or flies before the duel.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-kingbtn">Challenge the King →</button><button type="button" class="ad-cta ad-curlbtn">Pond Curling →</button></div>'
    ] },
    // Monday 16 November: the first Pepe Guesser week for the Frog of the Week stamp. Hidden until then
    // (open /meme/?adpreview to see them early). Each ad has its own "look": a different late-90s TV format.
    { file: 'frog_of_the_week.mpg', added: '2026-11-16', from: '2026-11-16T00:00:00Z', look: 'fight', kitsch: true, ms: 4800, title: 'Pepe Guesser: Frog of the Week', ch: 'CH 1 · PAY-PER-PEPE LIVE', icon: 'ad-belt', scenes: [
      adBurst('LIVE!!', 'b-tr') + '<p class="ad-kick ad-blink">MONDAY! MONDAY! MONDAY!</p><h3 class="ad-big ad-3d">Let\'s get ready<br>to <em>RIBBIIIIT!</em></h3><p class="ad-sub">The first ever Pepe Guesser title fight. From Monday 16 November, 00:00 UTC. Seven days. Seven photos. Only ONE frog walks out with the gold.</p>',
      adGlitter() + adBurst('100%<br>GOLD*', 'b-tl', 'b-pink') + '<div class="ad-row">' + adStamp('frog_of_the_week', 'ad-stamp-xl ad-shine') + '<div><p class="ad-kick">The prize, folks:</p><h3 class="ad-big ad-3d">Frog of<br>the <em>WEEK!!!</em></h3><p class="ad-sub">A gold stamp in your Fren Passport for the frog who ends the week alone at #1. Win again and it counts up: ×2, ×3…</p></div></div><p class="ad-fine">*Gold-coloured pixels.</p>',
      '<p class="ad-kick">Tale of the tape</p><ul class="ad-tape"><li><b>1</b> guess a day</li><li><b>2:00</b> on the clock</li><li><b>5000</b> points max</li><li><b>00:00</b> UTC new photo</li></ul><h3 class="ad-big ad-3d">A tie at the top?<br><em>NOBODY WINS!</em></h3><p class="ad-sub">Points add up Monday to Sunday 23:59:59 UTC. No mercy. No rematch. Next week, next title.</p>' + adBurst('NO<br>MERCY!', 'b-br', 'b-red'),
      adTesti(adFren('clothing_camo', 'mouth_shout', 'eyes_bloodshot', 'hat_bucket', 'accessory_none'), 'I tied for first. NOBODY won. I still cry in the shower.', 'Kevin, 34, lily pad 7') + '<p class="ad-fine">*Kevin is a drawing. Ties really do have no winner, though.</p>',
      adGlitter() + '<div class="ad-row"><img class="ad-stampimg ad-shine" src="passport-assets/pond-dominator.webp" alt=""><div><p class="ad-kick">But wait, there\'s MORE!</p><h3 class="ad-big ad-3d">Lead all <em>7 days</em><br>alone?!</h3><p class="ad-sub">Then you are a POND DOMINATOR. Very rare. Every day at 23:59:59 UTC the leader also gets +1 Day at #1.</p></div></div>',
      adBurst('BE<br>THERE!', 'b-tr', 'b-pink') + '<p class="ad-kick">Champion crowned Monday 23 November</p><h3 class="ad-big ad-3d">Step into<br>the <em>ring!</em></h3>' + adPhone('☎ NO PHONE NEEDED · JUST CLICK!') + '<p class="ad-fine">Not a real fight. No frogs were harmed. The Hall of Fame counts Discord players: a guest has no Passport for the gold. The title pays no PEP: a gold stamp, a line in the Hall of Fame and bragging rights. The PEP Faucet works as always.</p><button type="button" class="ad-cta ad-wpbtn">Enter the ring: Pepe Guesser →</button>'
    ] },
    { file: 'tell_your_frens.mpg', added: '2026-11-16', from: '2026-11-16T00:00:00Z', look: 'telethon', ms: 4600, title: 'The Pond Telethon', ch: 'CH 33 · THE POND TELETHON (LIVE, ALL NIGHT)', icon: 'ad-telethon', scenes: [
      '<p class="ad-kick">Live from the pond: the telethon nobody asked for</p><h3 class="ad-big">This pond costs you<br><em>0 PEP.</em></h3><p class="ad-sub">No ads. No token. No seed phrase. One fren builds it at night, after work, for you.</p>',
      '<div class="ad-tote"><span>0</span><span>0</span><span>0</span><span>0</span><span>0</span><span>0</span></div><p class="ad-kick">Frens who shared tonight</p><h3 class="ad-big">Help us break<br><em>ZERO!</em></h3><p class="ad-sub">Finished today\'s Pepe Guesser? Hit share and post your score on X, Reddit or Discord. Brag. Whine. Both work.</p>',
      '<div class="ad-row">' + adStamp('share_fren', 'ad-stamp-xl') + '<div><p class="ad-kick">Your thank-you gift</p><h3 class="ad-big">A secret<br><em>stamp!</em></h3><p class="ad-sub">Copy or share a finished Pepe Guesser result and Share Fren lands in your Fren Passport (Discord players).</p></div></div>',
      '<p class="ad-kick ad-blink">☎ Our lines are open</p><h3 class="ad-big">Tell a<br><em>fren!</em></h3><p class="ad-sub">Every share brings one more frog to the pond. More frogs, fiercer weeks, a Hall of Fame worth bragging about.</p><p class="ad-fine">Not a charity. Nobody collects money here and nobody ever will ask for it in a chat. The tip jar in About me is optional, forever.</p><a class="ad-cta" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent('Playing Pepe Guesser on PondOS: a new photo every day, find Pepe on the map. First Frog of the Week title this week. 🐸 #Pepecoin $PEP\nhttps://pepecoinhub.com/meme/?ref=tv#wp') + '">Share on X →</a>'
    ] },
    { file: 'madame_froggo.mpg', added: '2026-11-16', from: '2026-11-16T00:00:00Z', look: 'psychic', kitsch: true, ms: 4800, title: 'Madame Froggo Sees All', ch: 'CH 900 · MADAME FROGGO\'S PSYCHIC HOTLINE', icon: 'ad-psychic', scenes: [
      adGlitter() + '<span class="ad-ball" aria-hidden="true">🔮</span><p class="ad-kick">Madame Froggo sees all…</p><h3 class="ad-big">Call<br><em>NOW!!</em></h3>' + adPhone('☎ 1-900-FROGGO · $0.00/min') + '<p class="ad-sub">The cards are open, fren. The crystal ball is warm.</p>' + adBurst('FIRST 3 MIN<br>FREE!*', 'b-br', 'b-pink'),
      '<div class="ad-tarot"><span><i>🐸</i>The Frog</span><span><i>🗺️</i>The Map</span><span><i>💬</i>The Comment</span></div><h3 class="ad-big">I see… you have <em>not</em><br>commented yet.</h3><p class="ad-fine">*All the minutes are free. There is no phone.</p>',
      adTesti(adFren('clothing_purple_hoodie', 'mouth_open', 'eyes_hypno', 'hat_none', 'accessory_round'), 'She KNEW I had not commented. How?! I commented right away. Spooky!', 'Linda, 52, a pond in Ohio') + adGlitter(),
      '<p class="ad-kick">The spirits want to know:</p><p class="ad-sub">What should the pond build next? Which photo was too hard? Which bug made you scream at your screen?</p><h3 class="ad-big">Speak,<br><em>fren!</em></h3><p class="ad-sub">Comment under the posts on r/pepecoin and X, say it in the LAN Party chat, or write a letter to the Gazette. Every word gets read.</p>',
      adBurst('FROGS<br>ON THE<br>LINE!', 'b-tr') + '<p class="ad-kick">Your future, revealed:</p><h3 class="ad-big">A better pond.<br><em>Built by you.</em></h3><p class="ad-fine">For entertainment only. Madame Froggo cannot predict prices. Nobody can, and anyone who says so in your DMs is a scammer.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-mailbtn">Write to the Gazette →</button><a class="ad-cta" target="_blank" rel="noopener" href="https://www.reddit.com/r/pepecoin">r/pepecoin →</a></div>'
    ] },
    { file: 'pond_beta.mpg', fren: true, added: '2026-11-12', look: 'news', ms: 4400, title: 'The Pond Goes BETA', ch: 'CH 0 · PNN · POND NEWS NETWORK', icon: 'ad-news', scenes: [
      '<div class="ad-row">' + adFren('clothing_suit', 'mouth_open', 'eyes_classic', 'hat_none', 'accessory_none') + '<div><h3 class="ad-big">This just<br><em>in!</em></h3><p class="ad-sub">Good evening. Our top story tonight: frogs have been seen carrying passports.</p></div></div><p class="ad-lower"><b>BREAKING</b><span>Fren Passport, stamps and Create Your Fren are live in the Pond</span></p>',
      '<div class="ad-row">' + adFren('clothing_none', 'mouth_flat', 'eyes_classic', 'hat_bucket', 'accessory_none') + '<div><p class="ad-kick">We go live to our reporter, standing in a pond</p><h3 class="ad-big">“Ugly avatars?<br><em>Yes. On purpose.</em>”</h3><p class="ad-sub">“The good parts? You earn those.”</p></div></div><p class="ad-lower"><b>EYEWITNESS FROG</b><span>Reporting live, knee-deep</span></p>',
      '<div class="ad-row"><img class="ad-stampimg" src="passport-assets/pond-pioneer-v3.webp" alt=""><div><p class="ad-kick">⚠ Rare stamp warning</p><h3 class="ad-big">Pond<br><em>Pioneer</em></h3><p class="ad-sub">One stamp moves through the Pond this weekend only. Log in with Discord before Sunday 15 November, 23:59 CET. After that it is gone. Forever.</p></div></div><p class="ad-lower"><b>WEATHER</b><span>Scattered stamps, heavy bugs, 100% chance of frogs</span></p>',
      '<p class="ad-kick">Developing story</p><h3 class="ad-big">Monday,<br>the <em>games begin.</em></h3><p class="ad-sub">Stamps, Pepe Guesser Season 1 and the Hall of Fame all start from zero. First Weekly Champion: 23 November. Found a bug? LAN Party, the Gazette or Discord.</p><p class="ad-fine">Not a real news channel. Stamps are cosmetic: no PEP, no points, nothing to sell. The bugs are real, though.</p><button type="button" class="ad-cta ad-passbtn">Open your Fren Passport →</button>'
    ] },
    { file: 'whose_passport.mpg', fren: true, added: '2026-11-08', look: 'tabloid', ms: 4400, title: 'Whose Passport Is That?', ch: 'CH 7 · POND GOSSIP TONIGHT', icon: 'ad-tabloid', scenes: [
      '<span class="ad-sticker">EXCLUSIVE!</span><p class="ad-kick">Your fren says they flew the full 6000 m in YEET THE PEP…</p><h3 class="ad-big">Shocking<br><em>claim!</em></h3><p class="ad-sub">Is it true? Tonight our cameras investigate.</p>',
      '<div class="ad-row"><span class="ad-blur">' + adFren('clothing_camo', 'mouth_smirk', 'eyes_side', 'hat_bucket', 'accessory_round') + '<small>PHOTO: ANONYMOUS FROG</small></span><div><h3 class="ad-big">We have<br>the <em>receipts!</em></h3><p class="ad-sub">Click a name with a ✓ in the LAN Party chat and their Fren Passport opens: their Fren, their stamps with dates, their secrets and their best YEET flight. Read only.</p></div></div>',
      '<span class="ad-sticker ad-sticker-2">WHO\'S WATCHING?!</span><h3 class="ad-big">Only frens<br>with a <em>✓</em></h3><p class="ad-sub">Log on with Discord to open other frens\' passports. Guests have no passport, so their names stay plain. Streaks, letters and chat counts never show.</p>',
      '<p class="ad-kick">And the twist nobody saw coming…</p><h3 class="ad-big">They can see<br><em>yours</em> too!</h3><p class="ad-sub">Every Fren Passport is open to every fren logged on with Discord. Better collect some stamps.</p><p class="ad-fine">Gossip, not news. Stamps are cosmetic: no PEP, no points, nothing to sell. Only what the server records counts.</p><button type="button" class="ad-cta ad-lanbtn">Open the LAN Party →</button>'
    ] },
    { file: 'pond_stamps.mpg', fren: true, added: '2026-11-06', look: 'shop', kitsch: true, ms: 4600, title: 'Stamps That Check Out', ch: 'CH 19 · POND SHOPPING NETWORK', icon: 'ad-shop', scenes: [
      adGlitter() + adBurst('NEW!!', 'b-bl') + '<div class="ad-row"><span class="ad-turntable">' + adStamp('sharp_eye', 'ad-stamp-xl') + '</span><div><p class="ad-kick">✨ Today\'s special value ✨</p><h3 class="ad-big ad-3d">Stamps that<br><em>check out!</em></h3><p class="ad-sub">21 stamps your Fren Passport can collect today, each one from something the pond\'s own server saw you do.</p></div></div>',
      adBurst('COLLECT<br>ALL 21!', 'b-br', 'b-pink') + '<div class="ad-thump">' + ['pepe_guesser', 'first_words', 'dear_editor', 'rookie_miner', 'moonwalker', 'streak_14'].map(function (id) { return adStamp(id); }).join('') + '</div><h3 class="ad-big ad-3d">Collect them <em>ALL!</em></h3><p class="ad-sub">Pepe Guesser, the LAN Party chat, letters to the editor, Pepe Miner, YEET THE PEP, 14 or 30 days in a row. Counting from Monday 16 November, for everyone from zero.</p>',
      adTesti(adFren('clothing_shirt_tie', 'mouth_teeth', 'eyes_happy', 'hat_none', 'accessory_none'), 'Before, my Passport was EMPTY. Now I have three stamps and a whole new attitude!', 'Brenda, 52, owns a lily pad') + '<p class="ad-fine">*Results not typical. Some frogs have four.</p>',
      adBurst('FREE<br>HAT!', 'b-br') + '<div class="ad-row">' + adStamp('detective_fren', 'ad-stamp-xl') + adFren('clothing_suit', 'mouth_smirk', 'eyes_classic', 'hat_detective', 'accessory_none') + '</div><p class="ad-kick">Five perfect 5000s in Pepe Guesser?</p><h3 class="ad-big ad-3d">PLUS the detective <em>outfit!</em></h3><p class="ad-sub">Detective Fren opens the hat and the suit. Miner Fren opens the hard hat. 14 days of Pepe Guesser opens Lily\'s Explorer Pepe.</p>',
      adGlitter() + '<div class="ad-price"><s>9999 PEP</s><s>999 PEP</s><b>0 PEP!</b></div><p class="ad-kick">3 easy payments of 0 PEP!</p>' + adPhone('☎ CALL 1-800-RIBBIT NOW!') + '<p class="ad-sub">Not a real number. Log on with Discord instead.</p><p class="ad-fine">Not a real offer. Stamps are cosmetic: no PEP, no points, nothing to sell. Only what the server records counts. Pond Pioneer was a beta-only stamp, until Sunday 15 November.</p><button type="button" class="ad-cta ad-passbtn">Open my Fren Passport →</button>'
    ] },
    { file: 'fren_passport.mpg', fren: true, added: '2026-11-06', look: 'travel', kitsch: true, ms: 4600, title: 'The Fren Passport', ch: 'CH 98 · LILY PAD TRAVEL & TIMESHARE', icon: 'ad-travel', scenes: [
      adGlitter() + '<span class="ad-dolphins" aria-hidden="true">🐬🌈🐬</span><p class="ad-kick">Tired of profiles that look like a spreadsheet?</p><h3 class="ad-big ad-wordart">Get a real <em>passport!</em></h3><p class="ad-sub">A hand-drawn paper booklet, with your Fren clipped in as the photo. 🌴 Palm trees not included.</p>' + adBurst('WIN A DREAM<br>VACATION*', 'b-tr', 'b-pink'),
      '<div class="ad-row"><span class="ad-postcard"><img src="passport-assets/page-left.webp?v=20261106pp1" alt=""><small>Greetings from the Pond!</small></span><div><p class="ad-kick">Fren ID. Nickname. Member since.</p><h3 class="ad-big ad-wordart">No fake numbers. <em>Just you.</em></h3><p class="ad-sub">All filled in from your Discord log-on.</p></div></div><p class="ad-fine">*There is no vacation.</p>',
      adTesti(adFren('clothing_blue', 'mouth_laugh', 'eyes_happy', 'hat_explorer', 'accessory_shades'), 'We went to Bali with the Fren Passport! Well, we LOOKED at the Bali stamp. Same thing.', 'The Hendersons, a family of frogs') + '<span class="ad-dolphins ad-dolphins-2" aria-hidden="true">🌴🐬🌴</span>',
      adBurst('48<br>STAMPS!', 'b-tr') + '<div class="ad-row"><span class="ad-postcard ad-postcard-2"><img src="passport-assets/page-right.webp?v=20261106pp1" alt=""><small>Wish you were here!</small></span><div><p class="ad-kick">48 stamps on the itinerary</p><h3 class="ad-big ad-wordart">Collect <em>stamps!</em></h3><p class="ad-sub">21 can be earned today. The rest say "coming soon" until they really work.</p></div></div>' + adPhone('☎ OUR TRAVEL FROGS ARE STANDING BY'),
      adGlitter() + '<img class="ad-ticket" src="passport-assets/bali-ticket.webp" alt=""><p class="ad-kick">But wait, there\'s more!</p><h3 class="ad-big ad-wordart">One stamp says <em>$0.01 - BALI</em></h3><p class="ad-sub">Locked for every fren until Pepecoin reaches one cent. Then everybody gets it. Same day, same stamp.</p><p class="ad-fine">Not a real offer. No trip, no prize, no price prediction, no financial advice. No timeshare presentation either. The frogs are not standing by.</p><button type="button" class="ad-cta ad-passbtn">Open my Fren Passport →</button>'
    ] },
    { file: 'create_your_fren.mpg', fren: true, added: '2026-11-05', title: 'Create Your Fren', ch: 'CH 64 · POND MAKEOVER HOUR', icon: 'fresh-fren', scenes: [
      '<p class="ad-kick">Is your Fren Passport photo just a logo?</p><h3 class="ad-big">Your pond needs<br>a <em>face!</em></h3>',
      '<div class="ad-ba"><figure class="ad-before"><b>Before</b><img src="img/pep-logo.webp" alt=""><figcaption>“My Passport photo was a logo.”</figcaption></figure><figure class="ad-after"><b>After</b>' + adFren('clothing_purple_hoodie', 'mouth_teeth', 'eyes_hypno', 'hat_crown', 'accessory_shades') + '<figcaption>A Fren in a crown!</figcaption></figure></div>',
      '<p class="ad-kick">5 backgrounds. 5 outfits. 6 mouths. 6 eyes. 6 hats. 6 extras.</p><h3 class="ad-big"><em>32,400</em> looks.<br>Zero PEP.</h3><div class="ad-frens">' + adFren('clothing_shirt_tie', 'mouth_tongue', 'eyes_3d', 'hat_pep_cap', 'accessory_pipe') + adFren('clothing_camo', 'mouth_open', 'eyes_bloodshot', 'hat_bucket', 'accessory_none') + adFren('clothing_black_hoodie', 'mouth_smile', 'eyes_sleepy', 'hat_beanie', 'accessory_shades') + '</div><p class="ad-sub">Every part is free. Hit Randomize until it feels like you.</p>',
      '<p class="ad-kick">But wait, there\'s more!</p><h3 class="ad-big">Save it once.<br>Get <em>Fresh Fren!</em></h3><p class="ad-sub">Your first saved look unlocks the Fresh Fren achievement in your Fren Passport. One per frog.</p><p class="ad-fine">Log on with Discord to save; guests can try every look. No NFTs, no rarity, no purchase, no spendable points. It\'s just a hat.</p><button type="button" class="ad-cta ad-frenbtn">Create Your Fren →</button>'
    ] },
    { file: 'frogageddon.mpg', added: '2026-11-05', title: 'FROGAGEDDON: frog artillery', ch: 'CH 2000 · FREN SOFTWARE LATE NIGHT', icon: 'pondwars', scenes: [
      '<img class="ad-hero" src="../games/img/pondwars/title.jpg" alt=""><p class="ad-kick">Small frogs. Big grudges. Questionable footwear.</p><h3 class="ad-big">FROG<em>AGEDDON</em><br>is here!</h3>',
      '<p class="ad-kick">Turn-based frog artillery on a destructible pond.</p><h3 class="ad-big">Nine weapons.<br><em>Exploding toes.</em></h3><p class="ad-sub">Bazooka, grenades, land mines, a grapple rope and a jetpack. Pick your team, pick your map, then flatten the other frogs.</p>',
      '<p class="ad-kick">Now even better on your phone.</p><h3 class="ad-big">Tap to aim.<br><em>Hold to fire.</em></h3><p class="ad-sub">Fresh touch controls, a bigger power meter and frogs that pop when they lose. Play the CPU or a fren on one device.</p>',
      '<p class="ad-kick">But wait, there\'s more!</p><h3 class="ad-big">We need<br><em>testers!</em></h3><p class="ad-sub">Online play is coming. Help us field-test the beta so we can switch it on: play a few matches, then tell us what broke in the LAN Party chat or on the Pepecoin Discord.</p><p class="ad-fine">Beta field test. Local and vs-CPU play work now; online multiplayer is being built. No PEP prizes, just pond glory and our thanks.</p><button type="button" class="ad-cta ad-frogbtn">Play FROGAGEDDON →</button>'
    ] },
    { file: 'internet_in_your_internet.mpg', added: '2026-11-04', from: '2026-11-04T20:00:00+01:00', title: 'An internet in your internet', ch: 'CH 1 · POND PRIME TIME', icon: 'laptop', scenes: [
      '<p class="ad-kick">47 tabs open. 46 of them are bad news.</p><h3 class="ad-big">What if the pond<br>was <em>the internet?</em></h3>',
      '<img class="ad-pic" src="img/laptop.webp" alt=""><h3 class="ad-big">Yo dawg, we put an <em>internet</em><br>in your internet.</h3>',
      '<p class="ad-kick">Games. Weird facts. A daily faucet. A chat. A notice board.</p><h3 class="ad-big">One pond.<br>Come back <em>every day.</em></h3><p class="ad-sub">A new Pepe Guesser photo at 00:00 UTC, free PEP for good guesses, the Gazette every week.</p>',
      '<p class="ad-fine">Got an idea for the pond? Write to the editor. The best letters get printed.</p><button type="button" class="ad-cta ad-mailbtn">Write to the Editor →</button>'
    ] },
    { file: 'at_mention.mpg', added: '2026-11-03', title: '@mentions in the chat', ch: 'CH 2 · POND TALK RADIO', icon: 'gif-080-still', scenes: [
      '<p class="ad-kick">Your fren is in the LAN Party chat…</p><h3 class="ad-big">…but you are<br><em>not looking!</em></h3>',
      '<h3 class="ad-big">Now they can<br><em>@mention</em> you.</h3><p class="ad-sub">Type @ and pick a verified fren. They get a highlight, a ping and a pop-up if they allowed it.</p>',
      '<p class="ad-kick">Away from the pond?</p><h3 class="ad-big">The mention <em>waits</em><br>for you.</h3><p class="ad-sub">For 24 hours. Too many pings? One click turns them off.</p>',
      '<p class="ad-fine">Verified (Discord) players only. Guests can still read and say gm.</p><button type="button" class="ad-cta ad-lanbtn">Open the LAN Party →</button>'
    ] },
    { file: 'pepe_sweeper.mpg', added: '2026-11-03', title: 'PEPE SWEEPER', ch: 'CH 9 · POND SAFETY HOUR', icon: 'pepesweeper', scenes: [
      '<p class="ad-kick">Are you sure that frog is the right frog?</p><h3 class="ad-big">The <em>WRONG PEPE</em><br>is hiding in the pond!</h3>',
      '<img class="ad-pic" src="../assets/coins/pepe.png" alt=""><p class="ad-sub">PEPE on Ethereum sneaked under the lily pads. The numbers tell you how many are close.</p>',
      '<h3 class="ad-big">Plant a <em>flag</em>.<br>Clear the pond.</h3><p class="ad-sub">Three levels: Tadpole, Pond Regular, Diamond Hands. Beat your best time.</p>',
      '<p class="ad-fine">No PEP prizes. Just you, the lily pads and your nerves.</p><button type="button" class="ad-cta ad-sweepbtn">Play PEPE SWEEPER →</button>'
    ] },
    { file: 'yeet_the_pep.mpg', added: '2026-11-02', title: 'YEET THE PEP', ch: 'CH 404 · THE UNOFFICIAL SPACE PROGRAM', icon: 'yeet', scenes: [
      '<p class="ad-kick">Pepe wanted to go to the moon.</p><h3 class="ad-big">Nobody gave him<br>a <em>rocket.</em></h3>',
      '<h3 class="ad-big">So we gave him<br>a <em>catapult!</em></h3><img class="ad-pic" src="../games/img/yeet/pilot.webp" alt="">',
      '<p class="ad-kick">Hold to charge. Release to yeet. Three panic flaps.</p><h3 class="ad-big"><em>PUMP</em> candles launch you.<br>The <em>SELL WALL</em> stops you.</h3><p class="ad-sub">The track changes every round.</p>',
      '<p class="ad-fine">Helmet included. Aerospace qualifications not included. No PEP prizes: just the Hall of Fren top 10.</p><button type="button" class="ad-cta ad-yeetbtn">Play YEET THE PEP →</button>'
    ] },
    { file: 'pepe_guesser.mpg', title: "Pepe Guesser: a new photo every day", ch: 'CH 5000 · THE POND TRAVEL CHANNEL', icon: 'wheres-pepe', scenes: [
      '<p class="ad-kick">Pepe packed a backpack, a map and a camera…</p><h3 class="ad-big">…and now he is<br><em>LOST!</em></h3>',
      '<img class="ad-pic" src="img/wp-pepe.webp" alt=""><p class="ad-sub">Every day he sends one photo from somewhere in the world. Find him on the map!</p>',
      '<h3 class="ad-big">2 minutes.<br>1 pin.<br><em>5000 points!</em></h3><p class="ad-sub">The faster and the closer, the better. Hints show up as the clock runs down.</p>',
      '<p class="ad-kick">But wait, there\'s more!</p><h3 class="ad-big"><em>FREE PEP!*</em></h3><p class="ad-sub ad-launch"></p>',
      '<p class="ad-fine">*1 PEP per 50 points: up to 100 PEP a day with Discord, up to 50 as a guest (from day 2 of a streak). Weekly budget, paid weekly by the host. No purchase, no seed phrase, no catch.</p><button type="button" class="ad-cta ad-wpbtn">Open Pepe Guesser →</button>'
    ] },
    { file: 'host_wanted.mpg', title: 'Wanted: a frog to run game night', ch: 'CH 1 · PEPE PICTURES PRIME TIME', icon: 'unclesam', scenes: [
      '<p class="ad-kick">Always the one who organises the group chat?</p><h3 class="ad-big">WANTED:<br>a frog to run<br><em>game night!</em></h3>',
      '<img class="ad-pic" src="../games/img/host-wanted.webp" alt=""><p class="ad-sub">Pepe Pictures is our weekly quiz night. A picture starts as a few giant pixels and gets sharper. The first three correct guesses score 3, 2 and 1 points.</p>',
      '<p class="ad-kick">The job, in full:</p><p class="ad-sub">• set the date of the night<br>• pick the pictures<br>• start the rounds<br>• keep the chat friendly<br>• crown the winner of the night</p><h3 class="ad-big">Eternal <em>pond fame!</em></h3>',
      '<p class="ad-fine">Volunteer job. Pay: zero PEP and a lot of “gg”. All in the chat: no voice, no camera. Real frogs only, no bots.</p><a class="ad-cta" href="https://discord.gg/pepecoin" target="_blank" rel="noopener">Apply on the Pepecoin Discord →</a>'
    ] },
    { file: 'better_frog.mpg', title: 'There has to be a better frog!', ch: 'CH 42 · THE FROG SHOPPING HOUR', icon: 'wrongpep', scenes: [
      '<p class="ad-kick">Are you tired of frogs that turn out to be tokens?</p><h3 class="ad-big">There has to be<br>a <em>better frog!</em></h3>',
      '<div class="ad-ba"><figure class="ad-before"><b>Before</b><img src="img/wrongpep.webp" alt=""><figcaption>“I bought a frog on Ethereum by mistake.”</figcaption></figure><figure class="ad-after"><b>After</b><img src="img/pep-logo.webp" alt=""><figcaption>Pepecoin (PEP). The frog with its own blockchain!</figcaption></figure></div>',
      '<p class="ad-kick">Not a token. Not on Ethereum.</p><h3 class="ad-big">Its own chain.<br><em>0% premine!</em></h3><p class="ad-sub">Proof-of-work. Mined, not minted. Merge-mined with Litecoin and Dogecoin.</p>',
      '<h3 class="ad-big">Operators are<br><em>NOT</em> standing by.</h3><p class="ad-sub">Read the guide. Check the ticker. Then decide for yourself.</p><a class="ad-cta" href="buy.html">How to get PEP →</a>'
    ] },
    { file: 'but_wait_theres_more.mpg', title: 'But wait, there’s more!', ch: 'CH 7 · MINER’S MIDNIGHT MARKET', icon: 'pickaxe', scenes: [
      '<p class="ad-kick">Already mining Litecoin or Dogecoin?</p><h3 class="ad-big">Your Scrypt rig<br>is <em>bored.</em></h3>',
      '<h3 class="ad-big">But wait,<br><em>there’s more!</em></h3><p class="ad-sub">Pepecoin uses the same Scrypt algorithm and can be merge-mined alongside them.</p>',
      '<h3 class="ad-big">One hash.<br><em>Three chains.*</em></h3><img class="ad-pic" src="img/triple-mine.png" alt="">',
      '<p class="ad-fine">*Only on pools that merge-mine PEP. Electricity, hardware and patience not included.</p><a class="ad-cta" href="mining.html">See the mining guide →</a>'
    ] },
    { file: 'seed_phrase_hotline.mpg', title: 'The Seed Phrase Hotline', ch: 'CH 911 · PUBLIC SERVICE FROG', icon: 'gif-085-still', scenes: [
      '<p class="ad-kick">Got a seed phrase?</p><h3 class="ad-big">Call now!<br><em>0-800-NOBODY</em></h3>',
      '<h3 class="ad-big"><em>Just kidding.</em></h3><p class="ad-sub">Nobody legit will ever ask for it. Not support, not admins, not frogs.</p>',
      '<img class="ad-pic" src="img/gif-085.webp" alt=""><p class="ad-sub">“Support” in your DMs? That is a scammer, fren.</p>',
      '<h3 class="ad-big">Keep it <em>offline.</em></h3><p class="ad-sub">This has been a public service frog.</p><a class="ad-cta" href="wallets.html">Wallet safety →</a>'
    ] },
    { file: 'legendary_laptop.mpg', title: 'The Legendary Laptop', ch: 'CH 40M · LEGENDS AT LATE NIGHT', icon: 'laptop', scenes: [
      '<p class="ad-kick">As the pond tells it…</p><h3 class="ad-big">The Legendary<br><em>Laptop!</em></h3><img class="ad-pic" src="img/laptop.webp" alt="">',
      '<h3 class="ad-big">Only<br><em>40,000,000 PEP!</em></h3><p class="ad-sub">A fren once paid that for one laptop. The pond has never forgotten.</p>',
      '<p class="ad-kick">What would it cost today?</p><h3 class="ad-big"><em class="ad-lap">…</em></h3><p class="ad-sub">40M PEP × today’s hourly price snapshot.</p>',
      '<p class="ad-fine">Laptop not included. Not an offer. Not financial advice.</p><button type="button" class="ad-cta ad-lapbtn">Open the Laptop Index →</button>'
    ] },
    { file: 'frog_doctor.mpg', title: 'Ask the Frog Doctor', ch: 'CH 0x · THE TICKER CLINIC', icon: 'pepe-search', scenes: [
      '<p class="ad-kick">Does your wallet say PEPE when you meant PEP?</p><h3 class="ad-big">You may suffer from<br><em>Ticker Confusion!</em></h3>',
      '<p class="ad-kick">Symptoms include:</p><p class="ad-sub">• an address that starts with 0x<br>• a frog that lives on Ethereum<br>• “it said Pepe, so I clicked buy”</p><img class="ad-pic" src="img/pepe-search.webp" alt="">',
      '<h3 class="ad-big">Ask the<br><em>Frog Doctor!</em></h3><p class="ad-sub">PEP has its own chain, and its addresses start with a capital P. PEPE is an ERC-20 token. PEPECOIN (2016) is another project again.</p>',
      '<p class="ad-fine">Side effects of reading the comparison may include checking the ticker twice. Not medical advice. Not financial advice either.</p><a class="ad-cta" href="which-pepecoin.html">See the side-by-side →</a>'
    ] },
    { file: 'sixty_second_frog.mpg', title: 'The 60-Second Frog', ch: 'CH 60 · BLOCKS AROUND THE CLOCK', icon: 'alarm-still', scenes: [
      '<p class="ad-kick">Tired of waiting ten minutes for the next block?</p><h3 class="ad-big">Meet the<br><em>60-Second Frog!</em></h3>',
      '<img class="ad-pic" src="img/alarm.webp" alt=""><p class="ad-sub">Pepecoin aims for one new block about every 60 seconds. Bitcoin aims for one every ten minutes.</p>',
      '<h3 class="ad-big">Same pace<br>as <em>Dogecoin!</em></h3><p class="ad-sub">Both chains target a 60-second block, and both can be merge-mined with Litecoin.</p>',
      '<p class="ad-fine">Block times vary: “about 60 seconds” is the target, not a promise. Frog not included.</p><a class="ad-cta" href="network.html">Watch the live network →</a>'
    ] }
  ];
  // Santa is coming to PondOS (owner, 2026-12-19): shown only once the Pepmas Eve poll reaches its 100 votes (peAddAd puts it
  // first in the folder, with the red dot). Real facts only: the 24 Dec drop pool, the book draw's deadline.
  var PE_AD = { file: 'santa_came.mpg', added: '2026-12-19', look: 'pepmas', ms: 4800, title: 'Ho ho ho! Santa is coming to PondOS', ch: 'CH 24 · PEPMAS EVE SPECIAL', iconSrc: 'img/santa-pepe.webp', scenes: [
    adBurst('HO HO<br>HO!', 'b-tr', 'b-red') + '<p class="ad-kick ad-blink">Breaking news from the pond</p><img class="ad-santa" src="img/santa-pepe.webp" alt="Pepe as Santa Claus"><h3 class="ad-big">Santa is coming<br><em>to PondOS!</em></h3><p class="ad-sub">100 frens voted in LAN Party. He heard you.</p>',
    '<p class="ad-kick">Mark your calendar: 24 December</p><h3 class="ad-big">Pepmas Eve will be<br><em>exciting!</em></h3><p class="ad-sub">Two things are waiting under the tree. Here they come…</p>',
    adBurst('LAST<br>CALL!', 'b-br', 'b-red') + '<p class="ad-kick">First: bookworms, listen up</p><img class="ad-pic" src="img/dogecoin-tricks.jpg" alt=""><h3 class="ad-big">Free ebook draw:<br><em>the final stretch!</em></h3><p class="ad-sub">chromatic\u2019s <b>Dogecoin Tricks</b>. Entries close 25 December, 8 PM PT, on pepecoinhub.com/scrypt.</p>',
    adBurst('MERRY<br>PEPMAS!', 'b-tr', 'b-red') + '<p class="ad-kick ad-blink">And then: the gift. Ho ho ho!</p><h3 class="ad-big">250,000 PEP<br><em>in the Pepmas pool!</em></h3><p class="ad-sub">The Pepmas Drop of 24 December in LAN Party. Paste your PEP address, press Join, the pool is shared equally between every fren in.</p><p class="ad-fine">A gift from the community, frog to frog. Guests can join too. Never type a seed phrase.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-lanbtn">Join the drop →</button><a class="ad-cta" href="/scrypt/">Win a book →</a></div>'
  ] };
  if (peReached()) ADS.unshift(PE_AD);
  var adSeen = function () { try { return JSON.parse(localStorage.getItem('pondos-ads-seen') || '[]'); } catch (e) { return []; } };
  // /meme/?adpreview shows ads that are scheduled for later (for the editor; nothing is stored)
  var AD_PREVIEW = /[?&]adpreview\b/.test(location.search);
  ADS = ADS.filter(function (ad) { return (!ad.from || AD_PREVIEW || Date.now() >= Date.parse(ad.from)) && (FREN || !ad.fren) && (GOLDHOOK || !ad.goldhook); });
  function adByFile(f) { for (var k = 0; k < ADS.length; k++) if (ADS[k].file === f) return k; return -1; }
  var adNew = function (ad) { return !!ad.added && Date.now() - Date.parse(ad.added + 'T00:00:00Z') < 21 * 864e5 && adSeen().indexOf(ad.file) < 0; };
  var ADS_SHOWN = 7;
  // only the 7 newest ads in the main folder can be "new"; the Archive never shows a red dot (owner, 2026-11-21)
  function adBadges() {
    var shown = adOrder().slice(0, ADS_SHOWN);
    var n = shown.filter(function (i) { return adNew(ADS[i]); }).length;
    document.querySelectorAll('.icons a[href="#ads"]').forEach(function (a) {
      var b = a.querySelector('.ads-new');
      if (!b) { b = el('span', { class: 'ads-new mail-badge', title: 'New ads' }); a.appendChild(b); }
      b.textContent = n; b.hidden = !n;
    });
    document.querySelectorAll('.ads-folder button[data-i]').forEach(function (b) { var i = +b.getAttribute('data-i'); b.classList.toggle('is-new', shown.indexOf(i) >= 0 && adNew(ADS[i])); });
  }
  gzAddAds();   // the Newsroom's ads from the last visit (refreshed a moment after start)
  // the Pepmas Eve poll may have reached its goal since the last visit: Santa's ad joins the folder (until 26 Dec)
  if (Date.now() < Date.UTC(2026, 11, 26)) setTimeout(function () { peLoad(); }, 5000);
  setTimeout(adBadges, 0);
  // The Pond Map: one archived broadcast is not what it used to be (only once the map is on for this player)
  function adScenes(ad) {
    if (ad.file !== 'better_frog.mpg' || !mapOn()) return ad.scenes;
    var odd = '<div class="ad-lost"><img src="img/signal-lost.webp" alt="A frog in a blue shirt with a red blanket and a cup, looking at you" width="300" height="298">' +
      '<div><p class="ad-kick">— SIGNAL INTERRUPTED —</p><h3 class="ad-big">Lost?<br><em>Looking for a secret?</em></h3><p class="ad-sub">Do you know someone with this avatar?</p></div></div>';
    return ad.scenes.slice(0, 2).concat([odd], ad.scenes.slice(2));
  }
  function adPlayer(i) {
    var ad = ADS[i];
    if (adNew(ad)) { try { localStorage.setItem('pondos-ads-seen', JSON.stringify(adSeen().concat(ad.file).slice(-50))); } catch (e) {} adBadges(); }
    var A = openApp('ad-' + i, ad.file + ' - Pond Media Player', 'pond-tv', function (A) {
      A.body.innerHTML = '<div class="ptv' + (ad.look ? ' look-' + ad.look : '') + (ad.kitsch ? ' kitsch' : '') + '"><div class="ptv-top"><span class="ptv-live">LIVE</span><b>PEP-TV</b><span class="ptv-ch">' + ad.ch + '</span></div>' +
        '<div class="ptv-stage">' + adScenes(ad).map(function (h, k) { return '<div class="ptv-scene' + (k ? '' : ' on') + '">' + h + '</div>'; }).join('') + '</div>' +
        '<div class="ptv-crawl"><b>PEP NOW</b><span class="ptv-run"></span></div></div>' +
        '<div class="app-row"><button type="button" class="app-btn ptv-prev">◀◀</button><button type="button" class="app-btn ptv-play" aria-pressed="true">❚❚</button><button type="button" class="app-btn ptv-next">▶▶</button><span class="grow ptv-pos"></span><span class="ptv-nfa">Not a real offer. Not financial advice.</span></div>' +
        '<div class="app-row ptv-ads"><button type="button" class="app-btn ptv-ad-prev" title="Previous ad">⏮ Previous ad</button><span class="grow ptv-adpos">Ad ' + (i + 1) + ' of ' + ADS.length + '</span><button type="button" class="app-btn ptv-ad-next" title="Next ad">Next ad ⏭</button></div>';
      var sc = A.body.querySelectorAll('.ptv-scene'), cur = 0, playing = true, t = null, pos = A.body.querySelector('.ptv-pos');
      var show = function (k) { cur = (k + sc.length) % sc.length; sc.forEach(function (x, j) { x.classList.toggle('on', j === cur); }); pos.textContent = 'Scene ' + (cur + 1) + ' of ' + sc.length; };
      var loop = function () { clearTimeout(t); if (playing && document.body.contains(A.host)) t = setTimeout(function () { show(cur + 1); loop(); }, REDUCE ? 6000 : (ad.ms || 3800)); };
      show(0); loop();
      A.body.querySelector('.ptv-next').addEventListener('click', function () { show(cur + 1); loop(); });
      A.body.querySelector('.ptv-prev').addEventListener('click', function () { show(cur - 1); loop(); });
      // another ad: this window closes and the other one opens in the same spot (and stays full screen if this one was)
      var swap = function (d) {
        var j = (i + d + ADS.length) % ADS.length, st = A.host.style, max = A.host.classList.contains('is-max');
        var keep = { top: st.top, left: st.left, transform: st.transform, at: st.getPropertyValue('--app-top') };
        A.close();
        var B = adPlayer(j);
        if (B && B.host) { B.host.style.top = keep.top; B.host.style.left = keep.left; B.host.style.transform = keep.transform; if (keep.at) B.host.style.setProperty('--app-top', keep.at); if (max) B.host.classList.add('is-max'); }
      };
      A.body.querySelector('.ptv-ad-prev').addEventListener('click', function () { swap(-1); });
      A.body.querySelector('.ptv-ad-next').addEventListener('click', function () { swap(1); });
      var pb = A.body.querySelector('.ptv-play');
      pb.addEventListener('click', function () { playing = !playing; pb.setAttribute('aria-pressed', String(playing)); pb.textContent = playing ? '❚❚' : '▶'; loop(); });
      var lap = A.body.querySelector('.ad-lap');
      if (lap && window.PepPrices) window.PepPrices.pepQuote().then(function (q) { if (q && q.usd != null) lap.textContent = fmt.usd(40e6 * q.usd); }).catch(function () {});
      var lb = A.body.querySelector('.ad-lapbtn'); if (lb) lb.addEventListener('click', function () { laptop(); });
      var wb = A.body.querySelector('.ad-wpbtn'); if (wb) wb.addEventListener('click', function () { wheresPepe(); });
      var yb = A.body.querySelector('.ad-yeetbtn'); if (yb) yb.addEventListener('click', function () { yeetApp(); });
      var lnb = A.body.querySelector('.ad-lanbtn'); if (lnb) lnb.addEventListener('click', function () { lanParty(); });
      var gcb = A.body.querySelector('.ad-gochibtn'); if (gcb) gcb.addEventListener('click', function () { pepegochiApp(); });
      var spb = A.body.querySelector('.ad-spotbtn'); if (spb) spb.addEventListener('click', function () { pepSpotted(); });
      var mlb = A.body.querySelector('.ad-mailbtn'); if (mlb) mlb.addEventListener('click', function () { frogMail('write'); });
      var sb = A.body.querySelector('.ad-sweepbtn'); if (sb) sb.addEventListener('click', function () { pepeSweeperApp(); });
      var fb2 = A.body.querySelector('.ad-frogbtn'); if (fb2) fb2.addEventListener('click', function () { pondWarsApp(); });
      var frb = A.body.querySelector('.ad-frenbtn'); if (frb) frb.addEventListener('click', function () { avatarMaker(); });
      var ppb = A.body.querySelector('.ad-passbtn'); if (ppb) ppb.addEventListener('click', function () { frenPassport(); });
      var ghb = A.body.querySelector('.ad-ghbtn'); if (ghb) ghb.addEventListener('click', function () { goldHookApp(); });
      var ghl = A.body.querySelector('.ad-ghlead'); if (ghl) ghl.addEventListener('click', function () { highScores('goldhook'); });
      var kgb = A.body.querySelector('.ad-kingbtn'); if (kgb) kgb.addEventListener('click', function () { pondKingApp(); });
      var cub = A.body.querySelector('.ad-curlbtn'); if (cub) cub.addEventListener('click', function () { curlingApp(); });
      gzWire(A.body);
      var wl = A.body.querySelector('.ad-launch'); if (wl) { wl.innerHTML = launchText(); var wlt = setInterval(function () { if (!document.body.contains(wl)) clearInterval(wlt); else wl.innerHTML = launchText(); }, 1000); }
      liveFacts().then(function (items) { var txt = items.map(function (x) { return x[0] + ' ' + x[1]; }).join('  •  ') + '  •  '; A.body.querySelector('.ptv-run').textContent = txt + txt; });
    }, 720);
    return A;
  }
  // PEP-TV Ads shows the 7 newest ads (by "added"; a Newsroom ad by its publish date; undated ones count as oldest).
  // Everything older sits in the Archive subfolder (owner, 2026-11-21), without red dots.
  function adOrder() {
    return ADS.map(function (ad, i) { return i; }).sort(function (a, b) {
      var x = ADS[a].added || '', y = ADS[b].added || '';
      return x < y ? 1 : x > y ? -1 : a - b;
    });
  }
  function adIcons(list) {
    return list.map(function (i) { var ad = ADS[i]; return '<li><button type="button" data-i="' + i + '"><img src="' + (ad.iconSrc || ico(ad.icon)) + '" alt="" width="40" height="40"><span>' + ad.file + '</span></button></li>'; }).join('');
  }
  function adFolderWire(A) {
    adBadges();
    A.body.querySelectorAll('.folder button').forEach(function (b) {
      var go = function () { if (b.hasAttribute('data-arch')) adsArchive(); else adPlayer(+b.getAttribute('data-i')); };
      b.addEventListener('dblclick', go);
      b.addEventListener('click', function () { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) go(); else { A.body.querySelectorAll('.folder .sel').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); } });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    });
  }
  function adsFolder() {
    openApp('ads', 'C:\\Pond\\PEP-TV Ads', 'pep-tv-ads', function (A) {
      var order = adOrder(), old = order.slice(ADS_SHOWN);
      A.body.innerHTML = '<ul class="folder ads-folder">' + adIcons(order.slice(0, ADS_SHOWN)) +
        (old.length ? '<li><button type="button" data-arch="1" class="ads-arch"><img src="img/ico/nerds-folder.webp" alt="" width="40" height="40"><span>Archive (' + old.length + ')</span></button></li>' : '') + '</ul>' +
        '<p class="bin-tip">Late-night PEP-TV infomercials, recovered from an old VHS. Double-click one to play. The facts are real; the offers are not. A red dot marks a new one. Older tapes are in Archive.</p>';
      adFolderWire(A);
    }, 520);
  }
  function adsArchive() {
    openApp('ads-arch', 'C:\\Pond\\PEP-TV Ads\\Archive', 'pep-tv-ads', function (A) {
      var old = adOrder().slice(ADS_SHOWN);
      A.body.innerHTML = '<ul class="folder ads-folder">' + adIcons(old) + '</ul><p class="bin-tip">' + (old.length ? 'Older PEP-TV tapes, newest first. Double-click one to play.' : 'The archive is empty.') + '</p>';
      adFolderWire(A);
    }, 520);
  }

  // ---------- easter eggs ----------
  function coinRain(n) {
    if (REDUCE) return;
    for (var i = 0; i < (n || 24); i++) (function (i) {
      setTimeout(function () { var im = el('img', { class: 'coin-rain', src: 'img/pep-logo.webp', alt: '' }); im.style.left = Math.random() * 96 + 'vw'; im.style.animationDuration = (1.8 + Math.random() * 1.6) + 's'; document.body.appendChild(im); setTimeout(function () { im.remove(); }, 3800); }, i * 70);
    })(i);
  }
  // The desktop words from notes.txt. Typing one while signed in with Discord finds the secret "The Magic Word".
  // Find runs them too, so phones (no desktop keyboard) can use them.
  var MAGIC = {
    wen: function () { osDialog('wen.exe', '<div class="dlg-row"><img src="img/gif-064.webp" alt="" width="96" height="70"><div><h3>wen.exe has performed a legal operation.</h3><p>No price predictions are installed on this system. For arithmetic, open WhatIf.exe.</p></div></div>', [{ label: 'OK', go: true }, { label: 'Open WhatIf.exe', href: 'calculator.html' }], 'gif-064-still'); },
    seed: function () { osDialog('Security Center', '<div class="dlg-row"><img src="img/gif-085.webp" alt="" width="96" height="96"><div><h3>Seed phrase? Never here.</h3><p>PondOS will never ask for it. Not support, not admins, not frogs. If anything asks you to type it, close it.</p></div></div>', [{ label: 'Understood', go: true }], 'gif-085-still'); },
    tip: function () { aboutMe(); },
    laptop: function () { laptop(); },
    moon: function () { coinRain(8); balloon('Moon not found', 'The frog checked. There is no moon in chainparams.cpp.', 'gif-084-still'); }
  };
  function magicWord(w) { if (!MAGIC[w]) return false; MAGIC[w](); discoverSecret('magic_word'); return true; }
  // Blue Screen of Fren: "format c:" in Find (or typed on the desktop). Any key or click brings PondOS back.
  function bsod() {
    if (document.querySelector('.bsod')) return;
    var d = document.createElement('div');
    d.className = 'bsod'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', 'Blue Screen of Fren'); d.tabIndex = -1;
    d.innerHTML = '<div class="bsod-in"><p class="bsod-h">&nbsp;PondOS&nbsp;</p>' +
      '<p>A fatal exception 0E has occurred at 0028:C0FFEE69 in VXD FROG(01) + 00000420. The current application will be terminated.</p>' +
      '<p>The frog tried to format drive C: and found only memes, one lily pad and a wallet backup it refuses to touch.</p>' +
      '<p>*&nbsp; Never type commands a stranger sends you. Not in PondOS, not in your wallet.<br>*&nbsp; Press any key (or tap) to return to the pond.</p>' +
      '<p class="bsod-c">Press any key to continue <span class="bsod-cur">_</span></p></div>';
    var close = function () { document.removeEventListener('keydown', close, true); d.remove(); };
    d.addEventListener('click', close);
    document.addEventListener('keydown', close, true);
    document.body.appendChild(d); d.focus();
    discoverSecret('bsod_fren');
  }
  var typed = '', KONAMI = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a', kseq = [];
  document.addEventListener('keydown', function (e) {
    if (!mainEl || (e.target.closest && e.target.closest('input, textarea, select'))) return;
    kseq.push(e.key); kseq = kseq.slice(-10);
    if (kseq.join(' ') === KONAMI) { coinRain(30); balloon('Cheat code accepted', '+0 PEP. Nice try, fren. Coins come from mining, not from cheat codes.', 'pep-logo'); kseq = []; return; }
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-12);
    var hit = /(wen|seed|tip|laptop|moon)$/.exec(typed);
    if (/format c:$/.test(typed)) { typed = ''; bsod(); }
    else if (hit) { typed = ''; magicWord(hit[1]); }
  });
  var startClicks = 0, startT = null, startBtn = document.querySelector('.start');
  if (startBtn) startBtn.addEventListener('click', function () {
    startClicks++; clearTimeout(startT); startT = setTimeout(function () { startClicks = 0; }, 1500);
    if (startClicks === 7) { startClicks = 0; balloon('Start harder?', 'No need. A new block starts itself about every 60 seconds.', 'gif-047-still'); }
  });
  function touchGrass() {
    var s = el('div', { class: 'safe-off', role: 'button', tabindex: '0' }, '<div>It’s now safe to touch grass.<small>click anywhere to come back</small><b class="grass-sec" hidden></b></div>');
    document.body.appendChild(s); s.focus();
    var timer = null;
    var back = function () { clearInterval(timer); s.remove(); };
    // the Pond Map: players who may open the painting see the seconds; the server keeps its own clock (69 s)
    mapState().then(function (st) {
      if (!st || !st.allowed || !document.body.contains(s)) return;
      rpc('gry_map_grass', { p_end: false }).then(function () {
        if (!document.body.contains(s)) return;
        var sec = s.querySelector('.grass-sec'), t0 = Date.now(), asked = false;
        sec.hidden = false; sec.textContent = '0 s';
        timer = setInterval(function () {
          var n = Math.floor((Date.now() - t0) / 1000);
          if (!asked) sec.textContent = n + ' s';
          if (n >= 69 && !asked) {
            asked = true; clearInterval(timer);
            rpc('gry_map_grass', { p_end: true }).then(function (r) {
              if (r && r.ok && r.word) sec.innerHTML = '69 s. Nice. The grass whispers a word: <em>' + esc(r.word) + '</em>';
            }, function () {});
          }
        }, 250);
      }, function () {});
    });
    s.addEventListener('click', back); s.addEventListener('keydown', back);
  }
  function shutDown() {
    osDialog('Shut Down PondOS', '<div class="dlg-row"><img src="img/gif-071.webp" alt="" width="96" height="79"><div><h3>What do you want the frog to do?</h3><p>Note: the Pepecoin network does not shut down. It keeps aiming for one block every 60 seconds, with or without you.</p></div></div>',
      [{ label: 'Touch grass', go: true, fn: function () { setTimeout(touchGrass, 50); } }, { label: 'Restart', fn: function () { try { sessionStorage.removeItem('pondos-boot'); } catch (e) {} location.reload(); } }, { label: 'Cancel' }]);
  }

  // ---------- LAN Party: the PEP Games lobby chat in a window ----------
  // Same chat as PEP Games (Supabase gry_lobby_chat / gry_lobby_say). Reading is open to everyone; writing
  // needs a PEP Games sign-in (Discord, or a guest nickname), which lives in this browser's storage.
  var EMO = ' gmfren heart shh wen facts hmm sleepy bigbrain balloons juicebox brb chonky comfy explorer backpack peek ready waiting pep cheer torch hug chair crayon smoke scream serious hurry news loading crowd ';
  function anySession() {
    try { var s = JSON.parse(localStorage.getItem(SB_STORE) || 'null'); if (s && s.access_token && s.expires_at * 1000 > Date.now() + 30000) return s; } catch (e) {}
    return null;
  }
  function visitorId() {
    var v = ''; try { v = localStorage.getItem('pepgry-visitor') || ''; if (!v && window.crypto && crypto.randomUUID) { v = crypto.randomUUID(); localStorage.setItem('pepgry-visitor', v); } } catch (e) {}
    return v;
  }
  // the Haze Wallet edge function (tip checks), used by LAN Party and PEP Spotted
  function hazeInvoke(body) {
    var s = anySession();
    if (!s) return Promise.reject(new Error('Sign in with Discord first.'));
    return fetch(SB_URL + '/functions/v1/haze-wallet', { method: 'POST',
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body) }).then(function (r) { return r.json().then(function (d) { if (!r.ok || d.error) throw new Error(d.error || 'The tip could not be checked.'); return d; }); });
  }
  // Frog Post (PepeGochi, games/supabase/update_pepegochi_post.sql): tip a chosen Discord fren from their Passport,
  // with no chat message needed. Same Haze review and the same on-chain confirmation as a chat tip; the fren's
  // PepeGochi then shows it as a parcel. Loaded on the first use only; no group tips, so no drop feed polling.
  var postTips = null;
  function frogPost(userId, nick) {
    if (!GOCHI) return;
    (postTips || (postTips = import(BASE + 'games/js/haze-tips.mjs?v=20261220link').then(function (m) {
      return m.createHazeTips({ rpc: chatRpc, session: anySession, login: logOn, invoke: hazeInvoke, messageTips: false, frogPost: true, withGroups: false,
        notify: function (text) {
          rewardNotice({ bar: 'Frog Post', title: text, text: 'Thank you for keeping the pond generous.',
            img: BASE + 'games/img/pepegochi/taskbar/tb_adult_wave.png', go: 'Open LAN Party', open: lanParty });
        } });
    }, function () { postTips = null; return null; }))).then(function (t) { if (t) t.tipUser(userId, nick); });
  }
  // gry_pepmas_stats is the same answer for everybody (cached on the server for 15 s): one call per minute per page,
  // shared by every window that shows it, instead of one per window (Supabase logs, 12 Dec 2026). A failed call is not kept.
  var pmStatsP = null, pmStatsAt = 0;
  // ---------- Pepmas Eve poll (owner, 2026-12-19): 100 votes in the poll pinned in LAN Party unlock the bonus pool of
  // Pepmas Eve. One festive line (the same look everywhere: the drop window, PEPMAS.EXE; /pepmas has its own copy) shows
  // the votes and a "Vote" button that opens LAN Party with the poll unfolded. At 100 votes Santa "arrives": the line turns
  // into the reveal and the PEP-TV ad santa_came.mpg joins the folder. The count is the server's (gry_chat_poll_pinned).
  var PE_POLL = 'cp_pepmas_eve', PE_KEY = 'pondos-pe-santa', peP = null, peAt = 0, peSt = null, lanPinReq = false, lanPinHook = null;
  function peReached() { try { return localStorage.getItem(PE_KEY) === '1'; } catch (e) { return false; } }
  function peLoad() {
    if (!peP || Date.now() - peAt > 60000) {
      peAt = Date.now();
      peP = chatRpc('gry_chat_poll_pinned', {}).then(function (p) {
        if (p && p.id === PE_POLL && p.goal) {
          peSt = { votes: Math.min(p.voters || 0, p.goal), goal: p.goal, open: !!p.open, canVote: !!p.can_vote };
          if ((p.voters || 0) >= p.goal) { try { localStorage.setItem(PE_KEY, '1'); } catch (e) {} peSt.reached = true; }
        } else peSt = peReached() ? { reached: true } : null;
        if (peSt && peSt.reached) peAddAd();
        return peSt;
      }, function () { peP = null; return peReached() ? { reached: true } : null; });
    }
    return peP;
  }
  // the line; '' when there is nothing to show (no such poll, or closed without reaching the goal)
  function peHtml(st, where) {
    if (!st) return '';
    if (st.reached) return '<div class="pe-goal is-done"><span class="pe-ic" aria-hidden="true">🎅</span><span class="pe-tx"><b>Ho ho ho! Santa is coming to PondOS!</b><small>100 frens voted: Pepmas Eve will be exciting.</small></span>' +
      '<button type="button" class="pe-btn pe-tv">▶ Watch on PEP-TV</button></div>';
    if (!st.open) return '';
    var pc = Math.round(100 * st.votes / st.goal);
    return '<div class="pe-goal"><span class="pe-ic" aria-hidden="true">🎁</span><span class="pe-tx"><b><span class="pe-n">' + fmt.int(st.votes) + ' / ' + fmt.int(st.goal) + ' votes</span> unlock a bonus pool on Pepmas Eve</b>' +
      '<small>' + (where === 'drop' ? 'One vote, 5 seconds. Guests can vote too.' : 'Vote in the poll pinned in LAN Party. Guests can vote too.') + '</small>' +
      '<span class="pe-bar" role="progressbar" aria-label="Votes for the Pepmas Eve bonus" aria-valuemin="0" aria-valuemax="' + st.goal + '" aria-valuenow="' + st.votes + '"><i style="width:' + pc + '%"></i></span></span>' +
      '<button type="button" class="pe-btn pe-vote">' + (where === 'welcome' ? 'Vote in LAN Party' : 'Vote') + '</button></div>';
  }
  function peWire(root, before) {
    var v = root.querySelector('.pe-vote'); if (v) v.addEventListener('click', function () { if (before) before(); pePollOpen(); });
    var t = root.querySelector('.pe-tv'); if (t) t.addEventListener('click', function () { if (before) before(); peAddAd(); var i = adByFile('santa_came.mpg'); if (i >= 0) adPlayer(i); });
  }
  // LAN Party opens (or comes forward) with the pinned poll unfolded
  function pePollOpen() {
    lanPinReq = true; lanParty();
    setTimeout(function () { if (lanPinHook) lanPinHook(); }, 0);
  }
  function peAddAd() {
    if (!ADS || !PE_AD || adByFile(PE_AD.file) >= 0) return;
    ADS.unshift(PE_AD); adBadges();
  }
  function pepmasStats() {
    if (!pmStatsP || Date.now() - pmStatsAt > 60000) {
      pmStatsAt = Date.now();
      pmStatsP = chatRpc('gry_pepmas_stats').catch(function (e) { pmStatsP = null; throw e; });
    }
    return pmStatsP;
  }
  function chatRpc(name, args) {
    var s = anySession(), h = { apikey: SB_KEY, 'Content-Type': 'application/json' };
    if (s) h.Authorization = 'Bearer ' + s.access_token;
    return fetch(SB_URL + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(args) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error((j && j.message) || 'The chat cannot be reached right now'); return j; });
    });
  }
  // The chat doorbell (Supabase Realtime, private channel "lobby-chat"): the database rings it when a message is
  // written or hidden, so an open LAN Party asks once instead of every 4 seconds. Listening only, as an anonymous
  // visitor; the Supabase script is loaded the first time the chat opens. If anything fails, the chat keeps polling.
  var bellSb = null;
  function lobbyBell(onRing, onState) {
    var ch = null, gone = false;
    var load = window.supabase ? Promise.resolve() : new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = BASE + 'games/vendor/supabase-2.117.3.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc);
    });
    load.then(function () {
      if (gone) return;
      if (!bellSb) bellSb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'pondos-bell' } });
      ch = bellSb.channel('lobby-chat', { config: { private: true } });
      ch.on('broadcast', { event: '*' }, function (m) { onRing(m.event, m.payload); });
      ch.subscribe(function (st) { onState(st === 'SUBSCRIBED'); });
    }).catch(function () { onState(false); });
    return function () { gone = true; onState(false); if (ch && bellSb) bellSb.removeChannel(ch); ch = null; };
  }
  // the Pepe emotes from Pepecoin.com's "Pepe Emojis for Reddit" set (scripts/build_chat_emotes.py), self-hosted as webp.
  // The old frog-crew codes above still draw (old messages, PEP Games); the picker offers the Pepes.
  var PEPE_EMO = null, pepeEmoP = null, EMO_DIR = BASE + 'meme/emotes/', EMO_V = '?v=20261109pe';
  // GIFs from KLIPY (owner, 2026-12-17): a message that is only [gif:<path>] is drawn as that GIF, from KLIPY's server
  // only. The server takes only GIFs that its gif-search function handed out (games/supabase/update_lobby_gifs.sql).
  var GIF_RE = /^\[gif:([0-9a-f]{32}\/[0-9a-z]{2}\/[0-9a-z]{2}\/[A-Za-z0-9_-]{4,48}\.webp)\]$/, GIF_CDN = 'https://static.klipy.com/ii/';
  var EMO_FAM = [['pepe', 'Pepe'], ['apu', 'Apu'], ['peepo', 'Peepo'], ['pepega', 'Pepega']];
  function loadPepeEmotes() {
    if (!pepeEmoP) pepeEmoP = fetch(EMO_DIR + 'emotes.json' + EMO_V).then(function (r) { if (!r.ok) throw new Error('emotes'); return r.json(); })
      .then(function (j) { var by = {}; (j.emotes || []).forEach(function (e) { by[e.c] = e; }); PEPE_EMO = { list: j.emotes || [], by: by }; return PEPE_EMO; })
      .catch(function () { pepeEmoP = null; return null; });
    return pepeEmoP;
  }
  function emoKnown(c) { return !!(PEPE_EMO && PEPE_EMO.by[c]) || EMO.indexOf(' ' + c + ' ') >= 0; }
  // A run of one character ("aaaa…" spam) shows as 12 of them and an ellipsis; the message itself is unchanged.
  function squash(t) { return String(t == null ? '' : t).replace(/(.)\1{11,}/gu, function (r, c) { return c + c + c + c + c + c + c + c + c + c + c + c + '…'; }); }
  // If the emote list has not loaded yet (slow phone network, a failed fetch), the codes would stay as text for good
  // (owner, 16 Dec 2026). Such messages are marked, the list is fetched again, and the marked ones are redrawn.
  var emoRetryAt = 0;
  function emoRetry() {
    if (PEPE_EMO || Date.now() - emoRetryAt < 5000) return;
    emoRetryAt = Date.now();
    loadPepeEmotes().then(function (e) {
      if (!e) { setTimeout(emoRetry, 6000); return; }
      document.querySelectorAll('.emo-wait').forEach(function (w) {
        w.outerHTML = chatBody(w.getAttribute('data-t') || '');
      });
    });
  }
  function chatBody(t) {
    if (!PEPE_EMO && /:[a-z0-9_]{2,32}:/.test(String(t))) {
      emoRetry();
      return '<span class="emo-wait" data-t="' + esc(String(t == null ? '' : t)) + '">' + chatBody0(t) + '</span>';
    }
    return chatBody0(t);
  }
  function chatBody0(t) {
    var g = GIF_RE.exec(String(t == null ? '' : t).trim());
    if (g) return '<img class="lan-gif" src="' + GIF_CDN + g[1] + '" alt="GIF" title="GIF via KLIPY" loading="lazy" decoding="async">';
    return esc(squash(t)).replace(/:([a-z0-9_]{2,32}):/g, function (m, c) {
      if (PEPE_EMO && PEPE_EMO.by[c]) return '<img class="emo-img" src="' + EMO_DIR + c + '.webp' + EMO_V + '" alt=":' + c + ':" title=":' + c + ':" width="28" height="28">';
      return EMO.indexOf(' ' + c + ' ') >= 0 ? '<img class="emo-img" src="' + BASE + 'games/img/emotes/' + c + '.webp" alt=":' + c + ':" width="24" height="24">' : m;
    }).replace(/\[curl:([0-9a-f-]{36})\]/gi, function (m, id) {   // a Pond Curling challenge posted from the PEP Drop card (owner, 2026-12-05)
      return '<button type="button" class="lan-curl" data-curl="' + id.toLowerCase() + '">🥌 Take the challenge</button>';
    }).replace(/\[golf:([0-9a-f-]{36})\]/gi, function (m, id) {   // a Pond Golf challenge: the same holes, their ball as a ghost (owner, 2026-12-07)
      return '<button type="button" class="lan-curl lan-golf" data-golf="' + id.toLowerCase() + '">⛳ Play the same holes</button>';
    }).replace(/\[pep:(\d{1,5}):(\d{1,6})\]/g, function (m, id, score) {   // a PEP Boy challenge (owner, 2026-12-22)
      return pepCart(+id) && +score ? '<button type="button" class="lan-curl lan-pep" data-pep="' + (+id) + ':' + (+score) + '">🎮 Beat ' + (+score) + '</button>' : '';
    }).replace(/\[table:([A-Za-z0-9]{3,12})\]/g, function (m, code) {   // a duel from the fren card in LAN Party (owner, 2026-12-05)
      return '<button type="button" class="lan-curl lan-duel" data-table="' + code + '">⚔ Sit down</button>';
    });
  }
  // a message of one to three emotes and nothing else is drawn big, like in the old messengers
  function emoOnly(t) {
    var codes = String(t).match(/:([a-z0-9_]{2,32}):/g);
    return !!codes && codes.length <= 3 && !String(t).replace(/:([a-z0-9_]{2,32}):/g, '').trim() && codes.every(function (x) { return emoKnown(x.slice(1, -1)); });
  }
  // @mentions (games/js/mentions.js, loaded when needed): verified (Discord) players only, the server decides
  var mentionsJs = null;
  function loadMentions() {
    if (window.PepMentions) return Promise.resolve(window.PepMentions);
    if (!mentionsJs) mentionsJs = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = BASE + 'games/js/mentions.js?v=20261103m'; sc.onload = function () { res(window.PepMentions); }; sc.onerror = rej; document.head.appendChild(sc);
    });
    return mentionsJs;
  }
  function verifiedHere() { var me = whoAmI(); return !!(me && me.discord); }
  // the name in front of a message. Fren Passport beta: a verified (Discord) name opens a small fren card (the Fren
  // and the join date) with a button to the passport; guests and everyone outside the beta see plain text.
  function lanWho(m) {
    var b = '<b>' + esc(m.nick) + '</b>';
    return FREN && m.verified && FREN_ID.test(m.user_id || '') ? '<button type="button" class="lan-who" data-u="' + esc(m.user_id) + '" data-n="' + esc(m.nick) + '" title="' + esc(m.nick) + ': fren card">' + b + '</button>' : b;
  }
  // statuses next to names (Midnight in the Pond, owner 2026-12-07): user id -> [{ b: '🥌', l: 'Curling Champ of the day · 8 wins' }]
  var pondSt = {}, ST_ORDER = '🏆🥌👑🔎⛳';
  function stList(u) { return (pondSt[u] || []).slice().sort(function (a, b) { return ST_ORDER.indexOf(a.b) - ST_ORDER.indexOf(b.b); }); }
  function stHtml(u) {
    var a = stList(u); if (!a.length) return '';
    return a.map(function (x) { return '<span class="lan-st" role="img" tabindex="0" title="' + esc(x.l) + '" aria-label="' + esc(x.l) + '">' + esc(x.b) + '</span>'; }).join('');
  }
  function stSlot(u) { return FREN_ID.test(u || '') ? '<span class="lan-sts" data-u="' + esc(u) + '">' + stHtml(u) + '</span>' : ''; }
  var onlineN = null;
  function paintOnline(n) {
    onlineN = n; crowdFrom(n);
    document.querySelectorAll('.lan-n').forEach(function (e) { e.textContent = n; });
    document.querySelectorAll('.lan-badge').forEach(function (e) { e.hidden = n == null; });
  }
  // ---------- PEP Drop: a daily PEP airdrop in LAN Party that guests can join with only an address (owner, 2026-11-25).
  // Server: games/supabase/update_guest_drops.sql. The pool is split equally among everyone who joins; the host pays
  // it as one Haze group payout (reviewed in this chat, approved in Haze). The card hides itself while drops are off.
  var DROP_ADDR = 'pondos-wp-addr', DROP_MINI = 'pondos-drop-mini';
  function dropLeft(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m + 'm ' + String(s % 60).padStart(2, '0') + 's';
  }
  function dropMins(m) { m = Number(m) || 0; return m >= 60 && m % 60 === 0 ? (m / 60) + (m === 60 ? ' hour' : ' hours') : m + ' minutes'; }
  function dropPep(x) { return (Math.floor(Number(x) * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  // address,amount lines for a finished drop: the same equal split as the Haze payout (in 0.00000001 PEP, the remainder to the first joiners)
  function dropCsv(g) {
    var n = g.list.length, tot = Math.round(Number(g.pool) * 1e8), q = Math.floor(tot / n), rem = tot - q * n;
    // once the first payout batch is prepared the server has fixed every share: use those
    return g.list.map(function (e, i) { var a = e.share != null ? Number(e.share) : q + (i < rem ? 1 : 0); return e.address + ',' + (a / 1e8).toFixed(8).replace(/\.?0+$/, ''); }).join('\n');
  }
  function dropRules() {
    openApp('droprules', 'PEP Drop - rules.txt', 'news', function (A) {
      A.body.innerHTML = '<div class="drop-rules"><p><b>PEP Drop: free PEP, shared equally.</b></p><ul>' +
        '<li>Free. Nothing to buy, no entry fee. 18+ only.</li>' +
        '<li>Join while the timer runs. When it ends, the pool is split equally among everyone who joined (at least 1 PEP each, so a drop has room for as many frens as it has whole PEP, up to 10 000).</li>' +
        '<li>One entry per person and per address. Guests: one entry per network (on a shared network, log on with Discord). Extra accounts are removed, and so is their share.</li>' +
        '<li>The host pays from their own wallet with Haze, usually soon after the timer ends, sometimes a few hours later (big drops go out in batches of up to 1420 addresses). You see the transaction here when it is done.</li>' +
        '<li>Leave only a PEP address (it starts with P). Never give anyone your seed phrase or a password. PondOS never asks for them.</li>' +
        '<li>The host can remove entries that break the rules and can pause drops at any time.</li>' +
        '<li>A small gift to try PEP, not an investment and no promise about the price. DYOR.</li></ul>' +
        '<p>No wallet yet? <a href="wallets.html#wl-h">Pick one on the Wallets page</a>: install it, copy your receive address (P…), paste it here.</p></div>';
    }, 360);
  }
  function pepDrop(box, ctx) {
    var st = null, timer = 0, tick = 0, alive = true, msg = '', bad = false, hostOpen = false, zeroAt = 0;
    // after joining: challenge a fren (owner, 2026-12-05). myCurl = your open Pond Curling challenge, if any
    var myCurl = null, CURL_TOLD = 'pondos-curl-told', curlTold = function () { try { return JSON.parse(localStorage.getItem(CURL_TOLD) || '[]'); } catch (e) { return []; } };
    var loadCurl = function () {
      if (!anySession()) return;
      chatRpc('gry_curl_my', {}).then(function (r) {
        var o = (r && r.matches || []).filter(function (m) { return m.status === 'open' && m.side === 0 && !m.invitee; })[0];
        var id = o ? o.id : null; if (id !== myCurl) { myCurl = id; if (alive && st) paint(); }
      }, function () {});
    };
    // Pepmas counter (update_pepmas_stats.sql): PEP sent so far and frens, through 1 January 2027; hidden if it cannot be read
    var pm = null, PM_END = Date.UTC(2027, 0, 2);
    var loadPm = function () {
      if (Date.now() > PM_END) return;
      pepmasStats().then(function (d) { if (!alive) return; pm = d && d.days ? d : null; if (st) paint(); }, function () { pm = null; });
    };
    var say = function (t, isBad) { msg = t || ''; bad = !!isBad; var p = box.querySelector('.drop-msg'); if (p) { p.textContent = msg; p.classList.toggle('bad', bad); } };
    var load = function () {
      clearTimeout(timer);
      loadPm();
      peLoad().then(function () { if (alive && st) paint(); });
      wpRpc('gry_gdrop_state').then(function (s) { if (!alive) return; st = s; paint(); if (s && s.drop && s.drop.mine) loadCurl(); }, function () { if (alive) { st = null; box.hidden = true; } })
        .then(function () { if (alive) timer = setTimeout(load, slow(document.hidden ? 180000 : st && st.drop ? 90000 : 120000)); });   // 45 s → 90 s and poll_factor (12 Dec 2026); joining and the clock reaching zero still reload at once
    };
    var at = function (t) { return new Date(t).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }); };
    var paintClock = function () {
      var c = box.querySelector('.drop-clock'), dg = box.querySelector('.pm-digits'); if ((!c && !dg) || !st) return;
      var d = st.drop, t = d ? Date.parse(d.closes_at) - Date.now() : st.next_at ? Date.parse(st.next_at) - Date.now() : null;
      if (t == null) return;
      // digital clock by the Pepmas title (owner, 16 Dec 2026): one clock up top instead of a second "drop is open" line
      if (dg) { var ss = Math.max(0, Math.ceil(t / 1000)); dg.textContent = [Math.floor(ss / 3600), Math.floor(ss % 3600 / 60), ss % 60].map(function (x) { return String(x).padStart(2, '0'); }).join(':'); }
      if (!c) { if (t <= 0 && Date.now() - zeroAt >= 30000) { zeroAt = Date.now(); load(); } return; }
      // at zero, reload at most once every 30 s (13 Dec 2026): a browser clock that runs ahead of the server used to
      // reload, repaint, see zero again and reload in a tight loop, plus one more loop every second (~9 400 calls from one tab)
      if (t <= 0) {
        c.textContent = d ? '0m 00s left' : 'any moment now';
        if (Date.now() - zeroAt >= 30000) { zeroAt = Date.now(); load(); }
        return;
      }
      c.textContent = (d ? '' : 'in ') + dropLeft(t) + (d ? ' left' : '');
    };
    var paint = function () {
      if (!st || (!st.enabled && !st.drop && !st.last && !st.is_host)) { box.hidden = true; return; }
      box.hidden = false;
      var d = st.drop, l = st.last, h = '';
      var xmas = !!(pm && Number(pm.total) > 0 && pm.days && pm.days.length);
      box.classList.toggle('pepmas', xmas);
      // fold the card to one line (owner, 2026-12-05): more room for the chat. Remembered per drop, so a new
      // drop opens big again. Open to everyone, also before joining (owner, 20 Dec 2026); the folded bar then
      // says "Join" so nobody misses the drop, and joining changes the key, so the card opens big to show "You are in"
      var miniKey = d ? 'd' + d.id + (d.mine ? 'in' : '') : l ? 'l' + (l.id || '') + l.phase : 'none';
      var canMini = true, mini = false;
      try { mini = canMini && localStorage.getItem(DROP_MINI) === miniKey; } catch (e) {}
      box.classList.toggle('drop-mini', mini);
      var setMini = function (on) { try { localStorage.setItem(DROP_MINI, on ? miniKey : ''); } catch (e) {} paint(); };
      if (mini) {
        var dn = 0; if (xmas) pm.days.forEach(function (x, i) { if (String(x.day) === String(pm.today)) dn = i + 1; });
        box.innerHTML = '<button type="button" class="drop-unfold" aria-expanded="false" title="Show the drop">' +
          '<span>' + (xmas ? PM_ICON + ' Pepmas' + (dn ? ' day ' + dn : '') : '🪂 PEP Drop') + '</span>' +
          (d ? '<span>' + (d.mine ? '<b class="drop-in">✓ You are in</b> · ' : '<b class="drop-join">Not in yet</b> · ') + d.entries + ' frens · <b class="drop-clock"></b></span>'
            : l ? '<span>' + (l.phase === 'paid' ? 'Paid ✓' : 'Payout on its way') + '</span>' : '<span>No drop right now</span>') +
          '<span class="drop-unfold-i">' + (d && !d.mine ? '▾ Join' : '▾ Show') + '</span></button>';
        paintClock();
        box.querySelector('.drop-unfold').addEventListener('click', function () { setMini(false); });
        return;
      }
      var top = '';
      if (xmas) {
        var di = 0; pm.days.forEach(function (x, i) { if (String(x.day) === String(pm.today)) di = i + 1; });
        top = '<div class="pm-top"><img class="pm-santa" src="' + PM_PIC + '" alt="" width="64" height="62"><div class="pm-tt"><p class="pm-title">' + (NYE ? 'Happy New Year' : 'Happy Pepmas') + '</p>' +
          '<p class="pm-sub">' + (di ? '<b>Day ' + di + ' of ' + pm.days.length + '</b> · ' : '') + 'a free PEP drop every day until New Year</p>' +
          (d ? '<div class="pm-clock" role="timer" aria-label="Today\u2019s drop closes in"><small>' + 'Drop closes in' + '</small><b class="pm-digits">--:--:--</b></div>' : '') + '</div>' +
          '<div class="pm-right">' + (canMini ? '<button type="button" class="drop-fold" aria-expanded="true" title="Fold the drop to one line">▴ Hide</button>' : '') +
          '<button type="button" class="pm-book" hidden title="Win a free book"><img src="img/dogecoin-tricks.jpg" alt="Dogecoin Tricks ebook" width="56" height="84"><span class="pm-book-tag">WIN ME</span></button></div></div>' +
          '<ol class="pm-lights" aria-label="Pepmas drops: ' + di + ' of ' + pm.days.length + '">' + pm.days.map(function (x, i) {
            var now = String(x.day) === String(pm.today), past = !now && String(x.day) < String(pm.today);
            return '<li class="' + (now ? 'now' : past ? 'past' : 'soon') + ' c' + (i % 4) + '"' + (now ? ' aria-current="date"' : '') + ' title="' + Number(String(x.day).slice(8, 10)) + ' Dec' + (now ? ': today' : Number(x.frens) ? ': ' + x.frens + ' frens' : '') + '"></li>';
          }).join('') + '</ol>';
      }
      // Pepmas counter + bar. When you are in, it sits right under the drop (owner, 16 Dec 2026): drop, bar, book,
      // Help the Pond, then the games; otherwise at the end as before
      var pmH = '';
      if (pm && Number(pm.total) > 0) {
        var pct = Math.min(100, Number(pm.sent) / Number(pm.total) * 100);
        pmH = '<div class="drop-pm"><p class="drop-line">' + PM_ICON + ' <b>Pepmas:</b> ' + (Number(pm.sent) > 0 ? dropPep(pm.sent) + ' of 1,000,000 PEP sent' : '1,000,000 PEP to give away') + ' · ' + Number(pm.frens).toLocaleString('en-US') + (pm.frens === 1 ? ' fren' : ' frens') + ' so far · <a href="' + BASE + 'pepmas/" target="_blank" rel="noopener">every payout ↗</a></p>' +
          '<div class="drop-pm-bar" role="progressbar" aria-label="Pepmas PEP sent" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct.toFixed(1) + '"><i style="width:' + Math.max(pct, Number(pm.sent) > 0 ? 1 : 0) + '%"></i></div>' +
          // wallet tip and "bring a fren" right by the totals and every payout (owner, 17 Dec 2026)
          '<div class="drop-pm-more"><p class="drop-line">👛 <b>No wallet yet?</b> <a href="https://hazewallet.com" target="_blank" rel="noopener">Haze Wallet ↗</a> is free and works with tips here. Or pick <a href="wallets.html#wl-h">another PEP wallet</a>.</p>' +
          (PEPMAS_ON ? '<p class="drop-line drop-bring"><span>🎄 <b>Bring a fren:</b> free PEP is better with frens.</span><button type="button" class="app-btn drop-share-l">🎁 Copy the Pepmas link</button></p>' : '') + '</div></div>';
      }
      if (d) {
        var n = d.entries, each = Number(d.pool) / Math.max(1, n + (d.mine ? 0 : 1));
        var utc = new Date(d.closes_at).toISOString().slice(11, 16) + ' UTC';
        h = (xmas ? '<p class="drop-kick">🪂 ' + esc(d.title) + ' is open</p>' : '<p class="drop-head"><b>🪂 ' + esc(d.title) + ' is open</b> · <b class="drop-clock"></b></p>') +
          '<div class="drop-stats"><p><b>' + dropPep(d.pool) + '</b><small>PEP shared equally</small></p><p><b>' + n.toLocaleString('en-US') + '</b><small>' + (n === 1 ? 'fren' : 'frens') + ' in</small></p>' +
          '<p><b>≈ ' + dropPep(each) + '</b><small>PEP each' + (d.mine ? '' : ' if you join') + '</small></p></div>' + peHtml(peSt, 'drop');
        if (d.mine) {
          h += '<p class="drop-youin"><b>✓ You are in</b> with <code>' + esc(d.mine.address.slice(0, 6) + '…' + d.mine.address.slice(-4)) + '</code><span>Paid after the timer ends at ' + utc + '. Usually soon after, sometimes a few hours later.</span></p>';
          h += pmH; pmH = '';
          h += '<div class="drop-book" hidden></div>';   // Scrypt Family Giveaway: bonus book draw for drop frens (until 25 Dec 8 PM PT)
          // Help the Pond (owner, 9 Dec 2026): one line from the drop to PEP Spotted's raids and daily votes
          var hl = helpVotesLeft();
          h += '<button type="button" class="drop-help"><img src="' + ico('mentioned') + '" alt="" width="34" height="21"><span><b>Got 30 sec? Help the Pond</b><small>' +
            (spLive || hl ? (spLive ? spLive + (spLive === 1 ? ' raid live · ' : ' raids live · ') : '') + hl + (hl === 1 ? ' vote' : ' votes') + ' left today' : 'All done today ✓ Thanks, fren!') +
            '</small></span><span class="app-btn">Open</span></button>';
          var told = myCurl && curlTold().indexOf(myCurl) >= 0;
          // compact duel row (owner, 17 Dec 2026): three small tiles, the long how-to moved into tooltips
          var duel = function (cls, ico2, t, sub, tip) { return '<button type="button" class="drop-duel-b ' + cls + '" title="' + tip + '"><i aria-hidden="true">' + ico2 + '</i><span><b>' + t + '</b><small>' + sub + '</small></span></button>'; };
          h += '<div class="drop-duel"><p class="drop-duel-h">⚔️ Take on the frens</p><div class="drop-duel-row">' +
            (myCurl ? (told ? duel('drop-curl-open', '🥌', 'Curling', 'Your challenge waits', 'Open your Curling challenge')
              : duel('drop-tell hot', '📣', 'Post it', 'Your Curling challenge', 'A fren in the chat takes it with one click, even when you are gone'))
              : duel('drop-curl hot', '🥌', 'Curling', 'Leave a challenge', 'Slide your frog now, a fren plays when they come')) +
            duel('drop-king', '👑', 'Pond King', 'Take the throne', 'Rock, paper, scissors for the throne') +
            duel('drop-golf', '⛳', 'Pond Golf', 'Today\u2019s holes', 'Post your score and dare the pond to beat it') + '</div></div>';
        }
        else if (st.is_host) h += '<p class="drop-line">You are the host: you pay this one.</p>';
        else h += '<form class="app-row drop-form"><input class="ac-in drop-addr" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your PEP address" placeholder="Your PEP address (P…)"><button type="submit" class="app-btn">' + (st.signed_in ? 'Join' : 'Join as guest') + '</button></form>';
      } else if (l && (l.phase === 'waiting' || l.phase === 'paying' || l.phase === 'paid')) {
        var share = Number(l.pool) / Math.max(1, l.entries);
        h = '<p class="drop-head"><b>🪂 ' + esc(l.title) + '</b> · ' + l.entries + (l.entries === 1 ? ' fren' : ' frens') + ' · ' + dropPep(share) + ' PEP each</p>' +
          '<p class="drop-line">' + (l.phase === 'paid' ? 'Paid ✓ <a href="https://pepeblocks.com/tx/' + esc(l.txid) + '" target="_blank" rel="noopener">see the transaction</a>' + (l.mine ? ': your ' + dropPep(share) + ' PEP went to <code>' + esc(l.mine.address.slice(0, 6) + '…') + '</code>' : '') + '.'
            : (l.mine ? '✓ You are in. ' : '') + 'The payout is on its way: the host sends it with Haze, usually soon after the timer ends, sometimes a few hours later.' + (l.batches > 1 ? ' Batches paid: ' + l.batches_done + ' of ' + l.batches + '.' : '')) + '</p>';
        if (st.next_at && st.enabled) h += '<p class="drop-line">Next drop: <b>' + at(st.next_at) + '</b> (<span class="drop-clock"></span>).</p>';
      } else if (st.enabled && st.next_at) {
        h = '<p class="drop-head"><b>🪂 Next PEP Drop: ' + at(st.next_at) + '</b> · <span class="drop-clock"></span></p>' +
          '<p class="drop-line">' + dropPep(st.pool) + ' PEP shared equally by everyone who joins in ' + dropMins(st.minutes) + '. Free, guests welcome: you only need a PEP address.</p>';
      } else if (st.enabled) {
        h = '<p class="drop-head"><b>🪂 PEP Drop</b></p><p class="drop-line">No drop right now. The host starts them from time to time: keep an eye on the chat.</p>';
      } else {
        h = '<p class="drop-head"><b>🪂 PEP Drop</b> (off)</p><p class="drop-line">Only you see this, host. Turn drops on below.</p>';
      }
      h += pmH;
            h += '<p class="drop-foot"><a href="#" class="drop-rules-l">Rules</a>' + (st.is_host ? ' · <a href="#" class="drop-host-l">' + (hostOpen ? 'Hide host tools' : 'Host tools') + '</a>' : '') + '</p>' +
        '<p class="drop-msg' + (bad ? ' bad' : '') + '" aria-live="polite">' + esc(msg) + '</p>' + (hostOpen ? '<div class="drop-host"><p class="drop-line">Loading…</p></div>' : '');
      box.innerHTML = (canMini && !top ? '<button type="button" class="drop-fold" aria-expanded="true" title="Fold the drop to one line">▴ Hide</button>' : '') + top + h;
      paintClock();
      var bf = box.querySelector('.drop-fold'); if (bf) bf.addEventListener('click', function () { setMini(true); });
      box.querySelector('.drop-rules-l').addEventListener('click', function (e) { e.preventDefault(); dropRules(); });
      // Share: always the short Pepmas link, never a link to one day (owner, 2026-12-06)
      var bsh = box.querySelector('.drop-share-l');
      if (bsh) bsh.addEventListener('click', function (e) {
        e.preventDefault();
        var link = 'https://pepecoinhub.com/pepmas';
        var ok = function () { say('Link copied: pepecoinhub.com/pepmas. Paste it anywhere, fren.'); };
        var no = function () { say('Copy this link: ' + link); };
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(ok, no); else no(); } catch (err) { no(); }
      });
      var bc = box.querySelector('.drop-curl'); if (bc) bc.addEventListener('click', function () { curlingApp('new'); });
      var bhp = box.querySelector('.drop-help'); if (bhp) bhp.addEventListener('click', function () { pepSpotted(); });
      var bo = box.querySelector('.drop-curl-open'); if (bo) bo.addEventListener('click', function () { curlingApp(myCurl); });
      var bk = box.querySelector('.drop-king'); if (bk) bk.addEventListener('click', function () { pondKingApp(); });
      var bg = box.querySelector('.drop-golf'); if (bg) bg.addEventListener('click', function () { golfApp(); });
      var bt = box.querySelector('.drop-tell'); if (bt) bt.addEventListener('click', function () {
        var id = myCurl; if (!id) return; bt.disabled = true;
        var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
        chatRpc('gry_lobby_say', { p_text: '🥌 My Pond Curling challenge is waiting. Who takes it? [curl:' + id + ']', p_nick: nick }).then(function (r) {
          if (r && r.error) { bt.disabled = false; say(r.error, true); return; }
          try { var t = curlTold(); t.push(id); localStorage.setItem(CURL_TOLD, JSON.stringify(t.slice(-20))); } catch (e) {}
          say('Posted in the chat ✓'); paint(); if (ctx.said) ctx.said();
        }, function (err) { bt.disabled = false; say(err.message, true); });
      });
      peWire(box);
      var bkb = box.querySelector('.drop-book'); if (bkb) bookBox(bkb);
      var pbk = box.querySelector('.pm-book'); if (pbk) bookCover(pbk);
      var hl = box.querySelector('.drop-host-l'); if (hl) hl.addEventListener('click', function (e) { e.preventDefault(); hostOpen = !hostOpen; paint(); });
      if (hostOpen) host(box.querySelector('.drop-host'));
      var f = box.querySelector('.drop-form');
      if (f) {
        var inp = f.querySelector('.drop-addr');
        try { inp.value = localStorage.getItem(DROP_ADDR) || ''; } catch (e) {}
        // start the bot checks while the player pastes the address, so Join is quick (most people never see them)
        var early = function () {
          if (!st || !st.drop || st.drop.mine) return;
          freshSession().then(function (se) {
            if (!se) tsPrefetch(TS_KEY, 'guest');
            if (st && st.human) tsPrefetch(DROP_TS_KEY, 'gdrop');
            if (st && st.human) fetch(SB_URL + '/functions/v1/human-pass', { method: 'OPTIONS' }).catch(function () {});   // wake the function
          });
        };
        inp.addEventListener('focus', early, { once: true });
        if (inp.value) setTimeout(early, 600);
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var ad = inp.value.replace(/\s+/g, ''), btn = f.querySelector('button');
          addrVerdict(ad).then(function (v) {
            if (!v || v[0] !== 'ok') { say(v ? v[1] : 'Paste your PEP address first (it starts with P).', true); return; }
            btn.disabled = true;
            try { localStorage.setItem(DROP_ADDR, ad); } catch (err) {}
            var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || localStorage.getItem('pondos-wp-nick') || ''; } catch (err) {}
            var join = function () { return wpRpc('gry_gdrop_join', { p_address: ad, p_nick: nick }); };
            if (st && st.human) tsPrefetch(DROP_TS_KEY, 'gdrop');   // both checks at once, not one after the other
            freshSession().then(function (s) { if (s) return s; say('Quick bot check…'); return guestSignIn(); })
              .then(function () { return st && st.human ? dropHumanPass(say) : null; })
              .then(join)
              .catch(function (err) {   // the server asked for a check the page did not know about (switch just turned on)
                if (!/^HUMAN_CHECK/.test(String(err && err.message))) throw err;
                return dropHumanPass(say).then(join);
              })
              .then(function () { say('You are in! Your share comes after the timer ends.'); load(); }, function (err) { btn.disabled = false; say(String(err.message || err).replace(/^HUMAN_CHECK:\s*/, ''), true); });
          });
        });
      }
    };
    // Scrypt Family Giveaway (owner + chromatic, 2026-12-15): 1 ebook of "Dogecoin Tricks" is drawn among Pepmas drop
    // frens who tick this box (until 25 Dec 8 PM PT). Needs a contact so the author can reach the winner. Server rules:
    // gry_scrypt_pepmas_state / gry_scrypt_pepmas_enter (games/supabase/update_scrypt_giveaway.sql).
    var bookSt = null, bookAt = 0, bookWait = [];
    var bookLoad = function (cb) {
      if (bookSt) cb();
      if (bookSt && Date.now() - bookAt < 300000) return;
      bookWait.push(cb); if (bookWait.length > 1) return;
      bookAt = Date.now();
      wpRpc('gry_scrypt_pepmas_state').then(function (r) { bookSt = r || { open: false }; var w = bookWait; bookWait = []; w.forEach(function (f) { f(); }); }, function () { bookAt = 0; bookWait = []; });
    };
    // the cover in the empty corner under Hide (owner, 16 Dec 2026): makes the book draw easy to spot
    var bookCover = function (el) {
      bookLoad(function () {
        if (!el.isConnected) return;
        var on = !!(bookSt && bookSt.open); el.hidden = !on; if (!on) return;
        var inn = !!bookSt.entered, mine = !!(st && st.drop && st.drop.mine);
        el.classList.toggle('in', inn);
        el.querySelector('.pm-book-tag').textContent = inn ? '✓ IN DRAW' : 'WIN ME';
        el.title = inn ? 'You are in the book draw' : mine ? 'Tick the box to win this ebook' : 'Join today\u2019s drop, then tick the box to win this ebook';
        el.onclick = function () {
          var card = box.querySelector('.drop-book:not([hidden])') || box.querySelector('.drop-form');
          if (!card) { window.open(SCRYPT_URL, '_blank', 'noopener'); return; }
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          var tk = card.querySelector('input[type=checkbox]');
          if (tk && !tk.checked) { tk.checked = true; tk.dispatchEvent(new Event('change')); }
          else { var a = card.querySelector('input:not([type=checkbox])'); if (a) a.focus({ preventScroll: true }); }
          card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
        };
      });
    };
    // how long the book draw still runs (owner, 17 Dec 2026): a tag with the time left + the closing time in PT
    var bookLeft = function () {
      var ms = new Date(bookSt.closes_at) - Date.now();
      if (!(ms > 0)) return '';
      var m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
      return d >= 2 ? d + ' days left' : h >= 1 ? h + ' h left' : Math.max(1, m) + ' min left';
    };
    var bookEnds = 'Ends 25 Dec, 8 PM PT';
    var bookBox = function (el) {
      var draw = function () {
        if (!bookSt || !bookSt.open) { el.hidden = true; return; }
        el.hidden = false;
        if (bookSt.entered) {
          el.innerHTML = '<div class="drop-book-card"><img src="img/dogecoin-tricks.jpg" alt="" width="40" height="60"><span><b>📚 You\u2019re in the book draw ✓</b><small>One <i>Dogecoin Tricks</i> ebook goes to a Pepmas fren. ' + bookEnds + (bookLeft() ? ' (' + bookLeft() + ')' : '') + '.</small></span></div>';
          return;
        }
        el.innerHTML = '<label class="drop-book-card drop-book-tick"><img src="img/dogecoin-tricks.jpg" alt="" width="48" height="72"><span><span class="drop-book-tags"><em class="drop-book-free">FREE BOOK</em>' + (bookLeft() ? '<em class="drop-book-left" title="' + bookEnds + '">⏳ ' + bookLeft() + '</em>' : '') + '</span><b>Win <i>Dogecoin Tricks</i> by chromatic</b><small>1 ebook just for Pepmas frens. One tick, no purchase. ' + bookEnds + '. <a href="' + SCRYPT_URL + '" target="_blank" rel="noopener">About it ↗</a></small></span><span class="drop-book-cta"><input type="checkbox"> Count me in</span></label>' +
          '<form class="app-row drop-book-form" hidden><select class="ac-in" aria-label="Where to find you"><option>Email</option><option>X</option><option>Reddit</option><option>Discord</option></select>' +
          '<input class="ac-in" type="text" maxlength="100" placeholder="Where do we find you if you win?" aria-label="Your contact"><button type="submit" class="app-btn">Enter</button></form>' +
          '<p class="drop-line wp-small drop-book-note" hidden>Only the organisers and the author see this, just to send the book. Deleted after the giveaway.</p>';
        var tk = el.querySelector('input[type=checkbox]'), fm = el.querySelector('form'), nt = el.querySelector('.drop-book-note');
        tk.addEventListener('change', function () { fm.hidden = nt.hidden = !tk.checked; if (tk.checked) fm.querySelector('input').focus(); });
        fm.addEventListener('submit', function (e) {
          e.preventDefault();
          var bt = fm.querySelector('button'); bt.disabled = true;
          wpRpc('gry_scrypt_pepmas_enter', { p_kind: fm.querySelector('select').value, p_contact: fm.querySelector('input').value })
            .then(function () { bookSt.entered = true; draw(); var pb = box.querySelector('.pm-book'); if (pb) bookCover(pb); say('You are in the book draw ✓ Good luck, fren!'); },
              function (err) { bt.disabled = false; say(err.message, true); });
        });
      };
      bookLoad(function () { if (el.isConnected) draw(); });
    };
    var host = function (hb) {
      wpRpc('gry_gdrop_host').then(function (d) {
        if (!alive || !hb.isConnected) return;
        var s = d.settings;
        hb.innerHTML = '<form class="drop-set"><p class="drop-line"><b>Daily drop</b> (time in ' + esc(s.tz) + ')</p>' +
          '<label><input type="checkbox" name="en"' + (s.enabled ? ' checked' : '') + '> Drops on</label> <label><input type="checkbox" name="dy"' + (s.daily ? ' checked' : '') + '> Every day at</label> <input class="ac-in" name="at" type="time" value="' + esc(s.daily_at) + '">' +
          '<label>Pool <input class="ac-in" name="pool" type="number" min="1" max="100000" step="1" value="' + Number(s.pool) + '"> PEP</label> <label>for <input class="ac-in" name="min" type="number" min="5" max="1440" value="' + s.minutes + '"> min</label>' +
          '<label>max <input class="ac-in" name="max" type="number" min="1" max="10000" value="' + s.max_entries + '"> people</label> <button type="submit" class="app-btn">Save</button></form>' +
          (d.schedule && d.schedule.days ? '<p class="drop-line wp-small">Schedule: ' + d.schedule.days + ' days (' + esc(d.schedule.first) + ' to ' + esc(d.schedule.last) + '), ' + dropPep(d.schedule.total) + ' PEP in total. Each day\'s pool comes from the schedule; the pool above is used only for days without one.' + (s.until_day ? ' No daily drop after ' + esc(s.until_day) + '.' : '') + '</p>' : '') +
          '<div class="app-row"><button type="button" class="app-btn drop-now">🪂 Start a drop now</button><span class="wp-small">uses the pool and minutes above</span></div>' +
          (d.haze_linked ? '' : '<p class="drop-line bad">Link your Haze wallet (◇ Haze above) to pay drops.</p>') +
          '<ol class="drop-list">' + d.drops.map(function (g) {
            var bt = g.batches > 1 ? ' (' + g.batches_done + '/' + g.batches + ' batches paid)' : g.entries > 1420 && !g.locked ? ' (' + Math.ceil(g.entries / 1420) + ' batches of 1420)' : '';
            var pay = g.phase === 'waiting' ? '<button type="button" class="app-btn" data-pay="' + g.id + '">💚 Pay with Haze' + (g.locked && g.batches > 1 ? ': next batch' : '') + '</button>' : g.phase === 'paying' ? '<button type="button" class="app-btn" data-review="' + g.id + '">Review payout</button>' : '';
            if (g.phase === 'waiting' || g.phase === 'paying') pay += ' <button type="button" class="app-btn" data-mark="' + g.id + '">Mark paid…</button>';
            var can = (g.phase === 'open' || g.phase === 'waiting');
            var rm = can && !g.locked;
            var flags = function (e) {
              var fl = []; if (!e.verified) fl.push('guest'); if (e.same_network) fl.push('⚠ ' + e.same_network + ' more on this network'); if (e.account_days != null && e.account_days < 2) fl.push('⚠ new account');
              if (e.other_drops) fl.push(e.other_drops + ' earlier drop(s)'); if (e.wp_other_players) fl.push('⚠ address used by ' + e.wp_other_players + ' other Guesser player(s)');
              return fl;
            };
            var item = function (e) {
              return '<li>' + esc(e.nick) + (e.verified ? ' ✓' : '') + ' <code>' + esc(e.address) + '</code> <span class="wp-small">' + flags(e).join(' · ') + '</span>' + (rm ? ' <button type="button" class="app-btn" data-rm="' + g.id + '" data-u="' + esc(e.user_id) + '">Remove</button>' : '') + '</li>';
            };
            var warn = g.list.filter(function (e) { return flags(e).some(function (f) { return f.charAt(0) === '⚠'; }); });
            return '<li><b>' + esc(g.title) + '</b> · ' + dropPep(g.pool) + ' PEP · ' + g.entries + ' in · <i>' + g.phase + '</i>' + bt + (g.txid ? ' · <a href="https://pepeblocks.com/tx/' + esc(g.txid) + '" target="_blank" rel="noopener">tx</a>' : '') +
              ' ' + pay + (can ? ' <button type="button" class="app-btn" data-cancel="' + g.id + '">Cancel</button>' : '') +
              (g.list.length && g.phase !== 'open' && g.phase !== 'cancelled' ? '<details><summary class="wp-small">Copy the list (address,amount)</summary><textarea class="sc-in drop-csv" rows="4" readonly>' + esc(dropCsv(g)) + '</textarea><button type="button" class="app-btn" data-copy>Copy</button></details>' : '') +
              (warn.length ? '<details><summary class="wp-small">⚠ Check these first (' + warn.length + ')</summary><ul>' + warn.map(item).join('') + '</ul></details>' : '') +
              (g.list.length ? '<details><summary class="wp-small">Who joined (' + g.list.length + ')</summary><ul>' + g.list.map(item).join('') + '</ul></details>' : '') + '</li>';
          }).join('') + '</ol>';
        var act = function (p, ok) { p.then(function (r) { if (ok) ok(r); load(); }, function (e) { say(e.message, true); }); };
        hb.querySelectorAll('[data-copy]').forEach(function (b) { b.addEventListener('click', function () {
          var t = b.parentNode.querySelector('textarea'); t.select();
          if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(function () { b.textContent = 'Copied ✓'; }, function () { say('Select the text and copy it.', true); });
        }); });
        hb.querySelector('.drop-set').addEventListener('submit', function (e) {
          e.preventDefault(); var f = e.target;
          act(wpRpc('gry_gdrop_host_settings', { p: { enabled: f.en.checked, daily: f.dy.checked, daily_at: f.at.value, pool: +f.pool.value, minutes: +f.min.value, max_entries: +f.max.value } }), function () { say('Saved.'); });
        });
        hb.querySelector('.drop-now').addEventListener('click', function () {
          var f = hb.querySelector('.drop-set');
          if (!confirm('Start a ' + f.pool.value + ' PEP drop for ' + f.min.value + ' minutes now?')) return;
          act(wpRpc('gry_gdrop_host_start', { p_pool: +f.pool.value, p_minutes: +f.min.value }), function () { say('The drop is open. Tell the chat!'); });
        });
        hb.querySelectorAll('[data-pay]').forEach(function (b) { b.addEventListener('click', function () {
          b.disabled = true; say('Preparing the Haze payout…');
          act(wpRpc('gry_gdrop_host_payout', { p_id: +b.getAttribute('data-pay') }), function (r) { say('Ready' + (r.batches > 1 ? ' (batch ' + r.batch + ' of ' + r.batches + ')' : '') + ': ' + r.addresses + ' addresses, ' + dropPep(r.each) + ' PEP each. Check it and approve it in Haze.' + (r.batch < r.batches ? ' When it is sent, press Pay again for the next batch.' : '')); if (ctx.review) ctx.review(r.id); });
        }); });
        hb.querySelectorAll('[data-mark]').forEach(function (b) { b.addEventListener('click', function () {
          var t = prompt('Paid outside Haze (e.g. Pepecoin Core with the copied list)? Paste the transaction id. This marks the whole drop as paid.');
          if (t) act(wpRpc('gry_gdrop_host_mark_paid', { p_id: +b.getAttribute('data-mark'), p_txid: t.trim() }), function () { say('Marked as paid.'); });
        }); });
        hb.querySelectorAll('[data-review]').forEach(function (b) { b.addEventListener('click', function () { say('Open ◇ Haze → Community drops → Review payout.'); if (ctx.review) ctx.review(null); }); });
        hb.querySelectorAll('[data-cancel]').forEach(function (b) { b.addEventListener('click', function () {
          if (confirm('Cancel this drop? Nobody in it gets paid.')) act(wpRpc('gry_gdrop_host_cancel', { p_id: +b.getAttribute('data-cancel') }), function () { say('Cancelled.'); });
        }); });
        hb.querySelectorAll('[data-rm]').forEach(function (b) { b.addEventListener('click', function () {
          act(wpRpc('gry_gdrop_host_remove', { p_id: +b.getAttribute('data-rm'), p_user: b.getAttribute('data-u') }), function () { say('Removed.'); });
        }); });
      }, function (e) { hb.innerHTML = '<p class="drop-line bad">' + esc(e.message) + '</p>'; });
    };
    tick = setInterval(paintClock, 1000);
    load();
    return { refresh: load, stop: function () { alive = false; clearTimeout(timer); clearInterval(tick); } };
  }
  var LAN_H = 'pondos-lan-h', LAN_LIST = 'pondos-lan-list', LAN_ALERTS = 'pondos-lan-alerts';
  // A Haze group payout prepared elsewhere (Pepe Guesser host tools) opens its review in the LAN Party chat.
  var lanHaze = null, lanPendingReview = null;
  function lanReviewGroup(id) { if (lanHaze) lanHaze.reviewGroup(id); else lanPendingReview = id; lanParty(); }
  function lanParty() {
    var A = openApp('lan', 'LAN Party - #pond chat', 'gif-085-still', function (A) {
      var listPref = null; try { listPref = localStorage.getItem(LAN_LIST); } catch (e) {}
      A.host.classList.add('lan-win');
      A.body.innerHTML =
        '<div class="lan-top"><button type="button" class="app-btn lan-list-btn" aria-expanded="false" aria-controls="lan-buddies" title="Who is online"><span class="lan-dot" aria-hidden="true"></span> <b class="lan-n">' + (onlineN == null ? '…' : onlineN) + '</b> online</button>' +
        '<span class="lan-room">#pond</span><span class="grow"></span><button type="button" class="app-btn lan-help" aria-label="Help: how to link Haze for tips" title="Help: how to link Haze">?</button><button type="button" class="app-btn lan-alerts" aria-label="Change LAN Party notification settings">Alerts: All</button><span class="lan-host-tag" hidden title="You can delete messages and mute people">Mod</span>' +
        '<details class="lan-haze-tools" hidden><summary class="app-btn">◇ Haze</summary><div class="lan-haze-actions"></div></details></div>' +
        '<div class="lan-drop" hidden aria-label="PEP Drop"></div>' +
        '<div class="lan-main"><div class="lan-log" role="log" aria-live="polite"><p class="bin-tip">Connecting to the pond…</p></div>' +
        '<aside class="lan-buddies" id="lan-buddies" aria-label="Who is online"><div class="lan-bl"><p class="lan-bh">Loading…</p></div></aside></div>' +
        '<div class="emo-pop" hidden role="group" aria-label="Pepe emotes and GIFs"><div class="emo-head"><input type="search" class="emo-q" placeholder="Search KLIPY GIFs &amp; Pepes… (gm, wagmi)" aria-label="Search KLIPY GIFs and Pepes" autocomplete="off" maxlength="50">' +
        '<div class="emo-tabs" aria-label="Jump to"><button type="button" data-t="recent" title="Recently used">⏱</button>' + EMO_FAM.map(function (f) { return '<button type="button" data-t="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '<button type="button" data-t="gif" title="Animated Pepes">Animated</button></div></div>' +
        '<div class="emo-grid" role="group" aria-label="Emotes and GIFs"></div><div class="gif-foot" hidden><span class="gif-by">GIFs powered by KLIPY</span></div></div>' +
        '<form class="app-row lan-form"><button type="button" class="app-btn emo-btn" aria-expanded="false" aria-label="Pepes and GIFs" title="Pepes and GIFs"><img src="' + EMO_DIR + 'peepo_happy.webp' + EMO_V + '" alt="" width="22" height="22"></button><button type="button" class="app-btn lan-duel-btn" aria-expanded="false" aria-label="Throw a challenge to the chat" title="Throw a challenge to the chat">⚔️</button><button type="button" class="app-btn lan-poll-btn" aria-expanded="false" aria-label="Start a poll" title="Start a poll" hidden>📊</button><input name="n" class="lan-nick" maxlength="20" autocomplete="nickname" placeholder="Nickname" aria-label="Nickname" hidden><input name="t" maxlength="200" autocomplete="off" placeholder="Say gm…" aria-label="Message"><button type="submit" class="app-btn">Send</button></form>' +
        '<p class="hs-note lan-note"></p><p class="hs-note lan-ment" hidden><button type="button" class="app-btn lan-ment-btn"></button> <span></span></p>' +
        '<div class="lan-status"><span class="lan-st">Connecting…</span><span class="lan-grip" role="separator" tabindex="0" aria-orientation="horizontal" aria-label="Chat height. Drag, or use the arrow keys, to make the chat taller or shorter" title="Drag to make the chat taller"><i></i><i></i><i></i></span></div>';
      var log = A.body.querySelector('.lan-log'), form = A.body.querySelector('.lan-form'), inp = form.querySelector('input[name=t]'), note = A.body.querySelector('.lan-note');
      // Characters-left hint near the server's 200-character limit (the input stops at maxlength without telling why).
      var lanCount = document.createElement('p'); lanCount.className = 'hs-note lan-count'; lanCount.hidden = true; lanCount.setAttribute('aria-live', 'polite'); form.after(lanCount);
      function paintCount() {
        var max = inp.maxLength > 0 ? inp.maxLength : 200, left = max - inp.value.length;
        lanCount.hidden = left > 40; lanCount.textContent = left <= 0 ? 'Limit reached: ' + max + ' characters max.' : left + (left === 1 ? ' character left' : ' characters left');
        lanCount.style.color = left <= 10 ? '#e66' : '';
      }
      inp.addEventListener('input', paintCount); inp.addEventListener('focus', paintCount);
      // ⚔ in the chat bar (owner, 2026-12-05): throw an open challenge to everyone here. Curling: the challenge is
      // posted to the chat with a Take button once your shot is in; Pond King: rock, paper, scissors for the throne.
      var duelBtn = form.querySelector('.lan-duel-btn'), duelBar = null;
      duelBtn.addEventListener('click', function () {
        if (duelBar) { duelBar.remove(); duelBar = null; duelBtn.setAttribute('aria-expanded', 'false'); return; }
        duelBar = el('div', { class: 'app-row lan-duel-bar' }, '<span class="grow">Challenge the chat:</span><button type="button" class="app-btn go" data-d="curl">🥌 Pond Curling</button><button type="button" class="app-btn" data-d="golf">⛳ Pond Golf</button><button type="button" class="app-btn" data-d="king">👑 Pond King</button>');
        form.before(duelBar); duelBtn.setAttribute('aria-expanded', 'true');
        duelBar.addEventListener('click', function (e) {
          var b = e.target.closest('[data-d]'); if (!b) return;
          var k = b.getAttribute('data-d'); duelBar.remove(); duelBar = null; duelBtn.setAttribute('aria-expanded', 'false');
          if (k === 'king') { pondKingApp(); return; }
          // ⛳ golf (owner, 2026-12-07): today's ranked round already in → it goes to the chat as "Who beats that?";
          // no round yet → the course opens, and its "Challenge the chat" button posts the round when it is done
          if (k === 'golf') {
            golfDuel = null;
            rpc('gry_golf_board', {}).then(function (b) {
              if (!b || !b.mine || !b.mine.id) { golfApp(); return; }
              return golfPost(b.mine.id, b.mine.strokes).then(function (r) { if (r && r.error) throw new Error(r.error); force = true; poll(); });
            }).catch(function () { golfApp(); });
            return;
          }
          if (!anySession()) { logOn(); return; }
          curlDuel = { nick: null, at: Date.now() }; curlingApp('new');
        });
      });
      var main = A.body.querySelector('.lan-main'), listBtn = A.body.querySelector('.lan-list-btn'), bl = A.body.querySelector('.lan-bl');
      A.body.querySelector('.lan-help').addEventListener('click', hazeHowto);
      var stEl = A.body.querySelector('.lan-st'), hostTag = A.body.querySelector('.lan-host-tag'), alertsBtn = A.body.querySelector('.lan-alerts');
      var canMod = false, who = null, whoT = 0;
      var lastNew = Date.now(), last = 0, seen = {}, timer = 0, alive = true, first = true, live = false, ringT = 0, want = 0, force = false, busy = false, rerun = false, unread = 0;
      var hazeTips = null;
      var drop = pepDrop(A.body.querySelector('.lan-drop'), { said: function () { force = true; poll(); }, review: function (id) { if (hazeTips && id) hazeTips.reviewGroup(id); else if (hazeTips) { var t = A.body.querySelector('.lan-haze-tools'); if (t) t.open = true; } else if (id) lanPendingReview = id; } });
      import(BASE + 'games/js/haze-tips.mjs?v=20261220link').then(function (m) {
        if (!alive) return;
                // messageTips: false: 💚 Tip lives on the fren card (click a name), not on every message (Lemon, 2026-11-20)
        hazeTips = m.createHazeTips({ rpc: chatRpc, session: anySession, login: logOn, notify: function (text) { note.textContent = text; }, chatLog: log, chatInput: inp, messageTips: false,
          frogPost: GOCHI, invoke: hazeInvoke });
        if (hazeTips) {
          var hazeTools = A.body.querySelector('.lan-haze-tools');
          hazeTools.hidden = false;
          hazeTips.mount(hazeTools.querySelector('.lan-haze-actions'));
          Object.keys(seen).forEach(function (id) { hazeTips.bindMessage(seen[id], seen[id]._m); });
          hazeTips.sync();
          lanHaze = hazeTips;
          // Community drops start as a thin closed bar under the chat (owner, 2026-12-05): the summary still says
          // how many and how many are live; the frog opens it when they want, and the choice is remembered
          var DROPS_OPEN = 'pondos-lan-drops-open';
          // a drop you can still join lights the closed bar up (owner, 2026-12-05): the gift on the taskbar is not
          // enough, the bar itself must say "join"
          var markJoin = function (pn) {
            var n = pn.querySelectorAll('.haze-drop-card.is-joinable').length, sm = pn.querySelector('summary'); if (!sm) return;
            pn.classList.toggle('has-join', n > 0);
            var b = sm.querySelector('.lan-drops-join');
            if (n && !b) sm.appendChild(el('b', { class: 'lan-drops-join' }, '🎁 ' + n + ' to join'));
            else if (n && b) { var t = '🎁 ' + n + ' to join'; if (b.textContent !== t) b.textContent = t; }
            else if (!n && b) b.remove();
          };
          var shut = function (pn) {
            if (pn._pondos) return; pn._pondos = true;
            markJoin(pn);
            if (window.MutationObserver) new MutationObserver(function () { markJoin(pn); }).observe(pn, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
            var want = false; try { want = localStorage.getItem(DROPS_OPEN) === '1'; } catch (e) {}
            pn.open = want;
            pn.addEventListener('toggle', function () { try { localStorage.setItem(DROPS_OPEN, pn.open ? '1' : '0'); } catch (e) {} });
          };
          var pnNow = A.body.querySelector('.haze-drop-panel'); if (pnNow) shut(pnNow);
          else if (window.MutationObserver) { var mo = new MutationObserver(function () { var pn = A.body.querySelector('.haze-drop-panel'); if (pn) { mo.disconnect(); shut(pn); } }); mo.observe(A.body, { childList: true, subtree: true }); }
          if (lanPendingReview) { var pend = lanPendingReview; lanPendingReview = null; hazeTips.reviewGroup(pend); }
        }
      }).catch(function () { /* Tipping must never interrupt the ordinary chat. */ });
      var alertMode = 'all';
      try { alertMode = localStorage.getItem(LAN_ALERTS) || 'all'; } catch (e) {}
      if (['all', 'mentions', 'mute'].indexOf(alertMode) < 0) alertMode = 'all';
      var isMinimized = function () { return A.host.classList.contains('is-min'); };
      // Only show a counter on a minimized window. Never mark a new mention as read until LAN Party is visible.
      var paintUnread = function () {
        if (!A.taskBtn) return;
        var count = alertMode === 'mute' ? 0 : unread;
        A.taskBtn.classList.toggle('lan-has-unread', count > 0);
        if (count > 0) A.taskBtn.setAttribute('data-unread', count > 99 ? '99+' : String(count));
        else A.taskBtn.removeAttribute('data-unread');
        var name = 'LAN Party - #pond chat' + (count ? ' (' + count + ' unread)' : '');
        A.taskBtn.title = name;
        A.taskBtn.setAttribute('aria-label', name);
      };
      var paintAlerts = function () {
        var labels = { all: 'All', mentions: '@Only', mute: 'Muted' };
        alertsBtn.textContent = 'Alerts: ' + labels[alertMode];
        alertsBtn.dataset.short = labels[alertMode];
        alertsBtn.title = alertMode === 'all' ? 'Badge for all new messages; popups only for mentions' :
          alertMode === 'mentions' ? 'Badge and popup only for mentions (game invites in a future update)' : 'No LAN Party badges or mention popups';
      };
      alertsBtn.addEventListener('click', function () {
        alertMode = alertMode === 'all' ? 'mentions' : alertMode === 'mentions' ? 'mute' : 'all';
        unread = 0;
        try { localStorage.setItem(LAN_ALERTS, alertMode); } catch (e) {}
        paintAlerts(); paintUnread();
      });
      paintAlerts();

      // ----- who is online: a buddy list beside the log (a wide window) or folded under the top bar (a phone)
      var wide = function () { return A.host.offsetWidth >= 600; };
      var showList = function (on) {
        main.classList.toggle('list-on', on); listBtn.setAttribute('aria-expanded', String(on)); listBtn.setAttribute('aria-pressed', String(on));
        if (on) loadWho();
      };
      listBtn.addEventListener('click', function () {
        var on = !main.classList.contains('list-on'); showList(on);
        try { localStorage.setItem(LAN_LIST, on ? '1' : '0'); } catch (e) {}
      });
      if (window.innerWidth > 760 && A.host.offsetWidth < 600) A.host.style.width = 'min(660px, calc(100vw - 16px))';
      var row = function (p, kind) {
        var tip = kind === 'fren' ? (p.me ? 'You' : 'Online now, verified with Discord') : 'Guest, wrote here in the last 15 minutes';
        var tag = FREN && kind === 'fren' && FREN_ID.test(p.user_id || '') ? 'button' : 'span';
        return '<li><' + tag + (tag === 'button' ? ' type="button"' : '') + ' class="lan-who lan-buddy is-' + kind + '" data-u="' + esc(p.user_id || '') + '" data-n="' + esc(p.nick) + '" title="' + tip + '">' +
          (kind === 'fren' && p.av ? '<span class="lan-bav" aria-hidden="true" data-i="' + whoAv.push(p.av) + '"><span class="lan-flower"></span></span>' : '<span class="lan-flower" aria-hidden="true"></span>') + '<span class="lan-bn">' + esc(p.nick) + (p.me ? ' <i>(you)</i>' : '') + '</span>' + (kind === 'fren' ? '<span class="hs-ok" aria-label="verified">✓</span>' + stSlot(p.user_id) : '') + '</' + tag + '></li>';
      };
      // the Fren of each fren (from their Passport) as a small face in the list; the flower stays until it loads
      var whoAv = [];
      var paintWhoAv = function () {
        var spots = bl.querySelectorAll('.lan-bav'); if (!spots.length) return;
        var av = whoAv;
        avatarOptions().then(function (o) {
          passportCss();
          spots.forEach(function (sp) {
            var look = avatarLook(o, av[+sp.getAttribute('data-i') - 1]);
            if (look && sp.isConnected) sp.replaceChildren(avatarStack(o, look));
          });
        }, function () {});
      };
      var paintWho = function () {
        if (!who) return;
        whoAv = [];
        var fr = who.frens || [], gu = who.guests || [], lurk = Math.max(0, who.lurkers || 0);
        bl.innerHTML = '<p class="lan-bh">Frens online (' + fr.length + ')</p>' + (fr.length ? '<ul>' + fr.map(function (p) { return row(p, 'fren'); }).join('') + '</ul>' : '<p class="lan-empty">No verified frens right now.</p>') +
          (gu.length ? '<p class="lan-bh">Guests chatting (' + gu.length + ')</p><ul>' + gu.map(function (p) { return row(p, 'guest'); }).join('') + '</ul>' : '') +
          (lurk ? '<p class="lan-lurk">+ ' + lurk + (lurk === 1 ? ' fren reading quietly' : ' frens reading quietly') + '</p>' : '') +
          (who.local ? '<p class="lan-empty">Names from the last 15 minutes of chat.</p>' : '');
        paintWhoAv();
      };
      // until gry_lobby_who is in the database, the list is made from the chat itself (who wrote in the last 15 minutes)
      var localWho = function () {
        var cut = Date.now() - 15 * 60000, fr = {}, gu = {};
        Object.keys(seen).forEach(function (id) {
          var m = seen[id]._m; if (!m || new Date(m.at).getTime() < cut) return;
          if (m.verified) fr[m.user_id || m.nick] = { user_id: m.user_id, nick: m.nick }; else gu[m.nick.toLowerCase()] = { nick: m.nick };
        });
        var f = Object.keys(fr).map(function (k) { return fr[k]; }), g = Object.keys(gu).map(function (k) { return gu[k]; });
        return { frens: f, guests: g, lurkers: Math.max(0, (onlineN || 0) - f.length - g.length), local: true };
      };
      var noWhoRpc = false;
      var loadWho = function () {
        clearTimeout(whoT);
        if (!alive) return;
        if ((!who || main.classList.contains('list-on')) && !document.hidden && !A.host.classList.contains('is-min')) {
          (noWhoRpc ? Promise.reject() : chatRpc('gry_lobby_who', { p_visitor: visitorId() })).then(function (r) { who = r || {}; paintWho(); },
            function (err) { if (err && /gry_lobby_who|function|schema cache/i.test(err.message || '')) noWhoRpc = true; who = localWho(); paintWho(); });
        }
        whoT = setTimeout(loadWho, 30000);
      };
      showList(listPref ? listPref === '1' : wide());

      // ----- the fren card: click any name (in the log or the list)
      var card = null, cardInfo = {};
      var closeCard = function () { if (card) { card.remove(); card = null; } };
      var openCard = function (b) {
        closeCard();
        var u = b.getAttribute('data-u') || '', nick = b.getAttribute('data-n') || '';
        if (!FREN || !FREN_ID.test(u)) return;   // fren cards come with the Fren Passport (beta only, verified frens only)
        var mine = anySession(), isMe = !!(mine && mine.user && mine.user.id === u);
        card = el('div', { class: 'lan-card win', role: 'dialog', 'aria-label': 'Fren card: ' + nick });
        card.innerHTML = '<div class="win-bar"><span class="win-t">Fren card</span><span class="win-ctl"><button type="button" class="w-x lan-card-x" title="Close">' + ICO.x + '<span class="sr">Close</span></button></span></div>' +
          '<div class="lan-card-in"><div class="lan-card-pic"><img src="' + BASE + 'games/img/emotes/gmfren.webp" alt="" width="56" height="56"></div><div>' +
          '<b class="lan-card-n">' + esc(nick) + (isMe ? ' <i>(you)</i>' : '') + ' <span class="hs-ok" title="Verified with Discord">✓</span></b>' +
          '<span class="lan-card-m">Member since <b class="lan-since">…</b></span>' +
          (stList(u).length ? '<span class="lan-card-st">' + stList(u).map(function (x) { return '<span>' + esc(x.b) + ' ' + esc(x.l) + '</span>'; }).join('') + '</span>' : '') + '</div></div>' +
          '<div class="lan-card-act"><button type="button" class="app-btn lan-c-pass">📘 Fren Passport</button>' +
          (!isMe && verifiedHere() ? '<button type="button" class="app-btn lan-c-at">@ Mention</button>' : '') +
          (!isMe && hazeTips ? '<button type="button" class="app-btn lan-c-tip">💚 Tip</button>' : '') +
          (!isMe ? '<button type="button" class="app-btn go lan-c-duel">⚔ Challenge</button>' : '') + '</div>' +
          (!isMe && hazeTips ? '<p class="lan-card-tipnote" hidden></p>' : '');
        A.body.appendChild(card);
        var br = b.getBoundingClientRect(), hr = A.body.getBoundingClientRect();
        card.style.top = Math.max(4, Math.min(br.bottom - hr.top + 4, A.body.clientHeight - card.offsetHeight - 4)) + 'px';
        card.style.left = Math.max(4, Math.min(br.left - hr.left, A.body.clientWidth - card.offsetWidth - 4)) + 'px';
        card.querySelector('.lan-card-x').addEventListener('click', closeCard);
        var pb = card.querySelector('.lan-c-pass'); pb.addEventListener('click', function () { closeCard(); frenPassport(false, { id: u, nick: nick }); });
        // 💚 Tip: a tip belongs to one chat message on the server, so it goes with this fren's newest message here
        var tb = card.querySelector('.lan-c-tip');
        if (tb) {
          var tip = hazeTips.tipFor(u, nick), tn = card.querySelector('.lan-card-tipnote');
          // Frog Post (PepeGochi): no message of theirs here is no longer a dead end; the server checks their wallet
          if (tip.state === 'post') { tb.textContent = '🐸 Frog Post'; }
          var why = { none: nick + ' has no message in the chat right now. Tip them after they write.', unlinked: nick + ' has not linked a receiving wallet yet.', checking: 'Checking ' + nick + '’s receiving wallet…' }[tip.state];
          tb.disabled = tip.state === 'none' || tip.state === 'unlinked';
          tb.title = why || (tip.state === 'post' ? 'Your PepeGochi carries native PEP to ' + nick + ' (Haze)' : 'Send ' + nick + ' native PEP with Haze');
          if (why && tip.state !== 'checking') { tn.textContent = why; tn.hidden = false; card.style.top = Math.max(4, Math.min(parseFloat(card.style.top) || 4, A.body.clientHeight - card.offsetHeight - 4)) + 'px'; }
          tb.addEventListener('click', function () { closeCard(); tip.open(); });
        }
        // ⚔ Challenge (owner, 2026-12-05): a private board-game table, announced in the chat with an @mention, so the
        // fren gets pinged and a "Sit down" button; everyone else can only watch. The challenger sits down right away.
        var db = card.querySelector('.lan-c-duel'); if (db) db.addEventListener('click', function () {
          var act = card.querySelector('.lan-card-act');
          act.innerHTML = '<p class="lan-duel-q">Challenge ' + esc(nick) + ' to…</p>' + [['curling', '🥌 Pond Curling'], ['golf', '⛳ Pond Golf'], ['connect4', '🔴 Connect Four'], ['checkers', '⚪ Checkers'], ['chess', '♟ Chess'], ['battleship', '🚢 Sea Battle']].map(function (g) {
            return '<button type="button" class="app-btn" data-g="' + g[0] + '">' + g[1] + '</button>'; }).join('') + '<p class="lan-duel-n" aria-live="polite"></p>';
          act.querySelectorAll('[data-g]').forEach(function (gb) { gb.addEventListener('click', function () {
            var key = gb.getAttribute('data-g'), dn = act.querySelector('.lan-duel-n');
            if (!anySession()) { closeCard(); logOn(); return; }
            if (key === 'curling') { curlDuel = { nick: nick, at: Date.now() }; closeCard(); curlingApp('new'); return; }
            // ⛳ golf: your ranked round of today goes to the chat with an @mention; no round yet: play first, then post
            if (key === 'golf') {
              act.querySelectorAll('[data-g]').forEach(function (x) { x.disabled = true; }); dn.textContent = 'Looking for your round today…';
              rpc('gry_golf_board', {}).then(function (b) {
                if (b && b.mine && b.mine.id) {
                  golfDuel = { nick: nick, at: Date.now() };
                  return golfPost(b.mine.id, b.mine.strokes).then(function (r) { if (r && r.error) throw new Error(r.error); closeCard(); force = true; poll(); });
                }
                golfDuel = { nick: nick, at: Date.now() }; closeCard(); golfApp();
              }).catch(function (err) { dn.textContent = err.message || 'Could not reach the course.'; act.querySelectorAll('[data-g]').forEach(function (x) { x.disabled = false; }); });
              return;
            }
            act.querySelectorAll('[data-g]').forEach(function (x) { x.disabled = true; }); dn.textContent = 'Setting up the table…';
            var gnick = ''; try { gnick = localStorage.getItem('pepgry-nick') || localStorage.getItem('pondos-wp-nick') || ''; } catch (e) {}
            var make = function (n) { return wpRpc('gry_table_create', { p_game: key, p_nick: n, p_private: true, p_spectators: true }); };
            make('').catch(function (err) { if (/nickname/i.test(err.message || '')) return make(gnick || 'Frog'); throw err; }).then(function (code) {
              return chatRpc('gry_lobby_say', { p_text: '@' + nick + ' ⚔ I challenge you to ' + BOARD_NAME[key] + '! [table:' + code + ']', p_nick: gnick }).then(function (r) {
                if (r && r.error) throw new Error(r.error);
                closeCard(); force = true; poll(); gameTable('table', code);
              });
            }).catch(function (err) { dn.textContent = err.message || 'Could not set up the table.'; act.querySelectorAll('[data-g]').forEach(function (x) { x.disabled = false; }); });
          }); });
          card.style.top = Math.max(4, Math.min(parseFloat(card.style.top) || 4, A.body.clientHeight - card.offsetHeight - 4)) + 'px';
        });
        var ab = card.querySelector('.lan-c-at'); if (ab) ab.addEventListener('click', function () {
          closeCard(); var v = inp.value; inp.value = (v && !/\s$/.test(v) ? v + ' ' : v) + '@' + nick + ' '; inp.focus(); paintCount();
        });
        pb.focus();
        // the Fren (avatar) and the join date, from the same read-only public passport the Passport window uses
        var mineCard = card, since = card.querySelector('.lan-since');
        (cardInfo[u] || (cardInfo[u] = passportOf(u).catch(function () { delete cardInfo[u]; return null; }))).then(function (d) {
          if (card !== mineCard) return;
          var st = d && d.state || {};
          since.textContent = st.member_since ? fmt.date(st.member_since) : 'unknown';
          var look = d && d.opts && avatarLook(d.opts, st.avatar);
          if (look) { passportCss(); var pic = card.querySelector('.lan-card-pic'); pic.replaceChildren(avatarStack(d.opts, look, 'The Fren of ' + nick + ': ' + avatarSay(d.opts, look))); }
        });
      };
      A.body.addEventListener('click', function (e) {
        var b = e.target.closest('button.lan-who'); if (b) { e.preventDefault(); openCard(b); return; }
        // the click's path, not e.target.closest(): "⚔ Challenge" swaps its own button for the game list, so by the
        // time the click gets here its target is no longer inside the card and the card used to close at once (2026-12-06)
        var path = e.composedPath ? e.composedPath() : [];
        if (card && path.indexOf(card) < 0 && !e.target.closest('.lan-card')) closeCard();
      });
      A.body.addEventListener('keydown', function (e) { if (e.key === 'Escape' && card) { closeCard(); e.stopPropagation(); } });

      // ----- host: delete one message, or mute the writer for 24 h (the database checks games.is_host_user)
      var modSay = function (t) { stEl.textContent = t; };
      var dropRow = function (id) { if (seen[id]) { seen[id].remove(); delete seen[id]; } };
      // the ✕ opens a small host menu on that message: Delete it, or mute whoever wrote it for 24 h
      var closeMod = function () { log.querySelectorAll('.lan-modbox').forEach(function (x) { x.remove(); }); };
      log.addEventListener('click', function (e) {
        var stb = e.target.closest('.lan-st'); if (stb) { e.preventDefault(); e.stopPropagation(); note.textContent = stb.getAttribute('title'); return; }
        var cu = e.target.closest('.lan-curl'); if (cu && cu.getAttribute('data-golf')) { golfApp(cu.getAttribute('data-golf')); return; }
        if (cu && cu.getAttribute('data-pep')) { var pr = cu.closest('.lan-msg'), pd = cu.getAttribute('data-pep').split(':'); pepDuelOpen(+pd[0], +pd[1], pr && pr._m ? pr._m.nick : ''); return; }
        if (cu) { if (cu.getAttribute('data-table')) gameTable('table', cu.getAttribute('data-table')); else curlingApp(cu.getAttribute('data-curl')); return; }
        var r = e.target.closest('.lan-msg'), m = r && r._m;
        var d = e.target.closest('.lan-del');
        if (d && m) { var had = r.querySelector('.lan-modbox'); closeMod(); if (had) return;
          r.appendChild(el('span', { class: 'lan-modbox' }, '<button type="button" class="lan-m-del">Delete</button><button type="button" class="lan-m-mute">Mute 24 h</button>')); return; }
        var del = e.target.closest('.lan-m-del'), mute = e.target.closest('.lan-m-mute');
        if (!m || !(del || mute)) return;
        (del || mute).disabled = true;
        if (del) chatRpc('gry_lobby_hide', { p_id: m.id }).then(function () { dropRow(m.id); modSay('Message deleted'); }, function (err) { closeMod(); modSay(err.message); });
        else chatRpc('gry_lobby_mute_msg', { p_id: m.id, p_hours: 24 }).then(function () { closeMod(); modSay(m.nick + ' is muted for 24 hours, their messages from today are hidden'); force = true; poll(); }, function (err) { closeMod(); modSay(err.message); });
      });
      var modBtns = function (r) {
        if (!canMod || r.querySelector('.lan-del')) return;
        r.appendChild(el('button', { type: 'button', class: 'lan-del', title: 'Delete this message (host)', 'aria-label': 'Delete this message' }, '✕'));
      };

      // ----- drag the bottom bar to make the chat taller or shorter (remembered in this browser)
      var grip = A.body.querySelector('.lan-grip'), stBar = A.body.querySelector('.lan-status');
      // --lan-h is the chat height setting; the log can be shorter than it (on a phone the open frens list takes
      // 118px of it). Work on the setting, never on log.offsetHeight: saving the log height made every drag with the
      // list open shrink the chat by 118px, so it "bounced back" (tester video, 2026-11-16).
      var curH = function () { var v = parseFloat(A.body.style.getPropertyValue('--lan-h')); return v > 0 ? v : Math.min(window.innerHeight * 0.52, 420); };
      var maxH = function () { return Math.max(180, window.innerHeight - log.getBoundingClientRect().top - (window.innerWidth <= 760 ? 210 : 150)) + Math.max(0, curH() - log.offsetHeight); };
      var setH = function (h, save) {
        h = Math.round(Math.min(Math.max(h, 140), maxH()));
        A.body.style.setProperty('--lan-h', h + 'px');
        if (save) try { localStorage.setItem(LAN_H, String(h)); } catch (e) {}
      };
      try { var h0 = +localStorage.getItem(LAN_H); if (h0) setH(h0); } catch (e) {}
      stBar.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || A.host.classList.contains('is-max')) return;
        e.preventDefault();
        A.host.style.height = '';   // a window sized from the corner goes back to following its content
        var y0 = e.clientY, h0 = curH();
        stBar.setPointerCapture(e.pointerId); stBar.classList.add('drag');
        var mv = function (ev) { setH(h0 + ev.clientY - y0); if (log.scrollHeight - log.scrollTop - log.clientHeight < 80) log.scrollTop = log.scrollHeight; };
        var up = function () { stBar.classList.remove('drag'); setH(curH(), true); stBar.removeEventListener('pointermove', mv); stBar.removeEventListener('pointerup', up); stBar.removeEventListener('pointercancel', up); };
        stBar.addEventListener('pointermove', mv); stBar.addEventListener('pointerup', up); stBar.addEventListener('pointercancel', up);
      });
      grip.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowDown' ? 40 : e.key === 'ArrowUp' ? -40 : 0; if (!d) return;
        e.preventDefault(); setH(curH() + d, true);
      });

      var pop = A.body.querySelector('.emo-pop'), eb = A.body.querySelector('.emo-btn');
      // One picker for everything (owner, 2026-12-18): all Pepes, Apus, Peepos and Pepegas plus the animated ones in one
      // scrolling list, the buttons on top jump to a family. Typing filters the Pepes, and from 2 letters on the same
      // words also search GIFs on KLIPY (our gif-search function), shown under the Pepes. A GIF is sent at once.
      var grid = pop.querySelector('.emo-grid'), q = pop.querySelector('.emo-q'), gfoot = pop.querySelector('.gif-foot');
      var recent = function () { try { return JSON.parse(localStorage.getItem('pondos-emo-recent') || '[]').filter(function (c) { return PEPE_EMO && PEPE_EMO.by[c]; }); } catch (e) { return []; } };
      var emoBtn = function (e) { return '<button type="button" data-e="' + e.c + '" title=":' + e.c + ':"><img src="' + EMO_DIR + e.c + '.webp' + EMO_V + '" alt=":' + e.c + ':" width="40" height="40" loading="lazy"></button>'; };
      var sec = function (key, label, list) { return list.length ? '<h4 class="emo-sec" data-s="' + key + '">' + label + '</h4><div class="emo-set">' + list.map(emoBtn).join('') + '</div>' : ''; };
      var gifs = {}, gT = 0, gTok = 0, gSending = false;   // gifs[query] = { items, more, page }
      var gifTiles = function (items) {
        return items.map(function (i) {
          return '<button type="button" data-g="' + esc(i.p) + '" title="' + esc(i.t || 'GIF') + '"><img src="' + GIF_CDN + esc(i.s) + '" alt="' + esc(i.t || 'GIF') + '" width="' + (+i.w || 1) + '" height="' + (+i.h || 1) + '" loading="lazy" decoding="async"></button>';
        }).join('');
      };
      var paintGifs = function (s) {
        var set = grid.querySelector('.gif-set'), more = grid.querySelector('.gif-more'); if (!set) return;
        var g = gifs[s];
        if (s.length < 2) { set.innerHTML = '<p class="bin-tip">Type one more letter to search GIFs.</p>'; more.hidden = true; return; }
        if (!g) { set.innerHTML = '<p class="bin-tip">Searching GIFs…</p>'; more.hidden = true; return; }
        if (g.error) { set.innerHTML = '<p class="bin-tip">' + esc(g.error) + '</p>'; more.hidden = true; return; }
        set.innerHTML = g.items.length ? gifTiles(g.items) : '<p class="bin-tip">No GIFs for “' + esc(s) + '”. Try another word.</p>';
        more.hidden = !g.more;
      };
      var gifLoad = function (s, page) {
        var tok = ++gTok;
        fetch(SB_URL + '/functions/v1/gif-search?q=' + encodeURIComponent(s) + '&page=' + page)
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error((j && j.error) || 'GIFs are not available right now.'); return j; }); })
          .then(function (j) {
            var g = gifs[s] && page > 1 ? gifs[s] : { items: [] };
            g.items = g.items.concat(j.items || []); g.more = !!j.more; g.page = page; g.error = '';
            gifs[s] = g;
          }, function (err) {
            if (page === 1) gifs[s] = { items: [], error: err.message }; else note.textContent = err.message;
          }).then(function () { if (tok === gTok && curQ() === s) paintGifs(s); });
      };
      var curQ = function () { return q.value.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 50); };
      var paintEmo = function () {
        if (!PEPE_EMO) { grid.innerHTML = '<p class="bin-tip">Loading Pepes…</p>'; return; }
        var s = curQ(), html;
        pop.classList.toggle('emo-searching', !!s);
        if (s) {
          var hit = PEPE_EMO.list.filter(function (e) { return e.n.toLowerCase().indexOf(s) >= 0 || e.c.indexOf(s.replace(/\s+/g, '_')) >= 0; });
          html = sec('hit', 'Pepes', hit) +
            '<h4 class="emo-sec">GIFs</h4><div class="emo-set gif-set"></div><button type="button" class="app-btn gif-more" hidden>More GIFs</button>';
          grid.innerHTML = html; gfoot.hidden = false;
          paintGifs(s);
          clearTimeout(gT);
          if (s.length >= 2 && !gifs[s]) gT = setTimeout(function () { if (curQ() === s) gifLoad(s, 1); }, 450);
        } else {
          var rc = recent().map(function (c) { return PEPE_EMO.by[c]; });
          html = sec('recent', 'Recently used', rc) +
            EMO_FAM.map(function (f) { return sec(f[0], f[1], PEPE_EMO.list.filter(function (e) { return !e.a && e.f === f[0]; })); }).join('') +
            sec('gif', 'Animated Pepes', PEPE_EMO.list.filter(function (e) { return e.a; }));
          grid.innerHTML = html; gfoot.hidden = true;
        }
        grid.scrollTop = 0;
      };
      // the buttons on top jump to that family in the list (the search box is cleared first)
      pop.querySelector('.emo-tabs').addEventListener('click', function (e) {
        var b = e.target.closest('[data-t]'); if (!b) return;
        if (q.value) { q.value = ''; paintEmo(); }
        var h = grid.querySelector('.emo-sec[data-s="' + b.getAttribute('data-t') + '"]');
        if (h) grid.scrollTop = h.offsetTop - grid.offsetTop - 2;
      });
      q.addEventListener('input', paintEmo);
      q.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); var f = grid.querySelector('[data-e]'); if (f) f.click(); }
        if (e.key === 'Escape') { pop.hidden = true; eb.setAttribute('aria-expanded', 'false'); inp.focus(); }
      });
      // the picker floats over the bottom of the chat, right above the message box, at a fixed height. In the window's
      // own flow it pushed the message box out of view on a phone, the window scrolled, and with the keyboard up the
      // emotes ended up drawn over the messages without their search bar (Lemon, iPhone video, 2026-11-21).
      var placePop = function () {
        if (pop.hidden) return;
        var body = A.body, br = body.getBoundingClientRect(), fr = form.getBoundingClientRect(), lr = log.getBoundingClientRect();
        var bottom = fr.top - br.top + body.scrollTop - 4, room = Math.max(0, fr.top - Math.max(lr.top, br.top) - 8);
        // one long list now, so a fixed, comfortable height: up to 300px, never more than the chat has room for
        var h = Math.round(Math.min(300, Math.max(170, room)));
        pop.style.height = h + 'px'; pop.style.top = Math.max(body.scrollTop + 4, bottom - h) + 'px';
      };
      window.addEventListener('resize', placePop);
      if (window.visualViewport) window.visualViewport.addEventListener('resize', placePop);
      if (window.ResizeObserver) new ResizeObserver(placePop).observe(log);
      eb.addEventListener('click', function () {
        pop.hidden = !pop.hidden; eb.setAttribute('aria-expanded', String(!pop.hidden)); placePop();
        if (!pop.hidden) loadPepeEmotes().then(function () { paintEmo(); placePop(); });
      });
      pop.addEventListener('click', function (e) {
        if (e.target.closest('.gif-more')) { var s0 = curQ(); if (gifs[s0]) { e.target.closest('.gif-more').hidden = true; gifLoad(s0, (gifs[s0].page || 1) + 1); } return; }
        var b = e.target.closest('[data-e]'); if (!b || inp.disabled) return;
        try { var rc = JSON.parse(localStorage.getItem('pondos-emo-recent') || '[]').filter(function (c) { return c !== b.getAttribute('data-e'); }); rc.unshift(b.getAttribute('data-e')); localStorage.setItem('pondos-emo-recent', JSON.stringify(rc.slice(0, 24))); } catch (err) {}
        var v = inp.value, at = inp.selectionStart == null ? v.length : inp.selectionStart, code = ':' + b.getAttribute('data-e') + ':';
        var pre = v.slice(0, at), post = v.slice(at);
        inp.value = (pre && !/\s$/.test(pre) ? pre + ' ' : pre) + code + ' ' + post.replace(/^\s+/, '');
        pop.hidden = true; eb.setAttribute('aria-expanded', 'false'); inp.focus(); paintCount();
      });
      var nickIn = form.querySelector('.lan-nick');
      try { nickIn.value = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
      // a GIF from the picker is sent at once (owner, 2026-12-17)
      pop.addEventListener('click', function (e) {
        var b = e.target.closest('[data-g]'); if (!b || inp.disabled || gSending) return;
        var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || ''; } catch (err) {}
        var close = function () { pop.hidden = true; eb.setAttribute('aria-expanded', 'false'); };
        if (!nickIn.hidden) {
          nick = nickIn.value.trim();
          if (nick.length < 2) { close(); note.textContent = 'Pick a nickname first (2 to 20 letters or digits).'; nickIn.focus(); return; }
          try { localStorage.setItem('pepgry-nick', nick); } catch (err) {}
        }
        gSending = true; b.classList.add('gif-sending');
        chatRpc('gry_lobby_say', { p_text: '[gif:' + b.getAttribute('data-g') + ']', p_nick: nick }).then(function (r) {
          if (r && r.error) note.textContent = r.error; else { close(); paintNote(); }
          if (r && r.error && /nickname/i.test(r.error)) { close(); nickIn.hidden = false; nickIn.focus(); }
          poll();
        }, function (err) {
          note.textContent = err.message;
          if (/nickname/i.test(err.message)) { close(); nickIn.hidden = false; nickIn.focus(); }
        }).then(function () { gSending = false; b.classList.remove('gif-sending'); });
      });
      // a GIF that finishes loading keeps the chat at the bottom if you were reading the newest messages
      log.addEventListener('load', function (e) {
        var g = e.target; if (!g || !g.classList || !g.classList.contains('lan-gif')) return;
        if (log.scrollHeight - log.scrollTop - log.clientHeight < g.offsetHeight + 120) log.scrollTop = log.scrollHeight;
      }, true);
      // @mentions: highlight messages for me, suggest names after "@", ring on new ones, a switch to turn them off
      var PM = null, me = { verified: false }, mrow = A.body.querySelector('.lan-ment'), mbtn = mrow.querySelector('button');
      var forMe = function (m) { var s = anySession(); return !!(PM && me.verified && !me.optout && !(s && s.user && s.user.id === m.user_id) && (m.broadcast === true || PM.mentionsMe(m.body, me.nick))); };
      var seenMentions = function () { if (alive && !document.hidden && !isMinimized()) chatRpc('gry_mentions_seen', { p_upto: null }).catch(function () {}); };
      var paintMent = function () {
        mrow.hidden = !me.verified;
        mbtn.textContent = me.optout ? '🔕 Mentions off' : '🔔 Mentions on';
        mbtn.title = me.optout ? 'Nobody can @mention you. Click to turn mentions on.' : 'Type @ to mention a verified fren. You get a ping when someone mentions you. Click to turn off.';
        mrow.querySelector('span').textContent = '';
        Object.keys(seen).forEach(function (id) { if (seen[id]._m) seen[id].classList.toggle('lan-me', forMe(seen[id]._m)); });
      };
      mbtn.addEventListener('click', function () {
        chatRpc('gry_mention_optout', { p_off: !me.optout }).then(function (v) { me.optout = !!v; if (!v && PM) PM.askNotify(); paintMent(); }, function (err) { note.textContent = err.message; });
      });
      if (verifiedHere()) loadMentions().then(function (pm) {
        PM = pm;
        PM.attach(inp, function (q) { return me.verified ? chatRpc('gry_mention_names', { p_q: q }) : []; });
        return chatRpc('gry_my_mentions');
      }).then(function (r) {
        if (!alive || !r) return;
        me = r; paintMent();
        if (r.items && r.items.length) seenMentions();
      }).catch(function () {});
      // ----- chat polls (games/supabase/update_chat_polls.sql): a Discord fren starts one with 📊, the server writes the
      // line "📊 Poll: <question>" and the ballot is drawn under it. Same voting as the Gazette polls: one vote per account,
      // guests one per network, the split shows after you vote or once the poll closes. Typing "📊 Poll:" by hand draws nothing.
      var pollBtn = form.querySelector('.lan-poll-btn'), pollMk = null, polls = {}, pollT = 0;
      var POLL_RE = /^📊 Poll: /;
      var pollLeft = function (at) {
        var ms = new Date(at).getTime() - Date.now(); if (ms <= 0) return '';
        var m = Math.ceil(ms / 60000); return m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' d';
      };
      // the ballot itself, for a chat line and for the pinned bar alike
      var pollHtml = function (p) {
        var left = p.open ? pollLeft(p.closes_at) : '', votes = p.voters || 0, html = '';
        if (p.show_results) {
          var tot = p.total || 0, max = 0;
          p.options.forEach(function (o) { max = Math.max(max, o.votes || 0); });
          html = '<ul class="lan-pbars">' + p.options.map(function (o) {
            var n = o.votes || 0, pc = tot ? Math.round(100 * n / tot) : 0;
            return '<li class="' + (n && n === max ? 'lead' : '') + (o.id === p.my_choice ? ' mine' : '') + '"><span class="lan-pl">' + esc(o.label) + (o.id === p.my_choice ? ' ✓' : '') +
              '</span><span class="lan-pbar"><i style="width:' + pc + '%"></i></span><span class="lan-pn">' + pc + '%</span></li>';
          }).join('') + '</ul>';
        } else {
          html = '<div class="lan-popts">' + p.options.map(function (o) {
            return '<button type="button" class="app-btn lan-pv" data-c="' + esc(o.id) + '"' + (p.can_vote || (p.open && !anySession()) ? '' : ' disabled') + '>' + esc(o.label) + '</button>';
          }).join('') + '</div>';
        }
        // a goal poll (owner, 2026-12-19, Pepmas Eve): a bar counts the votes up to the goal, then the gift is "unwrapped"
        if (p.goal) {
          var gpc = Math.min(100, Math.round(100 * votes / p.goal));
          html += votes >= p.goal
            ? (p.id === PE_POLL ? '<p class="lan-pgoal done">🎅 <b>Ho ho ho! Santa is coming to PondOS!</b> ' + fmt.int(p.goal) + ' frens voted: Pepmas Eve will be exciting. <button type="button" class="pe-btn pe-tv">▶ Watch on PEP-TV</button></p>'
              : '<p class="lan-pgoal done">🎁 <b>Unwrapped!</b> ' + fmt.int(p.goal) + ' votes reached. The reveal is coming in PEP TV and The Pond Gazette 🐸</p>')
            : '<div class="lan-pgoal"><span>🎁 <b>' + fmt.int(votes) + ' / ' + fmt.int(p.goal) + '</b> votes ' + (p.id === PE_POLL ? 'unlock a <b>bonus pool on Pepmas Eve</b>' : 'to unwrap the gift') + '</span><span class="lan-pbar"><i style="width:' + gpc + '%"></i></span></div>';
        }
        var foot = (p.open ? '🗳 ' : '🔒 ') + fmt.int(votes) + (votes === 1 ? ' vote' : ' votes') +
          (p.open ? (left ? ' · closes in ' + left : '') : ' · closed') + (p.by ? ' · by ' + esc(p.by) : '');
        if (p.open && !p.show_results && !anySession()) foot += ' · guests can vote, just tap an answer';
        else if (p.open && p.show_results) foot += ' · results so far';
        if (canMod) foot += ' · <button type="button" class="lan-ppin">' + (p.pinned ? 'Unpin' : '📌 Pin on top') + '</button>';
        return html + '<p class="lan-pfoot">' + foot + '</p><p class="lan-perr" hidden></p>';
      };
      // the Pepmas Eve poll after 100 votes (owner, 2026-12-20): it has done its job and only invited to the PEP-TV ad,
      // so it leaves the chat, both the pinned bar and its line. The ad and the lines elsewhere (drop window, PEPMAS.EXE,
      // /pepmas) stay; the server's pin still tells them that Santa has come.
      var peGone = function (p) { return !!(p && p.id === PE_POLL && p.goal && (p.voters || 0) >= p.goal); };
      var paintPoll = function (p) {
        if (!p || !p.options) return;
        polls[p.chat_id] = p;
        if (pinned && pinned.chat_id === p.chat_id) { pinned = p; paintPin(); }
        var row = seen[p.chat_id]; if (!row) return;
        if (peGone(p)) { row.hidden = true; return; }
        var box = row.querySelector('.lan-poll');
        if (!box) { box = el('div', { class: 'lan-poll', 'aria-live': 'polite' }); row.appendChild(box); }
        box.setAttribute('data-cid', p.chat_id);
        box.innerHTML = pollHtml(p);
      };
      // ----- the pinned poll (hosts and moderators pin one): a slim bar over the chat, under the online list.
      // Folded it is one line (the question, votes, time); open it shows the ballot. Open by itself while you can vote.
      var pinBar = el('div', { class: 'lan-pin', hidden: '' }), pinned = null, pinOpen = null;
      // Midnight in the Pond (owner, 2026-12-07) sits over the pinned poll; both live in one box over the chat
      var tops = el('div', { class: 'lan-tops', hidden: '' }), nightBar = el('div', { class: 'lan-pin lan-night', hidden: '' });
      main.insertBefore(tops, log); tops.appendChild(nightBar); tops.appendChild(pinBar);
      var syncTops = function () { tops.hidden = nightBar.hidden && pinBar.hidden; };
      var night = null, nightOpen = false, noNight = false;
      var nNames = function (a) { a = a || []; return a.slice(0, 3).map(function (x) { return esc(x.nick); }).join(' &amp; ') + (a.length > 3 ? ' +' + (a.length - 3) : ''); };
      var paintNight = function () {
        var c = night && night.card;
        if (!c) { nightBar.hidden = true; nightBar.innerHTML = ''; syncTops(); return; }
        var line = [], row = function (ic, label, list, unit, played) {
          if (!list || !list.length) return '';
          var n = list[0].n;
          return '<li>' + ic + ' <b>' + label + ':</b> ' + nNames(list) + ', ' + fmt.int(n) + ' ' + unit + (list.length > 1 ? ' each' : '') + (played ? ' <small>(' + played + ')</small>' : '') + '</li>';
        };
        if (c.week && c.week.nick) line.push('🏆 ' + esc(c.week.nick));
        if (c.curl && c.curl.length) line.push('🥌 ' + nNames(c.curl));
        if (c.pk && c.pk.length) line.push('👑 ' + nNames(c.pk));
        if (c.wp && c.wp.length) line.push('🔎 ' + nNames(c.wp));
        if (c.golf && c.golf.length) line.push('⛳ ' + nNames(c.golf));
        line.push('🐸 ' + fmt.int(c.new_frogs || 0) + ' new frogs');
        var when = new Date(String(c.day) + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
        var games = (c.curl_games || 0) + (c.pk_games || 0) + (c.wp_games || 0) + (c.golf_games || 0);
        nightBar.hidden = false;
        nightBar.innerHTML = '<button type="button" class="lan-pin-h" aria-expanded="' + nightOpen + '"><span aria-hidden="true">🌙</span><b>Yesterday: ' + line.join(' · ') + '</b><i aria-hidden="true">' + (nightOpen ? '▴' : '▾') + '</i></button>' +
          (nightOpen ? '<div class="lan-night-card"><p class="lan-night-t">🌙 MIDNIGHT IN THE POND</p><p class="lan-night-f">Yesterday’s recap · ' + esc(when) + '</p><ul>' +
            (c.week && c.week.nick ? '<li>🏆 <b>Pepe Guesser of the week:</b> ' + esc(c.week.nick) + '</li>' : '') +
            row('🥌', 'Curling Champ', c.curl, 'wins', c.curl_games ? fmt.int(c.curl_games) + ' matches played' : '') +
            row('👑', 'Pond King', c.pk, 'wins', c.pk_games ? fmt.int(c.pk_games) + ' duels' : '') +
            row('🔎', 'Best Pepe Guesser', c.wp, 'pts', c.wp_games ? fmt.int(c.wp_games) + ' players' : '') +
            row('⛳', 'Pond Golf, best round', c.golf, 'strokes', c.golf_games ? fmt.int(c.golf_games) + ' rounds' : '') +
            (c.drop ? '<li>🎁 <b>' + esc(c.drop.title || 'PEP Drop') + ':</b> ' + fmt.int(Math.round(+c.drop.pep || 0)) + ' PEP to ' + fmt.int(c.drop.frens || 0) + ' frens</li>' : '') +
            '<li class="lan-night-pond">🐸 <b>The whole day:</b> ' + fmt.int(c.new_frogs || 0) + ' new frogs (' + fmt.int(c.new_discord || 0) + ' with Discord ✓) · ' + fmt.int(c.chatters || 0) + ' frens chatting · ' + fmt.int(c.messages || 0) + ' messages · ' + fmt.int(games) + ' games played</li>' +
            '</ul><p class="lan-night-f">Yesterday’s winners wear a status next to their name until midnight tonight. Tap one to read it.</p></div>' : '');
        syncTops();
      };
      nightBar.addEventListener('click', function (e) { if (!e.target.closest('.lan-pin-h')) return; nightOpen = !nightOpen; paintNight(); });
      var paintSts = function () { A.body.querySelectorAll('.lan-sts[data-u]').forEach(function (sp) { var h = stHtml(sp.getAttribute('data-u')); if (sp.innerHTML !== h) sp.innerHTML = h; }); };
      var loadNight = function () {
        if (noNight || !alive) return;
        chatRpc('gry_pond_night', {}).then(function (r) {
          if (!alive || !r) return;
          pondSt = r.status || {}; night = r.card ? r : null; paintNight(); paintSts();
        }, function (err) { if (err && /gry_pond_night|function|schema cache/i.test(err.message || '')) noNight = true; });
      };
      loadNight();
      var nightI = setInterval(function () { if (!alive) { clearInterval(nightI); return; } if (!document.hidden) loadNight(); }, 300000);
      var paintPin = function () {
        if (!pinned || !pinned.options || peGone(pinned)) { pinBar.hidden = true; pinBar.innerHTML = ''; syncTops(); return; }
        var p = pinned, open = pinOpen == null ? !!p.can_vote : pinOpen, votes = p.voters || 0;
        var meta = (p.goal ? '🎁 ' + fmt.int(Math.min(votes, p.goal)) + '/' + fmt.int(p.goal) : fmt.int(votes) + (votes === 1 ? ' vote' : ' votes')) + (p.open ? (pollLeft(p.closes_at) ? ' · ' + pollLeft(p.closes_at) + ' left' : '') : ' · closed');
        pinBar.hidden = false; syncTops();
        // a poll with a goal (owner, 2026-12-19: the 100-vote Pepmas Eve poll got lost under newer polls) is the
        // pond's big moment: a festive bar, the progress always visible, and a "Vote" call while you have not voted
        var goal = !!p.goal && p.open, gpc = p.goal ? Math.min(100, Math.round(votes * 100 / p.goal)) : 0;
        pinBar.classList.toggle('is-goal', goal);
        pinBar.innerHTML = '<button type="button" class="lan-pin-h" aria-expanded="' + open + '"><span aria-hidden="true">' + (goal ? '🎁' : '📌') + '</span><b>' + esc(p.question) + '</b>' +
          (goal && p.can_vote && !open ? '<em class="lan-pin-cta">Vote</em>' : '') + '<small>' + meta + '</small><i aria-hidden="true">' + (open ? '▴' : '▾') + '</i></button>' +
          (goal && !open ? '<span class="lan-pin-gbar" aria-hidden="true"><i style="width:' + gpc + '%"></i></span>' : '') +
          (open ? '<div class="lan-poll" data-cid="' + p.chat_id + '">' + pollHtml(p) + '</div>' : '');
      };
      lanPinHook = function () {
        if (!lanPinReq) return;
        if (!pinned) { loadPinned(); return; }
        lanPinReq = false; pinOpen = true; paintPin();
        try { pinBar.scrollIntoView({ block: 'nearest' }); } catch (e) {}
      };
      pinBar.addEventListener('click', function (e) {
        if (e.target.closest('.pe-tv')) { peAddAd(); var ai = adByFile('santa_came.mpg'); if (ai >= 0) adPlayer(ai); return; }
        if (!e.target.closest('.lan-pin-h')) return;
        pinOpen = !(pinOpen == null ? !!(pinned && pinned.can_vote) : pinOpen); paintPin();
      });
      var noPinRpc = false;
      var loadPinned = function () {
        if (noPinRpc) return Promise.resolve();
        return chatRpc('gry_chat_poll_pinned', {}).then(function (p) {
          var was = pinned && pinned.chat_id;
          pinned = p && p.options ? p : null;
          if (pinned) { if (was !== pinned.chat_id) pinOpen = null; polls[pinned.chat_id] = pinned; }
          paintPin();
          if (pinned && lanPinReq) lanPinHook();
          if (pinned && pinned.id === PE_POLL && (pinned.voters || 0) >= pinned.goal) { try { localStorage.setItem(PE_KEY, '1'); } catch (e) {} peAddAd(); }
          if (pinned && seen[pinned.chat_id]) paintPoll(pinned);
        }, function (err) { if (err && /gry_chat_poll_pinned|function|schema cache/i.test(err.message || '')) noPinRpc = true; });
      };
      var loadPolls = function (ids) {
        ids = ids.filter(function (id) { return seen[id]; }).slice(-100);
        if (!ids.length) return Promise.resolve();
        return chatRpc('gry_chat_polls', { p_ids: ids }).then(function (list) { (list || []).forEach(paintPoll); }, function () {});
      };
      // open ballots in view (and the pinned one) are refreshed every 20 s; nothing runs when there are none
      var pollTick = function () {
        clearTimeout(pollT); if (!alive) return;
        if (!document.hidden && !isMinimized()) {
          var open = Object.keys(polls).filter(function (id) { return polls[id].open && seen[id]; }).map(Number);
          if (open.length) loadPolls(open);
          loadPinned();
        }
        pollT = setTimeout(pollTick, slow(20000));
      };
      // voting and pinning work the same in the chat and in the pinned bar
      A.body.addEventListener('click', function (e) {
        var lg = e.target.closest('.lan-plog'); if (lg) { e.preventDefault(); logOn(); return; }
        var b = e.target.closest('.lan-pv, .lan-ppin'), box = b && b.closest('[data-cid]'), cid = box && +box.getAttribute('data-cid'), p = cid && polls[cid];
        if (!p || b.disabled) return;
        var er = box.querySelector('.lan-perr'), fail = function (err) { if (er) { er.textContent = err.message; er.hidden = false; } b.disabled = false; };
        b.disabled = true;
        if (b.classList.contains('lan-ppin')) {
          chatRpc('gry_chat_poll_pin', { p_poll: p.id, p_on: !p.pinned }).then(function () {
            Object.keys(polls).forEach(function (k) { polls[k].pinned = false; });
            return loadPinned().then(function () { return loadPolls(Object.keys(polls).map(Number)); });
          }, fail);
          return;
        }
        box.querySelectorAll('.lan-pv').forEach(function (x) { x.disabled = true; });
        // no sign-in yet (a guest from the Vote button on /pepmas): make a guest player quietly, the same bot check as the chat
        freshSession().then(function (s) {
          if (s) return s;
          if (er) { er.textContent = 'Quick bot check…'; er.hidden = false; }
          return guestSignIn().then(function (s2) { if (er) er.hidden = true; return s2; });
        }).then(function () {
          return chatRpc('gry_poll_vote', { p_poll: p.id, p_choice: b.getAttribute('data-c') });
        }).then(function () {
          if (pinned && pinned.chat_id === cid) pinOpen = true;
          return Promise.all([loadPolls([cid]), pinned && pinned.chat_id === cid ? loadPinned() : null]);
        }, function (err) { fail(err); box.querySelectorAll('.lan-pv').forEach(function (x) { x.disabled = !(p.can_vote || (p.open && !anySession())); }); });
      });
      var closePollMk = function () { if (pollMk) { pollMk.remove(); pollMk = null; } pollBtn.setAttribute('aria-expanded', 'false'); };
      pollBtn.addEventListener('click', function () {
        if (pollMk) { closePollMk(); return; }
        pop.hidden = true; eb.setAttribute('aria-expanded', 'false');
        pollMk = el('form', { class: 'lan-pollmk', 'aria-label': 'Start a poll' });
        pollMk.innerHTML = '<p class="lan-pmh">📊 Start a poll</p>' +
          '<input name="q" maxlength="120" placeholder="Your question, e.g. Pizza or tacos?" aria-label="Question" required>' +
          '<input name="o" maxlength="40" placeholder="Answer 1" aria-label="Answer 1" required><input name="o" maxlength="40" placeholder="Answer 2" aria-label="Answer 2" required>' +
          '<input name="o" maxlength="40" placeholder="Answer 3 (optional)" aria-label="Answer 3"><input name="o" maxlength="40" placeholder="Answer 4 (optional)" aria-label="Answer 4">' +
          '<div class="lan-pmrow"><label>Open for <select name="d"><option value="15">15 min</option><option value="60" selected>1 hour</option><option value="360">6 hours</option><option value="1440">24 hours</option></select></label>' +
          '<span class="grow"></span><button type="button" class="app-btn lan-pmx">Cancel</button><button type="submit" class="app-btn go">Post poll</button></div>' +
          '<p class="hs-note lan-pmnote">Everyone can vote once (guests too, after Log On). Results show after you vote. Up to 3 polls a day, no links.</p>';
        form.before(pollMk);
        pollBtn.setAttribute('aria-expanded', 'true');
        pollMk.querySelector('.lan-pmx').addEventListener('click', closePollMk);
        pollMk.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closePollMk(); pollBtn.focus(); } });
        pollMk.addEventListener('submit', function (e) {
          e.preventDefault();
          var f = pollMk, nt = f.querySelector('.lan-pmnote'), go = f.querySelector('[type=submit]');
          var opts = Array.prototype.map.call(f.querySelectorAll('[name=o]'), function (x) { return x.value.trim(); }).filter(Boolean);
          if (opts.length < 2) { nt.textContent = 'Give at least 2 answers.'; return; }
          go.disabled = true;
          chatRpc('gry_chat_poll_create', { p_question: f.q.value.trim(), p_options: opts, p_minutes: +f.d.value }).then(function () {
            closePollMk(); force = true; poll();
          }, function (err) { nt.textContent = err.message; go.disabled = false; });
        });
        pollMk.q.focus();
      });
      var paintNote = function () {
        var s = anySession();
        // no sign-in needed to write: without one, a nickname goes with each message (limits are per network)
        // signed in but no nickname saved in this browser (e.g. a Discord sign-in on a new phone): ask for one too;
        // a verified player's reserved name still wins on the server
        var saved = ''; try { saved = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
        // a Discord sign-in: start from the Discord name; lookalike letters become plain ones (Ᵽ→P), emoji and symbols go
        var me0 = whoAmI(), raw = me0 && me0.discord ? String(me0.name || '') : '';
        var cut = function (v) { return v.replace(/[^A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim(); };
        var dn = raw ? cut(foldNick(raw)) : '';
        // no name saved yet, or the one the old cleaning saved (Ᵽsilocybe became silocybe): use the Discord name
        if (s && dn.length >= 2 && (saved.length < 2 || (saved === cut(raw) && saved !== dn))) { saved = dn; nickIn.value = dn; try { localStorage.setItem('pepgry-nick', dn); } catch (e) {} }
        nickIn.hidden = !!s && saved.length >= 2;
        pollBtn.hidden = !verifiedHere();
        // signed in: no standing line (more room for the chat, owner 2026-12-05); the rules sit on the message box
        inp.title = 'Text and our emotes only, no links. Be nice, frens.';
        note.innerHTML = s ? '' : 'Pick a nickname and say gm, no sign-in needed. <a href="#" class="lan-login">Log on with Discord</a> to keep your name and get the ✓. No links, be nice.';
        var l = note.querySelector('.lan-login'); if (l) l.addEventListener('click', function (e) { e.preventDefault(); logOn(); });
      };
      var poll = function () {
        clearTimeout(timer);
        if (!alive) return;
        // Coalesce doorbells and timer ticks while a request is in flight.
        if (busy) { rerun = true; return; }
        busy = true;
        chatRpc('gry_lobby_chat', { p_after: last, p_visitor: visitorId() }).then(function (r) {
          if (!alive) return;
          paintOnline(r.online);
          if (!!r.can_mod !== canMod) { canMod = !!r.can_mod; hostTag.hidden = !canMod; A.host.classList.toggle('lan-mod', canMod); Object.keys(seen).forEach(function (id) { modBtns(seen[id]); }); Object.keys(polls).forEach(function (k) { paintPoll(polls[k]); }); paintPin(); }
          stEl.textContent = (live ? 'Connected' : 'Connected (checking every few seconds)') + ' · #pond';
          var initial = first;
          if (first) { log.innerHTML = ''; first = false; }
          (r.hidden || []).forEach(dropRow);
          var atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60, newPolls = [];
          (r.messages || []).forEach(function (m) {
            if (seen[m.id]) return;
            var row = el('div', { class: 'lan-msg' + (emoOnly(m.body) ? ' lan-big' : '') }, '<span class="lan-t">' + new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</span> ' + lanWho(m) + (m.verified ? ' <span class="hs-ok" title="Verified with Discord">✓</span>' + stSlot(m.user_id) : '') + ': ' + chatBody(m.body));
            var golfB = row.querySelector('.lan-golf'), gses = golfB && anySession();
            if (golfB && gses && gses.user && gses.user.id === m.user_id) golfB.textContent = '⛳ My round';
            var tgtC = row.querySelector('.lan-curl:not(.lan-duel):not(.lan-golf):not(.lan-pep)');
            if (tgtC && /^@/.test(String(m.body))) { var cme = whoAmI(), cses = anySession();
              var cMine = !!(cses && cses.user && cses.user.id === m.user_id), cFor = !!(cme && cme.name && String(m.body).toLowerCase().indexOf('@' + String(cme.name).toLowerCase()) >= 0);
              if (cMine) tgtC.textContent = '🥌 My challenge'; else if (!cFor) tgtC.remove(); }
            var duelB = row.querySelector('.lan-duel');
            if (duelB) { var dme = whoAmI(), dses = anySession(), mineMsg = !!(dses && dses.user && dses.user.id === m.user_id);
              var forMeDuel = !!(dme && dme.name && String(m.body).toLowerCase().indexOf('@' + String(dme.name).toLowerCase()) >= 0);
              if (!mineMsg && !forMeDuel) { duelB.textContent = '👀 Watch'; duelB.classList.add('watch'); } else if (mineMsg) duelB.textContent = '⚔ Back to the table'; }
            var tipEl = log.querySelector('.bin-tip'); if (tipEl) tipEl.remove();
            var mentioned = forMe(m), sess = anySession();
            var mine = !!(sess && sess.user && sess.user.id === m.user_id);
            if (!initial && (isMinimized() || document.hidden) && !mine &&
                (alertMode === 'all' || alertMode === 'mentions' && mentioned)) unread++;
            row._m = m;
            if (POLL_RE.test(m.body || '')) { row.classList.add('lan-pollrow'); newPolls.push(m.id); }
            if (hazeTips) hazeTips.bindMessage(row, m);
            if (mentioned) {
              row.classList.add('lan-me');
              if (!initial) {
                if (alertMode !== 'mute') PM.ring(m.nick, m.body, function () { if (A.restore) A.restore(); });
                seenMentions();
              }
            }
            modBtns(row);
            seen[m.id] = row; log.appendChild(row); last = Math.max(last, m.id);
          });
          if (!isMinimized() && !document.hidden) unread = 0;
          paintUnread();
          if (hazeTips) hazeTips.sync();
          if (!log.children.length) log.innerHTML = '<p class="bin-tip">No messages in the last 24 hours. Say gm!</p>';
          if (r.messages && r.messages.length) lastNew = Date.now();
          if (atBottom || r.messages && r.messages.length) log.scrollTop = log.scrollHeight;
          if (newPolls.length) loadPolls(newPolls).then(function () { if (atBottom || initial) log.scrollTop = log.scrollHeight; });
          if (initial || noWhoRpc && r.messages && r.messages.length) loadWho();
        }, function (err) { stEl.textContent = 'Offline: ' + err.message; if (first) log.innerHTML = '<p class="bin-tip">' + esc(err.message) + '. Trying again…</p>'; })
          .then(function () {
            busy = false;
            if (!alive) return;
            if (rerun) { rerun = false; poll(); return; }
            // Keep the Realtime doorbell while minimized; only slow down fallback polling.
            // fallback polling only (no Realtime doorbell): 8 s while you watch, slower when quiet (Supabase logs, 2 Dec 2026)
            // In the background (hidden tab or minimized window) ring the cheap doorbell instead: it asks only
            // for the newest message id, and the full chat loads when that changes (8 Dec 2026).
            if (!live && (document.hidden || isMinimized())) { timer = setTimeout(peek, slow(document.hidden ? 45000 : 20000)); return; }
            // from 100 online the server rings at most every online/100 s (update_crowd_cache.sql): check on our own more often
            timer = setTimeout(poll, slow(live ? ((Number(onlineN) || 0) >= 100 ? 20000 : 60000) : Date.now() - lastNew > 120000 ? 15000 : 8000));
          });
      };
      var peek = function () {
        clearTimeout(timer);
        if (!alive) return;
        if (busy || !(document.hidden || isMinimized())) { poll(); return; }
        chatRpc('gry_lobby_last', {}).then(function (n) {
          if (!alive) return;
          if (Number(n) > last) poll(); else timer = setTimeout(peek, slow(document.hidden ? 45000 : 20000));
        }, function () { if (alive) poll(); });
      };
      // a burst of rings makes one call, spread out so not every open chat asks at the same moment: over a second
      // normally, longer in a crowd (20 ms per fren online, up to 12 s), so the server gets about 50 calls a second
      // per new message however many frens are watching (crowd mode, 11 Dec 2026)
      var ring = function (id) {
        if (id) want = Math.max(want, id); else force = true;
        var spread = Math.min(12000, Math.max(700, (Number(onlineN) || 0) * 20));
        if (!ringT) ringT = setTimeout(function () { ringT = 0; if (alive && (force || want > last)) { force = false; poll(); } }, 300 + Math.random() * spread);
      };
      var stopBell = lobbyBell(function (ev, p) { if (ev === 'tip' && hazeTips) hazeTips.invalidate(); ring(ev === 'new' ? Number(p && p.id) || 0 : 0); },
        function (ok) { var was = live; live = ok; if (ok && !was) ring(); else if (!ok && was && alive) poll(); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var t = inp.value.trim(); if (!t) return;
        var tip = hazeTips && hazeTips.command(t);   // /tip opens the Haze tip dialog; nothing is posted to the chat
        if (tip) { if (tip === 'opened') { inp.value = ''; paintNote(); paintCount(); } return; }
        var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || ''; } catch (err) {}
        if (!nickIn.hidden) {
          nick = nickIn.value.trim();
          if (nick.length < 2) { note.textContent = 'Pick a nickname first (2 to 20 letters or digits).'; nickIn.focus(); return; }
          try { localStorage.setItem('pepgry-nick', nick); } catch (err) {}
        }
        var b = form.querySelector('[type=submit]'); b.disabled = true;
        chatRpc('gry_lobby_say', { p_text: t, p_nick: nick }).then(function (r) {
          if (r && r.error) note.textContent = r.error; else { inp.value = ''; paintNote(); paintCount(); chatSecretCheck(t); }
          if (r && r.error && /nickname/i.test(r.error)) { nickIn.hidden = false; nickIn.focus(); }
          poll();
        }, function (err) { note.textContent = err.message; if (/nickname/i.test(err.message)) { nickIn.hidden = false; nickIn.focus(); } }).then(function () { setTimeout(function () { b.disabled = false; }, 3000); });
      });
      // the first load waits at most 1.5 s for the emote list (owner, 19 Dec 2026: on slow phones the chat sat on "Connecting…");
      // codes that arrive before the list are marked and redrawn once it is there (emoRetry)
      paintNote(); Promise.race([loadPepeEmotes(), new Promise(function (r) { setTimeout(r, 1500); })]).then(poll, poll); loadPinned(); pollT = setTimeout(pollTick, 20000);
      // Restoring the taskbar window marks its messages as read and immediately syncs any missed events.
      A.resume = function () { if (!alive) return; drop.refresh(); unread = 0; paintUnread(); seenMentions(); poll(); };
      // coming back to the tab: load the chat now instead of waiting for the next doorbell
      var wake = function () { if (alive && !document.hidden) poll(); };
      document.addEventListener('visibilitychange', wake);
      A.stop = function () { alive = false; document.removeEventListener('visibilitychange', wake); drop.stop(); clearTimeout(timer); clearTimeout(pollT); clearTimeout(ringT); clearTimeout(whoT); stopBell(); if (hazeTips) { if (lanHaze === hazeTips) lanHaze = null; hazeTips.destroy(); } };
    }, 480);
    return A;
  }
  // the green online counter on the desktop icon and in the tray, refreshed every 45 seconds
  if (mainEl) {
    var pingOnline = function () { chatRpc('gry_lobby_chat', { p_after: 2147483647, p_visitor: visitorId() }).then(function (r) { paintOnline(r.online); }, function () {}); };
    setTimeout(pingOnline, 1500);
    // mentions waiting for me (verified players): a balloon that opens the LAN Party
    setTimeout(function () {
      if (!verifiedHere() || apps.lan) return;
      chatRpc('gry_my_mentions').then(function (r) {
        var it = (r && r.items) || []; if (!it.length || apps.lan) return;
        var lastM = it[it.length - 1];
        autoNotice(5, function () {
        var b = balloon(it.length === 1 ? esc(lastM.from) + ' mentioned you' : 'You were mentioned ' + it.length + '\u00d7',
          esc(String(lastM.body).slice(0, 90)) + '<br><u>Open the LAN Party chat</u>', 'gif-085-still');
        b.style.cursor = 'pointer';
        b.addEventListener('click', function (e) { if (!e.target.closest('button')) { lanParty(); b.remove(); } });
        });
      }, function () {});
    }, 6000);
    every(45000, function () { if (!document.hidden && !apps.lan) pingOnline(); });
    var trayEl2 = document.querySelector('.tray');
    if (trayEl2) {
      var tl = el('button', { type: 'button', class: 'tray-lan lan-badge', hidden: '', title: 'LAN Party chat' }, '<span class="lan-dot" aria-hidden="true"></span><span class="lan-n"></span><span class="sr"> online, open the chat</span>');
      tl.addEventListener('click', lanParty);
      trayEl2.insertBefore(tl, trayEl2.firstChild);
      var mb = el('button', { type: 'button', class: 'tray-mail', title: 'Frog Mail', 'aria-label': 'Frog Mail' },
        '<svg viewBox="0 0 24 20" width="22" height="18" aria-hidden="true"><path class="mb-post" d="M11 13h2v7h-2z"/><path class="mb-box" d="M3 6a5 5 0 0 1 10 0v7H3zM8 1h8a5 5 0 0 1 5 5v7H13V6a5 5 0 0 0-5-5z"/><path class="mb-flag" d="M18 3h1v7h-1zM19 3h4l-1.5 1.5L23 6h-4z"/></svg><span class="mail-new mail-badge" hidden>1</span>');
      mb.addEventListener('click', frogMail);
      trayEl2.insertBefore(mb, trayEl2.firstChild);
      var tb = el('button', { type: 'button', class: 'tray-tip', title: 'Did you know?', 'aria-label': 'Did you know? Tips about PondOS' }, '<span aria-hidden="true">💡</span>');
      tb.addEventListener('click', function () { tipsApp(); });
      trayEl2.insertBefore(tb, trayEl2.firstChild);
      setTimeout(tipGlow, 0);   // TIPS is set further down this file
      paintMail();
      if (!mailRead()) setTimeout(function () { if (!mailRead()) autoNotice(2, function () { if (mailRead()) return; var gzt = gzInfo(gzLatest()); balloon('You\u2019ve got frog mail!', (gzt.leaf ? 'A new Pepmas leaflet' : 'The Pond Gazette ' + gzt.label) + (gzt.title ? ' is in your mailbox: ' + gzt.title + '.' : ' is in your mailbox.') + ' Click the mailbox in the corner.', 'frog-mail'); }); }, 4000);
    }
  }

  // ---------- 💡 DID YOU KNOW? (owner idea, 3 Dec 2026): the Windows 95 "Tip of the Day", PondOS style ----------
  // Frens learn what the pond can do without more pop-ups: a bulb in the tray glows once a day when there is a tip
  // they have not seen yet; it never opens by itself unless they tick "Show tips when PondOS starts".
  // Order matters: the best ones first. Each tip: [id, text (HTML allowed, our own words), button label, action].
  var TIPS = [
    ['paint', '<b>PEPaint</b> is a drawing game for <b>up to 12 frens</b> at once. Host a room any time, send your frens the code and take turns drawing and guessing.', 'Open PEPaint', function () { drawGuess(); }],
    ['secrets', 'This page hides <b>secrets</b>. Some are in plain sight, some are not. Each one you find goes into your Fren Passport. How many can you collect?', 'My Passport', function () { frenPassport(); }],
    ['phone', 'PondOS works like an app on your phone. <b>iPhone:</b> Share → Add to Home Screen. <b>Android:</b> browser menu → Install app. Then switch on notifications and the pond pings you.', 'Notifications', function () { notifyApp(); }],
    ['pitch', 'This whole pond started with <b>one email</b>: a pitch about Pepecoin for a journalist. It needed a page with the facts. Then a game. Then another one. It got a little out of hand.', '', null],
    ['yeet', 'In <b>YEET THE PEP</b> a frog can fly <b>6,000 m</b> at most. Hit the full 6,000 and a special stamp lands in your Passport.', 'Play YEET', function () { yeetApp(); }],
    ['discord', 'Guests can play almost everything. <b>Log on with Discord</b> and the pond remembers you: Fren Passport, stamps, avatars, PepeGochi, ranks and the Hall of Fame.', 'Log On', function () { logOn(); }],
    ['ideas', 'Something to change or add in PondOS? <b>Tell us!</b> Write in LAN Party or send a letter. Half of what is here started as a fren’s idea.', 'Open LAN Party', function () { lanParty(); }],
    ['letters', 'Write a <b>letter to the editor</b> of The Pond Gazette. The best ones get published, with your name on them.', 'Write a letter', function () { frogMail('write'); }],
    ['frogageddon', 'Can you guess which game inspired <b>FROGAGEDDON</b>? You will never guess. (Ask in LAN Party, maybe someone will tell you.)', 'Play FROGAGEDDON', function () { pondWarsApp(); }],
    ['curling', '<b>Pond Curling</b> is played turn by turn: you and your fren never need to be online together. Tap 🔔 in a match and the pond pings you when it is your turn.', 'Pond Curling', function () { curlingApp(); }],
    ['guesser', '<b>Pepe Guesser</b> has a new photo every day. Find Pepe on the world map. Best week wins the crown and a spot in the Hall of Fame.', 'Today’s photo', function () { wheresPepe(); }],
    ['king', '<b>Pond King</b> is rock, paper, scissors for the throne. Defend it long enough and you earn the King Fren avatar.', 'Challenge the King', function () { pondKingApp(); }],
    ['gochi', 'Your <b>PepeGochi</b> has a life of its own. It keeps a diary, goes on trips and brings back souvenirs. New things for its room unlock as it grows.', 'Open PepeGochi', function () { pepegochiApp(); }],
    ['spotted', 'Seen Pepecoin somewhere online? Pin it in <b>PEP Spotted</b>. Frens go and say something there, and anyone can tip you PEP for the find.', 'PEP Spotted', function () { pepSpotted(); }],
    ['polls', 'Frens logged on with Discord can start a <b>poll</b> in LAN Party: tap 📊 next to the emotes.', 'Open LAN Party', function () { lanParty(); }],
    ['tips', 'You can <b>tip a fren in PEP</b> right in the chat with Haze. A nice message is worth more with a few PEP attached.', 'Open LAN Party', function () { lanParty(); }],
    ['haze', '<b>HazeWallet</b>, the wallet behind every PEP tip in the pond, is built by <b>lewisbong</b>, a member of the team. Say hi to him in LAN Party.', 'Visit HazeWallet', function () { window.open('https://hazewallet.com/', '_blank', 'noopener'); }],
    ['boards', 'Chess, checkers, Connect Four and Sea Battle: open a <b>table</b>, invite a fren or wait for anyone who wants a game.', 'Board games', function () { boardsFolder(); }],
    ['find', 'Lost? <b>Start → Find…</b> searches the whole pond. Sometimes it finds more than you asked for.', 'Find…', function () { finder(); }],
    ['gazette', '<b>The Pond Gazette</b> comes about once a week to Frog Mail: pond news, records, champions and letters from frens.', 'Frog Mail', function () { frogMail(); }],
    ['saver', 'Leave PondOS alone for two minutes and the <b>screensaver</b> starts: a frog bouncing around the screen, like the old DVD logo. Will it ever hit the corner?', '', null],
    ['cookies', 'PondOS sets <b>no cookies</b>. No third-party trackers, no ad networks. It only keeps a few things in your own browser, like your wallpaper and which tips you have read.', '', null],
    // the festive wallpapers (owner 2026-12-20) replace the clock in their season, so the tip says so
    ['wallpaper', SEASON === 'pepmas' ? 'For Pepmas the pond has a festive wallpaper: <b>northern lights over the fjord</b>. Miss the living sky, where Pepe sets at 18:00 and the moon frog rises at 20:00? Pick <b>Clock</b> in <b>Start → Settings → Wallpaper</b>.'
      : SEASON === 'nye' ? "For Frog Year's Eve the pond has a festive wallpaper: <b>fireworks over the fjord</b>. Miss the living sky, where Pepe sets at 18:00 and the moon frog rises at 20:00? Pick <b>Clock</b> in <b>Start → Settings → Wallpaper</b>."
      : 'The wallpaper follows the clock: Pepe sets at 18:00 and the moon frog rises at 20:00. Pick another one in <b>Start → Settings → Wallpaper</b>.', '', null],
    ['dark', 'Windows too bright at night? <b>Start → Light / dark windows</b>.', '', null],
    ['tv', '<b>Pond TV</b> plays the ads of the pond. Yes, a TV with ads. Yes, on purpose.', 'Pond TV', function () { pondTV(); }],
    ['passports', 'You can open <b>any fren’s Passport</b>: tap their name in LAN Party or on a board and see their stamps and avatars.', '', null],
    ['facts', 'Behind the fun there are the facts: <b>Internet</b> on the desktop has the rich list, supply, mining and how to buy PEP, with receipts.', '', null],
    ['cheat', 'Old-school cheat codes? Try one on the desktop. No promises.', '', null],
    ['seed', 'The golden rule: PondOS only ever asks for a <b>PEP address</b> (it starts with P). Never type your seed phrase anywhere. Not here, not anywhere.', '', null]
  ];
  var TIP_SEEN = 'pondos-tips-seen', TIP_DAY = 'pondos-tip-day', TIP_START = 'pondos-tips-start';
  function tipStore(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function tipsSeen() { try { return JSON.parse(tipStore(TIP_SEEN) || '[]'); } catch (e) { return []; } }
  function tipNext() {
    var seen = tipsSeen(), i;
    for (i = 0; i < TIPS.length; i++) if (seen.indexOf(TIPS[i][0]) < 0) return i;
    return Math.floor(Math.random() * TIPS.length);
  }
  // the bulb glows when a tip is waiting and the last one was read more than 20 hours ago
  function tipGlow() {
    var b = document.querySelector('.tray-tip'); if (!b) return;
    var last = +tipStore(TIP_DAY) || 0, fresh = tipsSeen().length < TIPS.length && Date.now() - last > 20 * 3600000;
    b.classList.toggle('glow', fresh);
    b.title = fresh ? 'Did you know? (a new tip)' : 'Did you know?';
  }
  function tipsApp(start) {
    var at = start == null ? tipNext() : start;
    return openApp('tips', 'Did you know?', 'pep-logo', function (A) {
      A.body.innerHTML = '<div class="tipw"><div class="tipw-main"><div class="tipw-side" aria-hidden="true">💡</div><div class="tipw-txt">' +
        '<p class="tipw-h">Did you know…</p><p class="tipw-t" aria-live="polite"></p><p class="tipw-n"></p></div></div>' +
        '<div class="tipw-btns"><button type="button" class="app-btn tipw-go" hidden></button><span class="grow"></span>' +
        '<button type="button" class="app-btn tipw-prev">◀ Back</button><button type="button" class="app-btn go tipw-next">Next tip ▶</button></div>' +
        '<label class="tipw-start"><input type="checkbox"> Show tips when PondOS starts</label></div>';
      var t = A.body.querySelector('.tipw-t'), n = A.body.querySelector('.tipw-n'), go = A.body.querySelector('.tipw-go'),
        cb = A.body.querySelector('.tipw-start input');
      cb.checked = tipStore(TIP_START) === '1';
      cb.addEventListener('change', function () { tipStore(TIP_START, cb.checked ? '1' : '0'); });
      var show = function (i) {
        at = (i + TIPS.length) % TIPS.length;
        var tip = TIPS[at];
        t.innerHTML = tip[1]; n.textContent = 'Tip ' + (at + 1) + ' of ' + TIPS.length;
        go.hidden = !tip[3]; go.textContent = tip[2] || '';
        var seen = tipsSeen(); if (seen.indexOf(tip[0]) < 0) { seen.push(tip[0]); tipStore(TIP_SEEN, JSON.stringify(seen)); }
        tipStore(TIP_DAY, String(Date.now())); tipGlow();
      };
      go.addEventListener('click', function () { var f = TIPS[at][3]; if (f) f(); });
      A.body.querySelector('.tipw-prev').addEventListener('click', function () { show(at - 1); });
      A.body.querySelector('.tipw-next').addEventListener('click', function () { var seen = tipsSeen(), j = tipNext(); show(seen.indexOf(TIPS[j][0]) < 0 ? j : at + 1); });
      show(at);
    }, 430);
  }

  // ---------- one pop-up at a time when PondOS starts (owner, 3 Dec 2026) ----------
  // In the first 45 seconds the automatic balloons (mentions, your turn, a fallen throne, new mail, a raid,
  // the push hint) do not pile up: the most important one shows, the rest only light their icons. If a window
  // opened by itself (Welcome, PEPMAS.EXE, tips), no balloon at all. After that everything works as before.
  var BOOT_T = Date.now(), bootQ = [], bootFlushed = false, bootWin = false;
  function autoNotice(prio, fn) {
    if (Date.now() - BOOT_T > 45000) { fn(); return; }
    if (bootWin || bootFlushed) return;
    bootQ.push([prio, fn]);
    if (bootQ.length === 1) setTimeout(function () {
      bootFlushed = true;
      if (bootWin) return;
      bootQ.sort(function (a, b) { return b[0] - a[0]; });
      bootQ[0][1]();
    }, Math.max(1500, BOOT_T + 8000 - Date.now()));
  }

  // ---------- balloon notices ----------
  // notices go on top of everything: into the window that is in the browser's full screen, if one is
  // (nothing outside it can show then), otherwise onto the page above every PondOS window (meme.css z-index)
  function noticeLayer() { return document.fullscreenElement || document.webkitFullscreenElement || document.body; }
  function balloon(title, text, icon) {
    var t = el('div', { class: 'balloon', role: 'status' }, '<img src="' + ico(icon) + '" alt="" width="40" height="40"><div><b>' + title + '</b><span>' + text + '</span></div><button type="button" aria-label="Dismiss">' + ICO.x + '</button>');
    noticeLayer().appendChild(t);
    var bye = function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); };
    t.querySelector('button').addEventListener('click', bye);
    setTimeout(bye, 12000);
    return t;
  }
  // A new stamp, secret or avatar: a Windows 98 dialog that rises from the tray with the stamp being "thumped" in.
  // It stays until it is closed (a balloon fades out and is easy to miss). Several rewards at once queue up.
  var rewardQueue = [], rewardOpen = false;
  function rewardNotice(r) {
    rewardQueue.push(r);
    if (!rewardOpen) nextReward();
  }
  function nextReward() {
    var r = rewardQueue.shift();
    if (!r) { rewardOpen = false; return; }
    rewardOpen = true;
    passportCss();
    var w = el('div', { class: 'reward98', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'reward98-t' });
    w.innerHTML = '<div class="reward98-bar"><img src="' + ico('pep-logo') + '" alt="" width="16" height="16"><b id="reward98-t"></b>' +
      '<button type="button" class="reward98-x" aria-label="Close">' + ICO.x + '</button></div>' +
      '<div class="reward98-body"><div class="reward98-art"></div><div class="reward98-txt"><b></b><span></span></div></div>' +
      '<div class="reward98-row"><button type="button" class="app-btn reward98-go"></button><button type="button" class="app-btn reward98-ok">OK</button></div>';
    w.querySelector('#reward98-t').textContent = r.bar;
    w.querySelector('.reward98-txt b').textContent = r.title;
    w.querySelector('.reward98-txt span').textContent = r.text;
    var art = w.querySelector('.reward98-art');
    if (r.stamp) art.appendChild(ppStamp(r.stamp, true));
    else { var im = el('img', { src: r.img || ico('gif-045-still'), alt: '', width: '64', height: '64' }); art.appendChild(im); }
    var go = w.querySelector('.reward98-go'); go.textContent = r.go || 'Open Fren Passport';
    noticeLayer().appendChild(w);
    var bye = function () { w.classList.add('out'); setTimeout(function () { w.remove(); nextReward(); }, REDUCE ? 0 : 250); };
    w.querySelector('.reward98-x').addEventListener('click', bye);
    w.querySelector('.reward98-ok').addEventListener('click', bye);
    go.addEventListener('click', function () { bye(); (r.open || frenPassport)(); });
    setTimeout(function () { try { w.querySelector('.reward98-ok').focus({ preventScroll: true }); } catch (e) {} }, 50);
  }
  window.PONDOS_REWARD = rewardNotice;   // lets the browser console test it: PONDOS_REWARD({ bar: '…', title: '…', text: '…' })

  // PondOS Security Center: no pop-up on its own any more (it covered game buttons on phones). A shield in the
  // tray opens it when somebody wants it; typing "seed" on the desktop still works too.
  if (mainEl) {
    var tSec = el('button', { type: 'button', class: 'tray-logon tray-sec', title: 'PondOS Security Center' }, '<span aria-hidden="true">🛡️</span><span class="sr">Security Center</span>');
    tSec.addEventListener('click', function () { MAGIC.seed(); });
    var trayEl4 = document.querySelector('.tray'); if (trayEl4) trayEl4.insertBefore(tSec, trayEl4.firstChild);
  }

  // ---------- boot screen, once per visit ----------
  var booted = '1';
  try { booted = sessionStorage.getItem('pondos-boot'); sessionStorage.setItem('pondos-boot', '1'); } catch (e) {}
  // search engine crawlers get the page straight away, without the boot screen in front of it
  var BOT = /bot|crawl|spider|slurp|lighthouse|inspectiontool/i.test(navigator.userAgent || '');
  if (!booted && !REDUCE && !BOT && mainEl) {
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
     desktop): clock / always day / always night, kept in localStorage 'pondos-sky' (boot.js reads it too). */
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
    var mode = wallMode(), demo = null, timer = 0, lastM = null;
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
      var festive = !!FEST && mode === FEST && demo === null;
      var statusColor = festive ? '#0b1a33' : v[2] >= 0.5 ? '#263451' : '#526e99';
      if (statusBar && statusBar.content !== statusColor) statusBar.content = statusColor;
      // festive wallpaper (northern lights / fireworks): one still night picture, so the desktop reads as night
      root.classList.toggle('sky-festive', festive);
      if (festive) {
        box.hidden = true; lastM = null;
        root.classList.add('sky-night'); root.classList.remove('sky-day');
        return;
      }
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
        saveWallMode(m);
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
  // ---------- Notifications (notify.js + sw.js; server: games/supabase/update_push.sql) ----------
  // notify.js loads only when the fren opens Start > Notifications or this device already said yes.
  var notifyLoad = null;
  function notifyEnv() {
    return { openApp: openApp, esc: esc, rpc: chatRpc,
      userId: function () { var s = anySession(); return (s && s.user && s.user.id) || null; } };
  }
  function withNotify(fn) {
    if (!notifyLoad) notifyLoad = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = 'notify.js?v=20261211nolily'; sc.onload = res; sc.onerror = function () { notifyLoad = null; rej(); }; document.head.appendChild(sc);
    });
    return notifyLoad.then(function () { return fn(window.PondNotify, notifyEnv()); });
  }
  // "🔔 Ping me when it's my turn" in a game window: notifications on in one tap; if the phone needs more
  // (iPhone outside the installed app, settings, a server not ready), the Notifications window explains it
  function pingMeOn() {
    withNotify(function (N, env) { return N.quick(env); }).then(function () {
      balloon('Notifications ON 🔔', 'You get a ping when it is your turn, even with PondOS closed. Change it any time in Start > Notifications.', 'alarm-still');
    }, function (e) {
      var why = e && e.message;
      if (why === 'dismissed') return;
      if (why === 'denied') { balloon('Notifications', 'Notifications are blocked for PondOS. Allow them in your phone or browser settings, then try again.', 'alarm-still'); return; }
      notifyApp();
    });
  }
  function notifyApp() { withNotify(function (N, env) { N.open(env); }).catch(function () { balloon('Notifications', 'Could not open Notifications right now.', 'alarm-still'); }); }
  // a tap on a notification: open the right window (LAN Party, a Gazette issue, a challenge, the Pond King)
  // ---------- Welcome: the Windows 95 style "Welcome" dialog for someone new (owner, 2026-12-02) ----------
  // Opens by itself once, on the first visit to the desktop (not when a link opens something, not for frens who were
  // here before: any PondOS setting in this browser counts). The tick at the bottom brings it back on every visit.
  // Start ▸ Welcome opens it any time. Buttons: today's free PEP (in December the Pepmas drop), a game, what PEP is,
  // and WELCOME.TXT, the map of the desktop. "Next tip" answers the questions people ask in the chat.
  var WEL_KEY = 'pondos-welcome';
  var WEL_TIPS = [
    'Pepecoin (PEP) has its own blockchain. It is not the PEPE token on Ethereum, and it is not any of the 30+ other Pepe tokens.',
    'PEP is mined together with Litecoin and Dogecoin. Same Scrypt work, three chains, more security for all of them.',
    'Log on with Discord? Only if you want. Guests can play and join drops. Discord keeps your passport, stamps, avatars and ranks.',
    'PondOS only ever asks for a PEP address (it starts with P). Never type your seed phrase. Not here, not anywhere. Ever.',
    'Lost? Start ▸ Find… finds every game, page and tool in the pond.',
    'Some icons hide secrets. Curious frogs who find them get stamps in their Fren Passport.',
    'No wallet yet? The Wallets page shows where PEP lives. Haze Wallet works right in your browser.',
    'Right-click the wallpaper. We will say no more.',
    'Icons open with a double-click, like it is 1998. On a phone, one tap is enough.'
  ];
  var PEPMAS_ON = Date.now() >= Date.UTC(2026, 11, 1, 23) && Date.now() < Date.UTC(2026, 11, 31, 23);
  function welcomeApp(plain) {
    if (PEPMAS_ON && !plain) return pepmasApp();
    var pepmas = PEPMAS_ON;
    var tip = Math.floor(Math.random() * WEL_TIPS.length), again = false;
    try { again = localStorage.getItem(WEL_KEY) === 'always'; localStorage.setItem(WEL_KEY, again ? 'always' : 'seen'); } catch (e) {}
    return openApp('welcome', 'Welcome', 'pep-logo', function (A) {
      A.body.innerHTML = '<div class="wel">' +
        '<div class="wel-top"><img src="img/gm-041.webp" alt="Pepe waving hello" width="96" height="64"><p class="wel-h">Welcome to <b>Pond</b>OS<sup>98</sup></p></div>' +
        '<p class="wel-lede">A retro desktop where Pepecoin (PEP) frens hang out, play and chat. Everything here is free, no sign-up. Where to, fren?</p>' +
        '<div class="wel-mid"><div class="wel-tip"><p class="wel-tip-h">💡 Did you know…</p><p class="wel-tip-t" aria-live="polite"></p></div>' +
        '<div class="wel-btns">' +
          (pepmas ? '<button type="button" class="app-btn go" data-w="drop">🪂 Grab free PEP<small>Pepmas Drop, every day</small></button>' : '<button type="button" class="app-btn go" data-w="lan">💬 Say gm<small>LAN Party chat</small></button>') +
          '<button type="button" class="app-btn" data-w="play">🔎 Play a game<small>find Pepe on the map</small></button>' +
          '<button type="button" class="app-btn" data-w="pep">🐸 What is PEP?<small>60 seconds, promise</small></button>' +
          '<button type="button" class="app-btn" data-w="txt">📄 WELCOME.TXT<small>what is where</small></button>' +
          '<button type="button" class="app-btn" data-w="tip">Next tip</button>' +
          '<button type="button" class="app-btn" data-w="x">Close</button>' +
        '</div></div>' +
        '<label class="wel-again"><input type="checkbox"' + (again ? ' checked' : '') + '> Show this Welcome window every time I visit</label></div>';
      var t = A.body.querySelector('.wel-tip-t');
      var showTip = function () { t.textContent = WEL_TIPS[tip % WEL_TIPS.length]; };
      showTip();
      A.body.querySelector('.wel-again input').addEventListener('change', function (e) { try { localStorage.setItem(WEL_KEY, e.target.checked ? 'always' : 'seen'); } catch (err) {} });
      A.body.querySelector('.wel-btns').addEventListener('click', function (e) {
        var b = e.target.closest('[data-w]'); if (!b) return;
        var w = b.getAttribute('data-w');
        if (w === 'tip') { tip++; showTip(); return; }
        if (w === 'txt') { welcomeTxt(); return; }
        A.close();
        if (w === 'drop' || w === 'lan') lanParty();
        else if (w === 'play') wheresPepe();
        else if (w === 'pep') location.href = 'which-pepecoin.html';
      });
    }, 560);
  }
  // ---------- PEPMAS.EXE: the welcome window during Pepmas (the scene itself: /pepmas/scene.js, shared with /pepmas) ----------
  var pmSceneP = null;
  function loadPepmasScene() {
    if (window.PepmasScene) return Promise.resolve(window.PepmasScene);
    if (!pmSceneP) pmSceneP = new Promise(function (res, rej) {
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BASE + 'pepmas/scene.css?v=20261222newyear'; document.head.appendChild(css);
      var sc = document.createElement('script'); sc.src = BASE + 'pepmas/scene.js?v=20261222newyear'; sc.onload = function () { res(window.PepmasScene); }; sc.onerror = function () { pmSceneP = null; rej(new Error('scene')); }; document.head.appendChild(sc);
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
