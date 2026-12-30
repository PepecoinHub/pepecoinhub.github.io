// /pepmas: the PEPMAS.EXE page (owner, 2026-12-02). The scene and the calendar come from scene.js (shared with PondOS);
// this file adds the counter, the payout log and the clocks. Data: gry_pepmas_stats() (update_pepmas_stats.sql).
(function () {
  'use strict';
  var P = window.PepmasScene, $ = function (id) { return document.getElementById(id); }, fmt = P.fmt;
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var scene = P.mount($('pd-scene'), { kicker: 'Pepecoin · PondOS 98', joinHref: '/meme/#lan' });
  P.snow(document.querySelector('.pd-snow'), document.documentElement, 70);
  var EVE = P.dayNow() === 23;
  if (document.documentElement.classList.contains('season-nye')) {   // the New Year days: a picture for every step (owner, 23 Dec 2026)
    var PICS = [['cozy', 'Pepe in a blanket with a hot cocoa, fireworks outside the window'], ['rocket', 'Pepe flying up with a firework rocket'], ['coin', 'Two Pepes under the fireworks, one with a coin, one with cash']];
    document.querySelectorAll('.pd-steps li').forEach(function (li, i) { if (PICS[i]) li.insertAdjacentHTML('beforeend', '<img class="pd-step-pic" src="/meme/img/nye/' + PICS[i][0] + '.webp" alt="' + PICS[i][1] + '" loading="lazy">'); });
  }
  if (EVE) {   // Pepmas Eve (owner, 2026-12-22): what else is under the tree today; gone by itself at midnight
    var box = document.createElement('div'); box.className = 'pd-panel pd-eve';
    box.innerHTML = '<h2>🎅 Also under the tree today</h2><ul class="pd-eve-list">' +
      '<li><a href="/meme/#ad=pepmas_eve_premium.mpg"><img src="/meme/img/pepmas-eve-premium.webp" alt="" loading="lazy"><b>The premium ad</b><span>gold letters, one frog, zero regrets</span></a></li>' +
      '<li><a href="/meme/#pepstation"><img src="/meme/img/pepboy-98.webp?v=20261228face1" alt="" loading="lazy"><b>PEP Boy 98</b><span>9999 games in 1, now for everyone</span></a></li>' +
      '<li><a href="/scrypt/"><img src="/meme/img/dogecoin-tricks.jpg" alt="" loading="lazy"><b>Last call: free ebooks</b><span>the draw closes 26 Dec, 04:00 UTC</span></a></li></ul>' +
      '<button type="button" class="pms-btn go pd-invite">🐸 Bring a fren: copy the invitation</button>';
    document.querySelector('.pd-count').insertAdjacentElement('afterend', box);
    box.querySelector('.pd-invite').addEventListener('click', function () {
      var b = this, link = 'https://pepecoinhub.com/pepmas/23';
      var ok = function () { b.textContent = 'Copied! Now paste it to a fren 🎁'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(ok, function () { b.textContent = link; }); else b.textContent = link;
    });
  }
  var shown = 0, data = null;
  function countTo(el, to) {
    var from = shown, t0 = performance.now(); shown = to;
    (function step(t) { var k = Math.max(0, Math.min(1, (t - t0) / 1400)), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  function untilMidnight() {
    if (P.dayNow() === 30) { var q = Math.max(0, Math.floor((P.end - Date.now()) / 1000)); return Math.floor(q / 3600) + 'h ' + String(Math.floor(q % 3600 / 60)).padStart(2, '0') + 'm ' + String(q % 60).padStart(2, '0') + 's'; }
    var w = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Warsaw' }));
    var s = Math.max(0, 86400 - (w.getHours() * 3600 + w.getMinutes() * 60 + w.getSeconds()));
    return Math.floor(s / 3600) + 'h ' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + 'm ' + String(s % 60).padStart(2, '0') + 's';
  }
  var STATE = { soon: 'Wrapped 🎁', open: 'Open now 🪂', waiting: 'Paying out…', paying: 'Paying out…', paid: 'Paid ✓', empty: 'Nobody joined', none: '-', cancelled: '-' };
  function paint(d) {
    data = d; scene.stats(d);
    var total = P.total, sent = Number(d.sent) || 0, pct = Math.min(100, sent / total * 100);
    if (sent > 0) countTo($('pm-sent'), sent);
    else { $('pm-sent').textContent = fmt(total); document.querySelector('.pd-big span').innerHTML = 'PEP to give away · the first payout goes out after midnight'; }
    $('pm-fill').style.width = Math.max(pct, sent > 0 ? 1.5 : 0) + '%';
    document.querySelector('.pd-cane').setAttribute('aria-valuenow', pct.toFixed(1));
    var idx = -1; d.days.forEach(function (x, i) { if (x.day === d.today) idx = i; });
    var today = idx >= 0 ? d.days[idx] : null;
    $('pm-day').textContent = today ? (idx + 1) + '/' + d.days.length : d.today < d.first ? '0/30' : '✓';
    $('pm-pool').textContent = today ? fmt(P.poolFor(idx + 1, d)) : '-';
    $('pm-today').textContent = today ? fmt(today.frens) : '-';
    $('pm-frens').textContent = fmt(d.frens);
    var rows = d.days.filter(function (x) { return x.day <= d.today; }).reverse().concat(d.days.filter(function (x) { return x.day > d.today; }).slice(0, 3));
    $('pm-log').innerHTML = rows.map(function (x) {
      var tx = (x.txids || []).map(function (t, i) { return '<a href="https://pepeblocks.com/tx/' + esc(t) + '" target="_blank" rel="noopener">tx' + (x.txids.length > 1 ? ' ' + (i + 1) : '') + ' ↗</a>'; }).join(' ');
      var st = x.day === d.today && x.state === 'soon' ? 'Opening…' : (STATE[x.state] || x.state);
      return '<tr class="' + (x.day === d.today ? 'now' : x.day > d.today ? 'soon' : '') + '"><td>' + esc(x.day.slice(8)) + ' Dec</td><td>' + fmt(P.poolFor(+x.day.slice(8) - 1, d)) + '</td><td>' + (x.day > d.today ? '' : fmt(x.frens)) + '</td><td>' + (x.state === 'paid' ? '<span class="ok">' + st + '</span>' : st) + (tx ? ' ' + tx : '') + '</td></tr>';
    }).join('') || '<tr><td colspan="4">The first drop opens on 2 December.</td></tr>';
  }
  function tick() {
    var c = $('pm-clock'), day = P.dayNow();
    if (day >= 1 && day <= 30) c.textContent = '⏳ today\'s gift closes in ' + untilMidnight() + (EVE ? '. The biggest one of Pepmas!' : day < 23 ? ', then a bigger one opens' : day < 30 ? ', then the next one opens' : ', at the last midnight on Earth. Last one, fren!');
    else c.textContent = day > 30 ? 'Pepmas is over. Thank you, frens! 💚' : 'The first gift opens on 2 December at midnight (Warsaw time).';
    var t = $('pd-time'); if (t) t.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  function load() {
    P.rpc('gry_pepmas_stats').then(paint, function () {
      if (data) return;
      $('pm-sent').textContent = fmt(P.total); document.querySelector('.pd-big span').textContent = 'PEP to give away, 2 to 31 December';
      ['pm-day', 'pm-pool', 'pm-today', 'pm-frens'].forEach(function (id) { $(id).textContent = '-'; });
      var d = P.dayNow(); if (d >= 1 && d <= 30) { $('pm-day').textContent = d + '/30'; $('pm-pool').textContent = fmt(P.poolFor(d)); }
      $('pm-log').innerHTML = '<tr><td colspan="4">The payout log is resting. The drop itself is open: press Join.</td></tr>';
    }).then(function () { setTimeout(load, document.hidden ? 300000 : 120000); });
  }
  // the Pepmas Eve poll (owner, 2026-12-19): the same festive line as in PondOS; Vote opens LAN Party with the poll unfolded
  function pe() {
    P.rpc('gry_chat_poll_pinned').then(function (p) {
      var box = $('pm-pe'); if (!box) return;
      if (EVE) { box.innerHTML = ''; return; }   // the poll did its job: Santa is here
      if (!p || p.id !== 'cp_pepmas_eve' || !p.goal) { box.innerHTML = ''; return; }
      var v = Math.min(p.voters || 0, p.goal);
      if ((p.voters || 0) >= p.goal) box.innerHTML = '<div class="pe-goal is-done"><span class="pe-ic" aria-hidden="true">🎅</span><span class="pe-tx"><b>Ho ho ho! Santa is coming to PondOS!</b><small>100 frens voted: Pepmas Eve will be exciting.</small></span><a class="pe-btn" href="/meme/#ads">▶ Watch on PEP-TV</a></div>';
      else if (p.open) box.innerHTML = '<div class="pe-goal"><span class="pe-ic" aria-hidden="true">🎁</span><span class="pe-tx"><b><span class="pe-n">' + fmt(v) + ' / ' + fmt(p.goal) + ' votes</span> unlock a bonus pool on Pepmas Eve</b>' +
        '<small>Vote in the poll pinned in LAN Party. Guests can vote too.</small><span class="pe-bar" role="progressbar" aria-label="Votes for the Pepmas Eve bonus" aria-valuemin="0" aria-valuemax="' + p.goal + '" aria-valuenow="' + v + '"><i style="width:' + Math.round(100 * v / p.goal) + '%"></i></span></span>' +
        '<a class="pe-btn" href="/meme/#lanpoll">Vote</a></div>';
      else box.innerHTML = '';
    }, function () {}).then(function () { setTimeout(pe, document.hidden ? 300000 : 120000); });
  }
  if (P.dayNow() === 30) { var wh = $('pm-when'); if (wh) wh.textContent = 'The last gift stays open for 36 hours. At 11:00 UTC on 1 January the pool is split equally and sent, usually soon after, sometimes a few hours later.'; }
  load(); tick(); setInterval(tick, 1000); pe();
})();
