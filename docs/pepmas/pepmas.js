// /pepmas: the PEPMAS.EXE page (owner, 2026-12-02). The scene and the calendar come from scene.js (shared with PondOS);
// this file adds the counter, the payout log and the clocks. Data: gry_pepmas_stats() (update_pepmas_stats.sql).
(function () {
  'use strict';
  var P = window.PepmasScene, $ = function (id) { return document.getElementById(id); }, fmt = P.fmt;
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var scene = P.mount($('pd-scene'), { kicker: 'Pepecoin · PondOS 98', joinHref: '/meme/#lan' });
  P.snow(document.querySelector('.pd-snow'), document.documentElement, 70);
  var shown = 0, data = null;
  function countTo(el, to) {
    var from = shown, t0 = performance.now(); shown = to;
    (function step(t) { var k = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  function untilMidnight() {
    var w = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Warsaw' }));
    var s = Math.max(0, 86400 - (w.getHours() * 3600 + w.getMinutes() * 60 + w.getSeconds()));
    return Math.floor(s / 3600) + 'h ' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + 'm ' + String(s % 60).padStart(2, '0') + 's';
  }
  var STATE = { soon: 'Wrapped 🎁', open: 'Open now 🪂', waiting: 'Paying out…', paying: 'Paying out…', paid: 'Paid ✓', empty: 'Nobody joined', none: '-', cancelled: '-' };
  function paint(d) {
    data = d; scene.stats(d);
    var total = Number(d.total) || 999750, sent = Number(d.sent) || 0, pct = Math.min(100, sent / total * 100);
    if (sent > 0) countTo($('pm-sent'), sent);
    else { $('pm-sent').textContent = fmt(total > 999000 ? 1000000 : total); document.querySelector('.pd-big span').innerHTML = 'PEP to give away · the first payout goes out after midnight'; }
    $('pm-fill').style.width = Math.max(pct, sent > 0 ? 1.5 : 0) + '%';
    document.querySelector('.pd-cane').setAttribute('aria-valuenow', pct.toFixed(1));
    var idx = -1; d.days.forEach(function (x, i) { if (x.day === d.today) idx = i; });
    var today = idx >= 0 ? d.days[idx] : null;
    $('pm-day').textContent = today ? (idx + 1) + '/' + d.days.length : d.today < d.first ? '0/30' : '✓';
    $('pm-pool').textContent = today ? fmt(today.pool) : '-';
    $('pm-today').textContent = today ? fmt(today.frens) : '-';
    $('pm-frens').textContent = fmt(d.frens);
    var rows = d.days.filter(function (x) { return x.day <= d.today; }).reverse().concat(d.days.filter(function (x) { return x.day > d.today; }).slice(0, 3));
    $('pm-log').innerHTML = rows.map(function (x) {
      var tx = (x.txids || []).map(function (t, i) { return '<a href="https://pepeblocks.com/tx/' + esc(t) + '" target="_blank" rel="noopener">tx' + (x.txids.length > 1 ? ' ' + (i + 1) : '') + ' ↗</a>'; }).join(' ');
      var st = x.day === d.today && x.state === 'soon' ? 'Opening…' : (STATE[x.state] || x.state);
      return '<tr class="' + (x.day === d.today ? 'now' : x.day > d.today ? 'soon' : '') + '"><td>' + esc(x.day.slice(8)) + ' Dec</td><td>' + fmt(x.pool) + '</td><td>' + (x.day > d.today ? '' : fmt(x.frens)) + '</td><td>' + (x.state === 'paid' ? '<span class="ok">' + st + '</span>' : st) + (tx ? ' ' + tx : '') + '</td></tr>';
    }).join('') || '<tr><td colspan="4">The first drop opens on 2 December.</td></tr>';
  }
  function tick() {
    var c = $('pm-clock'), day = P.dayNow();
    if (day >= 1 && day <= 30) c.textContent = '⏳ today\'s gift closes in ' + untilMidnight() + (day < 30 ? ', then a bigger one opens' : '. Last one, fren!');
    else c.textContent = day > 30 ? 'Pepmas is over. Thank you, frens! 💚' : 'The first gift opens on 2 December at midnight (Warsaw time).';
    var t = $('pd-time'); if (t) t.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  function load() {
    P.rpc('gry_pepmas_stats').then(paint, function () {
      if (data) return;
      $('pm-sent').textContent = '1,000,000'; document.querySelector('.pd-big span').textContent = 'PEP to give away, 2 to 31 December';
      ['pm-day', 'pm-pool', 'pm-today', 'pm-frens'].forEach(function (id) { $(id).textContent = '-'; });
      var d = P.dayNow(); if (d >= 1 && d <= 30) { $('pm-day').textContent = d + '/30'; $('pm-pool').textContent = fmt(d * 2150); }
      $('pm-log').innerHTML = '<tr><td colspan="4">The payout log is resting. The drop itself is open: press Join.</td></tr>';
    }).then(function () { setTimeout(load, document.hidden ? 300000 : 120000); });
  }
  load(); tick(); setInterval(tick, 1000);
})();
