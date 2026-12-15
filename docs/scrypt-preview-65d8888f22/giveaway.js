// Scrypt Family Giveaway (draft). Front end only: the entry backend comes after the author's OK.
// ?state=done shows the "You're in" screen for preview.
(function () {
  'use strict';
  var DRAW = new Date('2026-12-25T00:00:00Z'); // entries close 24 Dec 23:59 UTC

  var cd = document.querySelector('[data-countdown]');
  function tick() {
    if (!cd) return;
    var ms = DRAW - Date.now();
    if (ms <= 0) { cd.textContent = 'entries closed'; return; }
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24;
    cd.textContent = d + ' days ' + h + ' h left to enter';
  }
  tick(); setInterval(tick, 60000);

  var ta = document.querySelector('textarea[name=answer]');
  var cnt = document.querySelector('[data-count]');
  if (ta && cnt) ta.addEventListener('input', function () { cnt.textContent = ta.value.length + ' / 280'; });

  var done = document.querySelector('[data-done]');
  var form = document.querySelector('[data-form]');
  try {
    if (new URLSearchParams(location.search).get('state') === 'done' && done && form) {
      done.hidden = false;
      form.closest('section').hidden = true;
    }
  } catch (e) {}

  var copy = document.querySelector('[data-copy]');
  if (copy) copy.addEventListener('click', function () {
    var inp = copy.previousElementSibling;
    try { navigator.clipboard.writeText('https://' + inp.value); copy.textContent = 'Copied!'; } catch (e) { inp.select(); }
  });
})();

// Corner Pepe: shows after a few seconds, stays closed once closed (per browser).
(function () {
  var n = document.querySelector('[data-nudge]');
  if (!n) return;
  var closed = false;
  try { closed = localStorage.getItem('scrypt-nudge-closed') === '1'; } catch (e) {}
  if (closed) { n.remove(); return; }
  setTimeout(function () { n.classList.add('on'); }, 4000);
  // On phones the bubble folds into just Pepe after 10 s; tapping Pepe opens it again.
  if (window.matchMedia && matchMedia('(max-width: 760px)').matches) setTimeout(function () { n.classList.add('mini'); }, 14000);
  var img = n.querySelector('img');
  if (img) img.addEventListener('click', function () { n.classList.toggle('mini'); });
  var x = n.querySelector('[data-nudge-close]');
  if (x) x.addEventListener('click', function () {
    n.classList.remove('on');
    try { localStorage.setItem('scrypt-nudge-closed', '1'); } catch (e) {}
    setTimeout(function () { n.remove(); }, 400);
  });
})();
