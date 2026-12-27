/* PondOS: runs in <head>, before the page is drawn. Without it a phone could paint the plain HTML (the old meme
   layout) for a split second before meme.js turns it into the desktop. The wallpaper shows at once; the page
   itself stays hidden until meme.js has built the windows (it removes 'pond-boot'), at most 4 seconds.
   It also picks the day or the night wallpaper from the visitor's clock (sky-day / sky-night), so the first
   picture already matches the living sky that meme.js lays over it, or puts up the wallpaper the fren picked. */
(function () {
  var r = document.documentElement;
  r.classList.add('pondos', 'pond-boot');
  // Season (owner 2026-12-12): Pepmas 1-26 Dec, Frog Year's Eve 27 Dec - 1 Jan, by the visitor's own calendar.
  // ?season=pepmas|nye|none previews another one (kept for this tab). meme.js and meme.css read the class.
  var now0 = new Date(), mo = now0.getMonth(), dd = now0.getDate(), season = '';
  if (mo === 11 && dd <= 26) season = 'pepmas'; else if ((mo === 11 && dd >= 27) || (mo === 0 && dd === 1)) season = 'nye';
  try {
    var qs = /[?&]season=(pepmas|nye|none)\b/.exec(location.search);
    if (qs) sessionStorage.setItem('pondos-season', qs[1]);
    // ?party=out|after|none previews the PepeGochi's New Year night (pepegochi-party.mjs)
    var qp = /[?&]party=(out|after|none)\b/.exec(location.search);
    if (qp) sessionStorage.setItem('pondos-party', qp[1]);
    var ss = sessionStorage.getItem('pondos-season'); if (ss) season = ss === 'none' ? '' : ss;
  } catch (e) {}
  if (season) r.classList.add('season-' + season, 'season-winter');
  // Frog Year's Eve: the Pepmas windows change from red and green to violet and gold (made by scripts/build_nye_css.py)
  if (season === 'nye') {
    var nyeCss = document.createElement('link'); nyeCss.rel = 'stylesheet'; nyeCss.href = 'nye.css?v=20261227bali';
    document.head.appendChild(nyeCss);
  }
  // ---------- wallpapers (owner, 22 Dec 2026: every fren picks their own, Discord or guest) ----------
  // The Wallpapers folder on the desktop (part-walls.js) and the living sky in meme.js read this same list. What a fren
  // picks stays in this browser (localStorage 'pondos-sky') until they pick something else, also when the season changes.
  // Nothing saved = "Pond's pick": the season's wallpaper, else the living sky that follows the clock.
  // Only the owner's pictures: no drawn ones, and frens cannot add their own (owner, 22 Dec 2026). A new one: a picture up to 1920x1080 under 150 KB, a small
  // one in img/wall/t-ID.webp (320x180), and a line here: [id, name, note, picture, place on a computer, place on a phone,
  // status bar colour, tone, first day, its own tall picture for a phone].
  var WALLS = [
    ['aurora', 'Northern lights', 'Pepmas over the fjord', 'img/wall-aurora.webp', '80% 30%', '96% 20%', '#0b1a33', 'night'],
    // together with the New Year look and the New Year games of PEP Boy: 27 December by the visitor's calendar
    ['fireworks', 'Fireworks', "Frog Year's Eve over the fjord", 'img/wall-fireworks.webp', '70% 30%', '90% 20%', '#0b1a33', 'night', new Date(2026, 11, 27).getTime()],
    // two more pictures from the owner (23 Dec 2026), same day
    ['rocket', 'Rocket Pepe', 'hold on to your hat', 'img/wall-rocket.webp', '45% 40%', '50% 100%', '#0d101c', 'night', new Date(2026, 11, 27).getTime(), 'img/wall-rocket-tel.webp'],
    ['cozy', 'Cozy night in', 'a blanket, a cocoa and the fireworks outside', 'img/wall-cozy.webp', '70% 40%', '50% 100%', '#5a5a74', 'night', new Date(2026, 11, 27).getTime(), 'img/wall-cozy-tel.webp'],
    // from January (owner, 23 Dec 2026): the snowy night of the season without the Santa hat, next to Summer Pepe and Night Pepe
    ['winter', 'Winter Pepe', 'snow on the pines, no hat', 'img/wall-night-snow.webp', '88% 30%', '96% 12%', '#263451', 'night', new Date(2027, 0, 1).getTime()]
  ].filter(function (w) { return !w[8] || Date.now() >= w[8] || (season === 'nye' && w[0] !== 'winter'); });
  var SKIES = ['auto', 'day', 'night', 'still'];
  var store = function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  var DEF = { pepmas: 'aurora', nye: 'fireworks' }[season] || 'auto';
  function wallOf(id) {
    for (var i = 0; i < WALLS.length; i++) if (WALLS[i][0] === id) return WALLS[i];
    // Summer Pepe and Night Pepe never wear a season: while the living sky has its hats and snow on, they are the old pictures
    if (season && id === 'day') return ['day', '', '', 'img/wall-day.webp', '28% 50%', '28% 50%', '#526e99', 'day'];
    if (season && id === 'night') return ['night', '', '', 'img/wall-night.webp', '88% 30%', '96% 12%', '#263451', 'night'];
    return null;
  }
  // what the fren saved ('' = Pond's pick), and what that means today
  function saved() { var m = store('pondos-sky'); return SKIES.indexOf(m) >= 0 || wallOf(m) ? m : ''; }
  // a picture lies over the whole desktop (.sky-pic in meme.css); false = no picture, the living sky takes over
  function show(id) {
    var w = wallOf(id);
    r.classList.toggle('sky-pic', !!w);
    if (!w) return false;
    r.style.setProperty('--pic', 'url("' + new URL(w[3], document.baseURI).href + '")'); r.style.setProperty('--pic-m', 'url("' + new URL(w[9] || w[3], document.baseURI).href + '")'); r.style.setProperty('--pic-pos', w[4]); r.style.setProperty('--pic-pos-m', w[5]);
    r.classList.toggle('sky-night', w[7] === 'night'); r.classList.toggle('sky-day', w[7] !== 'night');
    return w[6];
  }
  // ---------- comfort (owner, 28 Dec 2026): Personalize > Comfort. Three switches, kept in this browser ----------
  // calm: PondOS behaves as if the phone or computer itself asked for less motion. Every animation here already has a rule for
  // that ("prefers-reduced-motion"), so calm only switches those rules on: in the scripts (matchMedia) and in the style sheets.
  // big: larger icons and labels. noboot: straight to the desktop, without the $PEP LOADING screen (30-boot-screen.js reads it).
  var CALM = /\(\s*prefers-reduced-motion\s*:\s*(reduce|no-preference)\s*\)/g, calmed = [];
  function calmRules(list) {
    for (var i = 0; list && i < list.length; i++) {
      var x = list[i]; if (!x.media || !x.cssRules) continue;
      var t = x.media.mediaText, n = t.replace(CALM, function (m, v) { return v === 'reduce' ? '(min-width: 0px)' : '(max-width: 0px)'; });
      if (n !== t) { x.media.mediaText = n; calmed.push([x, t]); }
      calmRules(x.cssRules);
    }
  }
  function calmSheet(sh) { try { calmRules(sh.cssRules); } catch (e) {} }   // a sheet from another address cannot be read: leave it
  var mm = window.matchMedia;
  window.POND_CALM = function (on) {
    r.classList.toggle('calm', on);
    if (on) for (var i = 0; i < document.styleSheets.length; i++) calmSheet(document.styleSheets[i]);
    else { calmed.forEach(function (c) { try { c[0].media.mediaText = c[1]; } catch (e) {} }); calmed = []; }
  };
  if (mm) window.matchMedia = function (q) {
    var m = mm.call(window, q);
    if (!r.classList.contains('calm') || !/prefers-reduced-motion/.test(q)) return m;
    return mm.call(window, String(q).replace(CALM, function (x, v) { return v === 'reduce' ? '(min-width: 0px)' : '(max-width: 0px)'; }));
  };
  if (document.addEventListener) document.addEventListener('load', function (e) { if (r.classList.contains('calm') && e.target && e.target.tagName === 'LINK' && e.target.sheet) calmSheet(e.target.sheet); }, true);
  if (store('pondos-calm') === '1') { window.POND_CALM(true); document.addEventListener('DOMContentLoaded', function () { window.POND_CALM(true); }); }
  if (store('pondos-big') === '1') r.classList.add('big-icons');

  // ---------- colours of the windows (owner, 27 Dec 2026): Personalize > Colours. The colours themselves are in paint.css.
  // [id, name, note, 'dark' = looks its best with dark windows and switches them on]. '' = Pond Green, the one PondOS always had.
  var PAINTS = [
    ['', 'Pond Green', 'the classic of the pond'],
    ['purple', 'Frog Year Purple', 'the party goes on'],
    ['terminal', 'Night Terminal', 'green letters, dark room', 'dark'],
    ['moon', 'Midnight Moon', 'navy and silver'],
    ['ember', 'Campfire', 'charcoal and glowing orange', 'dark'],
    ['cola', 'Cherry Cola', 'dark cherry and cream'],
    ['dragonfly', 'Dragonfly', 'turquoise that turns violet'],
    ['mud', 'Swamp Mud', 'olive and brown, very frog']
  ];
  var paint = store('pondos-paint');
  if (paint && PAINTS.some(function (p) { return p[0] === paint; })) r.setAttribute('data-paint', paint);
  window.POND_PAINTS = PAINTS;
  window.POND_WALLS = { list: WALLS, skies: SKIES, def: DEF, of: wallOf, saved: saved, mode: function () { return saved() || DEF; }, show: show };
  var mode = saved() || DEF, bar = show(mode);
  if (!bar) {
    var d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    // night from the middle of the evening fade (19:45) to the middle of the morning one (06:20); same as meme.js SKY
    var night = mode === 'night' || (mode !== 'day' && (m >= 1185 || m < 380));
    r.classList.add(night ? 'sky-night' : 'sky-day');
    bar = night ? '#263451' : '#526e99';
  }
  var statusBar = document.querySelector('meta[name="theme-color"]');
  if (statusBar) statusBar.content = bar;
  setTimeout(function () { r.classList.remove('pond-boot'); }, 4000);
})();
