  // ---------- pond news: what happened while the fren was away (no mail, no push: a balloon and a red dot) ----------
  // POND KING: the browser remembers the reign it saw you on; when another frog sits there now, the throne fell.
  function pondBadge(which, n) {
    document.querySelectorAll('.icons a[href="#' + which + '"]').forEach(function (a) {
      var b = a.querySelector('.pond-new');
      if (!b) { if (!n) return; b = el('span', { class: 'pond-new mail-badge', title: 'News from the pond' }); a.appendChild(b); }
      b.textContent = n; b.hidden = !n;
    });
  }
  var pondNotes = 0;   // one balloon after another, not on top of each other
  function pondNote(title, html, icon, go, prio) {
    autoNotice(prio == null ? 3 : prio, function () { setTimeout(function () {
      var t = balloon(title, html, icon);
      t.classList.add('is-link'); t.setAttribute('role', 'button'); t.tabIndex = 0;
      t.addEventListener('click', function (e) { if (e.target.closest('button')) return; go(); t.remove(); });
    }, 6500 * pondNotes++); });
  }
  function pondNews(st) {
    var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} } };
    var k = st && st.king;
    if (k) {
      var reign = store.get('pk-my-reign');
      if (k.you) store.set('pk-my-reign', String(k.id));
      else if (reign && reign !== String(k.id)) {
        store.set('pk-my-reign', null); pondBadge('king', 1);
        pondNote('POND KING', 'You lost the throne. <b>' + esc(k.nick) + '</b> rules the pond now. Take it back!', 'pond-king', pondKingApp);
      }
    }
    var tok = null;
    try { var ss = JSON.parse(localStorage.getItem(SB_STORE) || 'null'); if (ss && ss.access_token && ss.expires_at * 1000 > Date.now() + 30000) tok = ss.access_token; } catch (e) {}
    if (!tok) return;
    // POND CURLING: matches waiting for you (your shot, or a round you have not watched yet). The red dot counts
    // them all; a balloon only for what changed since the last visit (the browser remembers what it announced).
    fetch(SB_URL + '/rest/v1/rpc/gry_curl_my', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (r) {
        var todo = (r && r.matches || []).filter(function (m) { return m.your_turn || (m.rounds || []).length > (m.seen || 0); });
        pondBadge('curling', todo.length);
        curlTodo = todo.length; gadgetCount();
        var told = {}; try { told = JSON.parse(store.get('curl-told') || '{}') || {}; } catch (e) {}
        var now = {}, fresh = [];
        todo.forEach(function (m) { var k = m.id + ':' + m.round + ':' + m.status + ':' + (m.rounds || []).length; now[k] = 1; if (!told[k]) fresh.push(m); });
        store.set('curl-told', JSON.stringify(now));
        if (!fresh.length) return;
        var m = fresh[0], other = m.side === 0 ? m.opponent : m.creator;
        var line = m.status === 'completed' ? 'Your match with <b>' + esc(other || 'a fren') + '</b> is over. Watch the final round!'
          : m.status === 'playing' ? '<b>' + esc(other || 'A fren') + '</b> slid a frog. Round ' + m.round + ' of 3: your turn.' : 'Something happened on the pond.';
        pondNote('POND CURLING', line + (fresh.length > 1 ? ' (+' + (fresh.length - 1) + ' more)' : ''), 'curling', function () { curlingApp(m.id); });
      }).catch(function () {});
  }
  // POND CURLING (games/curling.html): two frogs, three rounds, never online together. id: a challenge to take
  // or a match of yours; 'new' opens a new challenge. An open window is pointed there.
  function curlingApp(id) {
    pondBadge('curling', 0);
    var q = id === 'new' ? '&tab=create' : id && /^[0-9a-f-]{36}$/i.test(id) ? '&m=' + id : '';
    var src = BASE + 'games/curling.html?embed=1' + q;
    var A = openApp('curling', 'POND CURLING.EXE', 'curling', function (A) {
      A.body.innerHTML = '<iframe class="app-frame fit-frame" src="' + src + '" title="Pond Curling" allow="web-share; clipboard-write"></iframe>';
    }, window.innerWidth > 760 ? 800 : 560);   // computer: wider, the controls stand beside the pond (owner 2026-12-12)
    var fr = A.body.querySelector('iframe'); if (q && fr && fr.getAttribute('src') !== src) fr.setAttribute('src', src);
    return A;
  }
  // POND GOLF (games/golf.html, owner 2026-12-07): 3 new holes every pond day. id: a round to play against (a challenge).
  function golfApp(id) {
    var q = id && /^[0-9a-f-]{36}$/i.test(id) ? '&r=' + id : '';
    var src = BASE + 'games/golf.html?embed=1' + q;
    var A = openApp('golf', 'POND GOLF.EXE', 'golf', function (A) {
      A.body.innerHTML = '<iframe class="app-frame fit-frame" src="' + src + '" title="Pond Golf" allow="web-share; clipboard-write"></iframe>';
    }, 600);
    var fr = A.body.querySelector('iframe'); if (q && fr && fr.getAttribute('src') !== src) fr.setAttribute('src', src);
    return A;
  }
  // The gift, desktop shortcut and legacy hash reuse the same window and resize logic.
  function pepstationApp() {
    return openApp('pepstation', 'PEP Boy 98', 'pepstation', function (A) {
      A.body.innerHTML = '<iframe class="app-frame pst-frame" src="/pepboy/" title="PEP Boy 98" allow="clipboard-write; web-share"></iframe>';
      var f = A.body.querySelector('iframe');
      // owner 2026-12-21: the window is the console and nothing else: no white around it, no maximize, no resizing.
      // The page draws the console 0.727 as wide as tall, 6 px at the sides, right under the title bar (it says so itself); the window
      // takes exactly that size, as large as the screen allows (at most 660 px wide).
      A.host.classList.add('pst-win');
      A.full = function () {};
      var css0 = A.host.style.width, late = 0;
      function fit() {
        if (!f.isConnected) { window.removeEventListener('resize', turned); clearTimeout(late); return; }
        var host = A.host, iw = window.innerWidth, ih = window.innerHeight;
        // a phone on its side: a low, wide screen. The console takes all its height, whole and in the middle.
        var low = iw > ih && ih <= 500 && iw >= 540 && window.matchMedia('(pointer: coarse)').matches, phone = iw <= 760 && !low;
        if ((phone || low) && !A.moved) { host.style.top = '4px'; host.style.setProperty('--app-top', '4px'); }   // all the height for the console
        // owner 2026-12-25: back in portrait the window kept its landscape pixels and both sides were cut off
        if (phone) { host.style.width = css0; host.style.left = host.style.transform = ''; }
        else if (!A.moved) host.style.transform = 'none';
        // measured with the frame folded: a window pressed by its max-height gives a wrong (even negative) title bar
        f.style.width = f.style.transform = f.style.margin = ''; f.style.height = '0px';
        var top = host.getBoundingClientRect().top, bar = host.offsetHeight - f.offsetHeight, side = host.offsetWidth - f.clientWidth;
        var room = low ? ih - top - 48 - bar - 4 : Math.max(260, phone ? ih - top - 48 - bar - 4 : ih - 130 - bar);
        // since 27 Dec the console has a row of tabs: the page says its proportions and the free height around it itself
        var ratio = 0.727, gap = 28; try { var said = f.contentDocument.documentElement.dataset; ratio = parseFloat(said.ratio) || ratio; gap = parseFloat(said.gap) || gap; } catch (e) {}
        if (low) {
          // drawn at its portrait size and shrunk as a picture: squeezed that small, its letters ran over the edge
          var fw = 352, fh = 620; f.style.width = fw + 'px'; f.style.height = fh + 'px';
          try { fh = Math.min(fh, Math.ceil(f.contentDocument.querySelector('main').getBoundingClientRect().height) + gap); } catch (e) {}
          var k = Math.min(1, room / fh);
          f.style.height = fh + 'px'; f.style.transformOrigin = '0 0'; f.style.transform = 'scale(' + k + ')';
          f.style.margin = '0 ' + -Math.ceil(fw * (1 - k)) + 'px ' + -Math.ceil(fh * (1 - k)) + 'px 0';
          host.style.width = Math.ceil(fw * k + side) + 'px';
          if (!A.moved) host.style.left = Math.max(8, (iw - host.offsetWidth) / 2) + 'px';
          return;
        }
        var w = Math.min(660, (room - gap) * ratio, (phone ? host.clientWidth : iw - 16) - side - 12);
        var h = Math.floor(w / ratio + gap);
        // phones: the page draws a taller console with bigger buttons; the window takes its real height
        if (phone) {
          f.style.height = room + 'px';
          // as tall as the console when the screen width limits it; a short screen keeps all the height (the console
          // then sizes itself to it), so the two never chase each other
          h = room;
          try { var m = f.contentDocument.querySelector('main'), mb = m && m.getBoundingClientRect(); if (mb && mb.height && mb.width >= f.clientWidth - 20) h = Math.min(room, Math.ceil(mb.height) + Math.min(16, gap)); } catch (e) {}
        }
        f.style.height = h + 'px';
        if (!phone) {
          host.style.width = Math.ceil(w + 12 + side) + 'px';
          if (!A.moved) host.style.left = Math.max(8, (iw - host.offsetWidth) / 2) + 'px';
          fitAboveTaskbar(f);
        }
      }
      // turning a phone reports its new size in steps: once more when it has settled
      function turned() { fit(); clearTimeout(late); late = setTimeout(fit, 300); }
      // keys go to the game: when it opens and whenever its window is clicked (also the title bar)
      var keysToGame = function () { try { if (!A.host.classList.contains('is-min')) f.contentWindow.focus(); } catch (e) {} };
      A.host.addEventListener('pointerup', function (e) { if (!e.target.closest('.win-ctl')) keysToGame(); });
      f.addEventListener('load', function () {
        try { var d = f.contentDocument; d.documentElement.style.background = 'transparent'; d.body.style.background = 'transparent'; } catch (e) {}
        keysToGame(); fit();
      });
      window.addEventListener('resize', turned);
      A.stop = function () { window.removeEventListener('resize', turned); clearTimeout(late); };
      setTimeout(fit, 0);
    }, 520);
  }
  // PEP Boy, already switched to Pepe Bros (its own button of the console, so an old copy of the console just opens the menu)
  function pepeBrosApp() {
    var A = pepstationApp(), f = A && A.body.querySelector('iframe'); if (!f) return A;
    var tries = 0, go = function () {
      var b = null; try { b = f.contentDocument.getElementById('brosPack'); } catch (e) {}
      if (b && !b.disabled && b.onclick) { if (b.getAttribute('aria-pressed') !== 'true') b.click(); } else if (f.isConnected && tries++ < 60) setTimeout(go, 150);
    };
    go(); return A;
  }
  // PEP Boy challenges in LAN Party (owner, 2026-12-22): one short line in the chat with a button; the button opens the
  // same cartridge with the score to beat. The score comes from the player's own console, so it is for fun, never for PEP.
  var pepDuel = null;   // { cart, target, nick, at }: the challenge you took last, to answer it by name
  function pepCart(id) {
    if (id >= 10000 && SEASON !== 'nye' && Date.now() < new Date(2026, 11, 27).getTime()) return '';   // a surprise until 27 December
    return id >= 1 && id <= 9999 ? ['Lily Leap', 'Pond Tank', 'Fly Feast', 'Pond Rush', 'Pond Dive', 'Duck Duty'][(id - 1) % 6] + ' #' + ('000' + id).slice(-4)
      : { 10000: 'Brick Party', 10001: 'Firework Fren', 10002: 'The Morning After' }[id] || '';
  }
  function pepDuelOpen(id, score, nick) {
    if (!pepCart(id)) return;
    pepDuel = score ? { cart: id, target: score, nick: nick || '', at: Date.now() } : null;   // no score: an invite to a stage
    var A = pepstationApp(), f = A && A.body.querySelector('iframe');
    if (f) f.setAttribute('src', '/pepboy/?' + (score ? 'duel=PEP-' + ('000' + id).slice(-Math.max(4, String(id).length)) + '-' + score : 'cart=' + id));
  }
  function pepPost(m, frame) {
    var id = Math.floor(m.cart), score = Math.floor(m.score), name = pepCart(id), cn = '';
    if (!name || !(score > 0 && score <= 999999)) return;
    var d = pepDuel && pepDuel.cart === id && m.beat === pepDuel.target && Date.now() - pepDuel.at < 3600000 ? pepDuel : null;
    try { cn = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
    var t = (d && d.nick ? '@' + d.nick + ' I beat your ' + d.target + ': ' : '\ud83c\udfae ') + score + ' pts in ' + name + '. ' + (d ? 'Your move, fren!' : 'Who beats that?') + ' [pep:' + id + ':' + score + ']';
    var say = function (x) { try { frame.postMessage(Object.assign({ type: 'pepboy-posted' }, x), location.origin); } catch (e) {} };
    say({ got: true });   // the console waits for this: an older PondOS tab never answers
    // a login that ran out is renewed first; a chat that does not answer in 15 s is an error, not a frozen button
    Promise.race([freshSession().then(function () { return chatRpc('gry_lobby_say', { p_text: t, p_nick: cn }); }),
      new Promise(function (x, no) { setTimeout(function () { no(new Error('NO ANSWER. CHECK THE CHAT')); }, 15000); })]).then(function (r) {
      if (r && r.error) throw new Error(r.error);
      if (d) pepDuel = null;
      say({ ok: true });
    }).catch(function (e) {
      var g = /nickname/i.test(e.message);
      say({ error: g ? 'PICK A NICKNAME IN LAN PARTY FIRST' : e.message });
      if (g) lanParty();
    });
  }
  // PEP Boy ALL TIME (owner, 2026-12-23): the console itself may not use the network, so PondOS asks the server for its
  // top 10s and sends a player's best run (Discord name, or the guest nickname the console passes on).
  // games/supabase/update_pepboy_scores.sql. Scores come from the player's own console: glory, never PEP.
  var pepTopWait = null, pepTopAt = 0;
  function pepTop(m, frame) {
    var say = function (x) { try { frame.postMessage(Object.assign({ type: 'pepboy-top' }, x), location.origin); } catch (e) {} };
    if (!pepTopWait || m.fresh || Date.now() - pepTopAt > 60000) {
      pepTopAt = Date.now();
      pepTopWait = freshSession().then(function () { return rpc('gry_pepboy_top', {}); });
    }
    var mine = pepTopWait;
    mine.then(function (r) { say({ data: r }); }, function () { if (pepTopWait === mine) pepTopWait = null; say({ data: null }); });
  }
  function pepScore(m, frame) {
    var n = function (x) { return Math.floor(Number(x)) || 0; }, cart = n(m.cart);
    var say = function (x) { try { frame.postMessage(Object.assign({ type: 'pepboy-score', cart: cart }, x), location.origin); } catch (e) {} };
    freshSession().then(function () {
      return rpc('gry_pepboy_submit', { p_cart: cart, p_nick: String(m.nick || '').slice(0, 20), p_score: n(m.score), p_ms: n(m.ms), p_stage: n(m.stage) });
    }).then(function (r) { pepTopWait = null; say({ ok: true, best: r.best, place: r.place, nick: r.nick }); }, function (e) { say({ error: e.message }); });
  }
  // PEPE BROS TOP 10 (owner, 2026-12-26): the same for its 15 stages, points and time. games/supabase/update_pepbros_scores.sql
  var brosTopWait = null, brosTopAt = 0;
  function brosTop(m, frame) {
    var say = function (x) { try { frame.postMessage(Object.assign({ type: 'pepbros-top' }, x), location.origin); } catch (e) {} };
    if (!brosTopWait || m.fresh || Date.now() - brosTopAt > 60000) {
      brosTopAt = Date.now();
      brosTopWait = freshSession().then(function () { return rpc('gry_pepbros_top', {}); });
    }
    var mine = brosTopWait;
    mine.then(function (r) { say({ data: r }); }, function () { if (brosTopWait === mine) brosTopWait = null; say({ data: null }); });
  }
  function brosScore(m, frame) {
    var stage = Math.floor(Number(m.stage)) || 0;
    var say = function (x) { try { frame.postMessage(Object.assign({ type: 'pepbros-score', stage: stage }, x), location.origin); } catch (e) {} };
    freshSession().then(function () {
      return rpc('gry_pepbros_submit', { p_stage: stage, p_nick: String(m.nick || '').slice(0, 20), p_score: Math.floor(Number(m.score)) || 0, p_ms: Math.floor(Number(m.ms)) || 0 });
    }).then(function (r) { brosTopWait = null; say({ ok: true, score: r.score, ms: r.ms, place: r.place, nick: r.nick }); }, function (e) { say({ error: e.message }); });
  }
  // PEPE BROS SHADOW RACES (owner, 2026-12-26): a run kept as a shadow (games/supabase/update_pepbros_shadows.sql) and sent as a
  // link, meme/#bros=<id>, or a button in LAN Party, [bros:<id>]. The fren runs against it in PEP Boy.
  var BROS_ID = /^[0-9a-f]{12}$/, brosRace = null;   // { id, nick, stage, ms, at }: the shadow you took last, to answer it by name
  function brosOpen(id) {
    if (!BROS_ID.test(id || '')) return;
    var A = pepstationApp(), f = A && A.body.querySelector('iframe');
    // who has the link gets in before 27 December too
    if (f) f.setAttribute('src', '/pepboy/?' + (SEASON !== 'nye' && Date.now() < new Date(2026, 11, 27).getTime() ? 'season=nye&' : '') + 'shadow=' + id);
  }
  function brosShadow(m, frame) {
    var id = String(m.id || ''), say = function (x) { try { frame.postMessage(Object.assign({ type: 'pepbros-shadow', id: id }, x), location.origin); } catch (e) {} };
    if (!BROS_ID.test(id)) return;
    freshSession().then(function () { return rpc('gry_pepbros_shadow', { p_id: id }); }).then(function (r) {
      if (r) brosRace = { id: id, nick: r.nick, stage: r.stage, ms: r.ms, at: Date.now() };
      say({ data: r });
    }, function (e) { say({ data: null, error: e.message || 'No answer' }); });
  }
  function brosShadowSave(m, frame) {
    var n = function (x) { return Math.floor(Number(x)) || 0; };
    var say = function (x) { try { frame.postMessage(Object.assign({ type: 'pepbros-shadow-saved' }, x), location.origin); } catch (e) {} };
    if (!Array.isArray(m.path) || m.path.length > 9001) return;
    freshSession().then(function () {
      return rpc('gry_pepbros_shadow_save', { p_stage: n(m.stage), p_nick: String(m.nick || '').slice(0, 20), p_score: n(m.score), p_ms: n(m.ms), p_bros: n(m.bros), p_path: m.path.map(n) });
    }).then(function (r) { brosTopWait = null; say({ id: r.id }); }, function (e) { say({ error: e.message }); });
  }
  function brosPost(m, frame) {
    var id = String(m.id || ''), stage = Math.floor(m.stage), ms = Math.floor(m.ms), bros = Math.floor(m.bros), cn = '';
    if (!BROS_ID.test(id) || !(stage >= 1 && stage <= 15) || !(ms > 0)) return;
    var d = brosRace && m.beat === brosRace.id && brosRace.stage === stage && brosRace.ms > ms && Date.now() - brosRace.at < 7200000 ? brosRace : null;
    try { cn = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
    var sec = function (x) { return (x / 1000).toFixed(2) + ' s'; };
    var t = d ? '@' + d.nick + ' \ud83d\udc7b I beat your shadow on Pepe Bros stage ' + stage + ' by ' + sec(d.ms - ms) + '. Your move, fren! [bros:' + id + ']'
      : '\ud83d\udc7b Race my shadow! Pepe Bros stage ' + stage + ' in ' + sec(ms) + ', ' + bros + (bros === 1 ? ' bro' : ' bros') + ' saved. [bros:' + id + ']';
    var say = function (x) { try { frame.postMessage(Object.assign({ type: 'pepboy-posted' }, x), location.origin); } catch (e) {} };
    say({ got: true });
    Promise.race([freshSession().then(function () { return chatRpc('gry_lobby_say', { p_text: t, p_nick: cn }); }),
      new Promise(function (x, no) { setTimeout(function () { no(new Error('NO ANSWER. CHECK THE CHAT')); }, 15000); })]).then(function (r) {
      if (r && r.error) throw new Error(r.error);
      if (d) brosRace = null;
      say({ ok: true });
    }).catch(function (e) {
      var g = /nickname/i.test(e.message);
      say({ error: g ? 'PICK A NICKNAME IN LAN PARTY FIRST' : e.message });
      if (g) lanParty();
    });
  }
  // HOW DID IT GO (owner, 2026-12-26): a finished run against somebody's challenge goes to the server by itself, won or lost, and
  // the message in LAN Party gets one line: "⚔ 4 frens tried · 👑 Byl beat it: 9640". Who lost is counted, never named. The
  // challenger (Discord) gets one push at the first win. games/supabase/update_duel_results.sql. For fun, never for PEP.
  function duelResult(m) {
    var n = function (x) { return Math.max(0, Math.floor(Number(x)) || 0); }, tag = String(m.tag || '');
    if (!/^(pep:\d{1,5}:\d{1,6}|bros:[0-9a-f]{12})$/.test(tag)) return;
    freshSession().then(function () {
      return chatRpc('gry_duel_result', { p_tag: tag, p_nick: String(m.nick || '').slice(0, 20), p_value: n(m.value), p_ms: n(m.ms), p_stage: n(m.stage), p_bros: n(m.bros) });
    }).then(function (r) { if (r) paintDuels([r]); }, function () {});   // no chat, no line: the game goes on
  }
  var duelAt = 0;
  function duelLine(x) {
    var bros = /^bros:/.test(x.tag), n = Number(x.n) || 0, won = x.result != null;
    return '\u2694 ' + n + (n === 1 ? ' fren' : ' frens') + ' tried \u00b7 ' + (won ? '\ud83d\udc51 <b>' + esc(x.nick || 'A guest') + '</b> beat it' + (bros ? ' by ' + (Number(x.by) / 1000).toFixed(2) + ' s' : ': ' + Number(x.result)) : 'still standing');
  }
  function paintDuels(list) {
    var by = {}; list.forEach(function (x) { by[x.id] = x; });
    document.querySelectorAll('.lan-log .lan-msg').forEach(function (row) {
      var x = row._m && by[row._m.id]; if (!x) return;
      var l = row.querySelector('.lan-tries'), log = row.parentNode, low = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
      if (!l) { l = el('div', { class: 'lan-tries' }); row.appendChild(l); }
      l.innerHTML = duelLine(x);
      if (low) log.scrollTop = log.scrollHeight;
    });
    duelNews(list);
  }
  function loadDuels() { duelAt = Date.now(); return chatRpc('gry_duel_lines', {}).then(function (r) { paintDuels(Array.isArray(r) ? r : []); }, function () {}); }
  // my challenge was beaten: one balloon per challenge on this device (the phone gets its own push)
  function duelNews(list) {
    var K = 'pondos-duel-seen', seen = []; try { seen = JSON.parse(localStorage.getItem(K) || '[]'); } catch (e) {} if (!Array.isArray(seen)) seen = [];
    list.forEach(function (x) {
      if (!x.mine || x.result == null || seen.indexOf(x.id) >= 0 || !verifiedHere()) return;
      seen.push(x.id); try { localStorage.setItem(K, JSON.stringify(seen.slice(-40))); } catch (e) {}
      try { if (localStorage.getItem(LAN_ALERTS) === 'mute') return; } catch (e) {}
      var p = x.tag.split(':'), bros = p[0] === 'bros';
      autoNotice(5, function () {
        var b = balloon(esc(x.nick || 'A guest') + ' beat your ' + (bros ? 'shadow' : p[2]), (bros ? 'Pepe Bros, ' + (Number(x.by) / 1000).toFixed(2) + ' s faster. ' : esc(pepCart(+p[1])) + ': ' + Number(x.result) + ' pts. ') + 'Your move, fren!<br><u>Open the LAN Party chat</u>', 'pepstation');
        b.style.cursor = 'pointer';
        b.addEventListener('click', function (e) { if (!e.target.closest('button')) { lanParty(); b.remove(); } });
      });
    });
  }
  // a Pond Golf round posted to LAN Party (from the game, or straight from the fren card): "beat my score" + a button
  var golfDuel = null;   // { nick, at }: the fren to @mention with the next round you post
  function golfPost(id, strokes) {
    var gd = golfDuel && Date.now() - golfDuel.at < 3600000 ? golfDuel : null; golfDuel = null;
    var cn = ''; try { cn = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
    var t = (gd ? '@' + gd.nick + ' ' : '') + '⛳ I shot ' + strokes + ' on today\u2019s Pond Golf. ' + (gd ? 'Beat me, fren!' : 'Who beats that?') + ' [golf:' + id + ']';
    return chatRpc('gry_lobby_say', { p_text: t, p_nick: cn });
  }
  // BATTLE OF THREE LILIES (games/lilies.html): 10 flies on 3 lily pads, two frens, no need to be online together.
  // id: a challenge to accept or a duel to show; 'new' opens "Create Challenge". An open window is pointed there.
  function liliesApp(id) {
    pondBadge('lilies', 0);
    var q = id === 'new' ? '&tab=create' : id && /^[0-9a-f-]{36}$/i.test(id) ? '&c=' + id : '';
    var src = BASE + 'games/lilies.html?embed=1' + q;
    var A = openApp('lilies', 'BATTLE OF THREE LILIES.EXE', 'lilies', function (A) {
      A.body.innerHTML = '<iframe class="app-frame fit-frame" src="' + src + '" title="Battle of Three Lilies" allow="web-share; clipboard-write"></iframe>';
    }, 720);
    var fr = A.body.querySelector('iframe'); if (q && fr && fr.getAttribute('src') !== src) fr.setAttribute('src', src);
    return A;
  }
