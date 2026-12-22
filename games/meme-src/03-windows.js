  // ---------- window titles ----------
  function slug(t) {
    return t.toLowerCase().replace(/[’'"“”?!.,:()]/g, '').replace(/&/g, 'and').replace(/×/g, 'x').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').split('_').slice(0, 4).join('_') || 'untitled';
  }
  var HOME = {
    'wf-h': 'Properties: Which frog?', 'rc-h': 'Pond Task Manager - Performance', 'mn-h': 'Copying work to 3 chains…',
    'buy-h': 'Get PEP Setup Wizard', 'rl-h': 'frogs_four_rules.txt - PondPad', 'ex-h': 'Exploring - C:\\Pond\\Dig deeper',
    'pond-h': 'Pond Messenger - #frens', 'lk-h': 'Address Book - Official links, wallets and markets', 'gif-h': 'Image Viewer - GIFs by Lily in Pyjamas'
  };
  function winTitle(host, body) {
    var app = (APP[PAGE] || ['PEP.exe'])[0], lab = host.getAttribute('aria-labelledby') || '';
    if (body.classList.contains('hero')) return 'Internet - Pepecoin Hub, meme edition';
    if (body.classList.contains('pagehead')) { var h1 = body.querySelector('h1'); return app + ' - ' + (h1 ? h1.textContent.replace(/\s+/g, ' ').trim().split(/[.?:!]/)[0] : 'Pepecoin'); }
    if (body.classList.contains('chooser')) return 'Choose your frog';
    if (body.classList.contains('loading')) return 'Loading…';
    if (body.classList.contains('pond-break')) return 'touch_grass.bat';
    if (PAGE === 'index' && HOME[lab]) return HOME[lab];
    var h = body.querySelector('h2, h3'), t = h ? h.textContent.replace(/\s+/g, ' ').trim() : (host.getAttribute('aria-label') || 'Untitled');
    if (body.querySelector('.gifs')) return 'Image Viewer - gallery';
    if (lab === 'sources' || host.id === 'sources' || /^(sources|receipts)/i.test(t)) return 'receipts.log - PondPad';
    if (body.querySelector('.links')) return 'Address Book - ' + t;
    if (body.querySelector('.explore')) return 'Exploring - C:\\Pond\\' + t;
    if (lab === 'faq' || /questions|faq/i.test(t)) return 'Help - ' + t;
    if (body.querySelector('table')) return slug(t) + '.csv - FrogSheets';
    if (body.querySelector('.chart, .pchart, .plot, .nchart, .chart-card, .scfig')) return 'Pond Task Manager - ' + t;
    return slug(t) + '.txt - PondPad';
  }
  var WIDE = 'table, .tablebox, .chart, .pchart, .plot, .nchart, .chart-card, .scfig, .explore, .links, .receipts, .cardrow, .tiles, .calc, .combo, .ranksbox, .cmp, .gifs, .choose, .xctl, .nowrow, .notpepe, .family, .fam';

  // ---------- windows ----------
  var wins = [], zTop = 20, activeW = null, maxW = null, closedHint = false;
  // the 'Window closed' tip shows once per browser: after the first time it stays quiet
  try { closedHint = localStorage.getItem('pondos-closed-hint') === '1'; } catch (e) {}
  var tasks = document.querySelector('.tasks');
  var winList = document.querySelector('.sm-wins');
  function inView(W) { var r = W.host.getBoundingClientRect(); return r.bottom > 40 && r.top < window.innerHeight - 60; }
  function focusW(W) {
    if (!W) return;
    zTop += 1; W.host.style.zIndex = zTop;
    if (activeW && activeW !== W) { activeW.win.classList.remove('active'); activeW.task.setAttribute('aria-pressed', 'false'); }
    activeW = W; W.win.classList.add('active'); W.task.setAttribute('aria-pressed', 'true');
  }
  function reveal(W) { if (!inView(W) && !W.host.classList.contains('is-max')) W.host.scrollIntoView({ block: 'start', behavior: REDUCE ? 'auto' : 'smooth' }); }
  function nextActive() { var n = null; wins.forEach(function (w) { if (w.state === 'open' && !w.host.closest('[hidden]') && (!n || (+w.host.style.zIndex || 0) > (+n.host.style.zIndex || 0))) n = w; }); if (n) focusW(n); else activeW = null; }
  function setState(W, s) {
    if (s !== 'open' && W.host.classList.contains('is-max')) toggleMax(W);
    W.state = s;
    W.host.classList.toggle('is-min', s === 'min');
    W.host.classList.toggle('is-closed', s === 'closed');
    sync(W);
    deskEmpty(W);
    if (s === 'open') { focusW(W); reveal(W); } else if (W === activeW) { W.win.classList.remove('active'); W.task.setAttribute('aria-pressed', 'false'); activeW = null; nextActive(); }
  }
  // with every window minimized or closed the desktop icons show, on every page and on a phone too
  function deskEmpty(W) {
    // the "About Pepecoin Hub" window at the bottom: when a phone closes the page's own windows, it is tucked
    // into the taskbar as well, so the icons are not stuck behind it (opened again by hand, it stays open)
    var main = false, foot = null;
    wins.forEach(function (w) { if (w.host.closest('footer')) foot = w; else if (w.state === 'open' && !w.host.closest('[hidden]')) main = true; });
    if (!main && W && W !== foot && foot && foot.state === 'open' && window.innerWidth < 760) { setState(foot, 'min'); return; }
    var any = main || !!(foot && foot.state === 'open');
    if (!any && !root.classList.contains('desk-empty') && window.innerWidth < 760) window.scrollTo(0, 0);
    root.classList.toggle('desk-empty', !any);
  }
  function toggleMax(W) {
    var m = !W.host.classList.contains('is-max');
    if (m && maxW && maxW !== W) toggleMax(maxW);
    W.host.classList.toggle('is-max', m);
    root.classList.toggle('has-max', m);
    W.maxBtn.setAttribute('aria-pressed', String(m));
    maxW = m ? W : null;
    if (m) focusW(W);
  }
  function sync(W) {
    var hidden = !!W.host.closest('[hidden]'), th = hidden || W.state === 'closed';
    if (W.task.hidden !== th) W.task.hidden = th;
    W.task.classList.toggle('is-min', W.state === 'min');
    if (W.li) { if (W.li.hidden !== hidden) W.li.hidden = hidden; W.li.querySelector('button').setAttribute('data-state', W.state); }
  }
  function arrangeAll() {
    try { sessionStorage.removeItem('pondos-pos-' + PAGE); } catch (e) {}
    wins.forEach(function (W) { W.x = W.y = 0; W.host.style.transform = ''; if (W.state !== 'open') { W.state = 'open'; W.host.classList.remove('is-min', 'is-closed'); } sync(W); });
    if (maxW) toggleMax(maxW);
    window.scrollTo({ top: 0, behavior: REDUCE ? 'auto' : 'smooth' });
    if (wins[0]) focusW(wins[0]);
  }
  function menuBar(W) {
    // File / View / Receipts / Help, each a small drop-down
    var mb = el('div', { class: 'win-menu', role: 'menubar' });
    var receipts = function () { var r = null; wins.forEach(function (w) { if (!r && (/^receipts\.log/.test(w.title) || w.host.id === 'receipts' || w.host.getAttribute('aria-labelledby') === 'sources')) r = w; }); return r; };
    var MENUS = [
      ['File', [['Minimize', function () { setState(W, 'min'); }], ['Close', function () { setState(W, 'closed'); }]]],
      ['View', [['Maximize / restore', function () { toggleMax(W); }], ['Arrange all windows', arrangeAll], ['Light or dark mode', function () { if (themeBtn) themeBtn.click(); }]]],
      ['Receipts', [['Open the sources', function () { if (book && (book.reveal('#sources') || book.reveal('#src'))) return; var r = receipts(); if (r) setState(r, 'open'); }], ['Report a mistake', 'https://github.com/PepecoinHub/pepecoinhub.github.io/issues/new?template=correction.yml']]],
      ['Help', [['Which frog is which?', 'which-pepecoin.html'], ['Glossary (Fren-to-English)', 'glossary.html'], ['About PondOS', aboutOS]]]
    ];
    MENUS.forEach(function (m) {
      var wrap = el('div', { class: 'wm' });
      var b = el('button', { type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, '<u>' + m[0].charAt(0) + '</u>' + m[0].slice(1));
      var ul = el('div', { class: 'wm-list', role: 'menu', hidden: '' });
      m[1].forEach(function (it) {
        var x = typeof it[1] === 'string' ? el('a', { href: it[1], role: 'menuitem' }, it[0]) : el('button', { type: 'button', role: 'menuitem' }, it[0]);
        if (typeof it[1] === 'function') x.addEventListener('click', function () { closeMenus(); it[1](); });
        ul.appendChild(x);
      });
      b.addEventListener('click', function (e) { e.stopPropagation(); var o = ul.hidden; closeMenus(); ul.hidden = !o; b.setAttribute('aria-expanded', String(o)); });
      wrap.appendChild(b); wrap.appendChild(ul); mb.appendChild(wrap);
    });
    return mb;
  }
  function closeMenus() { document.querySelectorAll('.wm-list:not([hidden])').forEach(function (u) { u.hidden = true; u.previousSibling.setAttribute('aria-expanded', 'false'); }); }
  document.addEventListener('click', closeMenus);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenus(); if (maxW) toggleMax(maxW); } });

  function windowize(host, opts) {
    opts = opts || {};
    var body = el('div', { class: 'win-body' });
    Array.prototype.slice.call(host.classList).forEach(function (c) { if (c !== 'in') body.classList.add(c); });
    while (host.firstChild) body.appendChild(host.firstChild);
    host.className = 'win-host';
    host.removeAttribute('style');
    var title = opts.title || winTitle(host, body);
    // the window's icon is its first picture, so the taskbar buttons are told apart at a glance
    var pic = body.querySelector('img:not([src$=".svg"])');
    var iconSrc = opts.icon ? ico(opts.icon) : body.classList.contains('hero') ? ico('internet') : pic ? icoFrom(pic.getAttribute('src')) : ico((APP[PAGE] || ['', 'pep-logo'])[1]);
    host.classList.add('wide'); // every window takes the full width: the pages' inner layouts need it
    var win = el('div', { class: 'win' });
    var bar = el('div', { class: 'win-bar' }, '<img src="' + iconSrc + '" alt="" width="16" height="16" loading="lazy"><span class="win-t">' + esc(title) + '</span>' +
      '<span class="win-ctl"><button type="button" class="w-min" title="Minimize">' + ICO.min + '<span class="sr">Minimize ' + esc(title) + '</span></button>' +
      '<button type="button" class="w-max" aria-pressed="false" title="Maximize">' + ICO.max + '<span class="sr">Maximize ' + esc(title) + '</span></button>' +
      '<button type="button" class="w-x" title="Close">' + ICO.x + '<span class="sr">Close ' + esc(title) + '</span></button></span>');
    win.appendChild(bar);
    var W = { host: host, win: win, bar: bar, body: body, title: title, x: 0, y: 0, state: 'open' };
    if (opts.menu) win.appendChild(menuBar(W));
    win.appendChild(body);
    if (opts.status != null) { W.status = el('div', { class: 'win-status' }, '<span>' + opts.status + '</span><span class="st-r"></span>'); win.appendChild(W.status); }
    host.appendChild(win);
    W.maxBtn = bar.querySelector('.w-max');
    var short = title.split(' - ')[0];
    W.task = el('button', { type: 'button', class: 'task', 'aria-pressed': 'false', title: title }, '<img src="' + iconSrc + '" alt="" width="16" height="16" loading="lazy"><span>' + esc(short) + '</span>');
    W.task.addEventListener('click', function () {
      if (W.state !== 'open') setState(W, 'open');
      else if (W === activeW && inView(W)) setState(W, 'min');
      else { focusW(W); reveal(W); }
    });
    if (tasks) tasks.appendChild(W.task);
    if (winList) {
      W.li = el('li', null, '<button type="button" data-state="open"><img src="' + iconSrc + '" alt="" width="16" height="16" loading="lazy"><span>' + esc(title) + '</span></button>');
      W.li.querySelector('button').addEventListener('click', function () { setOpen(false); setState(W, 'open'); });
      winList.appendChild(W.li);
    }
    bar.querySelector('.w-min').addEventListener('click', function () { setState(W, 'min'); });
    W.maxBtn.addEventListener('click', function () { toggleMax(W); });
    bar.querySelector('.w-x').addEventListener('click', function () {
      setState(W, 'closed');
      if (!closedHint) { closedHint = true; try { localStorage.setItem('pondos-closed-hint', '1'); } catch (e) {} balloon('Window closed', 'Closed windows wait in Start ▸ Windows on this page. Nothing on the chain was harmed.', 'gif-040'); }
    });
    bar.addEventListener('dblclick', function (e) { if (!e.target.closest('button')) toggleMax(W); });
    win.addEventListener('pointerdown', function () { if (activeW !== W) focusW(W); });
    drag(W);
    W.idx = wins.length;
    try { var pos = JSON.parse(sessionStorage.getItem('pondos-pos-' + PAGE) || '{}')[W.idx]; if (pos && window.innerWidth >= 760) { W.x = pos[0]; W.y = pos[1]; host.style.transform = 'translate(' + pos[0] + 'px,' + pos[1] + 'px)'; } } catch (err) {}
    wins.push(W);
    return W;
  }

  // drag a window by its title bar; it leaves its place in the layout and floats where it is dropped
  function drag(W) {
    W.bar.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button') || W.host.classList.contains('is-max') || window.innerWidth < 760) return;
      e.preventDefault();
      var sx = e.clientX, sy = e.clientY, ox = W.x, oy = W.y, r = W.host.getBoundingClientRect();
      var baseL = r.left - ox, baseT = r.top + window.scrollY - oy;
      W.bar.setPointerCapture(e.pointerId);
      W.host.classList.add('dragging');
      var mv = function (ev) {
        var nx = ox + ev.clientX - sx, ny = oy + ev.clientY - sy;
        nx = Math.min(Math.max(nx, 90 - r.width - baseL), window.innerWidth - 90 - baseL);
        ny = Math.max(ny, -baseT);
        W.x = nx; W.y = ny;
        W.host.style.transform = 'translate(' + Math.round(nx) + 'px,' + Math.round(ny) + 'px)';
      };
      var up = function () {
        W.host.classList.remove('dragging');
        try { var all = JSON.parse(sessionStorage.getItem('pondos-pos-' + PAGE) || '{}'); all[W.idx] = [Math.round(W.x), Math.round(W.y)]; sessionStorage.setItem('pondos-pos-' + PAGE, JSON.stringify(all)); } catch (err) {}
        W.bar.removeEventListener('pointermove', mv); W.bar.removeEventListener('pointerup', up); W.bar.removeEventListener('pointercancel', up);
      };
      W.bar.addEventListener('pointermove', mv); W.bar.addEventListener('pointerup', up); W.bar.addEventListener('pointercancel', up);
    });
  }

