  // POND BULLETIN (games/bulletin.html): open challenges and pond news, public metadata only
  function bulletinApp() {
    // already open: bring it up with fresh news (a duel may have just ended in another window)
    if (apps.bulletin) { var f0 = apps.bulletin.body.querySelector('iframe'); try { f0.contentWindow.location.reload(); } catch (e) {} }
    return openApp('bulletin', 'POND BULLETIN.EXE', 'bulletin', function (A) {
      A.body.innerHTML = '<iframe class="app-frame fit-frame" src="' + BASE + 'games/bulletin.html?embed=1" title="Pond Bulletin"></iframe>';
    }, 680);
  }
  // owner 2026-12-11: a pond game window (Curling, Golf, Pond King, Bulletin) must end above the taskbar, never
  // under it (the "Post challenge" row was hidden). Desktop only: a window that does not fit moves up; if it is
  // still too tall, the game is asked to fit (Curling shrinks its pond, it never scrolls). A window someone dragged or resized is left alone.
  function fitAboveTaskbar(f) {
    if (window.innerWidth <= 760) return;   // phones: the CSS already ends app windows above the taskbar
    var host = f.closest('.app-win');
    if (!host || host.classList.contains('is-max') || host.classList.contains('app-full') || host.classList.contains('is-sized')) return;
    var A = null; Object.keys(apps).forEach(function (k) { if (apps[k].host === host) A = apps[k]; });
    var floor = window.innerHeight - 44 - 4;   // the taskbar is 40px, plus a little air
    var chrome = host.offsetHeight - f.offsetHeight;
    var room = floor - 8 - chrome;            // the tallest a game can be with its window at the very top
    if (f.offsetHeight > room) {
      // too tall: first the game itself gets a chance to fit (Curling makes its pond smaller and tells the new
      // height); the frame is only cut as a last resort, for pages that cannot shrink (long lists scroll inside)
      try { f.contentWindow.dispatchEvent(new Event('resize')); } catch (e) {}
      f.style.height = Math.max(200, room) + 'px';
    }
    var r = host.getBoundingClientRect();
    if (r.bottom > floor && !(A && A.moved)) {
      var top = Math.max(8, floor - host.offsetHeight);
      host.style.top = top + 'px'; host.style.setProperty('--app-top', top + 'px');
    }
  }
  // the pond duel pages ask PondOS for other windows (a Fren Passport, Log On, another duel). Only our own
  // frames on this origin are listened to, and only these few requests are understood.
  window.addEventListener('message', function (e) {
    var m = e.data;
    // the gadget tells its height, so its window (or card) fits the game without a scroll bar
    if (e.origin === location.origin && m && m.type === 'pondos-size' && m.h > 40) {
      // the pond games' own windows fit their page too, up to what the screen has room for (then the page scrolls)
      document.querySelectorAll('iframe.gadget-frame, iframe.fit-frame').forEach(function (f) {
        if (f.contentWindow !== e.source || (m.h <= 100 && f.classList.contains('fit-frame'))) return;   // POND DUELS with one line in it is that low
        var fitDesk = f.classList.contains('fit-frame') && window.innerWidth > 760;   // desktop: fitAboveTaskbar caps it
        f.style.height = (fitDesk ? m.h : Math.min(m.h, f.classList.contains('fit-frame') ? Math.max(260, window.innerHeight - 130) : 640)) + 'px';
        if (fitDesk) fitAboveTaskbar(f);
        if (!f.hidden && apps.pkgadget && apps.pkgadget.place && apps.pkgadget.body.contains(f) && !apps.pkgadget.moved) apps.pkgadget.place();
      });
      return;
    }
    if (e.origin !== location.origin || !m || m.type !== 'pondos-open') return;
    var ok = false; document.querySelectorAll('.app-win iframe, .pk-card iframe').forEach(function (f) { if (f.contentWindow === e.source) ok = true; });
    if (!ok) return;
    if (m.open === 'passport' && FREN_ID.test(m.id || '')) frenPassport(false, { id: String(m.id).toLowerCase() });
    else if (m.open === 'logon') logOn();
    else if (m.open === 'ping') pingMeOn();
    else if (m.open === 'notify') notifyApp();
    else if (m.open === 'lilies') liliesApp(m.id);
    else if (m.open === 'curling') curlingApp(m.id);
    else if (m.open === 'golf') golfApp(m.id);
    else if (m.open === 'pepboy-post') pepPost(m, e.source);
    else if (m.open === 'pepboy-top') pepTop(m, e.source);
    else if (m.open === 'pepboy-score') pepScore(m, e.source);
    else if (m.open === 'pepbros-top') brosTop(m, e.source);
    else if (m.open === 'pepbros-score') brosScore(m, e.source);
    else if (m.open === 'pepbros-shadow') brosShadow(m, e.source);
    else if (m.open === 'pepbros-shadow-save') brosShadowSave(m, e.source);
    else if (m.open === 'pepbros-post') brosPost(m, e.source);
    else if (m.open === 'duel-result') duelResult(m);
    else if (m.open === 'bros') brosOpen(String(m.id || ''));
    else if (m.open === 'pepboy') { var pq = /^(\d{1,5}):(\d{1,6}):(.{0,40})$/.exec(String(m.id || '')); if (pq) pepDuelOpen(+pq[1], +pq[2], pq[3]); }
    else if (m.open === 'frog') pondWarsApp(String(m.id || ''));
    else if (m.open === 'golf-post' && /^[0-9a-f-]{36}$/i.test(m.id || '') && m.strokes > 0 && m.strokes <= 30) golfPost(m.id, Math.round(m.strokes)).catch(function () {});
    else if (m.open === 'curl-made' && /^[0-9a-f-]{36}$/i.test(m.id || '') && curlDuel && Date.now() - curlDuel.at < 1200000) {
      var cd = curlDuel; curlDuel = null;
      var cn = ''; try { cn = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
      chatRpc('gry_lobby_say', { p_text: cd.nick ? '@' + cd.nick + ' 🥌 I challenge you to Pond Curling! [curl:' + m.id + ']' : '🥌 Pond Curling challenge: who takes it? [curl:' + m.id + ']', p_nick: cn }).catch(function () {});
    }
    else if (m.open === 'king') pondKingApp();
    else if (m.open === 'bulletin') bulletinApp();
    else if (m.open === 'pepaint' && CODE_OK.test(m.id || '')) drawGuess(m.id);
    else if ((m.open === 'room' || m.open === 'table') && CODE_OK.test(m.id || '')) gameTable(m.open, m.id);
    else if (m.open === 'pepaint' && !m.id) drawGuess();
    else if (m.open === 'newtable' && BOARD_NAME.hasOwnProperty(m.id)) boardGame(m.id, BOARD_NAME[m.id], 'fren');
  });
  // the board games a Pond Bulletin invite may start ("open a table with a fren")
  var curlDuel = null;   // { nick, at }: the fren to @mention when the Curling challenge you are making is posted
  var BOARD_NAME = { chess: 'Chess', checkers: 'Checkers', connect4: 'Connect Four', battleship: 'Sea Battle' };
  // a room (Pepe Pictures) or a board-game table opened from the Pond Bulletin: a window, or the page on a phone
  var CODE_OK = /^[A-Za-z0-9]{3,12}$/;
  function gameTable(kind, code) {
    var page = (kind === 'room' ? 'room.html?r=' : 'table.html?t=') + encodeURIComponent(code);
    if (window.innerWidth < 760) { location.href = osPage(page); return; }
    return openApp('gt-' + code, (kind === 'room' ? 'Pepe Pictures - room ' : 'Table ') + code, kind === 'room' ? 'unclesam' : 'pond-playground', function (A) {
      A.body.innerHTML = '<iframe class="app-frame" src="' + BASE + 'games/' + page + '&embed=1" title="' + (kind === 'room' ? 'Pepe Pictures room ' : 'Table ') + esc(code) + '" allow="clipboard-write"></iframe>';
    }, 860);
  }
  function yeetApp() {
    var A = openApp('yeet', 'YEET THE PEP', 'yeet', function (A) {
      A.body.innerHTML = '<iframe class="app-frame" src="' + BASE + 'games/yeet.html?embed=1" title="YEET THE PEP" allow="web-share; clipboard-write; fullscreen"></iframe>';
    }, 1000);
    A.host.classList.add('app-full');
  }
  // PEPEGOCHI.EXE: your frog on the server (one per Discord account)
  function pepegochiApp() {
    var A = openApp('pepegochi', 'PEPEGOCHI.EXE', 'pep-logo', function (A) {
      A.body.innerHTML = '<iframe class="app-frame" src="' + BASE + 'games/pepegochi-live.html?embed=1&amp;v=20261228face1" title="PEPEGOCHI.EXE"></iframe>';
      var roomFrame = A.body.querySelector('iframe');
      A._roomTV = function (e) {
        if (GOCHI && e.origin === location.origin && e.source === roomFrame.contentWindow && roomFrame.isConnected &&
            !A.host.classList.contains('is-min') && e.data) {
          if (e.data.type === 'pondos:pepegochi-room-tv') pondTV();
          if (e.data.type === 'pondos:pepegochi-station') pepstationApp();
          if (e.data.type === 'pondos:pepboy-opened') pepboyRefresh();
        }
      };
      window.addEventListener('message', A._roomTV);
    }, 760);
    // closing or minimizing the window: the frog hops out of it onto the taskbar (pepegochi-taskbar.mjs)
    if (A && !A._hop) {
      A._hop = function () {
        var r = A.host.getBoundingClientRect();
        if (r.width) window.dispatchEvent(new CustomEvent('pondos:pepegochi-left', { detail: { left: r.left, top: r.top, width: r.width, height: r.height } }));
      };
      A.stop = function () { window.removeEventListener('message', A._roomTV); A._hop(); };
      var minBtn = A.host.querySelector('.w-min');
      if (minBtn) minBtn.addEventListener('click', A._hop, true);
    }
    return A;
  }
  // Read-only PepeGochi companion on the PondOS taskbar; beta gate stays in place.
  // The real game and server own the pet; this module never invents a local pet.
  var gochiReceive = null;
  function notifyGochi(kind, owner, ids) {
    var current = sbSession();
    if (!GOCHI || FREN_TEST || !gochiReceive || !current || !current.discord || !owner || current.userId !== owner) return;
    try { gochiReceive({ kind: kind, owner: owner, ids: ids }); } catch (e) { /* cosmetic only */ }
  }
  if (GOCHI && top && top.querySelector('.bar')) {
    import('./pepegochi-taskbar.mjs?v=20261229y').then(function (m) {
      m.mountTaskbarFrog({ bar: top.querySelector('.bar'), open: pepegochiApp,
        session: sbSession, rpc: rpc, base: BASE, rumorsEnabled: !FREN_TEST, openPassport: frenPassport, getQuote: function () { return gochiQuote; },
        commands: { games: gamesFolder, passport: frenPassport, news: bulletinApp, tv: pondTV,
          // Frog Post and the morning note (pepegochi-post.mjs): where each line of the note takes the fren
          lan: lanParty, table: gameTable, lilies: liliesApp, guesser: wheresPepe, gazette: function () { frogMail('gz'); }, spotted: pepSpotted,
          // Ask me…: a question in, the Pond Guide's answer out; openAny takes the fren there
          ask: askPond, goTo: openAny, guidePage: function (id) { guideApp(id); }, letter: function () { frogMail('write'); } },
        subscribeSiteEvents: function (receive) {
          gochiReceive = receive;
          return function () { if (gochiReceive === receive) gochiReceive = null; };
        } });
    }).catch(function () { /* optional decoration; the game still works */ });
  }
  // room: an online room code from an invite link (#frog=CODE), opened straight in the game
  function pondWarsApp(room) {
    var q = typeof room === 'string' && /^[A-HJ-NP-Z2-9]{6,8}$/.test(room) ? '&online=' + room : '';
    var src = BASE + 'games/pondwars-beta.html?embed=1' + q;
    var A = openApp('pondwars', 'FROGAGEDDON', 'pondwars', function (A) {
      A.body.innerHTML = '<iframe class="app-frame" src="' + src + '" title="FROGAGEDDON" allow="clipboard-write; web-share"></iframe>';
      A.host.querySelector('.w-min').addEventListener('click', function () {
        A.body.querySelector('iframe').contentWindow.postMessage('pondwars-pause', location.origin);
      });
      // EXIT in the game's main menu closes the window
      window.addEventListener('message', function (e) {
        var fr = A.body.querySelector('iframe');
        if (e.origin === location.origin && fr && e.source === fr.contentWindow && e.data && e.data.type === 'pondwars-close') A.close();
      });
    }, 1200);
    var fr = A.body.querySelector('iframe'); if (q && fr && fr.getAttribute('src') !== src) fr.setAttribute('src', src);
    A.host.classList.add('app-full', 'pondwars-window');
  }
  function pepeSweeperApp() {
    // a normal window that fits the board (the game reports its size), not a full-screen one
    var A = openApp('pepesweeper', 'PEPE SWEEPER', 'pepesweeper', function (A) {
      A.body.innerHTML = '<iframe class="app-frame sweep-frame" src="' + BASE + 'games/pepe-sweeper.html?embed=1" title="PEPE SWEEPER"></iframe>';
      A.body.style.padding = '0';
      var fr = A.body.querySelector('iframe'), lastW = 0;
      var onSize = function (e) {
        if (e.source !== fr.contentWindow || !e.data || e.data.type !== 'pepe-sweeper-size') return;
        fr.style.height = Math.max(200, e.data.h) + 'px';
        if (e.data.w !== lastW) {
          lastW = e.data.w;
          A.host.style.width = 'min(' + (e.data.w + 10) + 'px, calc(100vw - 16px))';
          if (window.innerWidth > 760) { A.host.style.left = Math.max(8, (window.innerWidth - A.host.offsetWidth) / 2) + 'px'; A.host.style.transform = 'none'; }
        }
      };
      window.addEventListener('message', onSize);
      A.stop = function () { window.removeEventListener('message', onSize); };
      A.host.querySelector('.w-min').addEventListener('click', function () {
        fr.contentWindow.postMessage('pepe-sweeper-pause', location.origin);
      });
    }, 590);
    return A;
  }
  // Pepe Gold Hook: a normal window that fits the game (the game reports its size), like PEPE SWEEPER.
  // Minimizing pauses it (pauseFrames sends 'pause'); scores go to the shared arcade table.
  function goldHookApp() {
    var A = openApp('goldhook', 'Pepe Gold Hook', 'goldhook16', function (A) {
      A.body.innerHTML = '<iframe class="app-frame sweep-frame" src="' + BASE + 'games/gold-hook.html?embed=1" title="Pepe Gold Hook"></iframe>';
      A.body.style.padding = '0';
      var fr = A.body.querySelector('iframe'), lastW = 0;
      var onSize = function (e) {
        if (e.source !== fr.contentWindow || !e.data || e.data.type !== 'gold-hook-size') return;
        fr.style.height = Math.max(240, e.data.h) + 'px';
        if (e.data.w !== lastW) {
          lastW = e.data.w;
          A.host.style.width = 'min(' + (e.data.w + 10) + 'px, calc(100vw - 16px))';
          if (window.innerWidth > 760) { A.host.style.left = Math.max(8, (window.innerWidth - A.host.offsetWidth) / 2) + 'px'; A.host.style.transform = 'none'; }
        }
      };
      window.addEventListener('message', onSize);
      A.stop = function () { window.removeEventListener('message', onSize); };
    }, 680);
    return A;
  }
  function minerApp() {
    var A = openApp('miner', 'Pepe Miner', 'pickaxe', function (A) {
      A.body.innerHTML = '<iframe class="app-frame" src="' + BASE + 'games/miner.html?embed=1" title="Pepe Miner"></iframe>';
    }, 1000);
    // the miner opens full screen (above the taskbar). Its progress is saved in this browser every few seconds
    // and when the window closes, so closing or minimizing never resets it.
    A.host.classList.add('app-full');
  }

