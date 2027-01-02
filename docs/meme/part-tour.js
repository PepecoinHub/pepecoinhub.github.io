/* PondOS, loaded only when it is needed: Welcome to the Pond, the PepeGochi showing a new fren around (owner, 28 Dec 2026).
   One screen says what this place is; then the frog walks onto the real desktop and points at the five things that matter, the same
   ones for everybody. What a thing is comes first, its name second: a new fren does not know what "LAN Party" means. The Guide is
   last on purpose: everything else is in there. At the end: the Pepecoin Discord and an egg. No account is needed for the tour,
   only taking the egg home needs Discord. The pictures are in img/tour/.
   Another stop, another order? Only STOPS changes: [where (a desktop icon), its name, what it is, what opens if not the icon]. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['tour'] = function (OS) {
  var el = OS.el, IMG = 'img/tour/';
  // The third stop is the January game contest while it runs (owner, 28 Dec 2026), by itself: games come in until 26 January, frens
  // vote on 27 to 29, winners on the 30th. A new fren usually cannot vote yet, so nobody is promised that. The rules: /pepstation/.
  function third() {
    var t = Date.now(), D = function (d) { return Date.UTC(2027, 0, d); };
    if (OS.CA_ON && t < D(31)) return ['#frenarcade', 'PEPSTATION', t < D(27)
      ? 'Make a game about Pepe, send it by 26 January and win up to 400,000 PEP. Not a maker? Come and play what the others send.'
      : 'Games made by frens, on a console from the attic. Play them all: the winners come out on 30 January.'];
    return ['#wp', 'Pepe Guesser', 'I got lost again. One photo a day, two minutes: find me on the world map.', 'guesser'];
  }
  var STOPS = [
    ['#lan', 'LAN Party', 'The chat of the pond. Frogs from everywhere, day and night. Say gm, somebody always answers.'],
    ['#gazette', 'The Pond Gazette', 'Our newspaper. Everything that happened while you were touching grass.'],
    third(),
    ['#walls', 'Personalize', 'Your desktop, your rules. Pick a wallpaper, paint the windows, throw out icons you don’t like.'],
    ['#guide', 'Pond Guide', 'Forgot everything I just said? It is all in this book. Every game, every icon, even the weird ones.']];
  var css = null, box = null, at = 0, done = null, chip = null, was = null;
  function style() {
    return css || (css = new Promise(function (res) {
      var l = el('link', { rel: 'stylesheet', href: OS.partUrl('tour.css') }); l.onload = l.onerror = res; document.head.appendChild(l);
    }));
  }
  var iconOf = function (k) { return document.querySelector('.desk a[data-k="' + k + '"], .desk a[href="' + k + '"]'); };
  function clear() {
    if (box) box.remove(); if (chip) chip.remove(); box = chip = null;
    removeEventListener('resize', place); removeEventListener('scroll', place, true); document.removeEventListener('keydown', keys, true);
    document.documentElement.classList.remove('touring');
  }
  // how: 'end' = saw it to the egg, 'skip' = closed it before that
  function finish(how) { clear(); if (was && was.focus && was.isConnected) was.focus({ preventScroll: true }); var d = done; done = null; scrollTo(0, 0); if (d) d(how); }
  function keys(e) {
    if (!box) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish('skip'); return; }
    if (e.key !== 'Tab') return;
    var b = Array.prototype.slice.call(box.querySelectorAll('button')), i = b.indexOf(document.activeElement);
    if (i < 0 || (e.shiftKey ? i === 0 : i === b.length - 1)) { e.preventDefault(); b[i < 0 || !e.shiftKey ? 0 : b.length - 1].focus(); }
  }
  function show(cls, label, html) {
    clear();
    box = el('div', { class: 'tour ' + cls, role: 'dialog', tabindex: '-1', 'aria-modal': 'true', 'aria-label': label }, html);
    document.body.appendChild(box); document.documentElement.classList.add('touring'); box.focus({ preventScroll: true });
    document.addEventListener('keydown', keys, true);
    box.querySelectorAll('.tour-x, .tour-skip').forEach(function (b) { b.addEventListener('click', function () { finish(cls === 'tour-egg' ? 'end' : 'skip'); }); });
  }
  // the frog talks in a PondOS window in its Sunday clothes (owner, 28 Dec 2026): the colours of the fren's own windows, a glossy bar, round corners
  var says = function (title, x, body) {
    return '<div class="tour-tb"><img src="' + IMG + 'face.webp" alt="" width="34" height="34"><b>' + title + '</b>' + (x || '') + '</div><div class="tour-in">' + body + '</div>';
  };
  var win = function (title, inner) {
    return '<div class="tour-win"><div class="tour-bar"><b>' + title + '</b><button type="button" class="tour-x" aria-label="Close and go to the desktop">×</button></div><div class="tour-sc">' +
      '<i class="tour-fly" aria-hidden="true"></i><i class="tour-fly" aria-hidden="true"></i><i class="tour-fly" aria-hidden="true"></i><i class="tour-fly" aria-hidden="true"></i>' + inner + '</div></div>';
  };

  function hello() {
    show('tour-hello', 'Welcome to the Pond', win('Welcome to the Pond',
      '<img class="tour-frog" src="' + IMG + 'wave.webp" alt="A frog in a blue hoodie saying hello" width="537" height="693">' +
      '<div class="tour-say">' + says('PepeGochi', '', '<h2>Hey, fren! I’m PepeGochi.</h2><p>This is <b>PondOS</b>: an old computer where the frogs of Pepecoin talk, play and read the news.</p>' +
        '<p class="tour-pep">Pepecoin (PEP) is a coin with its own blockchain. It is not PEPE on Ethereum.</p>') + '</div>' +
      '<div class="tour-ask"><button type="button" class="app-btn tour-b go tour-go tour-start">Show me around →<small>' + stops().length + ' stops, about a minute</small></button>' +
        '<button type="button" class="tour-skip">Just show me the desktop</button></div>'));
    box.querySelector('.tour-start').addEventListener('click', function () { at = 0; stop(); });
  }

  // the stops whose icon is really there (somebody may have thrown one in the bin)
  var stops = function () { return STOPS.filter(function (s) { return iconOf(s[0]); }); };
  function stop() {
    var S = stops(); if (at >= S.length) { egg(); return; }
    var s = S[at], last = at === S.length - 1;
    show('tour-step', s[1], '<button type="button" class="tour-spot" aria-label="Open ' + s[1] + '" tabindex="-1"></button><img class="tour-point" alt="" width="525" height="693">' +
      '<div class="tour-card">' + says('PepeGochi <span class="tour-no">' + (at + 1) + ' of ' + S.length + '</span>', '<button type="button" class="tour-x" aria-label="End the tour">×</button>',
        '<p class="tour-what">' + s[2] + '</p><p class="tour-name"><img src="' + iconOf(s[0]).querySelector('img').getAttribute('src') + '" alt="" width="30" height="30"><span>We call it <b>' + s[1] + '</b></span></p>') +
      '<p class="tour-dots" aria-hidden="true">' + S.map(function (x, i) { return '<i' + (i === at ? ' class="on"' : i < at ? ' class="was"' : '') + '></i>'; }).join('') + '</p><div class="tour-bs"><button type="button" class="app-btn tour-b tour-open">Open it</button><button type="button" class="app-btn tour-b go tour-go">' + (last ? 'One more thing →' : 'Next →') + '</button></div></div>');
    var a = iconOf(s[0]), r = a.getBoundingClientRect(), open = function () { var k = s[3] || s[0]; at++; pause(); OS.openAny(k); };
    // bring the icon to the upper third of the screen; the card needs the room under it
    if (r.top < 0 || r.bottom > innerHeight || (document.documentElement.clientWidth < 900 && (r.top < 60 || r.top > innerHeight * .45))) scrollBy(0, r.top + r.height / 2 - innerHeight * .3);
    box.querySelector('.tour-go').addEventListener('click', function () { at++; stop(); });
    box.querySelector('.tour-open').addEventListener('click', open); box.querySelector('.tour-spot').addEventListener('click', open);
    box.icon = a; addEventListener('resize', place); addEventListener('scroll', place, true);
    place();
  }
  function place() {
    if (!box || !box.icon) return;
    var r = box.icon.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight, wide = W >= 900, q = function (c) { return box.querySelector(c); };
    var spot = q('.tour-spot'), frog = q('.tour-point'), card = q('.tour-card'), put = function (n, x, y) { n.style.left = Math.round(x) + 'px'; n.style.top = Math.round(y) + 'px'; };
    spot.style.width = r.width + 12 + 'px'; spot.style.height = r.height + 12 + 'px'; put(spot, r.left - 6, r.top - 6);
    var fh = Math.max(110, Math.min(wide ? 230 : 180, H * .26)), fw = fh * 525 / 693, right = r.right + 12 + fw < W - 4, src = IMG + (right ? 'point-l' : 'point') + '.webp';
    if (frog.getAttribute('src') !== src) frog.setAttribute('src', src);
    frog.style.width = fw + 'px'; frog.style.height = fh + 'px';
    var fx = right ? r.right + 10 : Math.max(2, r.left - 10 - fw), fy = Math.max(6, Math.min(r.top + r.height / 2 - fh * .534, H - fh - 6)); put(frog, fx, fy);
    var cw = Math.min(wide ? 340 : 420, W - 20); card.style.width = cw + 'px';
    var ch = card.offsetHeight, bottom = Math.max(fy + fh, r.bottom + 6) + 8, top = Math.min(fy, r.top - 6) - 8 - ch;
    if (wide && fx + fw + 14 + cw < W && right) put(card, fx + fw + 14, Math.max(8, Math.min(fy, H - ch - 50)));
    else put(card, Math.max(10, Math.min(fx, W - cw - 10)), bottom + ch < H - 6 ? bottom : top > 6 ? top : H - ch - 6);
  }
  // a window is open: the frog waits in the corner
  function pause() {
    clear();
    chip = el('button', { type: 'button', class: 'app-btn tour-chip' }, '<img src="' + IMG + 'wave.webp" alt="" width="37" height="48"><span>Back to the tour</span>');
    chip.addEventListener('click', stop); document.body.appendChild(chip);
  }

  function egg() {
    var s = OS.sbSession(), inn = !!(s && s.discord);
    show('tour-egg', 'One more thing', win('One more thing, fren',
      '<img class="tour-frog" src="' + IMG + 'egg.webp" alt="The frog holding out an egg with a tiny frog inside" width="474" height="693">' +
      '<div class="tour-say">' + says('PepeGochi', '', '<h2>Every frog needs a fren.</h2><p>Yours are on Discord: news first, memes always, people who help. And this egg is for you. It hatches, it grows, it lives on your desktop.</p>') + '</div>' +
      '<div class="tour-ask"><div class="tour-gifts"><button type="button" class="app-btn tour-b go tour-go tour-dc"><span>💬 Join the Pepecoin Discord</span><small>This is where the frens are</small></button>' +
        '<button type="button" class="app-btn tour-b tour-take"><span>🥚 Take the egg home</span><small>' + (inn ? 'Free, one per fren' : 'Free. Log on with Discord, so it knows who feeds it') + '</small></button></div>' +
        '<button type="button" class="tour-skip">Later. Show me the desktop</button></div>'));
    box.querySelector('.tour-take').addEventListener('click', function () {
      finish('end'); if (inn) OS.pepegochiApp(); else { try { localStorage.setItem('pondos-egg', '1'); } catch (e) {} OS.logOn(); }
    });
    // Discord opens in its own tab; back here the egg is still waiting, and now it is the yellow one
    box.querySelector('.tour-dc').addEventListener('click', function (e) {
      var b = e.currentTarget; b.classList.remove('go', 'tour-go'); b.querySelector('span').textContent = '✓ Pepecoin Discord'; b.querySelector('small').textContent = 'Opened in a new tab. Say gm there too';
      box.querySelector('.tour-take').classList.add('go', 'tour-go'); OS.openAny('url:https://discord.gg/pepecoin');
    });
  }

  function tourApp(cb) { was = document.activeElement; done = typeof cb === 'function' ? cb : null; style().then(hello); }
  return { tourApp: tourApp };
  };
})();
