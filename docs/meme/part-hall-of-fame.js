/* PondOS, loaded only when it is opened: the Pepe Guesser Hall of Fame window.
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['hall-of-fame'] = function (OS) {
  function wpHallOfFame() {
    OS.openApp('wp-hof', 'Hall of Fame - Pepe Guesser', 'hall-of-fame', function (A) {
      OS.passportCss();   // the Fren avatars use the Passport's layer styles
      A.body.innerHTML = '<div class="hof"><div class="tabs98 hof-tabs" role="tablist" aria-label="Hall of Fame">' +
        '<button type="button" role="tab" aria-selected="true" data-t="weeks">Weekly Champions</button>' +
        '<button type="button" role="tab" aria-selected="false" data-t="legends">All-Time Legends</button></div>' +
        '<div class="hof-pane" role="tabpanel"><p class="bin-tip">Polishing the trophies…</p></div>' +
        '<p class="hof-note"></p></div>';
      var pane = A.body.querySelector('.hof-pane'), note = A.body.querySelector('.hof-note');
      var H = null, opts = null, tab = 'weeks', cat = 'weeks';
      var canOpen = function (c) { return OS.FREN && c && c.id && OS.FREN_ID.test(c.id); };
      var dateShort = function (iso) { var d = new Date(iso + 'T00:00:00Z'); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); };
      var face = function (c) {
        var box = OS.el('span', { class: 'hof-face' }), look = opts && c && OS.avatarLook(opts, c.avatar);
        if (look) box.appendChild(OS.avatarStack(opts, look, 'The Fren of ' + (c.nick || 'this fren')));
        else box.appendChild(OS.el('img', { src: 'img/pep-logo.webp', alt: '', width: '28', height: '28' }));
        return box;
      };
      // the name (and the face) open the Passport when they can; otherwise plain text
      var person = function (c) {
        var wrap = OS.el('span', { class: 'hof-who' });
        if (canOpen(c)) {
          var b = OS.el('button', { type: 'button', class: 'hof-open', title: 'Open the Fren Passport of ' + c.nick });
          b.appendChild(face(c)); b.appendChild(OS.el('span', { class: 'hof-nick' })).textContent = c.nick;
          b.addEventListener('click', function () { OS.frenPassport(false, { id: c.id.toLowerCase(), nick: c.nick }); });
          wrap.appendChild(b);
        } else {
          wrap.appendChild(face(c)); wrap.appendChild(OS.el('span', { class: 'hof-nick' })).textContent = (c && c.nick) || 'fren';
        }
        return wrap;
      };
      var paintWeeks = function () {
        var weeks = (H && H.weeks) || [];
        pane.replaceChildren();
        if (!weeks.length) {
          pane.appendChild(OS.el('p', { class: 'bin-tip' })).textContent = H && H.since
            ? 'No finished week yet. The first Hall of Fame week starts on ' + dateShort(H.since) + ' (Monday, 00:00 UTC). The champion is crowned after Sunday 23:59:59 UTC.'
            : 'No finished week yet.';
          return;
        }
        var ol = OS.el('ol', { class: 'hof-list hof-weeks' });
        weeks.forEach(function (w) {
          var li = OS.el('li', { class: 'hof-row' + (w.winner ? '' : ' is-empty') });
          var when = OS.el('span', { class: 'hof-when' });
          when.appendChild(OS.el('b')).textContent = 'Week ' + w.week + ', ' + w.year;
          when.appendChild(OS.el('small')).textContent = dateShort(w.week_start) + ' – ' + dateShort(w.week_end);
          li.appendChild(when);
          if (w.winner) {
            li.appendChild(person(w.winner));
            var pts = OS.el('span', { class: 'hof-val' }); pts.textContent = OS.fmt.int(w.points) + ' pts';
            if (w.dominator) { var dm = OS.el('small', { class: 'hof-dom', title: 'Led the week alone on all 7 days' }); dm.textContent = 'Pond Dominator'; pts.appendChild(dm); }
            li.appendChild(pts);
          } else {
            li.appendChild(OS.el('span', { class: 'hof-none' })).textContent = w.tied ? 'No Winner - Tie' : 'No Winner - no games';
            li.appendChild(OS.el('span', { class: 'hof-val' })).textContent = w.tied ? OS.fmt.int(w.points) + ' pts' : '';
          }
          ol.appendChild(li);
        });
        pane.appendChild(ol);
      };
      var paintLegends = function () {
        pane.replaceChildren();
        var bar = OS.el('div', { class: 'app-row hof-cats', role: 'group', 'aria-label': 'Category' });
        OS.HOF_CATS.forEach(function (c) {
          var b = OS.el('button', { type: 'button', class: 'app-btn', 'aria-pressed': String(c[0] === cat) }); b.textContent = c[1];
          b.addEventListener('click', function () { cat = c[0]; paintLegends(); });
          bar.appendChild(b);
        });
        pane.appendChild(bar);
        var C = OS.HOF_CATS.filter(function (c) { return c[0] === cat; })[0];
        var rows = (H && H.legends && H.legends[cat]) || [];
        if (!rows.length) { pane.appendChild(OS.el('p', { class: 'bin-tip' })).textContent = 'Nobody here yet. Be the first legend of the pond!'; return; }
        var ol = OS.el('ol', { class: 'hof-list hof-legends' });
        rows.forEach(function (r) {
          var li = OS.el('li', { class: 'hof-row' });
          li.appendChild(OS.el('span', { class: 'hof-rank' })).textContent = '#' + r.rank;
          li.appendChild(person(r));
          li.appendChild(OS.el('span', { class: 'hof-val' })).textContent = C[2](Number(r.value) || 0);
          ol.appendChild(li);
        });
        pane.appendChild(ol);
      };
      var paint = function () {
        A.body.querySelectorAll('.hof-tabs [role=tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-t') === tab)); });
        if (tab === 'weeks') paintWeeks(); else paintLegends();
        var s = OS.sbSession();
        note.textContent = 'Discord players only. Weeks run Monday 00:00 to Sunday 23:59:59 UTC; a tie at the top has no winner. ' +
          (H && H.since ? 'Counted from ' + dateShort(H.since) + ', older weeks are not rebuilt. ' : '') +
          (OS.FREN ? (s && s.discord ? 'Tap a name to open that Fren Passport.' : 'Log on with Discord to open Fren Passports.') : '');
      };
      A.body.querySelectorAll('.hof-tabs [role=tab]').forEach(function (b) { b.addEventListener('click', function () { tab = b.getAttribute('data-t'); paint(); }); });
      Promise.all([OS.wpRpc('gry_wp_hof', { p_limit: 20 }), OS.avatarOptions().catch(function () { return null; })]).then(function (r) {
        H = r[0] || {}; opts = r[1]; paint();
      }, function () { pane.replaceChildren(OS.el('p', { class: 'bin-tip' })); pane.firstChild.textContent = 'The Hall of Fame could not be loaded. Try again later.'; });
    }, 560);
  }
    return { wpHallOfFame: wpHallOfFame };
  };
})();
