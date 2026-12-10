// Clickjacking guard for the pages with sign-in, chat and Haze tips (PEP Games lobby, PondOS desktop).
// GitHub Pages cannot send a frame-ancestors header and browsers ignore frame-ancestors in a <meta> CSP,
// so another site could load these pages in an invisible frame and trick a visitor into clicking.
// Framed by our own pages (PondOS app windows): nothing changes. Framed by any other site: the page stays
// hidden and only shows a link that opens it in its own tab. Load it early in <head>, without async/defer.
(function (win) {
  var doc = win.document, own = win.location.origin;
  var framed; try { framed = win.self !== win.top; } catch (e) { framed = true; }
  if (!framed) return;
  var foreign = false;
  // Chrome and Safari list every ancestor's origin; elsewhere walk up the parents (a foreign one throws).
  var anc = win.location.ancestorOrigins;
  if (anc && typeof anc.length === 'number') {
    for (var i = 0; i < anc.length; i++) if (anc[i] !== own) foreign = true;
  }
  try {
    for (var w = win; w !== w.top; w = w.parent) if (w.parent.location.origin !== own) foreign = true;
  } catch (e) { foreign = true; }
  if (!foreign) return;
  win.__phFrameBlocked = true;
  doc.documentElement.style.visibility = 'hidden';   // hidden elements cannot be clicked
  var show = function () {
    if (!doc.body || doc.getElementById('ph-frame-guard')) return;
    var box = doc.createElement('div'), a = doc.createElement('a');
    box.id = 'ph-frame-guard';
    box.style.cssText = 'visibility:visible;position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#263451;color:#fff;font:16px/1.5 system-ui,sans-serif;text-align:center';
    a.href = win.location.href; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'This page is shown inside another website. Open pepecoinhub.com in its own tab';
    a.style.cssText = 'color:#fff;font-weight:700;text-decoration:underline';
    box.appendChild(a); doc.body.appendChild(box);
  };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', show); else show();
})(window);
