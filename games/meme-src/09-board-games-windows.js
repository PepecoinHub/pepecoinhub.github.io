  // ---------- board games and Pepe Miner from PEP Games, as app windows ----------
  // a game window with two tabs: play the bot here, or "LAN Party" (open a table and invite a fren, or join one)
  function tabbedGame(id, title, icon, tabs, width) {
    var A = openApp(id, title, icon, function (A) {
      A.body.innerHTML = '<div class="tabs98" role="tablist">' + tabs.map(function (t, i) { return '<button type="button" role="tab" data-t="' + i + '" aria-selected="' + (i === 0) + '">' + t[0] + '</button>'; }).join('') + '</div>' +
        '<div class="tabpane"><div class="app-row tab-extra"></div><iframe class="app-frame" title="' + esc(title) + '"></iframe></div>';
      var fr = A.body.querySelector('iframe'), extra = A.body.querySelector('.tab-extra');
      var pick = function (i) {
        A.body.querySelectorAll('[role=tab]').forEach(function (b) { b.setAttribute('aria-selected', String(+b.getAttribute('data-t') === i)); });
        var t = tabs[i]; extra.innerHTML = ''; extra.hidden = !t[2];
        if (t[2]) t[2](extra, function (u) { fr.src = u; });
        fr.src = typeof t[1] === 'function' ? t[1]() : t[1];
      };
      A.body.querySelectorAll('[role=tab]').forEach(function (b) { b.addEventListener('click', function () { pick(+b.getAttribute('data-t')); }); });
      pick(0);
    }, width || 860);
    A.host.style.top = '12px'; A.host.style.setProperty('--app-top', '12px');
    return A;
  }
  // a PEP Games page opened as a full page (phones, new tab): it keeps the 98 look and leads back here
  function osPage(path) {
    var h = path.indexOf('#'), hash = h >= 0 ? path.slice(h) : ''; path = h >= 0 ? path.slice(0, h) : path;
    return BASE + 'games/' + path + (path.indexOf('?') >= 0 ? '&' : '?') + 'os=98&back=' + encodeURIComponent(location.pathname) + hash;
  }
  // Chess, Checkers, Connect Four, Sea Battle: first "vs the bot" or "with a fren".
  // Bot: difficulty, Start, then the board. Fren: one click makes a private table and shows the invite link to copy;
  // the board (with its chat) waits below until the fren opens the link.
  function boardGame(key, name, start) {   // start 'fren': straight to "who can sit at your table?" (the Pond Bulletin's invite)
    var G = BASE + 'games/', phone = window.innerWidth < 760;
    var A = openApp('bg-' + key, name, 'pond-playground', function (A) {
      var big = function (on) { A.host.classList.toggle('app-full', !!on); };
      var choose = function () {
        big(false);
        A.body.innerHTML = '<div class="bg-pick"><p>How do you want to play ' + esc(name) + '?</p>' +
          '<button type="button" class="bg-big" data-m="bot"><span aria-hidden="true">🤖</span><b>vs the bot</b><small>Right now, no account</small></button>' +
          '<button type="button" class="bg-big" data-m="fren"><span aria-hidden="true">👥</span><b>with a fren</b><small>Get a link to send them</small></button></div>';
        A.body.querySelector('[data-m=bot]').addEventListener('click', bot);
        A.body.querySelector('[data-m=fren]').addEventListener('click', fren);
      };
      var back = '<button type="button" class="app-btn bg-back">◀ Back</button>';
      var frame = function (url) { return phone ? '' : '<iframe class="app-frame bg-frame" src="' + url + '" title="' + esc(name) + '"></iframe>'; };
      var bot = function () {
        A.body.innerHTML = '<div class="app-row bg-row">' + back + '<span class="grow">Difficulty</span>' + ['easy', 'medium', 'hard'].map(function (l) { return '<button type="button" class="app-btn" data-l="' + l + '" aria-pressed="' + (l === 'medium') + '">' + l.charAt(0).toUpperCase() + l.slice(1) + '</button>'; }).join('') +
          '<button type="button" class="app-btn go bg-start">▶ Start</button></div><div class="bg-stage"><p class="bin-tip">Pick a difficulty and press Start.</p></div>';
        var lv = 'medium';
        A.body.querySelector('.bg-back').addEventListener('click', choose);
        A.body.querySelectorAll('[data-l]').forEach(function (b) { b.addEventListener('click', function () { lv = b.getAttribute('data-l'); A.body.querySelectorAll('[data-l]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }); });
        A.body.querySelector('.bg-start').addEventListener('click', function () {
          if (phone) { location.href = osPage('table.html?bot=' + key + '&level=' + lv); return; }
          big(true); A.body.querySelector('.bg-stage').innerHTML = frame(G + 'table.html?bot=' + key + '&level=' + lv + '&embed=1');
        });
      };
      var fren = function () {
        if (!anySession()) {
          A.body.innerHTML = '<div class="app-row bg-row">' + back + '</div><div class="bg-pick"><p>To play with a fren, log on first: as a guest (one click) or with Discord.</p><button type="button" class="app-btn go bg-logon">Log on</button></div>';
          A.body.querySelector('.bg-back').addEventListener('click', choose);
          A.body.querySelector('.bg-logon').addEventListener('click', function () { logOn(); });
          return;
        }
        // open (listed in the POND BULLETIN, any fren can sit down) or private (invite link only)
        A.body.innerHTML = '<div class="app-row bg-row">' + back + '</div><div class="bg-pick"><p>Who can sit at your table?</p>' +
          '<button type="button" class="app-btn go" data-v="open">🌐 Open table</button> <button type="button" class="app-btn" data-v="private">🔒 Private table</button>' +
          '<p class="bin-tip">Open: listed in the POND BULLETIN, any fren can sit down. Private: only the fren with your link.</p></div>';
        A.body.querySelector('.bg-back').addEventListener('click', choose);
        A.body.querySelectorAll('[data-v]').forEach(function (b) { b.addEventListener('click', function () { makeTable(b.getAttribute('data-v') === 'private'); }); });
      };
      var makeTable = function (priv) {
        A.body.innerHTML = '<div class="app-row bg-row">' + back + '<span class="grow bg-msg">Making your table…</span></div><div class="bg-stage"></div>';
        A.body.querySelector('.bg-back').addEventListener('click', choose);
        // no nickname first: a Discord player keeps the name on their profile (sending a nickname would rename it);
        // only a guest, whom the server asks for one, gets the nickname saved in this browser
        var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || localStorage.getItem('pondos-wp-nick') || ''; } catch (e) {}
        var make = function (n) { return wpRpc('gry_table_create', { p_game: key, p_nick: n, p_private: priv, p_spectators: true }); };
        make('').catch(function (err) { if (/nickname/i.test(err.message || '')) return make(nick || 'Frog'); throw err; }).then(function (code) {
          var link = 'https://pepecoinhub.com/games/table.html?t=' + encodeURIComponent(code);
          if (!phone) big(true);
          A.body.querySelector('.bg-msg').innerHTML = '<b>Send this link to your fren:</b>';
          A.body.querySelector('.bg-stage').innerHTML = '<div class="app-row bg-link"><input class="ac-in" readonly value="' + esc(link) + '" aria-label="Invite link"><button type="button" class="app-btn go bg-copy">Copy link</button></div>' +
            '<p class="bin-tip">The game starts when your fren opens the link.' + (priv ? ' Private: only frens with the link can sit down.' : ' Your table is also listed in the POND BULLETIN, so any fren can sit down.') + ' The board and the chat are below.</p>' + (phone ? '<a class="app-btn" href="' + osPage('table.html?t=' + encodeURIComponent(code)) + '">Open the table</a>' : frame(G + 'table.html?t=' + encodeURIComponent(code) + '&embed=1'));
          var inp = A.body.querySelector('.bg-link input');
          A.body.querySelector('.bg-copy').addEventListener('click', function () {
            inp.select();
            var ok = function () { A.body.querySelector('.bg-copy').textContent = 'Copied ✓'; };
            if (navigator.clipboard) navigator.clipboard.writeText(link).then(ok, function () { try { document.execCommand('copy'); ok(); } catch (e) {} }); else { try { document.execCommand('copy'); ok(); } catch (e) {} }
          });
        }, function (err) { A.body.querySelector('.bg-msg').textContent = err.message || 'Could not make a table. Try again.'; });
      };
      if (start === 'fren') fren(); else choose();
    }, 500);
  }
  // PEPaint.exe: the party room (Draw & Guess) in a paint-program window. It opens straight on its main menu
  // (new party room, quick join, join with a code, the open rooms); the rooms open in the same window.
  // The page inside tells the title bar where it is ("Room ABCDE - PEPaint") and File > Exit closes the window.
  function drawGuess(join) {
    join = typeof join === 'string' ? join : '';
    var G = BASE + 'games/', q = join ? '&join=' + encodeURIComponent(join) : '';
    if (window.innerWidth < 760) { location.href = osPage('pepaint.html' + (join ? '?join=' + encodeURIComponent(join) : '')); return; }
    var A = openApp('dg', 'Main menu - PEPaint', 'pepaint', function (A) {
      A.body.innerHTML = '<iframe class="app-frame pepaint-frame" src="' + G + 'pepaint.html?embed=1' + q + '" title="PEPaint" allow="clipboard-write"></iframe>';
      A.body.style.padding = '0';
      var fr = A.body.querySelector('iframe'), t = A.host.querySelector('.win-t');
      var onMsg = function (e) {
        if (e.source !== fr.contentWindow || e.origin !== location.origin || !e.data) return;
        if (e.data.type === 'pepaint-title' && typeof e.data.title === 'string') { t.textContent = e.data.title.slice(0, 60); A.host.setAttribute('aria-label', t.textContent); }
        else if (e.data.type === 'pepaint-close') A.close();
      };
      window.addEventListener('message', onMsg);
      A.stop = function () { window.removeEventListener('message', onMsg); };
    }, 1180);
    A.host.classList.add('pepaint-window');
    A.host.style.top = '12px'; A.host.style.setProperty('--app-top', '12px');
    return A;
  }
  // POND KING: rock, paper, scissors for the throne (games/pond-king.html); one frog reigns until a visitor beats it
  function pondKingApp() {
    pondBadge('king', 0);
    var A = openApp('pondking', 'POND KING', 'pond-king', function (A) {
      A.body.innerHTML = '<iframe class="app-frame fit-frame" src="' + BASE + 'games/pond-king.html?embed=1" title="POND KING" allow="web-share; clipboard-write"></iframe>';
    }, 720);
    return A;
  }
  // POND KING gadget: the game itself, small, already open when somebody lands on the PondOS home page. On a computer a
  // real PondOS window in the bottom-right corner (drag, minimize, close; closed, it stays away until tomorrow);
  // on a phone a card in the page under the "Things to do" doors, so it never covers anything.
  function gadgetClosedToday() { try { return localStorage.getItem('pk-gadget-closed') === new Date().toISOString().slice(0, 10); } catch (e) { return false; } }
  // tabs: POND KING (the duel itself), CURLING (your matches, open challenges) and GOLF (opens its window);
  // a fren on a POND KING cooldown starts on CURLING, so the window always offers something to play now
  var pondOpenN = 0, curlTodo = 0;
  function gadgetCount() {
    document.querySelectorAll('.gd-c').forEach(function (b) { b.textContent = curlTodo ? String(curlTodo) : ''; b.hidden = !curlTodo; });
    document.querySelectorAll('.gd-n').forEach(function (b) { b.textContent = pondOpenN ? String(pondOpenN) : ''; b.hidden = !pondOpenN; });
  }
  function gadgetBody(lilies) {
    var src = BASE + 'games/pond-king.html?embed=1&gadget=1', csrc = BASE + 'games/curling.html?embed=1&gadget=1';
    var box = el('div', { class: 'gd' },
      '<div class="gd-tabs" role="tablist" aria-label="Pond games">' +
        '<button type="button" role="tab" data-g="king"><img src="' + ico('pond-king') + '" alt="" width="16" height="16">Pond King</button>' +
        '<button type="button" role="tab" data-g="curling"><img src="' + ico('curling') + '" alt="" width="16" height="16">Curling <b class="gd-c" hidden></b></button>' +
        '<button type="button" role="tab" data-g="golf"><img src="' + ico('golf') + '" alt="" width="16" height="16">Golf</button>' +
      '</div>' +
      '<iframe class="app-frame gadget-frame" data-g="king" title="Pond King" allow="web-share; clipboard-write"></iframe>' +
      '<iframe class="app-frame gadget-frame" data-g="curling" title="Pond Curling" allow="web-share; clipboard-write"></iframe>');
    var urls = { king: src, curling: csrc };
    box.show = function (g) {
      box.querySelectorAll('[role="tab"]').forEach(function (t) { t.setAttribute('aria-selected', String(t.getAttribute('data-g') === g)); });
      box.querySelectorAll('iframe').forEach(function (f) {
        var on = f.getAttribute('data-g') === g; f.hidden = !on;
        if (on && !f.getAttribute('src')) f.setAttribute('src', urls[g]);
      });
      if (box.onshow) box.onshow();
    };
    // GOLF has no compact view: its tab opens the full POND GOLF window (owner, 2026-12-11: Golf replaces Lilies)
    box.querySelectorAll('[role="tab"]').forEach(function (t) { t.addEventListener('click', function () { if (t.getAttribute('data-g') === 'golf') golfApp(); else box.show(t.getAttribute('data-g')); }); });
    box.show(lilies ? 'curling' : 'king');
    setTimeout(gadgetCount, 0);
    return box;
  }
  function pondKingGadget(after, lilies) {
    if (window.innerWidth < 760) {
      if (!after || document.querySelector('.pk-card')) return;
      var card = el('section', { class: 'pk-card win active', 'aria-label': 'Pond games' },
        '<div class="win-bar"><img src="' + ico('pond-king') + '" alt="" width="16" height="16"><span class="win-t">POND DUELS</span></div>');
      card.appendChild(gadgetBody(lilies));
      after.parentNode.insertBefore(card, after.nextSibling);
      return;
    }
    if (apps.pkgadget || apps.pondking || gadgetClosedToday()) return;
    setTimeout(function () {
      if (apps.pkgadget || apps.pondking) return;
      var A = openApp('pkgadget', 'POND DUELS', 'pond-king', function (A) {
        A.body.textContent = ''; A.body.appendChild(gadgetBody(lilies));
      }, 300);
      A.host.classList.add('app-gadget');
      var place = function () {
        var r = A.host.getBoundingClientRect();
        A.host.style.left = Math.max(8, window.innerWidth - r.width - 18) + 'px';
        A.host.style.top = Math.max(40, window.innerHeight - r.height - 52) + 'px';
        A.host.style.setProperty('--app-top', A.host.style.top); A.host.style.transform = 'none';
      };
      place(); A.place = place;
      var gd = A.body.querySelector('.gd'); if (gd) gd.onshow = function () { if (!A.moved) setTimeout(place, 0); };
      A.host.querySelector('.win-bar').addEventListener('pointerdown', function () { A.moved = true; });   // dragged: stay where the fren put it
      var close = A.close;
      A.close = function () { try { localStorage.setItem('pk-gadget-closed', new Date().toISOString().slice(0, 10)); } catch (e) {} close(); };
      A.host.querySelector('.w-x').addEventListener('click', function () { try { localStorage.setItem('pk-gadget-closed', new Date().toISOString().slice(0, 10)); } catch (e) {} });
    }, 1200);
  }
