  // PondOS: the header is a taskbar at the bottom of the screen. Start opens every page,
  // the middle shows one button per window on this page, the tray holds price, mode, theme and clock.
  var top = document.querySelector('header.top');
  var setOpen = function () {}, themeBtn = null;
  // Wallpapers: the list and what this fren picked live in boot.js (POND_WALLS); the living sky further down draws the clock ones.
  var markWall = function () {}, sky = null;
  // the season (boot.js decides it: Pepmas 1-26 Dec, Frog Year's Eve 27 Dec - 1 Jan, ?season= to preview)
  var SEASON = document.documentElement.classList.contains('season-pepmas') ? 'pepmas' : document.documentElement.classList.contains('season-nye') ? 'nye' : '';
  // the Pepmas pieces (home page, Start menu, the drop) change with it by themselves on 27 December (owner, 2026-12-22)
  var NYE = SEASON === 'nye', PM_PIC = NYE ? 'avatar-assets/layers/special_party.webp' : 'img/pepmas-santa.webp';
  // Frog Year's Eve: one fuse instead of the strings of bulbs (owner, 27 Dec 2026). It burns from 27 December to midnight of
  // New Year, the visitor's clock; then the rocket at its end goes up (32-pepmas-season.js sets --nye-p and launches it).
  // Only the spark moves, so it is also a lot lighter than 40 blinking bulbs. docs/pepmas/scene.js has the same markup.
  var NYE_YEAR = new Date(Date.now() + 6 * 864e5).getFullYear(), NYE_ROCKET = '<svg class="nf-rocket" viewBox="0 0 40 72" width="26" height="47"><path d="M27 44v27" stroke="#b98a4e" stroke-width="3"/><path d="M8 24h20v26H8z" fill="#7a45d6"/><path d="M8 30h20v5H8zM8 40h20v5H8z" fill="#ffd54a"/><path d="M4 25 18 3l14 22z" fill="#ff5a8a"/><path d="M4 25 18 3v22z" fill="#ff8ab0"/><path d="M8 24h5v26H8z" fill="#fff" opacity=".22"/><path d="M12 50h12l2 5H10z" fill="#3b1a78"/></svg>';
  var DROP_FALL = '<i class="pm-fall" aria-hidden="true"></i>';   // the falling dots of the drop window, see .pm-fall in meme.css
  function nyeFuse(cls, tag) {
    return '<div class="nye-fuse ' + (cls || '') + '"' + (tag ? ' role="img" aria-label="' + tag + '" title="' + tag + '"' : ' aria-hidden="true"') + '><i class="nf-ash"></i><i class="nf-rope"></i><i class="nf-spark"></i>' + NYE_ROCKET +
      (/nf-days/.test(cls) ? [28, 29, 30, 31].map(function (d, i) { return '<small style="--at:' + (i + 1) / 5 + '">' + d + '</small>'; }).join('') : '') + '</div>';
  }
  var PM_ALT = NYE ? 'Pepe in a party hat with a balloon' : 'Pepe in a Santa hat with a hot cocoa', PM_ICON = NYE ? '\ud83c\udf86' : '\ud83c\udf84';
  // Pond's pick (nothing saved) changes with the season: northern lights for Pepmas, fireworks for Frog Year's Eve, else
  // the living sky. A picked wallpaper stays until the fren picks another one (owner, 22 Dec 2026).
  var WALLS = window.POND_WALLS;
  var SKY_NAMES = { auto: ['Living sky', 'follows your clock'], day: ['Summer Pepe', 'the green hill, no hat'], night: ['Night Pepe', 'over the mountains'], still: ['Still sky', 'day or night, nothing moves'] };
  function wallName(m) { var w = WALLS.of(m); return SKY_NAMES[m] ? SKY_NAMES[m][0] : w ? w[1] : ''; }
  // m: '' = Pond's pick, or a mode from boot.js. false when the browser could not keep it (private mode, full storage).
  function setWallMode(m) {
    var kept = true;
    try { if (m) localStorage.setItem('pondos-sky', m); else localStorage.removeItem('pondos-sky'); } catch (e) { kept = false; }
    var now = m || WALLS.def;
    if (sky) sky.setMode(now); else if (!WALLS.show(now)) root.classList.add(now === 'night' ? 'sky-night' : 'sky-day');
    markWall();
    return kept;
  }
  // the colours of the windows (boot.js POND_PAINTS, paint.css). A paint made for the dark switches dark windows on once; the 🌙 button still works
  function setPaint(id) {
    var p = window.POND_PAINTS.filter(function (x) { return x[0] === id; })[0], kept = true; if (!p) return false;
    if (id) root.setAttribute('data-paint', id); else root.removeAttribute('data-paint');
    try { if (id) localStorage.setItem('pondos-paint', id); else localStorage.removeItem('pondos-paint'); } catch (e) { kept = false; }
    var t = root.getAttribute('data-theme'), dark = t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    if (p[3] === 'dark' && !dark && themeBtn) themeBtn.click();
    return kept;
  }
  if (top) {
    var bar = el('div', { class: 'bar' });
    bar.innerHTML = '<button type="button" class="start" aria-expanded="false" aria-controls="nav"><img src="img/pep-logo.webp" alt="" width="22" height="22"><span>Start</span></button><div class="tasks" role="group" aria-label="Windows on this page"></div>';
    var nav = el('nav', { class: 'nav startmenu', id: 'nav', 'aria-label': 'Start menu', hidden: '' });
    // Start shows a short list; each group opens to the side (or below, on a phone)
    var GICON = ['glasses', 'pickaxe', 'charts', 'pond-playground'];
    var smMain = el('div', { class: 'sm-main' });
    var arrow = '<i class="sm-arr" aria-hidden="true">▸</i>';
    var subGroup = function (label, icon, inner, cls) {
      var g = el('div', { class: 'sm-group' + (cls ? ' ' + cls : '') });
      var b = el('button', { type: 'button', class: 'sm-item', 'aria-expanded': 'false' }, '<img src="' + ico(icon) + '" alt="" width="28" height="28"><span>' + label + '</span>' + arrow);
      var sub = el('div', { class: 'sm-sub', hidden: '' }); sub.appendChild(inner);
      var open = function (o) {
        if (o) smMain.querySelectorAll('.sm-group').forEach(function (x) { if (x !== g) { x.querySelector('.sm-sub').hidden = true; x.querySelector('.sm-item').setAttribute('aria-expanded', 'false'); } });
        sub.hidden = !o; b.setAttribute('aria-expanded', String(o));
        // computer: the list opens DOWN from its row; only if it would run under the taskbar is it lifted just enough
        sub.style.top = ''; sub.style.bottom = '';
        if (o && matchMedia('(min-width: 761px)').matches) {
          sub.style.top = '-4px'; sub.style.bottom = 'auto';
          var r = sub.getBoundingClientRect(), room = innerHeight - 46 - r.bottom;
          if (room < 0) sub.style.top = Math.max(-4 + room, 8 - b.getBoundingClientRect().top) + 'px';
        }
      };
      b.addEventListener('click', function (e) { e.stopPropagation(); open(sub.hidden); });
      g.addEventListener('mouseenter', function () { if (matchMedia('(hover: hover) and (min-width: 761px)').matches) open(true); });
      g.appendChild(b); g.appendChild(sub);
      return g;
    };
    var meItem = el('button', { type: 'button', class: 'sm-item sm-me', 'data-sc': '#logon' }, '<img src="' + ico('pep-logo') + '" alt="" width="28" height="28" loading="lazy"><span><b class="logon-name">Log on…</b> <span class="hs-ok logon-ok" hidden title="Verified with Discord">✓</span></span>');
    meItem.addEventListener('click', function () { setOpen(false); logOn(); });
    smMain.appendChild(meItem);
    var passportItem = el('button', { type: 'button', class: 'sm-item', 'data-sc': 'passport' }, '<img src="' + ico('passport') + '" alt="" width="28" height="28"><span><b>Fren Passport</b> <small>My Fren, achievements and secrets</small></span>');
    passportItem.addEventListener('click', function () { setOpen(false); frenPassport(); });
    if (FREN) smMain.appendChild(passportItem);
    // December: the Welcome window is PEPMAS.EXE, so its Start entry is festive and sits near the top (owner, 2026-12-06)
    var PEPMAS_MENU = Date.now() >= Date.UTC(2026, 11, 1, 23) && Date.now() < Date.UTC(2027, 0, 1, 11);
    var welItem = el('button', { type: 'button', class: 'sm-item' + (PEPMAS_MENU ? ' sm-pepmas' : '') },
      PEPMAS_MENU ? '<img src="' + PM_PIC + '" alt="" width="28" height="28" loading="lazy"><span><b>' + (NYE ? 'Happy New Year' : 'Happy Pepmas') + '</b> <small>free PEP every day</small></span>'
        : '<img src="' + ico('pep-logo') + '" alt="" width="28" height="28" loading="lazy"><span><b>Welcome</b> <small>new here? start here</small></span>');
    welItem.addEventListener('click', function () { setOpen(false); welcomeApp(); });
    if (PEPMAS_MENU) smMain.appendChild(welItem);
    var findItem = el('button', { type: 'button', class: 'sm-item', 'data-sc': '#find' }, '<img src="' + ico('search') + '" alt="" width="28" height="28"><span><b>Find…</b> <small>games, pages, tools</small></span>');
    findItem.addEventListener('click', function () { setOpen(false); finder(); });
    smMain.appendChild(el('hr'));
    // the games, sorted the way people look for them: with frens (async duels, live rooms, board games),
    // alone (arcade), and the places where the pond talks (chat, newspaper, results, top 10s)
    var gameList = function (items) {
      var list = el('div', { class: 'sm-list' });
      items.forEach(function (g) {
        var b = el('a', { href: '#', role: 'button' }, '<img src="' + ico(g[2]) + '" alt="" width="24" height="24" loading="lazy"><span><b>' + g[0] + '</b><small>' + g[1] + '</small></span>');
        b.addEventListener('click', function (e) { e.preventDefault(); setOpen(false); g[3](); });
        if (g[4]) b.setAttribute('data-sc', g[4]);   // right-click or long press: send it to the desktop (04-my-desktop.js)
        list.appendChild(b);
      });
      return list;
    };
    smMain.appendChild(subGroup('Play with frens', 'curling', gameList([
      ['POND CURLING', 'Slide a frog, 3 rounds, play anytime', 'curling', function () { curlingApp(); }, '#curling'],
      ['POND GOLF', '3 new holes every day, challenge the chat', 'golf', function () { golfApp(); }, '#golf'],
      ['POND KING', 'Rock, paper, scissors for the throne', 'pond-king', function () { pondKingApp(); }, '#king'],
      ['Pepe Guesser', 'A new photo every day: find Pepe on the map', 'wheres-pepe', function () { wheresPepe(); }, '#wp'],
    ].concat(FG_ONLINE ? [['FROGAGEDDON', 'Frog artillery: online with a fren or vs the CPU', 'pondwars', function () { pondWarsApp(); }, '#frog']] : []).concat([
      ['PEPaint', 'The party room: draw and guess with frens', 'pepaint', function () { drawGuess(); }, '#paint'],
      ['Board games…', 'Chess, Checkers, Connect Four, Sea Battle', 'pond-playground', function () { boardsFolder(); }, '#boards']]))));
    smMain.appendChild(subGroup('Arcade (solo)', 'games-folder', gameList((FG_ONLINE ? [] : [['FROGAGEDDON', 'Frog artillery vs the CPU or a fren on one device', 'pondwars', function () { pondWarsApp(); }, '#frog']]).concat([
      ['YEET THE PEP', 'A frog, a catapult, no flight plan', 'yeet', function () { yeetApp(); }, 'yeet'],
      ['PEPE SWEEPER', 'Flag the wrong Pepe', 'pepesweeper', function () { pepeSweeperApp(); }, 'sweeper'],
      ['FUD Invaders', 'Shoot receipts at the FUD', 'gif-008-still', function () { invaders(); }, '#fud'],
      ['PEP Snake', 'Eat blocks, not your tail', 'gif-027-still', function () { snake(); }, '#snake'],
      ['Pepe Miner', 'Click, mine, upgrade', 'pickaxe', function () { minerApp(); }, 'miner']])
      .concat(GOLDHOOK ? [['Pepe Gold Hook', '20 levels, a shop, one hook', 'goldhook', function () { goldHookApp(); }, 'goldhook']] : [])
      .concat(CA_ON ? [['PEPSTATION', 'Games made by frens', 'pep-console', function () { communityArcade(); }, '#frenarcade']] : [])
      .concat(GOCHI ? [['PEPEGOCHI.EXE', 'Your frog: feed it, clean it, keep it happy', 'pep-logo', function () { pepegochiApp(); }, 'gochi']] : []))));
    smMain.appendChild(subGroup('Pond life', 'gif-085-still', gameList([
      ['What’s new', 'Everything that happened lately', 'news', function () { pondNewsApp(); }, 'news'],
      ['LAN Party', 'The chat: say gm', 'gif-085-still', function () { lanParty(); }, '#lan'],
      ['The Pond Gazette', 'The pond’s own newspaper', 'newspaper-still', function () { frogMail('gz'); }, '#gazette'],
      ['POND BULLETIN', 'Duels, results and pond news', 'bulletin', function () { bulletinApp(); }, '#bulletin'],
      ['PEP Spotted', 'Pepecoin in the wild, tips for finders', 'mentioned', function () { pepSpotted(); }, '#spotted'],
      ['LEADERS', 'Every top 10 in one place', 'leaders', function () { highScores(); }, 'leaders']])));
    var mailItem = el('button', { type: 'button', class: 'sm-item', 'data-sc': 'mail' }, '<img src="' + ico('frog-mail') + '" alt="" width="28" height="28"><span>Frog Mail <b class="mail-new sm-new" hidden>1 new</b></span>');
    mailItem.addEventListener('click', function () { setOpen(false); frogMail(); });
    smMain.appendChild(mailItem);
    smMain.appendChild(el('hr'));
    NAV.forEach(function (g, gi) {
      var list = el('div', { class: 'sm-list' });
      g[1].forEach(function (p) {
        var a = el('a', { href: href(p[0]) }, '<img src="' + ico(p[3]) + '" alt="" width="24" height="24" loading="lazy"><span><b>' + p[1] + '</b><small>' + p[2] + '</small></span>');
        a.setAttribute('data-sc', 'page:' + p[0]);
        if (p[0] === PAGE) a.setAttribute('aria-current', 'page');
        if (p[0].indexOf('#') > 0) a.addEventListener('click', function () { setOpen(false); });
        list.appendChild(a);
      });
      // AddressCheck.exe sits with the wallets: check a PEP address before you send to it
      if (g[0] === 'Buy, store, mine') {
        var ac = el('a', { href: '#', role: 'button', 'data-sc': '#addr' }, '<img src="' + ico('pepe-search') + '" alt="" width="24" height="24" loading="lazy"><span><b>AddressCheck.exe</b><small>Is this a real PEP address?</small></span>');
        ac.addEventListener('click', function (e) { e.preventDefault(); setOpen(false); addressCheck(); });
        list.appendChild(ac);
      }
      smMain.appendChild(subGroup(g[0], GICON[gi], list));
    });
    // Settings (owner, 2026-12-06): notifications, light or dark windows and the wallpaper in one place.
    // "Windows on this page" and "Arrange windows" left the Start menu (the taskbar and right-click still have them).
    var setList = el('div', { class: 'sm-setlist' });
    var notifItem = el('button', { type: 'button', class: 'sm-item', 'data-sc': 'notify' }, '<img src="' + ico('alarm-still') + '" alt="" width="24" height="24"><span>Notifications</span>');
    notifItem.addEventListener('click', function () { setOpen(false); notifyApp(); });
    setList.appendChild(notifItem);
    // a phone has no clock on the taskbar, so Date and time opens from here too
    var dateItem = el('button', { type: 'button', class: 'sm-item' }, '<span class="sm-ico" aria-hidden="true">🕒</span><span>Date and time…</span>');
    dateItem.addEventListener('click', function () { setOpen(false); if (openClock) openClock(); });
    setList.appendChild(dateItem);
    var themeItem = el('button', { type: 'button', class: 'sm-item' }, '<span class="sm-ico" aria-hidden="true">🌓</span><span>Light / dark windows</span>');
    themeItem.addEventListener('click', function () { setOpen(false); if (themeBtn) themeBtn.click(); });
    setList.appendChild(themeItem);
    var sd = el('button', { type: 'button', class: 'sm-item' }, '<span class="sm-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 3v9M6.6 6.6a8 8 0 1 0 10.8 0"/></svg></span><span>Shut down…</span>');
    sd.addEventListener('click', function () { setOpen(false); shutDown(); });
    // Wallpaper: opens the Wallpapers folder (also on the desktop, and a right click on the wallpaper)
    var wpItem = el('button', { type: 'button', class: 'sm-item' }, '<img src="' + ico('walls-folder') + '" alt="" width="24" height="24"><span><b>Wallpaper…</b> <small class="sm-wall"></small></span>');
    wpItem.addEventListener('click', function () { setOpen(false); wallsApp(); });
    markWall = function () {
      wpItem.querySelector('.sm-wall').textContent = wallName(WALLS.mode()).toLowerCase();
      if (apps.walls && apps.walls.mark) apps.walls.mark();
    };
    setTimeout(markWall, 0);
    setList.insertBefore(wpItem, setList.firstChild);
    // the other tabs of the same window: colours, icons and comfort (calm mode, bigger icons)
    [['walls-folder', 'Colours…', 'colours'], ['pep-logo', 'Desktop icons…', 'icons'], ['sleep', 'Comfort…', 'comfort']].forEach(function (x) {
      var b = el('button', { type: 'button', class: 'sm-item' }, '<img src="' + ico(x[0]) + '" alt="" width="24" height="24"><span>' + x[1] + '</span>');
      b.addEventListener('click', function () { setOpen(false); wallsApp(x[2]); });
      setList.insertBefore(b, notifItem);
    });
    smMain.appendChild(el('hr'));
    // help and the rest: find anything, tips, who made this, settings, shut down
    var guideItem = el('button', { type: 'button', class: 'sm-item', 'data-sc': '#guide' }, '<img src="' + ico('guide') + '" alt="" width="28" height="28"><span><b>Pond Guide</b> <small>(almost) everything, explained</small></span>');
    guideItem.addEventListener('click', function () { setOpen(false); guideApp(); });
    smMain.appendChild(guideItem);
    smMain.appendChild(findItem);
    if (!PEPMAS_MENU) smMain.appendChild(welItem);
    var tipItem = el('button', { type: 'button', class: 'sm-item', 'data-sc': 'tipsapp' }, '<span class="sm-ico" aria-hidden="true">💡</span><span><b>Did you know?</b> <small>tips about the pond</small></span>');
    tipItem.addEventListener('click', function () { setOpen(false); tipsApp(); });
    smMain.appendChild(tipItem);
    var aboutItem = el('button', { type: 'button', class: 'sm-item', 'data-sc': '#tip' }, '<img src="' + ico('night-shift') + '" alt="" width="28" height="28"><span>About me</span>');
    aboutItem.addEventListener('click', function () { setOpen(false); aboutMe(); });
    smMain.appendChild(aboutItem);
    smMain.appendChild(subGroup('Settings', 'laptop', setList, 'sm-settings'));
    smMain.appendChild(sd);
    nav.appendChild(el('div', { class: 'sm-band', 'aria-hidden': 'true' }, '<span>Pond<b>OS</b> 1.0</span>'));
    nav.appendChild(smMain);

    var tb = el('button', { type: 'button', class: 'themebtn', id: 'themebtn', 'aria-label': 'Switch light or dark' });
    themeBtn = tb;
    // Serious | Meme switch: the knob sits on Meme here and slides to Serious on click
    var ml = el('a', { class: 'mode-link', href: serious, title: 'Switch to serious mode: same facts, no memes', 'aria-label': 'Switch to serious mode' }, '<span class="mt-a">Serious</span><span class="mt-b">Meme</span>');
    ml.addEventListener('click', function (e) {
      try { localStorage.setItem('hub-mode', 'serious'); } catch (err) {}
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      e.preventDefault(); ml.classList.add('to-a');
      setTimeout(function () { location.href = ml.href; }, 220);
    });
    var tray = el('div', { class: 'tray' }, '<span class="tray-price" hidden></span><span class="tray-hash" hidden></span><span class="tray-moon">WEN MOON: NFA</span>');
    tray.appendChild(ml);
    tray.appendChild(tb);
    tray.appendChild(el('time', { class: 'tray-clock' }));
    bar.appendChild(tray);
    var mb = bar.querySelector('.start');
    // the Start menu never runs past the screen onto the taskbar (meme.css .sm-tight / .sm-scroll, desktop only)
    var fitStart = function () {
      if (nav.hidden) return;
      var main = nav.querySelector('.sm-main');
      nav.classList.remove('sm-tight', 'sm-scroll');
      if (!main || innerWidth <= 760) return;
      var over = function () { return main.scrollHeight > nav.clientHeight - 6; };
      if (over()) nav.classList.add('sm-tight');
      if (over()) nav.classList.add('sm-scroll');
    };
    addEventListener('resize', fitStart);
    setOpen = function (o) {
      if (!o) nav.querySelectorAll('.sm-sub').forEach(function (x) { x.hidden = true; x.previousSibling.setAttribute('aria-expanded', 'false'); });
      nav.hidden = !o; top.classList.toggle('open', o); mb.setAttribute('aria-expanded', String(o));
      root.classList.toggle('menu-lock', o);
      if (o) fitStart();
    };
    mb.addEventListener('click', function (e) { e.stopPropagation(); setOpen(nav.hidden); });
    bar.appendChild(nav);
    top.appendChild(bar);
    document.addEventListener('click', function (e) { if (!nav.hidden && !top.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !nav.hidden) { setOpen(false); mb.focus(); } });

    // theme: system by default, the same choice as the serious site
    var isDark = function () { var t = root.getAttribute('data-theme'); return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
    var paint = function () { tb.innerHTML = (isDark() ? '☀️' : '🌙') + '<span class="tl"> ' + (isDark() ? 'Light mode' : 'Dark mode') + '</span>'; };
    tb.addEventListener('click', function () { var t = isDark() ? 'light' : 'dark'; root.setAttribute('data-theme', t); try { localStorage.setItem('phw-theme', t); } catch (e) {} paint(); });
    paint();
  }

  /* ---------------------------------------------------------------- footer */
  var foot = document.querySelector('footer.foot');
  if (foot) {
    var cols = NAV.map(function (g) {
      return '<div><p class="h">' + g[0] + '</p><ul>' + g[1].map(function (p) { return '<li><a href="' + href(p[0]) + '">' + p[1] + '</a></li>'; }).join('') + '</ul></div>';
    }).join('');
    foot.innerHTML = '<div class="in">' +
      '<div class="footmeme"><img src="img/how-to-be-rich.webp" alt="Pepe reading How to be rich. The page says: buy $PEP" width="120" height="120" loading="lazy"><div>' +
      '<p class="hand">Not financial advice. The frog is not a financial advisor.</p>' +
      '<p>Pepecoin Hub is a community project by a regular fren from r/pepecoin. It never holds anyone’s coins and never asks for a seed phrase or a password. Anyone who does is a scammer, fren. Every number links to a public source.</p>' +
      '<p><a href="' + serious + '">Same page, serious mode</a> · <a href="https://github.com/PepecoinHub/pepecoinhub.github.io/issues/new?template=correction.yml">Report a mistake</a></p></div></div>' +
      '<div class="footcols">' + cols + '</div>' +
      '<div class="footfine"><span>Memes are the community’s. Facts are everyone’s. The compiler holds PEP.</span><a class="exit" href="#top"><img src="img/exit.webp" alt="" width="46" height="52" loading="lazy">Back to the top</a></div>' +
      '</div>';
  }

  // Same voluntary support section and receiving addresses as the serious footer.
  if (foot) foot.querySelector('.footfine').insertAdjacentHTML('beforebegin', "<details class=\"support\"><summary>Like this site? You can support its further development.</summary><p>Any amount, however small, helps. Thank you!</p><dl><div><dt>Pepecoin (PEP)</dt><dd><code>PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3t</code></dd></div><div><dt>Litecoin (LTC)</dt><dd><code>ltc1qs05pfynke7ekd66cywkh235rvnykdqrnn4r58j</code></dd></div><div><dt>Dogecoin (DOGE)</dt><dd><code>DHLfH7Zk4nRLc41KpuDQNazY3qyNnjnT9v</code></dd></div><div><dt>Bitcoin (BTC)</dt><dd><code>bc1q4uxmuqrpg4znmmj3ccnt0ezf9mx6augrxuet5p</code></dd></div></dl></details>");

  // fill <span data-m="key"> with values, shared by pages
  function fill(map) {
    document.querySelectorAll('[data-m]').forEach(function (e) {
      var k = e.getAttribute('data-m');
      if (map[k] != null) e.textContent = map[k];
    });
  }

  /* A simple line chart: points [[x, y], ...], x as time (ms). Draws into an <svg> inside box,
     with a faint grid, an area, the end point and a hover/tap readout. */
  function lineChart(box, series, opt) {
    opt = opt || {};
    var W = Math.round(Math.min(900, Math.max(340, box.clientWidth || 900))), H = Math.round((opt.height || 300) * (W < 600 ? 0.62 + 0.38 * W / 600 : 1)), L = opt.left || 58, R = 16, T = 16, B = 34;
    var all = [];
    series.forEach(function (s) { all = all.concat(s.points); });
    if (!all.length) return;
    var x0 = Math.min.apply(null, all.map(function (p) { return p[0]; })), x1 = Math.max.apply(null, all.map(function (p) { return p[0]; }));
    var ys = all.map(function (p) { return p[1]; });
    var lo = opt.min != null ? opt.min : Math.min.apply(null, ys), hi = opt.max != null ? opt.max : Math.max.apply(null, ys);
    if (opt.log) { lo = Math.log10(lo); hi = Math.log10(hi); }
    var pad = (hi - lo) * 0.06 || 1; if (opt.min == null) lo -= pad; if (opt.max == null) hi += pad;
    var X = function (v) { return L + (v - x0) * (W - L - R) / ((x1 - x0) || 1); };
    var Y = function (v) { var y = opt.log ? Math.log10(v) : v; return T + (hi - y) * (H - T - B) / ((hi - lo) || 1); };
    var g = '';
    var ticks = opt.yTicks || 4;
    for (var i = 0; i <= ticks; i++) {
      var tv = lo + (hi - lo) * i / ticks, real = opt.log ? Math.pow(10, tv) : tv, yy = T + (hi - tv) * (H - T - B) / ((hi - lo) || 1);
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '" stroke="var(--line)" stroke-opacity=".16" stroke-dasharray="4 5"/>';
      g += '<text x="' + (L - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + (opt.yfmt ? opt.yfmt(real) : real.toFixed(1)) + '</text>';
    }
    var nX = opt.xTicks || 5;
    for (var j = 0; j <= nX; j++) {
      var xv = x0 + (x1 - x0) * j / nX;
      g += '<text x="' + X(xv) + '" y="' + (H - 10) + '" text-anchor="' + (j === 0 ? 'start' : j === nX ? 'end' : 'middle') + '">' + (opt.xfmt ? opt.xfmt(xv) : fmt.date(xv)) + '</text>';
    }
    series.forEach(function (s, si) {
      var d = s.points.map(function (p, k) { return (k ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
      if (si === 0 && !opt.noArea) g += '<path d="' + d + ' L' + X(s.points[s.points.length - 1][0]) + ' ' + (H - B) + ' L' + X(s.points[0][0]) + ' ' + (H - B) + ' Z" fill="' + (s.color || 'var(--frog)') + '" fill-opacity=".16"/>';
      g += '<path d="' + d + '" fill="none" stroke="' + (s.color || 'var(--frog-deep)') + '" stroke-width="' + (s.width || 3) + '" stroke-linejoin="round"' + (s.dash ? ' stroke-dasharray="6 5"' : '') + '/>';
      var e = s.points[s.points.length - 1];
      if (!s.noDot) g += '<circle cx="' + X(e[0]) + '" cy="' + Y(e[1]) + '" r="6" fill="var(--gold)" stroke="var(--line)" stroke-width="3"/>';
    });
    g += '<line class="cur" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--line)" stroke-width="1.5" visibility="hidden"/>';
    var svg = box.querySelector('svg') || box.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    if (opt.label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', opt.label); }
    svg.innerHTML = g;
    var tip = box.querySelector('.lc-tip') || box.appendChild(el('div', { class: 'tip lc-tip', hidden: '' }));
    var cur = svg.querySelector('.cur'), main = series[0].points;
    function move(ev) {
      var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W;
      var xv = x0 + (px - L) / (W - L - R) * (x1 - x0), best = 0;
      for (var k = 1; k < main.length; k++) if (Math.abs(main[k][0] - xv) < Math.abs(main[best][0] - xv)) best = k;
      var p = main[best], sx = X(p[0]);
      cur.setAttribute('x1', sx); cur.setAttribute('x2', sx); cur.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.innerHTML = (opt.tipfmt ? opt.tipfmt(p, best) : fmt.date(p[0]) + '<br>' + p[1]);
      tip.style.left = Math.min(Math.max(sx / W * r.width, 70), r.width - 70) + 'px';
      tip.style.top = (Y(p[1]) / H * r.height + 14) + 'px';
    }
    svg.onpointermove = move; svg.onpointerdown = move;
    svg.onpointerleave = function () { cur.setAttribute('visibility', 'hidden'); tip.hidden = true; };
  }

  /* ================================================================ PondOS
     The meme edition as the frog's own desktop. Every block of a page is a window: drag it by its
     title bar, click to bring it to the front, minimize it to the taskbar, maximize or close it
     (Start ▸ Windows on this page brings it back). The content and numbers stay exactly as written. */
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ICO = {
    min: '<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M1 8.5h6" stroke="currentColor" stroke-width="2"/></svg>',
    max: '<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M1 1h8v8H1z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M1 1.8h8" stroke="currentColor" stroke-width="2"/></svg>',
    x: '<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" stroke-width="1.9"/></svg>'
  };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // a modal dialog in the same window chrome; buttons: [{label, go, href, fn}]
  function osDialog(title, html, buttons, icon) {
    var d = el('dialog', { class: 'os-dlg', 'aria-label': title });
    d.innerHTML = '<div class="win active"><div class="win-bar"><img src="' + ico(icon || 'pep-logo') + '" alt="" width="16" height="16"><span class="win-t">' + esc(title) + '</span><span class="win-ctl"><button type="button" class="w-x" title="Close">' + ICO.x + '<span class="sr">Close</span></button></span></div><div class="dlg-body">' + html + '</div><div class="dlg-btns"></div></div>';
    var row = d.querySelector('.dlg-btns');
    buttons.forEach(function (b) {
      var x = b.href ? el('a', { class: 'btn' + (b.go ? ' go' : ''), href: b.href }, b.label) : el('button', { type: 'button', class: 'btn' + (b.go ? ' go' : '') }, b.label);
      x.addEventListener('click', function () { if (b.fn) b.fn(); if (!b.href) d.close(); });
      row.appendChild(x);
    });
    d.querySelector('.w-x').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { d.remove(); });
    document.body.appendChild(d);
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    var first = row.querySelector('.go') || row.firstChild; if (first) first.focus();
    return d;
  }
  function aboutOS() {
    osDialog('About PondOS', '<div class="dlg-row"><img src="img/gif-045.webp" alt="" width="96" height="48"><div><h3>PondOS 98 Second Frog Edition</h3><p>The meme edition of Pepecoin Hub. Drag windows by their title bars, double-click a title to maximize. Memory: 100% memes, 100% receipts.</p><p class="src">Animated Pepes by <a href="https://klipy.com/profile/lilyinpyjamas/">Lily in Pyjamas</a>. Not financial advice.</p></div></div>', [{ label: 'OK', go: true }]);
  }

