/* Pepecoin Hub, meme edition: shared header, ticker, footer, theme and small helpers.
   Every number comes from the same data files as the serious site (../data/*.json),
   so the two editions never disagree. Pages call Meme.json() and Meme.fmt for their own parts. */
(function () {
  'use strict';
  var root = document.documentElement;
  var CAME = [location.search, location.hash];   // the address somebody came with; some links tidy it up a moment later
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
  // The official @PepecoinNetwork account on X gets suspended now and then (last: 27 to 28 Dec 2026). While it is: false, and the
  // Twitter icon on the desktop and the X button in the Pond Guide are gone. It is back since 28 Dec (owner: show it from New Year).
  var X_ON = true;
  // COMMUNITY ARCADE (owner, 22 Dec 2026), on screen it is PEPSTATION since 26 Dec: frens' own games and the January contest. Opens by itself on 1 January 2027,
  // 00:00 UTC; a browser that opened /meme/?beta=arcade sees it early (?beta=off hides it again).
  var CA_ON = (function () {
    var early = false;
    try {
      var q = new URLSearchParams(location.search).get('beta');
      if (q === 'arcade') localStorage.setItem('pondos-ca-beta', '1');
      if (q === 'off') localStorage.removeItem('pondos-ca-beta');
      early = localStorage.getItem('pondos-ca-beta') === '1';
    } catch (e) {}
    return early || Date.now() >= Date.UTC(2027, 0, 1);
  })();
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
      ['which-pepecoin#why-pep', 'Why PEP?', 'Fair start, real people, receipts', 'pep-logo', 'why pepecoin reason fair launch premine team founders zordiak karzo billboard vegas rio kraken proof'],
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
    index: ['Pond HQ', 'internet'], 'which-pepecoin': ['WhichFrog.exe', 'glasses'], compare: ['PepVsDoge.exe', 'pepe-doge'],
    'scrypt-family': ['ScryptFamily.exe', 'peaky'], mica: ['MiCA.pdf', 'serious'], glossary: ['Glossary.hlp', 'brain'],
    buy: ['BuyPEP.exe', 'wrongpep'], wallets: ['Wallets.exe', 'zipper'], mining: ['Miner.exe', 'pickaxe'],
    price: ['Price.exe', 'charts'], calculator: ['WhatIf.exe', 'p-eyes-still'], 'rich-list': ['WhaleWatch.exe', 'detective'],
    network: ['Network.exe', 'night-shift'], supply: ['Supply.exe', 'farmer']
  };

  // '@page' is a page of the serious site, the rest are meme pages ('page#part' opens it at that part)
  var href = function (p) { return p.charAt(0) === '@' ? (p === '@' ? serious : p === '@games/' ? osPage('') : BASE + p.slice(1)) : p === 'index' ? './' : p.replace(/(#.*)?$/, '.html$1'); };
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
  function ico(n) { if (n === 'reddit' || n === 'twitter-bird' || n === 'discord') return 'img/ico/' + n + '.svg'; if (n === 'haze' || n === 'haze-folder') return 'img/ico/' + n + '.png'; if (n === 'pondwars') return '../games/img/pondwars/frogageddon-icon-64.png'; if (n === 'pepesweeper') return '../games/img/sweeper-flag.svg'; if (n === 'pond-king') return '../games/img/pond/king-stamp.png'; if (n === 'lilies') return '../games/img/pond/lilies.png'; if (n === 'pep-console') return 'img/ico/pep-console.png'; if (n === 'fren-arcade') return 'img/ico/fren-arcade.svg'; if (n === 'kraken-pond') return 'img/ico/kraken-pond.svg'; if (n === 'curling') return '../games/img/curling.svg'; if (n === 'golf') return '../games/img/golf/icon.webp'; if (n === 'pepstation') return '/pepboy/present/station.svg'; if (n === 'bulletin') return '../games/img/pond/bulletin.png'; if (n === 'goldhook') return '../games/img/gold-hook/ui/pm-icon-goldhook.png'; if (n === 'goldhook16') return '../games/img/gold-hook/ui/pm-icon-goldhook-16.png'; if (n === 'fresh-fren') return 'avatar-assets/first-avatar-badge.svg'; if (n === 'stamp-new') return 'passport-assets/stamp-new.webp'; if (n === 'hall-of-fame') return HOF_ICON; return 'img/ico/' + n + '.webp'; }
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
