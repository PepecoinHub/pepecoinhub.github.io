// Scrypt Family Giveaway (draft). Front end only: the entry backend comes after the author's OK.
// ?state=done opens the entry window in its "You're in" state, for preview.
(function () {
  'use strict';
  var CLOSE = new Date('2026-12-25T00:00:00Z'); // entries close 24 Dec 23:59 UTC

  var cd = document.querySelector('[data-countdown]');
  function tick() {
    if (!cd) return;
    var ms = CLOSE - Date.now();
    if (ms <= 0) { cd.textContent = 'entries closed'; return; }
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24;
    cd.textContent = d + ' days ' + h + ' h left to enter';
  }
  tick(); setInterval(tick, 60000);

  var ta = document.querySelector('textarea[name=answer]');
  var cnt = document.querySelector('[data-count]');
  if (ta && cnt) ta.addEventListener('input', function () { cnt.textContent = ta.value.length + ' / 280'; });

  // Entry window: every "Enter" button opens it over the page.
  var box = document.querySelector('[data-entry]');
  function openEntry() {
    if (!box) return;
    if (typeof box.showModal === 'function') { if (!box.open) box.showModal(); }
    else { location.hash = '#how'; }
  }
  function closeEntry() { if (box && box.open) box.close(); }
  document.querySelectorAll('[data-open-entry]').forEach(function (b) { b.addEventListener('click', openEntry); });
  var x = document.querySelector('[data-close-entry]');
  if (x) x.addEventListener('click', closeEntry);
  if (box) box.addEventListener('click', function (e) { if (e.target === box) closeEntry(); });
  window.scryptOpenEntry = openEntry;
  document.querySelectorAll('[data-scroll]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = document.querySelector(a.getAttribute('href'));
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });
  });

  // After a successful entry the window switches to "You're in" and Pepe speaks up.
  window.scryptEntered = function (refLink) {
    if (!box) return;
    box.setAttribute('data-state', 'done');
    if (refLink) box.querySelector('.ref input').value = refLink;
    openEntry();
    if (window.scryptShowNudge) window.scryptShowNudge();
  };

  var copy = document.querySelector('[data-copy]');
  if (copy) copy.addEventListener('click', function () {
    var inp = copy.previousElementSibling;
    try { navigator.clipboard.writeText('https://' + inp.value.replace(/^https?:\/\//, '')); copy.textContent = 'Copied!'; }
    catch (e) { inp.select(); }
  });
})();

// Corner Pepe. Before entering: a quiet Pepe; tapping him says "enter first, then come back".
// After entering: the bubble pops up by itself and points to PondOS and the Pepmas drop.
(function () {
  var n = document.querySelector('[data-nudge]');
  if (!n) return;
  n.classList.add('mini');
  setTimeout(function () { n.classList.add('on'); }, 4000);

  window.scryptShowNudge = function () {
    n.classList.add('on', 'entered');
    setTimeout(function () { n.classList.remove('mini'); }, 700);
  };

  var img = n.querySelector('img');
  if (img) img.addEventListener('click', function () { n.classList.toggle('mini'); });
  var go = n.querySelector('[data-nudge-enter]');
  if (go) go.addEventListener('click', function (e) {
    e.preventDefault(); n.classList.add('mini');
    if (window.scryptOpenEntry) window.scryptOpenEntry();
  });
  var x = n.querySelector('[data-nudge-close]');
  if (x) x.addEventListener('click', function () { n.classList.add('mini'); });
})();

(function () {
  try { if (new URLSearchParams(location.search).get('state') === 'done') window.scryptEntered(); } catch (e) {}
})();
