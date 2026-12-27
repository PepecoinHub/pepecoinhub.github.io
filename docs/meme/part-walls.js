/* PondOS, loaded only when it is opened: the Personalize window: wallpaper (owner, 22 Dec 2026), colours and icons (27 Dec 2026).
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js.
   The pictures (POND_WALLS) and the paints (POND_PAINTS) live in boot.js, so they are up before anything else. The icons: 04-my-desktop.js.
   Only the pictures from that list: nobody can add or upload their own (owner's decision). */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['walls'] = function (OS) {
  // Personalize (owner, 27 Dec 2026): the Wallpapers folder grew two more tabs, Colours and Icons. tab: 'wall', 'colours' or 'icons'
  function wallsApp(tab) {
    var W = OS.WALLS, D = OS.DESK, TABS = [['wall', '🖼️ Wallpaper'], ['colours', '🎨 Colours'], ['icons', '🐸 Icons']];
    var A = OS.openApp('walls', 'Personalize', 'walls-folder', function (A) {
      A.body.innerHTML = '<div class="walls"><div class="walls-tabs" role="tablist">' + TABS.map(function (t) { return '<button type="button" class="app-btn" role="tab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="walls-pane" data-p="wall"><ul class="walls-list" role="radiogroup" aria-label="Wallpapers"></ul></div>' +
        '<div class="walls-pane" data-p="colours" hidden><ul class="walls-list" role="radiogroup" aria-label="Colours of the windows"></ul></div>' +
        '<div class="walls-pane" data-p="icons" hidden><div class="walls-list md-box"><h4>Ready-made desktops</h4><div class="md-sets"></div><h4>Pick your own</h4><p class="md-how">Ticked = on your desktop. ⭐ = in the top row.</p><div class="md-all"></div></div></div>' +
        '<p class="bin-tip walls-msg" role="status" aria-live="polite"></p></div>';
      var pane = function (p) { return A.body.querySelector('[data-p="' + p + '"]'); }, ul = pane('wall').querySelector('ul'), cl = pane('colours').querySelector('ul'), msg = A.body.querySelector('.walls-msg'), def = W.of(W.def);
      var KEEP = 'It stays on this device, also after you close PondOS, until you pick another one.', LOST = 'It is up, but this browser would not save it (a private window?). It goes back when you leave.';
      var HINT = { wall: 'Click one and it is on your desktop. ' + KEEP + ' No account needed.', colours: 'Click one and the windows change. Works with light and dark windows. Games keep their own colours.',
        icons: 'Shorter ways: drag an icon to the Recycle Bin, or right-click it (hold it on a phone). The same click in the Start menu sends things to the desktop.' };
      A.tab = function (t) {
        if (!HINT[t]) t = 'wall';
        A.body.querySelectorAll('[data-t]').forEach(function (b) { var on = b.getAttribute('data-t') === t; b.setAttribute('aria-selected', String(on)); b.setAttribute('aria-pressed', String(on)); });
        A.body.querySelectorAll('.walls-pane').forEach(function (p) { p.hidden = p.getAttribute('data-p') !== t; });
        msg.textContent = HINT[t];
      };
      A.body.querySelector('.walls-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) A.tab(b.getAttribute('data-t')); });

      // ---- wallpaper ----
      var bg = function (n) { return 'style="background-image:url(\'img/wall/t-' + n + '.webp\')"'; };
      var one = function (n) { return '<span class="walls-pic" ' + bg(n) + '></span>'; }, duo = '<span class="walls-pic is-duo"><i ' + bg('day') + '></i><i ' + bg('night') + '></i></span>';
      var rows = [['', 'Pond’s pick', 'now: ' + (def ? def[1].toLowerCase() : 'the living sky') + '. Changes with the season', def ? one(W.def) : duo],
        ['day', OS.SKY_NAMES.day[0], OS.SKY_NAMES.day[1], one('day')], ['night', OS.SKY_NAMES.night[0], OS.SKY_NAMES.night[1], one('night')],
        ['auto', OS.SKY_NAMES.auto[0], 'day and night by your clock', duo], ['still', OS.SKY_NAMES.still[0], OS.SKY_NAMES.still[1], duo]]
        .concat(W.list.map(function (w) { return [w[0], w[1], w[2], one(w[0])]; }));
      ul.innerHTML = rows.map(function (r) { return '<li><button type="button" role="radio" data-w="' + r[0] + '">' + r[3] + '<b>' + OS.esc(r[1]) + '</b><small>' + OS.esc(r[2]) + '</small></button></li>'; }).join('');
      A.mark = function () { var now = W.saved(); ul.querySelectorAll('[data-w]').forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-w') === now)); }); };
      ul.addEventListener('click', function (e) {
        var b = e.target.closest('[data-w]'); if (!b) return;
        var id = b.getAttribute('data-w'), kept = OS.setWallMode(id);
        msg.textContent = !kept ? LOST : id ? b.querySelector('b').textContent + ' is your wallpaper now. ' + KEEP : 'Pond’s pick is back. The wallpaper changes by itself with the season.';
      });
      A.mark();

      // ---- colours: every choice is a little window in its own paint ----
      cl.innerHTML = window.POND_PAINTS.map(function (p) {
        return '<li><button type="button" role="radio" data-c="' + p[0] + '"><span class="pnt" data-paint="' + (p[0] || 'green') + '" aria-hidden="true"><i class="pnt-bar">Pepe.exe<em>×</em></i><i class="pnt-in">gm fren</i><i class="pnt-row"><u>OK</u><s>Cancel</s></i></span><b>' + OS.esc(p[1]) + '</b><small>' + OS.esc(p[2]) + '</small></button></li>';
      }).join('');
      var markPaint = function () { var now = document.documentElement.getAttribute('data-paint') || ''; cl.querySelectorAll('[data-c]').forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-c') === now)); }); };
      cl.addEventListener('click', function (e) {
        var b = e.target.closest('[data-c]'); if (!b) return;
        var kept = OS.setPaint(b.getAttribute('data-c')); markPaint();
        msg.textContent = kept ? b.querySelector('b').textContent + '. Nice choice, fren. ' + KEEP : LOST;
      });
      markPaint();

      // ---- icons: ready-made desktops, then the list of everything ----
      var sets = A.body.querySelector('.md-sets'), all = A.body.querySelector('.md-all'), undo = null;
      sets.innerHTML = D.sets.map(function (s) { return '<button type="button" data-s="' + s[0] + '"><img src="' + OS.ico(s[3]) + '" alt="" width="32" height="32"><b>' + s[1] + '</b><small>' + s[2] + '</small></button>'; }).join('');
      var groups = {}; D.all().forEach(function (x) { (groups[x[3]] = groups[x[3]] || []).push(x); });
      all.innerHTML = Object.keys(groups).map(function (g) {
        return '<h5>' + OS.esc(g) + '</h5><ul>' + groups[g].map(function (x) {
          var stay = D.stay.indexOf(x[0]) >= 0;
          return '<li data-k="' + OS.esc(x[0]) + '"><label><input type="checkbox"' + (stay ? ' disabled' : '') + '><img src="' + D.ico(x[2]) + '" alt="" width="24" height="24" loading="lazy"><span>' + OS.esc(x[1]) + (stay ? ' <small>always here</small>' : '') + '</span></label><button type="button" class="md-star" aria-label="Favourite: ' + OS.esc(x[1]) + '">⭐</button></li>';
        }).join('') + '</ul>';
      }).join('');
      A.desk = function () {
        var now = D.now();
        sets.querySelectorAll('[data-s]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-s') === now)); });
        all.querySelectorAll('[data-k]').forEach(function (l) { var k = l.getAttribute('data-k'); l.querySelector('input').checked = D.on(k); l.querySelector('.md-star').setAttribute('aria-pressed', String(D.fav(k))); });
      };
      A.desk();
      sets.addEventListener('click', function (e) {
        var b = e.target.closest('[data-s]'); if (!b) return;
        undo = D.copy(); D.use(b.getAttribute('data-s'));
        msg.innerHTML = '<b>' + b.querySelector('b').textContent + '</b> is on. Everything else is still in the Start menu. <button type="button" class="app-btn md-undo">Undo</button>';
      });
      msg.addEventListener('click', function (e) { if (e.target.closest('.md-undo') && undo) { D.back(undo); undo = null; msg.textContent = 'Your icons are back the way they were.'; } });
      all.addEventListener('change', function (e) { var l = e.target.closest('[data-k]'); D.show(l.getAttribute('data-k'), e.target.checked); msg.textContent = l.querySelector('span').firstChild.textContent.trim() + (e.target.checked ? ' is on your desktop.' : ' is off your desktop. It is still in the Start menu.'); });
      all.addEventListener('click', function (e) { var b = e.target.closest('.md-star'); if (b) { var k = b.closest('[data-k]').getAttribute('data-k'); D.star(k, !D.fav(k)); } });
      A.tab('wall');
    }, 660);
    if (tab) A.tab(tab);
    return A;
  }
    return { wallsApp: wallsApp };
  };
})();
