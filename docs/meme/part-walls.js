/* PondOS, loaded only when it is opened: the Wallpapers folder (owner, 22 Dec 2026).
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js.
   The list of pictures and the choice itself live in boot.js (POND_WALLS), so the wallpaper is up before anything else. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['walls'] = function (OS) {
  // A fren's own picture never leaves the device: it is made smaller here and kept in this browser's storage,
  // because boot.js has to read it at once, before the page is drawn. About 900 KB at most (storage has 5 MB for the site).
  var OWN_MAX = 900000;
  function shrink(file) {
    return new Promise(function (res, rej) {
      var im = new Image(), url = URL.createObjectURL(file);
      im.onload = function () {
        URL.revokeObjectURL(url);
        if (!im.naturalWidth) { rej(new Error('empty')); return; }
        var best = '', tries = [[1920, .82], [1920, .66], [1600, .7], [1280, .7], [1280, .5], [960, .5]];
        for (var i = 0; i < tries.length && !best; i++) {
          var k = Math.min(1, tries[i][0] / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
          var c = cv.getContext('2d'); c.fillStyle = '#16231b'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0, cv.width, cv.height);
          var d = cv.toDataURL('image/webp', tries[i][1]);
          if (d.indexOf('data:image/webp') !== 0) d = cv.toDataURL('image/jpeg', tries[i][1]);   // Safari cannot write WebP
          if (d.length <= OWN_MAX) best = d;
        }
        if (!best) { rej(new Error('big')); return; }
        // dark or bright? PondOS shows fireflies and night extras only over a dark picture
        var t = document.createElement('canvas'); t.width = t.height = 16; var x = t.getContext('2d'); x.drawImage(im, 0, 0, 16, 16);
        var p = x.getImageData(0, 0, 16, 16).data, sum = 0; for (var j = 0; j < p.length; j += 4) sum += p[j] * .3 + p[j + 1] * .59 + p[j + 2] * .11;
        res({ data: best, tone: sum / 256 < 118 ? 'night' : 'day' });
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('type')); };
      im.src = url;
    });
  }
  function wallsApp() {
    var W = OS.WALLS;
    return OS.openApp('walls', 'C:\\Pond\\Wallpapers', 'walls-folder', function (A) {
      A.body.innerHTML = '<div class="walls"><ul class="walls-list" role="radiogroup" aria-label="Wallpapers"></ul><p class="bin-tip walls-msg" role="status" aria-live="polite"></p>' +
        '<div class="app-row"><button type="button" class="app-btn go walls-add">🖼️ Use my own picture…</button><button type="button" class="app-btn walls-del" hidden>Remove my picture</button><input type="file" class="walls-file" accept="image/*" hidden></div></div>';
      var ul = A.body.querySelector('.walls-list'), msg = A.body.querySelector('.walls-msg'), file = A.body.querySelector('.walls-file'), del = A.body.querySelector('.walls-del');
      var t = function (n) { return 'img/wall/t-' + n + '.webp'; };
      var bg = function (src) { return 'style="background-image:url(\'' + src + '\')"'; };
      var KEEP = 'It stays on this device, also after you close PondOS, until you pick another one.';
      var paint = function () {
        var own = W.of('own'), def = W.of(W.def);
        var rows = [['', 'Pond’s pick', def ? 'now: ' + def[1].toLowerCase() + '. Changes with the season' : 'now: the living sky. Changes with the season', '<span class="walls-pic" ' + bg(t(def ? W.def : 'day')) + '></span>'],
          ['day', OS.SKY_NAMES.day[0], OS.SKY_NAMES.day[1], '<span class="walls-pic" ' + bg(t('day')) + '></span>'],
          ['night', OS.SKY_NAMES.night[0], OS.SKY_NAMES.night[1], '<span class="walls-pic" ' + bg(t('night')) + '></span>'],
          ['auto', OS.SKY_NAMES.auto[0], 'day and night by your clock', '<span class="walls-pic is-duo"><i ' + bg(t('day')) + '></i><i ' + bg(t('night')) + '></i></span>'],
          ['still', OS.SKY_NAMES.still[0], OS.SKY_NAMES.still[1], '<span class="walls-pic is-duo"><i ' + bg(t('day')) + '></i><i ' + bg(t('night')) + '></i></span>']]
          .concat(W.list.map(function (w) { return [w[0], w[1], w[2], '<span class="walls-pic" ' + bg(t(w[0])) + '></span>']; }))
          .concat([['own', 'My picture', own ? 'only you can see it' : 'any picture from your device', own ? '<span class="walls-pic is-own"></span>' : '<span class="walls-pic">＋</span>']]);
        ul.innerHTML = rows.map(function (r) { return '<li><button type="button" role="radio" data-w="' + r[0] + '">' + r[3] + '<b>' + OS.esc(r[1]) + '</b><small>' + OS.esc(r[2]) + '</small></button></li>'; }).join('');
        if (own) ul.querySelector('.is-own').style.backgroundImage = 'url("' + own[3] + '")';
        del.hidden = !own;
        A.mark();
      };
      A.mark = function () { var now = W.saved(); ul.querySelectorAll('[data-w]').forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-w') === now)); }); };
      var set = function (id, name) {
        var kept = OS.setWallMode(id);
        msg.textContent = !kept ? 'It is up, but this browser would not save it (a private window?). It goes back when you leave.'
          : id ? name + ' is your wallpaper now. ' + KEEP : 'Pond’s pick is back. The wallpaper changes by itself with the season.';
      };
      ul.addEventListener('click', function (e) {
        var b = e.target.closest('[data-w]'); if (!b) return;
        var id = b.getAttribute('data-w');
        if (id === 'own' && !W.of('own')) { file.click(); return; }
        set(id, b.querySelector('b').textContent);
      });
      A.body.querySelector('.walls-add').addEventListener('click', function () { file.click(); });
      file.addEventListener('change', function () {
        var f = file.files && file.files[0]; file.value = ''; if (!f) return;
        msg.textContent = 'Hanging it up…';
        shrink(f).then(function (o) {
          try { localStorage.setItem(W.own, o.data); localStorage.setItem(W.own + '-tone', o.tone); }
          catch (e) { msg.textContent = 'This browser has no room to keep a picture (a private window?). Pick one from the folder instead.'; return; }
          set('own', 'Your picture'); paint();
          msg.textContent += ' Nobody else sees it: the picture is never uploaded.';
        }, function (e) { msg.textContent = e.message === 'big' ? 'That picture is too big to keep. Try a smaller one.' : 'That file did not open as a picture. Try a JPG or PNG.'; });
      });
      del.addEventListener('click', function () {
        var was = W.saved() === 'own';
        try { localStorage.removeItem(W.own); localStorage.removeItem(W.own + '-tone'); } catch (e) {}
        if (was) OS.setWallMode('');
        paint(); msg.textContent = 'Your picture is gone from this browser.' + (was ? ' Pond’s pick is back.' : '');
      });
      paint();
      msg.textContent = 'Click one and it is on your desktop. ' + KEEP + ' No account needed.';
    }, 660);
  }
    return { wallsApp: wallsApp };
  };
})();
