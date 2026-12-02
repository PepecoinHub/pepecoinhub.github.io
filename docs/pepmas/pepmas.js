// Pepmas landing: the live counter and the payout log (owner, 2026-12-02).
// Data: public.gry_pepmas_stats() (games/supabase/update_pepmas_stats.sql), open to everyone, counts and transaction ids only.
(function () {
  'use strict';
  var SB_URL = 'https://azbwciqfbsdpwubznncg.supabase.co', SB_KEY = 'sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX';
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (x) { return (Math.floor(Number(x) || 0)).toLocaleString('en-US'); };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var shown = 0, data = null;
  // the big number counts up to the new value instead of jumping
  function countTo(el, to) {
    var from = shown, t0 = performance.now(), dur = 1200;
    shown = to;
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  // midnight in Warsaw = when today's drop closes
  function untilMidnight() {
    var now = new Date(), w = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Warsaw' }));
    var left = (24 * 3600 - (w.getHours() * 3600 + w.getMinutes() * 60 + w.getSeconds())) * 1000 - w.getMilliseconds();
    var s = Math.max(0, Math.floor(left / 1000));
    return Math.floor(s / 3600) + 'h ' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + 'm ' + String(s % 60).padStart(2, '0') + 's';
  }
  var STATE = { soon: 'Soon', open: 'Open now', waiting: 'Paying out', paying: 'Paying out', paid: 'Paid ✓', empty: 'Nobody joined', none: '-', cancelled: '-' };
  function paint(d) {
    data = d;
    var total = Number(d.total) || 999750, sent = Number(d.sent) || 0;
    $('pm-total').textContent = fmt(Math.round(total / 1000) * 1000);
    countTo($('pm-sent'), sent);
    var pct = Math.min(100, sent / total * 100);
    $('pm-fill').style.width = Math.max(pct, sent > 0 ? 1 : 0) + '%';
    document.querySelector('.pm-bar').setAttribute('aria-valuenow', pct.toFixed(1));
    var idx = -1;
    d.days.forEach(function (x, i) { if (x.day === d.today) idx = i; });
    var today = idx >= 0 ? d.days[idx] : null;
    $('pm-day').textContent = today ? (idx + 1) + '/' + d.days.length : d.today < d.first ? '0/' + d.days.length : '✓';
    $('pm-pool').textContent = today ? fmt(today.pool) : '-';
    $('pm-today').textContent = today ? fmt(today.frens) : '-';
    $('pm-frens').textContent = fmt(d.frens);
    var rows = d.days.filter(function (x) { return x.day <= d.today || x.state !== 'soon'; }).reverse();
    var next = d.days.filter(function (x) { return x.day > d.today; }).slice(0, 3);
    $('pm-log').innerHTML = rows.concat(next).map(function (x) {
      var tx = (x.txids || []).map(function (t, i) { return '<a href="https://pepeblocks.com/tx/' + esc(t) + '" target="_blank" rel="noopener">tx' + ((x.txids.length > 1) ? ' ' + (i + 1) : '') + '</a>'; }).join(' ');
      var st = x.day === d.today && x.state === 'soon' ? 'Opening…' : (STATE[x.state] || x.state);
      return '<tr class="' + (x.day === d.today ? 'now' : x.day > d.today ? 'soon' : '') + '"><td>' + esc(x.day.slice(8)) + ' Dec</td><td>' + fmt(x.pool) + '</td><td>' + (x.day > d.today ? '' : fmt(x.frens)) + '</td><td>' +
        (x.state === 'paid' ? '<span class="ok">' + st + '</span>' : st) + (tx ? ' ' + tx : '') + '</td></tr>';
    }).join('') || '<tr><td colspan="4">The first drop opens on 2 December.</td></tr>';
  }
  function tick() {
    var c = $('pm-clock');
    if (!data) return;
    if (data.today >= data.first && data.today <= data.last) c.textContent = '⏳ Today\'s drop closes in ' + untilMidnight() + (data.today < data.last ? ', then a bigger one opens.' : '. Last one, fren!');
    else if (data.today > data.last) c.textContent = 'Pepmas is over. Thank you, frens! 💚';
    else c.textContent = 'The first drop opens on 2 December at midnight (Warsaw time).';
  }
  function load() {
    fetch(SB_URL + '/rest/v1/rpc/gry_pepmas_stats', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { if (!r.ok) throw new Error('stats'); return r.json(); })
      .then(function (d) { paint(d); tick(); }, function () { if (!data) { $('pm-sent').textContent = '1,000,000'; document.querySelector('.pm-big span').textContent = 'PEP to give away, 2 to 31 December'; $('pm-log').innerHTML = '<tr><td colspan="4">The counter is resting. The drop itself is open: press Join above.</td></tr>'; } })
      .then(function () { setTimeout(load, document.hidden ? 300000 : 60000); });
  }
  load();
  setInterval(tick, 1000);
})();
