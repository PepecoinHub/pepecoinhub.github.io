  // ---------- content pages as one "book" window ----------
  var book = null;
  function secName(panel, i) {
    if (panel.classList.contains('pagehead')) return 'Overview';
    if (panel.classList.contains('pond-break')) return 'Touch grass';
    if (panel.querySelector('.gifs')) return 'Gallery';
    var lb = panel.getAttribute('aria-labelledby'), le = lb && document.getElementById(lb);
    var h = le && le.textContent.trim() ? le : panel.querySelector('h2, h3');
    var t = h ? h.textContent.replace(/\s+/g, ' ').trim() : (panel.getAttribute('aria-label') || 'Section ' + (i + 1));
    return t.length > 42 ? t.slice(0, 40) + '…' : t;
  }
  function buildBook(blocks) {
    var host = el('section', { class: 'in book' });
    mainEl.insertBefore(host, blocks[0]);
    var toc = el('nav', { class: 'toc', 'aria-label': 'Sections of this page' }), pane = el('div', { class: 'pane' });
    var pager = el('div', { class: 'pager' }, '<button type="button" class="btn pg-prev"></button><span class="pg-n"></span><button type="button" class="btn pg-next"></button>');
    var appIcon = ico((APP[PAGE] || ['', 'pep-logo'])[1]);
    var W = null;
    var secs = blocks.map(function (n, i) {
      var panel = el('div', { class: 'sec' });
      Array.prototype.slice.call(n.classList).forEach(function (c) { if (c !== 'in') panel.classList.add(c); });
      ['id', 'aria-labelledby', 'aria-label'].forEach(function (a) { if (n.getAttribute(a)) panel.setAttribute(a, n.getAttribute(a)); });
      panel.setAttribute('role', 'region');
      while (n.firstChild) panel.appendChild(n.firstChild);
      n.remove();
      pane.appendChild(panel);
      var pic = panel.querySelector('img:not([src$=".svg"])');
      var name = secName(panel, i);
      var b = el('button', { type: 'button', class: 'toc-i', 'aria-current': 'false' }, '<img src="' + (i === 0 || !pic ? appIcon : pic.getAttribute('src')) + '" alt="" width="20" height="20" loading="lazy"><span>' + esc(name) + '</span>');
      b.addEventListener('click', function () { show(i, true); });
      toc.appendChild(b);
      return { panel: panel, b: b, name: name };
    });
    host.appendChild(toc); host.appendChild(pane); host.appendChild(pager);
    var cur = -1;
    function show(i, user) {
      if (i < 0 || i >= secs.length) return;
      cur = i;
      secs.forEach(function (s, k) {
        var on = k === i;
        s.panel.classList.toggle('off', !on);
        if (on) s.panel.removeAttribute('inert'); else s.panel.setAttribute('inert', '');
        s.b.setAttribute('aria-current', on ? 'true' : 'false');
      });
      var prev = pager.querySelector('.pg-prev'), next = pager.querySelector('.pg-next');
      prev.disabled = i === 0; next.disabled = i === secs.length - 1;
      prev.textContent = i > 0 ? '◀ ' + secs[i - 1].name : '◀ Back';
      next.textContent = i < secs.length - 1 ? secs[i + 1].name + ' ▶' : 'Next ▶';
      pager.querySelector('.pg-n').textContent = (i + 1) + ' / ' + secs.length;
      if (W && W.status) W.status.querySelector('span').textContent = secs[i].name + ' (' + (i + 1) + ' of ' + secs.length + ')';
      if (user) {
        var id = secs[i].panel.id;
        try { history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); } catch (e) {}
        var r = host.getBoundingClientRect();
        if (r.top < 0 || r.top > window.innerHeight * 0.5) host.scrollIntoView({ block: 'start', behavior: REDUCE ? 'auto' : 'smooth' });
      }
    }
    pager.querySelector('.pg-prev').addEventListener('click', function () { show(cur - 1, true); });
    pager.querySelector('.pg-next').addEventListener('click', function () { show(cur + 1, true); });
    // links to #something inside a hidden section open that section first
    var reveal = function (hash) {
      var t = hash && hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!t) return false;
      for (var k = 0; k < secs.length; k++) if (secs[k].panel.contains(t)) { show(k, false); setTimeout(function () { t.scrollIntoView({ block: 'start' }); }, 30); return true; }
      return false;
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a && a.getAttribute('href').length > 1 && reveal(a.getAttribute('href'))) e.preventDefault();
    });
    window.addEventListener('hashchange', function () { reveal(location.hash); });
    var h1 = secs[0].panel.querySelector('h1');
    W = windowize(host, { menu: true, status: '', wide: true, title: (APP[PAGE] || ['PEP.exe'])[0] + ' - ' + (h1 ? h1.textContent.replace(/\s+/g, ' ').trim().split(/[.?:!]/)[0] : 'Pepecoin'), icon: (APP[PAGE] || ['', 'pep-logo'])[1] });
    book = { show: show, reveal: reveal, secs: secs };
    if (!reveal(location.hash)) show(0, false);
  }

  var mainEl = document.querySelector('main');
  if (mainEl) {
    root.classList.add('pondos');
    // blocks are direct children of <main>, or one level down inside a wrapper such as the rich list's #app
    var blocks = Array.prototype.slice.call(mainEl.querySelectorAll(':scope > section.in, :scope > div.in, :scope > aside.in, :scope > div:not(.in) > section.in'));
    if (PAGE !== 'index' && blocks.length > 2) {
      // a content page is one program window: a contents list on the left, one section at a time on the right
      buildBook(blocks.filter(function (n) { return !n.classList.contains('loading'); }));
    } else blocks.forEach(function (n) {
      var lead = n.classList.contains('hero') || n.classList.contains('pagehead');
      windowize(n, lead ? { menu: true, status: 'Every number keeps its receipt.' } : null);
    });
    var fin = document.querySelector('footer.foot > div');
    if (fin) windowize(fin, { title: 'About Pepecoin Hub', icon: 'pep-logo', wide: true });
    // one program opens one window: the "About Pepecoin Hub" window waits on the taskbar until it is clicked
    wins.forEach(function (w) { if (w.host.closest('footer') && w.state === 'open') { w.state = 'min'; w.host.classList.add('is-min'); } });
    // a hidden wrapper (the rich list before its data arrives, the frog chooser) hides its taskbar buttons too
    new MutationObserver(function () { wins.forEach(sync); }).observe(mainEl, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
    wins.forEach(sync);
    // the README status bar shows the latest block from the daily snapshot
    json('network.json').then(function (n) {
      var b = 'Block ' + fmt.int(n.rows[n.rows.length - 1][1]);
      wins.forEach(function (W) { if (W.status) W.status.querySelector('.st-r').textContent = b; });
    }).catch(function () {});
    // the meme home starts like a fresh desktop: only the welcome window is open; the rest are closed
    // (no taskbar clutter) and wait in the "Explore the pond" row inside the welcome window
    if (PAGE === 'index') {
      var hero = null;
      wins.forEach(function (w) { if (w.body.classList.contains('hero')) hero = w; });
      if (hero) {
        var row = el('div', { class: 'win-launch' }, '<p>Looking for facts? Open a window:</p>');
        wins.forEach(function (w) {
          if (w === hero || w.body.classList.contains('chooser')) return;
          w.host.classList.remove('is-min'); w.state = 'closed'; w.host.classList.add('is-closed'); sync(w);
          var b = el('button', { type: 'button', class: 'btn' }, '<img src="' + w.task.querySelector('img').getAttribute('src') + '" alt="" width="16" height="16"> ' + esc(w.title.split(' - ')[0]));
          b.addEventListener('click', function () { setState(w, 'open'); });
          row.appendChild(b);
        });
        var ctas = hero.body.querySelector('.pond-do') || hero.body.querySelector('.ctas');
        if (ctas) ctas.parentNode.insertBefore(row, ctas.nextSibling); else hero.win.insertBefore(row, hero.status || null);
      }
    }
    var first = null; wins.forEach(function (w) { if (!first && w.state === 'open' && !w.host.closest('[hidden]')) first = w; });
    focusW(first);
    // "Show desktop" at the end of the tray: minimizes every window to see the wallpaper, a second click brings them back
    var trayEl = document.querySelector('.tray');
    if (trayEl) {
      var peek = el('button', { type: 'button', class: 'show-desk', title: 'Show desktop', 'aria-pressed': 'false' }, '<span class="sr">Show desktop</span>');
      var hiddenByPeek = [];
      // it hides the page's own windows and the app windows (Frog Mail, games…); a second click brings back
      // only the ones it hid. If they were all brought back by hand meanwhile, the click hides them again.
      var peekIsMin = function (w) { return w.restore ? w.host.classList.contains('is-min') && document.body.contains(w.host) : w.state === 'min'; };
      peek.addEventListener('click', function () {
        var back = hiddenByPeek.filter(peekIsMin); hiddenByPeek = [];
        if (back.length) { back.forEach(function (w) { if (w.restore) w.restore(); else setState(w, 'open'); }); peek.setAttribute('aria-pressed', 'false'); root.classList.remove('desk-view'); return; }
        wins.forEach(function (w) { if (w.state === 'open' && !w.host.closest('[hidden]')) { hiddenByPeek.push(w); setState(w, 'min'); } });
        Object.keys(apps).forEach(function (id) { var A = apps[id], m = A.host.querySelector('.w-min'); if (m && !A.host.classList.contains('is-min')) { hiddenByPeek.push(A); m.click(); } });
        peek.setAttribute('aria-pressed', 'true');
        root.classList.add('desk-view');   // the desktop icons show on every page, also on a phone
        window.scrollTo(0, 0);
        if (window.innerWidth < 760) balloon('Desktop', 'Your windows are minimized. Tap the green bar again to bring them back.', 'pep-logo');
      });
      trayEl.parentNode.appendChild(peek);
    }
  }

  // How to link Haze, step by step (BeebleBoxn / Teqgator in LAN Party, 5 Dec 2026): the same text in the HazeWallet
  // README.TXT and behind the "?" in LAN Party. One line per point, so it reflows on a phone.
  var HAZE_HOWTO = [
    '== HOW TO LINK HAZE (so frens can tip you) ==',
    '1. Log On with Discord (the Log On icon). Guests cannot link a wallet.',
    '2. Open LAN Party. In the top bar press \u25c7 Haze, then \u25c7 Link Haze for tips.',
    '3. Press Continue with Haze Wallet. The Haze window opens right there.',
    '4. No wallet yet? Press Create in that Haze window. Already have one? Unlock it, or Restore it, in that same window (not in a new tab). Then press Continue again.',
    '5. Approve the connection in Haze. It only shares your public PEP address.',
    '6. Done: you see "Haze Linked!" and get the Haze Linked stamp in your Passport.', '',
    '== AM I LINKED? ==',
    '- A green \u25c7 shows next to your name in the chat.',
    '- In the top bar, \u25c7 Haze shows "\u25c7 Haze linked \u2713".',
    '- No \u25c7 yet? Give it a minute, then close and open LAN Party again.', '',
    '== DO I NEED MY PRIVATE KEYS? ==',
    '- Not for PondOS. PondOS never asks for your seed phrase or private keys. Never paste them into the chat or a DM.',
    '- Haze itself asks for them only if you Restore an old wallet, inside the Haze window.',
    '- Linking cannot spend your PEP. To unlink: \u25c7 Haze > \u25c7 Haze linked \u2713 > Unlink wallet.'
  ];
  function hazeHowto() {
    openApp('hazehowto', 'HOW_TO_LINK_HAZE.TXT - Notepad', 'haze-folder', function (A) {
      A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
      A.body.querySelector('.notepad').textContent = ['LAN PARTY - HELP', ''].concat(HAZE_HOWTO, ['', 'More about Haze: the HazeWallet folder on the desktop, README.TXT.', 'Still stuck? Ask in the chat, frens help frens.']).join('\n');
    }, 460);
  }
  var pepboyRefresh = function () {};   // set by the desktop below; shows the PEP Boy icon when it is due
  // PEP Boy test link (owner, 2026-12-20): /meme/?pepboy=test shows the present in this browser's PepeGochi room,
  // ?pepboy=all also the icon for everyone (as after Christmas Eve), ?pepboy=off turns both off again.
  // The switches and dates are in docs/pepboy/present/release.mjs; the link is applied before the desktop reads them.
  var pepboyRelease = (function () {
    var m = /[?&]pepboy=(test|all|off)(?=&|$)/.exec(location.search);
    if (m) try { history.replaceState(null, '', location.pathname + location.search.replace(/([?&])pepboy=[a-z]+(&|$)/, function (x, a, b) { return b ? a : ''; }) + location.hash); } catch (e) {}
    return import('/pepboy/present/release.mjs').then(function (r) {
      if (m) {
        r.setTestMode(m[1]);
        balloon('PEP Boy test', m[1] === 'off' ? 'Test mode is off in this browser.' : m[1] === 'all' ? 'Test mode: the present in PepeGochi and the icon for everyone.' : 'Test mode: open PEPEGOCHI.EXE and find the present under the tree.', 'pepstation');
      }
      return r;
    });
  })();
  var DESK_ACT = {};   // the desktop icon actions, also used by Find
