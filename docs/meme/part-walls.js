/* PondOS, loaded only when it is opened: the Wallpapers folder (owner, 22 Dec 2026).
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js.
   The list of pictures and the choice itself live in boot.js (POND_WALLS), so the wallpaper is up before anything else.
   Only the pictures from that list: nobody can add or upload their own (owner's decision). */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['walls'] = function (OS) {
  function wallsApp() {
    var W = OS.WALLS;
    return OS.openApp('walls', 'C:\\Pond\\Wallpapers', 'walls-folder', function (A) {
      A.body.innerHTML = '<div class="walls"><ul class="walls-list" role="radiogroup" aria-label="Wallpapers"></ul><p class="bin-tip walls-msg" role="status" aria-live="polite"></p></div>';
      var ul = A.body.querySelector('.walls-list'), msg = A.body.querySelector('.walls-msg'), def = W.of(W.def);
      var bg = function (n) { return 'style="background-image:url(\'img/wall/t-' + n + '.webp\')"'; };
      var one = function (n) { return '<span class="walls-pic" ' + bg(n) + '></span>'; }, duo = '<span class="walls-pic is-duo"><i ' + bg('day') + '></i><i ' + bg('night') + '></i></span>';
      var KEEP = 'It stays on this device, also after you close PondOS, until you pick another one.';
      var rows = [['', 'Pond’s pick', 'now: ' + (def ? def[1].toLowerCase() : 'the living sky') + '. Changes with the season', def ? one(W.def) : duo],
        ['day', OS.SKY_NAMES.day[0], OS.SKY_NAMES.day[1], one('day')], ['night', OS.SKY_NAMES.night[0], OS.SKY_NAMES.night[1], one('night')],
        ['auto', OS.SKY_NAMES.auto[0], 'day and night by your clock', duo], ['still', OS.SKY_NAMES.still[0], OS.SKY_NAMES.still[1], duo]]
        .concat(W.list.map(function (w) { return [w[0], w[1], w[2], one(w[0])]; }));
      ul.innerHTML = rows.map(function (r) { return '<li><button type="button" role="radio" data-w="' + r[0] + '">' + r[3] + '<b>' + OS.esc(r[1]) + '</b><small>' + OS.esc(r[2]) + '</small></button></li>'; }).join('');
      A.mark = function () { var now = W.saved(); ul.querySelectorAll('[data-w]').forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-w') === now)); }); };
      ul.addEventListener('click', function (e) {
        var b = e.target.closest('[data-w]'); if (!b) return;
        var id = b.getAttribute('data-w'), kept = OS.setWallMode(id);
        msg.textContent = !kept ? 'It is up, but this browser would not save it (a private window?). It goes back when you leave.'
          : id ? b.querySelector('b').textContent + ' is your wallpaper now. ' + KEEP : 'Pond’s pick is back. The wallpaper changes by itself with the season.';
      });
      A.mark();
      msg.textContent = 'Click one and it is on your desktop. ' + KEEP + ' No account needed.';
    }, 660);
  }
    return { wallsApp: wallsApp };
  };
})();
