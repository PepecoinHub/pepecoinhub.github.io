// Our own visit counter, one file for every page (games/supabase/update_visit_stats.sql). chrome.js loads it on the
// serious pages and the games; the other pages carry the tag themselves (tests/count.test.mjs checks that).
// Sent: the page, a random number that changes every day (so one person counts once a day), and rough facts that are
// only ever added up: the site the visitor came from, phone or computer, language, and how long since the last visit.
// No IP address stored, no cookie. A page inside a PondOS window is skipped: the desktop counts its windows itself.
(function () {
  if (window.__phwCounted || !/^(www\.)?pepecoinhub\.com$/.test(location.hostname)) return;
  window.__phwCounted = 1;
  try { if (window.self !== window.top) return; } catch (e) { return; }
  var now = new Date(), day, id = '', back = '';
  // the same day as on the server (Polish time), so a visit around midnight is not counted as two people
  try { day = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' }); } catch (e) {}
  if (!/^\d{4}-\d\d-\d\d$/.test(day || '')) day = now.toISOString().slice(0, 10);
  var fresh = function () { return window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); };
  try {
    var saved = JSON.parse(localStorage.getItem('phw-day-id') || 'null');
    if (saved && saved.day === day && saved.id) { id = saved.id; back = saved.back || ''; }
    else {
      var gap = saved && saved.day ? Math.round((Date.parse(day) - Date.parse(saved.day)) / 864e5) : 0;
      back = !saved ? 'new' : gap <= 1 ? 'yesterday' : gap <= 7 ? 'week' : 'longer';
      id = fresh();
      localStorage.setItem('phw-day-id', JSON.stringify({ day: day, id: id, back: back }));
    }
  } catch (e) { if (!id) id = fresh(); }
  // ?ref=... or ?utm_source=... from the address the page was opened with (PondOS removes ?ref= from the address bar)
  var from = '', q = location.search;
  try { q = new URL(performance.getEntriesByType('navigation')[0].name).search || q; } catch (e) {}
  var m = /[?&](?:ref|utm_source)=([a-z0-9._-]{1,30})(?=&|$)/i.exec(q);
  if (m) from = 'link:' + m[1];
  else if (document.referrer) {
    try { from = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
    if (from === 'pepecoinhub.com') from = 'inside';
  }
  var ua = navigator.userAgent || '';
  var device = /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'tablet'
    : /Mobi|iPhone|Android/i.test(ua) ? 'phone' : 'computer';
  try {
    fetch('https://azbwciqfbsdpwubznncg.supabase.co/rest/v1/rpc/gry_visit', {
      method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX' },
      body: JSON.stringify({ p_path: location.pathname, p_visitor: id, p_info: {
        from: from, device: device, lang: (navigator.language || '').slice(0, 2), back: back, bot: !!navigator.webdriver } })
    }).catch(function () {});
  } catch (e) {}
})();
