/* PondOS: runs in <head>, before the page is drawn. Without it a phone could paint the plain HTML (the old meme
   layout) for a split second before meme.js turns it into the desktop. The wallpaper shows at once; the page
   itself stays hidden until meme.js has built the windows (it removes 'pond-boot'), at most 4 seconds.
   It also picks the day or the night wallpaper from the visitor's clock (sky-day / sky-night), so the first
   picture already matches the living sky that meme.js lays over it. */
(function () {
  var r = document.documentElement;
  r.classList.add('pondos', 'pond-boot');
  // Season (owner 2026-12-12): Pepmas 1-26 Dec, Frog Year's Eve 27 Dec - 1 Jan, by the visitor's own calendar.
  // ?season=pepmas|nye|none previews another one (kept for this tab). meme.js reads the class back.
  var now0 = new Date(), mo = now0.getMonth(), dd = now0.getDate(), season = '';
  if (mo === 11 && dd <= 26) season = 'pepmas'; else if ((mo === 11 && dd >= 27) || (mo === 0 && dd === 1)) season = 'nye';
  try {
    var qs = /[?&]season=(pepmas|nye|none)\b/.exec(location.search);
    if (qs) sessionStorage.setItem('pondos-season', qs[1]);
    var ss = sessionStorage.getItem('pondos-season'); if (ss) season = ss === 'none' ? '' : ss;
  } catch (e) {}
  if (season) r.classList.add('season-' + season);
  var mode = 'auto';
  try { mode = localStorage.getItem('pondos-sky') || (season === 'pepmas' ? 'pepmas' : 'auto'); } catch (e) {}
  // the Pepmas wallpapers exist only in their season; outside it a saved choice falls back to the clock
  if ((mode === 'pepmas' || mode === 'cozy') && season !== 'pepmas') mode = 'auto';
  if (mode === 'pepmas' || mode === 'cozy') r.classList.add('wall-' + mode);
  var d = new Date(), m = d.getHours() * 60 + d.getMinutes();
  // night from the middle of the evening fade (19:45) to the middle of the morning one (06:20); same as meme.js SKY
  var night = mode === 'night' || (mode !== 'day' && (m >= 1185 || m < 380));
  r.classList.add(night ? 'sky-night' : 'sky-day');
  var statusBar = document.querySelector('meta[name="theme-color"]');
  if (statusBar) statusBar.content = night ? '#263451' : '#526e99';
  setTimeout(function () { r.classList.remove('pond-boot'); }, 4000);
})();
