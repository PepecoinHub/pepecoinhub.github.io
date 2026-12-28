  // ---------- Welcome to the Pond: the PepeGochi shows a new fren around (owner, 28 Dec 2026): part-tour.js ----------
  // It comes by itself once, on the first visit that starts at the plain desktop (the first three count): the frog is the first thing a new fren sees. Anybody can ask for it again: the Pond
  // Guide, Find, "Ask me… > Where do I start?" or ?tour=1. A shared link (#golf, #news=…) goes straight where it points.
  function tourApp() {
    pnowSt.tour = 1; pnowSave();
    loadPart('tour').then(function (part) {
      part.tourApp(function (how) {   // seen to the end: the panel need not say "New here?" any more
        if (how !== 'end' || !pnowSt.fresh) return;
        pnowSt.fresh = 0; pnowSave(); var k = PNOW && PNOW.querySelector('.pnow-k'); if (k) k.click();
      });
    }, function () { balloon('The frog overslept', 'Check your connection and try again. The desktop works without it.', 'pep-logo'); });
  }
  if (mainEl && PAGE === 'index') (function () {
    var asked = /[?&]tour=1\b/.test(location.search), first = pnowSt.fresh && pnowSt.n <= 3 && !pnowSt.tour && !location.hash && !BOT &&
      !location.search.slice(1).split('&').some(function (q) { return q && !/^(utm_\w+|ref|fbclid|gclid|source)=/.test(q); });
    if (asked || first) (function wait() {
      if (document.querySelector('.boot')) { setTimeout(wait, 150); return; }
      if (!asked && document.querySelector('.app-win:not([hidden])')) return;   // a window is open already: the frog waits for the next visit
      tourApp();
    })();
    // took the egg, logged on, came back: the egg is here
    var egg = false; try { egg = localStorage.getItem('pondos-egg') === '1'; } catch (e) {}
    var s = egg && sbSession();
    if (s && s.discord) { try { localStorage.removeItem('pondos-egg'); } catch (e) {} setTimeout(function () { pepegochiApp(); }, 600); }
  })();
