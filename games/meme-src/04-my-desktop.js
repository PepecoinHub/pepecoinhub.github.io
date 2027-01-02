  // ---------- my desktop (owner, 27 Dec 2026): every fren picks what stands on it, Discord or guest ----------
  // Throw an icon away (drag it to the Recycle Bin, or right-click / long press), bring it back, pin favourites on top, or send
  // anything from the Start menu to the desktop. Ready-made sets and the full list of icons: part-walls.js, tab Icons.
  // Kept in this browser ('pondos-mydesk'). Only the changes are saved, so an icon that joins PondOS later shows up for everybody.
  // off = taken off, bin = the ones thrown away by hand (they lie in the Recycle Bin), add = extra shortcuts, fav = favourites,
  // ord = the order a fren made, 'row>key' (a fren asked for it, 29 Dec 2026).
  var MD_STORE = 'pondos-mydesk', MD_STAY = ['#lan', '#guide', '#walls', '#bin'], MD_FAVS = 8;
  var md = { off: [], add: [], fav: [], bin: [], ord: [] }, mdBase = [], mdReady = false, mdMove = function (fn) { fn(); }, mdBind = function () {}, mdLineUp = function () {}, mdPlaces = function () { return '{}'; }, mdTrial = null;
  try {
    var mdSaved = JSON.parse(localStorage.getItem(MD_STORE) || '{}');
    ['off', 'add', 'fav', 'bin', 'ord'].forEach(function (k) { if (Array.isArray(mdSaved[k])) md[k] = mdSaved[k].filter(function (x, i, l) { return typeof x === 'string' && x.length < 60 && l.indexOf(x) === i; }).slice(0, 120); });
  } catch (e) {}
  // everything that can stand on the desktop: [key for openAny(), name, icon, group]. The desktop's own icons are added to it below.
  var MD_ALL = [];
  function mdCatalog() {
    if (MD_ALL.length) return MD_ALL;
    var seen = {}, put = function (k, n, i, g) { if (!seen[k]) { seen[k] = 1; MD_ALL.push([k, n, i, g]); } };
    var home = function (k) { for (var i = 0; i < mdBase.length; i++) if (mdBase[i].key === k) put(k, mdBase[i].name, mdBase[i].icon, 'x'); };
    var G = 'Games', L = 'Pond life', C = 'Community', P = 'PEP: facts and numbers', S = 'PondOS';
    var own = function (k, g) { mdBase.forEach(function (b) { if (b.key === k) put(k, b.name, b.icon, g); }); };
    ['#wp', '#curling', '#golf', '#king', '/pepboy/', '#games', '#frenarcade'].forEach(function (k) { own(k, G); });
    put('#frog', 'Frogageddon', 'pondwars', G); put('#paint', 'PEPaint', 'pepaint', G); put('#boards', 'Board games', 'pond-playground', G);
    put('yeet', 'Yeet the PEP', 'yeet', G); put('sweeper', 'Pepe Sweeper', 'pepesweeper', G); put('#fud', 'FUD Invaders', 'gif-008-still', G);
    put('#snake', 'PEP Snake', 'gif-027-still', G); put('miner', 'Pepe Miner', 'pickaxe', G);
    if (GOLDHOOK) put('goldhook', 'Pepe Gold Hook', 'goldhook', G);
    if (GOCHI) put('gochi', 'PepeGochi', 'pep-logo', G);
    ['#lan', '#bulletin', '#gazette', '#tv', '#ads'].forEach(function (k) { own(k, L); });
    put('news', 'What’s new', 'news', L); put('mail', 'Frog Mail', 'frog-mail', L); put('leaders', 'Leaders', 'leaders', L);
    if (FREN) put('passport', 'Fren Passport', 'passport', L);
    ['#spotted', '#shop', '#haze', '#kraken', '#twitter', '#reddit', '#discord'].forEach(function (k) { own(k, C); });
    own('#nerds', P); put('#addr', 'AddressCheck.exe', 'pepe-search', P);
    NAV.forEach(function (g) { g[1].forEach(function (p) { put('page:' + p[0], p[1], p[3], P); }); });
    ['#guide', '#logon', './', '#find', '#walls', '#mail', '#bin'].forEach(function (k) { own(k, S); });
    put('notify', 'Notifications', 'alarm-still', S); put('tipsapp', 'Did you know?', 'gif-071-still', S); put('#tip', 'About me', 'night-shift', S);
    mdBase.forEach(function (b) { home(b.key); });   // an icon nobody sorted yet still gets a place in the list
    MD_ALL.forEach(function (x) { if (x[3] === 'x') x[3] = S; });
    return MD_ALL;
  }
  function mdIco(i) { return /[\/.]/.test(i) ? i : ico(i); }   // a name from ico(), or the picture itself
  function mdNote(title, text, it) { var t = balloon(title, text, 'pep-logo'); t.querySelector('img').src = mdIco(it[2]); return t; }
  function mdItem(k) { return mdCatalog().filter(function (x) { return x[0] === k; })[0] || null; }
  function mdIsBase(k) { return mdBase.some(function (b) { return b.key === k; }); }
  function mdOn(k) { return MD_STAY.indexOf(k) >= 0 ? true : mdIsBase(k) ? md.off.indexOf(k) < 0 : md.add.indexOf(k) >= 0; }
  function mdFav(k) { return md.fav.indexOf(k) >= 0 && mdOn(k); }
  function mdDrop(list, k) { var i = md[list].indexOf(k); if (i >= 0) md[list].splice(i, 1); }
  function mdCopy() { return JSON.parse(JSON.stringify(md)); }
  // save, put the icons where they belong, tell the open windows. false = this browser would not keep it (a private window)
  function mdSave(fresh) {
    var kept = true;
    if (mdTrial) mdTrialOff();   // a change of one's own while looking at a preview: that desktop is the fren's now
    try { if (md.off.length + md.add.length + md.fav.length + md.bin.length + md.ord.length) localStorage.setItem(MD_STORE, JSON.stringify(md)); else localStorage.removeItem(MD_STORE); } catch (e) { kept = false; }
    if (fresh) { mdLineUp(); mdLay(); } else mdMove(mdLay);
    ['walls', 'bin'].forEach(function (a) { if (apps[a] && apps[a].desk) apps[a].desk(); });
    return kept;
  }
  function mdShow(k, on, thrown) {
    if (!mdItem(k) || (!on && MD_STAY.indexOf(k) >= 0)) return false;
    mdDrop('off', k); mdDrop('add', k); mdDrop('bin', k);
    if (on) { if (!mdIsBase(k)) md.add.push(k); } else { mdDrop('fav', k); if (mdIsBase(k)) md.off.push(k); if (thrown) md.bin.push(k); }
    return mdSave();
  }
  function mdStar(k, on) {
    mdDrop('fav', k);
    if (on) { if (md.fav.length >= MD_FAVS) { balloon('Favourites are full', MD_FAVS + ' fit in the top row. Take one out first.', 'walls-folder'); mdSave(); return false; } if (!mdOn(k)) { mdDrop('off', k); mdDrop('bin', k); if (!mdIsBase(k)) md.add.push(k); } md.fav.push(k); }
    return mdSave();
  }
  function mdThrow(k) {
    var it = mdItem(k); if (!it || mdShow(k, false, true) === false && mdOn(k)) return;
    var t = balloon(esc(it[1]) + ' is in the Recycle Bin', 'Changed your mind? Open the bin and press Restore.', 'recycle-bin');
    t.classList.add('is-link');
    t.addEventListener('click', function (e) { if (e.target.closest('button')) return; t.remove(); paperHands(); });
  }
  function mdSend(k) {
    var it = mdItem(k); if (!it) return;
    mdShow(k, true); mdNote(esc(it[1]) + ' is on your desktop', 'It stays there every time you come back.', it);
  }
  // ready-made desktops: the keys that stand on it (the four that always stay come along by themselves)
  var MD_SETS = [
    ['classic', 'Classic', 'everything, the way the pond made it', 'pep-logo', null],
    ['gamer', 'Gamer', 'all the games in reach, the rest is one Start away', 'games-folder', ['#logon', '#wp', '#curling', '#golf', '#king', '#bulletin', '/pepboy/', '#games', '#frenarcade', '#frog', '#paint', '#boards', 'yeet', 'sweeper', 'miner', 'goldhook', 'gochi', 'leaders']],
    ['nerd', 'Nerd', 'price, charts, whales and mining', 'nerds-folder', ['./', '#nerds', '#find', '#kraken', '#haze', 'page:price', 'page:calculator', 'page:rich-list', 'page:network', 'page:supply', 'page:mining', 'page:wallets', '#addr']],
    ['socials', 'Socials', 'chat, news and the places where frens meet', 'discord', ['#logon', '#bulletin', '#spotted', '#twitter', '#reddit', '#discord', '#haze', '#mail', 'mail', '#gazette', 'passport', 'leaders', '#shop']],
    ['clean', 'Clean desk', 'just the wallpaper and what you add yourself', 'walls-folder', []]
  ];
  function mdUse(id) {
    var s = MD_SETS.filter(function (x) { return x[0] === id; })[0]; if (!s) return;
    var all = s[4], fav = md.fav;
    md = { off: [], add: [], fav: [], bin: [], ord: [] };
    if (all) {
      mdBase.forEach(function (b) { if (all.indexOf(b.key) < 0 && MD_STAY.indexOf(b.key) < 0) md.off.push(b.key); });
      md.add = all.filter(function (k) { return !mdIsBase(k) && mdItem(k); });
    }
    md.fav = fav.filter(mdOn);
  }
  // A ready-made desktop is only shown first (owner, 27 Dec 2026): the windows step aside, the icons stand the new way and a bar asks
  // "Keep it" or "Go back". Nothing is written before Keep it, so a reload in the middle brings the old desktop back too.
  function mdTry(id) {
    var s = MD_SETS.filter(function (x) { return x[0] === id; })[0], now = mdNow();
    if (!s || mdTrial || now === id) return false;
    var bar = el('div', { class: 'desk-ask', role: 'dialog', 'aria-label': 'Preview: ' + s[1] }, '<img src="' + ico(s[3]) + '" alt="" width="32" height="32"><p><b>' + s[1] + '</b> <span>Just a preview, nothing is saved yet.' + (now ? '' : ' Keep it replaces the icons you picked yourself.') + '</span></p>' +
      '<div class="app-row"><button type="button" class="app-btn desk-no">↩ Go back</button><button type="button" class="app-btn go desk-yes">✓ Keep it</button></div>');
    mdTrial = { md: mdCopy(), places: mdPlaces(), bar: bar, y: window.scrollY, name: s[1] };
    mdUse(id); mdLineUp(true); root.classList.add('desk-try'); mdLay();
    document.body.appendChild(bar); window.scrollTo(0, 0);
    bar.querySelector('.desk-yes').addEventListener('click', function () { mdTryEnd(true); });
    bar.querySelector('.desk-no').addEventListener('click', function () { mdTryEnd(false); });
    bar.querySelector('.desk-yes').focus({ preventScroll: true });
    return true;
  }
  function mdTrialOff() { mdTrial.bar.remove(); if (mdTrial.pane) mdTrial.pane.remove(); mdTrial = null; root.classList.remove('desk-try', 'desk-arr'); }
  function mdTryEnd(keep) {
    var t = mdTrial; if (!t) return;
    if (keep && t.arr) mdOrder();
    mdTrialOff();
    if (!keep) { md = t.md; mdLay(); mdPlaces(t.places); window.scrollTo(0, t.y); return; }
    var kept = mdSave(true);
    if (apps.walls) apps.walls.close();
    if (t.arr) window.scrollTo(0, 0);
    balloon(t.arr ? 'Your icons, your order' : t.name + ' is your desktop now', kept ? t.arr ? 'They stand like this every time you come back.' : 'Everything else is still in the Start menu. Another one: Personalize, Icons.' : 'This browser would not save it (a private window?). It goes back when you leave.', 'walls-folder');
  }
  document.addEventListener('keydown', function (e) { if (mdTrial && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); mdTryEnd(false); } }, true);
  function mdNow() {   // which ready-made set is this? '' = the fren's own
    for (var i = 0; i < MD_SETS.length; i++) {
      var all = MD_SETS[i][4], same = mdCatalog().every(function (x) { return mdOn(x[0]) === (MD_STAY.indexOf(x[0]) >= 0 || (all ? all.indexOf(x[0]) >= 0 : mdIsBase(x[0]))); });
      if (same) return MD_SETS[i][0];
    }
    return '';
  }
  // what the Personalize window (part-walls.js) needs from here
  var DESK = { ico: mdIco, sets: MD_SETS, stay: MD_STAY, all: mdCatalog, on: mdOn, fav: mdFav, show: mdShow, star: mdStar, look: mdTry, now: mdNow, arrange: mdArrange, lay: function () { mdMove(mdLay); } };
  // ---- putting the icons in their places ----
  function mdAddBase(li, group) {   // called for every icon PondOS puts on the desktop, in order
    var a = li.querySelector('a'), im = a.querySelector('img');
    mdBase.push({ key: a.getAttribute('href'), name: a.getAttribute('data-id'), icon: im.getAttribute('src'), li: li, home: group });
    MD_ALL = [];
  }
  var mdMine = {};   // the shortcuts a fren added: key -> li
  function mdMake(k) {
    var it = mdItem(k); if (!it) return null;
    if (mdMine[k]) return mdMine[k];
    var li = el('li', { class: 'desk-mine' });
    var a = el('a', { href: k.indexOf('page:') === 0 ? href(k.slice(5)) : '#', 'data-id': 'my ' + k, 'data-key': k }, '<img src="' + mdIco(it[2]) + '" alt="" width="40" height="40"><span>' + esc(it[1]) + '</span>');
    li.appendChild(a); mdBind(a);
    return (mdMine[k] = li);
  }
  function mdKey(a) { return a.getAttribute('data-key') || a.getAttribute('href'); }
  // ---- the order of the icons ----
  var MD_ROWS = ['top', 'low', 'mid', 'corner'], MD_LI = '.desk .icons > li, .desk-corner > li';
  function mdRowOf(ul) { if (ul.classList.contains('desk-mid')) return 'mid'; if (ul.classList.contains('desk-corner')) return 'corner'; var g = ul.closest('.icon-group'), m = g && /\bg-(\w+)/.exec(g.className); return m ? m[1] : 'top'; }
  // which icon stands in which row. One that nobody moved (or that joined PondOS later) comes after the icon it always followed
  function mdRows(ord) {
    var rows = { top: [], low: [], mid: [], corner: [] }, at = {}, prev = {};
    ord.forEach(function (x) { var i = x.indexOf('>'), g = x.slice(0, i), k = x.slice(i + 1); if (MD_ROWS.indexOf(g) >= 0 && !at[k] && (mdIsBase(k) || md.add.indexOf(k) >= 0)) { rows[g].push(k); at[k] = g; } });
    mdBase.forEach(function (b) {
      var g = mdRowOf(b.home), p = prev[g]; prev[g] = b.key; if (at[b.key]) return;
      var to = p ? at[p] : g; rows[to].splice(p ? rows[to].indexOf(p) + 1 : 0, 0, b.key); at[b.key] = to;
    });
    md.add.forEach(function (k) { if (!at[k]) { rows.top.push(k); at[k] = 'top'; } });
    return rows;
  }
  function mdOrder() {   // the desktop as it stands now is the order; back to the pond's own order = nothing to remember
    var ord = [], fav = [], was = [], rows = mdRows([]);
    document.querySelectorAll(MD_LI).forEach(function (li) { var a = li.querySelector('a'); if (!a) return; if (li.closest('.g-fav')) fav.push(mdKey(a)); else ord.push(mdRowOf(li.parentNode) + '>' + mdKey(a)); });
    MD_ROWS.forEach(function (g) { rows[g].forEach(function (k) { if (fav.indexOf(k) < 0) was.push(g + '>' + k); }); });
    md.fav = fav; md.ord = ord.slice().sort().join() === was.slice().sort().join() && MD_ROWS.every(function (g) { var f = function (x) { return x.indexOf(g + '>') === 0; }; return ord.filter(f).join() === was.filter(f).join(); }) ? [] : ord;
  }
  function mdCanGo(li, t) { return !t.closest('.g-fav') || !!li.closest('.g-fav') || t.parentNode.children.length < MD_FAVS; }   // the favourites row takes 8
  function mdFixed(li) { return li.classList.contains('bin-li') && window.innerWidth > 1100; }   // on a computer the bin keeps its corner
  function mdUnder(x, y, not) {   // the icon under the mouse or the finger
    var hit = null;
    document.querySelectorAll(MD_LI).forEach(function (li) { if (hit || li === not || li.hidden || mdFixed(li)) return; var a = li.querySelector('a'), r = (a && a.style.transform ? a : li).getBoundingClientRect(); if (r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) hit = li; });
    return hit;
  }
  // a mouse let go of an icon on top of another one: it takes that place and the rest move up
  function mdPlaceAt(li, t, after) {
    if (!mdCanGo(li, t)) { balloon('Favourites are full', MD_FAVS + ' fit in the top row. Take one out first.', 'walls-folder'); return; }
    mdMove(function () { t.parentNode.insertBefore(li, after ? t.nextSibling : t); });
    mdOrder(); mdSave();
  }
  // Change the order: the windows step aside like in a preview, every icon can be dragged (a finger too) and the others make room.
  // A sheet of glass lies over the desktop and does the feeling, so the icon under the finger may change its place in the page meanwhile.
  function mdArrange() {
    if (mdTrial) return;
    var bar = el('div', { class: 'desk-ask desk-order', role: 'dialog', 'aria-label': 'Change the order of the icons' }, '<img src="' + ico('walls-folder') + '" alt="" width="32" height="32"><p><b>Change the order</b> <span>Drag an icon where you want it. The others make room.</span></p>' +
      '<div class="app-row"><button type="button" class="app-btn desk-no">↩ Go back</button><button type="button" class="app-btn desk-old">Original</button><button type="button" class="app-btn go desk-yes">✓ Done</button></div>');
    var pane = el('div', { class: 'desk-pane' });
    mdTrial = { md: mdCopy(), places: mdPlaces(), bar: bar, pane: pane, y: window.scrollY, arr: true };
    mdLineUp(true); root.classList.add('desk-try', 'desk-arr'); mdLay();
    document.body.appendChild(pane); document.body.appendChild(bar); window.scrollTo(0, 0);
    bar.querySelector('.desk-yes').addEventListener('click', function () { mdTryEnd(true); });
    bar.querySelector('.desk-no').addEventListener('click', function () { mdTryEnd(false); });
    bar.querySelector('.desk-old').addEventListener('click', function () { md.ord = []; mdLay(); });
    var li = null, ghost = null, gx = 0, gy = 0, px = 0, py = 0, pan = 0, run = 0, id = null;
    var room = function () {
      var t = mdUnder(px, py, null);
      if (!t) {   // the empty end of a row
        document.querySelectorAll('.desk .icons, .desk-corner').forEach(function (ul) { var r = ul.getBoundingClientRect(), last = ul.lastElementChild; if (!t && last && last !== li && !mdFixed(last) && r.width && px >= r.left && px <= r.right && py >= r.top && py <= r.bottom && py >= last.getBoundingClientRect().top) t = last; });
        if (!t || !mdCanGo(li, t)) return;
        t.parentNode.appendChild(li); return;
      }
      if (t === li || !mdCanGo(li, t)) return;
      var r = t.getBoundingClientRect(), after = t.parentNode === li.parentNode ? !!(li.compareDocumentPosition(t) & 4) : px > r.left + r.width / 2;
      t.parentNode.insertBefore(li, after ? t.nextSibling : t);
    };
    var follow = function () { ghost.style.transform = 'translate(' + Math.round(px - gx) + 'px,' + Math.round(py - gy) + 'px)'; };
    var edge = function () {   // near the top or the bottom the page rolls along
      run = 0; if (!li) return;
      var low = bar.getBoundingClientRect().top, v = py < 60 ? -7 : py > low - 40 ? 7 : 0;
      if (v) { var y = window.scrollY; window.scrollBy(0, v); if (window.scrollY !== y) room(); }
      run = requestAnimationFrame(edge);
    };
    var drop = function () { cancelAnimationFrame(run); if (ghost) ghost.remove(); if (li) li.classList.remove('is-gap'); li = ghost = id = null; };
    pane.addEventListener('pointerdown', function (e) {
      if (id !== null || e.button) return;
      e.preventDefault(); id = e.pointerId; px = e.clientX; py = pan = e.clientY; try { pane.setPointerCapture(id); } catch (err) {}
      li = mdUnder(px, py, null); if (!li) return;
      var a = li.querySelector('a'), r = a.getBoundingClientRect(), c = a.cloneNode(true); gx = px - r.left; gy = py - r.top;
      c.removeAttribute('href'); c.removeAttribute('data-id');
      ghost = el('div', { class: 'icons desk-ghost' }); ghost.style.width = r.width + 'px'; ghost.appendChild(c); pane.appendChild(ghost); li.classList.add('is-gap');
      follow(); run = requestAnimationFrame(edge);
    });
    pane.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      px = e.clientX; py = e.clientY;
      if (li) { follow(); room(); } else { window.scrollBy(0, pan - py); pan = py; }
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { pane.addEventListener(n, function (e) { if (e.pointerId === id) drop(); }); });
    bar.querySelector('.desk-yes').focus({ preventScroll: true });
  }
  document.addEventListener('keydown', function (e) {   // without a mouse: Tab to an icon, the arrows move it
    if (!mdTrial || !mdTrial.arr) return;
    var a = document.activeElement, li = a && a.closest && a.closest(MD_LI); if (!li || !/^(Arrow(Left|Right|Up|Down)|Enter)$/.test(e.key)) return;
    e.preventDefault(); e.stopPropagation(); if (e.key === 'Enter' || mdFixed(li)) return;
    var back = /Left|Up/.test(e.key), t = li; do { t = back ? t.previousElementSibling : t.nextElementSibling; } while (t && t.hidden);
    if (t && !mdFixed(t)) { t.parentNode.insertBefore(li, back ? t : t.nextSibling); a.focus(); }
  }, true);
  function mdLay() {
    if (!mdReady) return;
    var desk = document.querySelector('.desk'), groups = desk.querySelector('.icon-groups'), topUl = desk.querySelector('.g-top .icons'), wide = window.innerWidth > 1100;
    var favs = md.fav.filter(mdOn), box = desk.querySelector('.g-fav');
    if (favs.length && !box) { box = el('div', { class: 'icon-group g-fav' }, '<p class="icon-group-name">⭐ My favourites</p><ul class="icons"></ul>'); groups.insertBefore(box, groups.firstChild); }
    var li = {};
    mdBase.forEach(function (b) { li[b.key] = b.li; b.li.hidden = !mdOn(b.key); });
    Object.keys(mdMine).forEach(function (k) { if (md.add.indexOf(k) < 0) mdMine[k].remove(); });
    md.add.forEach(function (k) { var x = mdMake(k); if (x) li[k] = x; });
    var rows = mdRows(md.ord), rowUl = { top: topUl }, home = {};
    mdBase.forEach(function (b) { home[b.key] = mdRowOf(b.home); rowUl[home[b.key]] = b.home; });
    MD_ROWS.forEach(function (g) { rows[g].forEach(function (k) { if (li[k] && favs.indexOf(k) < 0) (rowUl[g] || topUl).appendChild(li[k]); }); });
    if (box) { var ul = box.querySelector('.icons'); favs.forEach(function (k) { if (li[k]) ul.appendChild(li[k]); }); if (!favs.length) box.remove(); }
    // a row without icons leaves no gap
    document.querySelectorAll('.desk .icon-group').forEach(function (g) { g.classList.toggle('is-none', !g.querySelector('li:not([hidden])')); });
    // a computer: what does not fit in the strip on the left goes to the row at the bottom of the screen
    var dock = document.querySelector('.desk-mid');
    if (wide && dock) {
      var spare = rows.top.concat(rows.low).filter(function (k) { return li[k] && favs.indexOf(k) < 0 && mdOn(k) && !/^(top|low)$/.test(home[k] || ''); }), room = groups.clientHeight;
      var need = function () { var h = 0; groups.querySelectorAll('.icon-group').forEach(function (g) { h += g.offsetHeight; }); return h; };
      while (spare.length && need() > room) dock.appendChild(li[spare.pop()]);
    }
  }
  // ---- the menu of an icon: right-click with a mouse, long press on a phone ----
  function mdMenu(a, x, y) {
    var k = mdKey(a), it = mdItem(k); if (!it) return false;
    var stay = MD_STAY.indexOf(k) >= 0, fav = mdFav(k);
    showCtx([['Open', function () { openAny(k); }], null,
      [fav ? '☆ Take out of favourites' : '⭐ Add to favourites', function () { mdStar(k, !fav); }],
      stay ? ['This one always stays', null] : ['🗑️ Move to Recycle Bin', function () { mdThrow(k); }], null,
      ['↕ Change the order…', mdArrange], ['Add or remove icons…', function () { wallsApp('icons'); }]], x, y);
    return true;
  }
  function mdStartMenu(b, x, y) {   // the same in the Start menu: send it to the desktop
    var k = b.getAttribute('data-sc'), it = mdItem(k); if (!it) return false;
    var on = mdOn(k), stay = MD_STAY.indexOf(k) >= 0;
    showCtx([['Open', function () { b.click(); }], null,
      !on ? ['🖥️ Send to desktop', function () { mdSend(k); }] : stay ? ['Always on your desktop', null] : ['🗑️ Remove from desktop', function () { mdThrow(k); }],
      [mdFav(k) ? '☆ Take out of favourites' : '⭐ Favourite on my desktop', function () { var f = mdFav(k); if (mdStar(k, !f) !== false && !f) mdNote(esc(it[1]) + ' is a favourite', 'It stands in the top row of your desktop.', it); }]], x, y, true);
    return true;
  }
  // A long press opens the menu on a touch screen. The browser's own menu stays away, and the finger coming up does not open the icon.
  function mdHold(sel, menu) {
    var t = 0, sx = 0, sy = 0, held = null, up = 0;
    var stop = function () { clearTimeout(t); t = 0; };
    document.addEventListener('pointerdown', function (e) {
      stop(); held = null;
      var a = e.pointerType !== 'mouse' && e.target.closest && e.target.closest(sel); if (!a) return;
      sx = e.clientX; sy = e.clientY;
      t = setTimeout(function () { t = 0; if (menu(a, sx, sy)) { held = a; if (navigator.vibrate) try { navigator.vibrate(15); } catch (err) {} } }, 480);
    }, true);
    document.addEventListener('pointermove', function (e) { if (t && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 12) stop(); }, true);
    document.addEventListener('pointerup', function () { up = Date.now(); }, true);
    ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, stop, true); });
    document.addEventListener('click', function (e) { if (held && Date.now() - up < 400) { e.preventDefault(); e.stopPropagation(); } held = null; }, true);   // that click can land on the menu itself
    document.addEventListener('contextmenu', function (e) {
      // Android sends its own long press a moment after ours, and by then the finger is on the menu that just opened (owner's phone, 28 Dec 2026)
      if (held) { e.preventDefault(); e.stopPropagation(); return; }
      var a = e.target.closest && e.target.closest(sel); if (!a) return;
      if (e.pointerType === 'touch' || t) { e.preventDefault(); return; }
      var r = a.getBoundingClientRect(), key = !e.clientX && !e.clientY;   // the menu key of a keyboard has no place
      if (menu(a, key ? r.left + 20 : e.clientX, key ? r.bottom : e.clientY)) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }
