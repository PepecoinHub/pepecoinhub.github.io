/* PondOS: runs in <head>, before the page is drawn. Without it a phone could paint the plain HTML (the old meme
   layout) for a split second before meme.js turns it into the desktop. The wallpaper shows at once; the page
   itself stays hidden until meme.js has built the windows (it removes 'pond-boot'), at most 4 seconds.
   It also picks the day or the night wallpaper from the visitor's clock (sky-day / sky-night), so the first
   picture already matches the living sky that meme.js lays over it, or puts up the wallpaper the fren picked. */
(function () {
  // PondOS 2027 (owner, 30 Dec 2026): when the last Pepmas drop closes, 1 January 11:00 UTC, the new version opens for everybody
  // at the same moment, /meme/2027/ (it was midnight of the visitor's own clock before). A page that is open then moves there by
  // itself (32-pepmas-season.js). Later that day the new version becomes /meme/ itself; after 8 January this does nothing.
  try {
    var at = /^(.*\/meme\/)([a-z-]+\.html)?(?:index\.html)?$/.exec(location.pathname), t = Date.now();
    // only on the real site: the tests that visit January on this version stay here (their own test asks for the clock)
    var on = /(^|\.)pepecoinhub\.com$/.test(location.hostname) || localStorage.getItem('pondos-clock-test') === '1';
    window.PondClock27 = on ? Date.UTC(2027, 0, 1, 11) : 0;
    if (on && at && t >= window.PondClock27 && t < new Date(2027, 0, 9).getTime() && window.self === window.top && !/bot|crawl|spider|preview/i.test(navigator.userAgent)) {
      location.replace(at[1] + '2027/' + (at[2] && at[2] !== 'index.html' ? at[2] : '') + location.search + location.hash); return;
    }
  } catch (e) {}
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
