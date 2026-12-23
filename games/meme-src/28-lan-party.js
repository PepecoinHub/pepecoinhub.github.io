  // A Haze group payout prepared elsewhere (Pepe Guesser host tools) opens its review in the LAN Party chat.
  var lanHaze = null, lanPendingReview = null;
  function lanParty() {
    var A = openApp('lan', 'LAN Party - #pond chat', 'gif-085-still', function (A) {
      var listPref = null; try { listPref = localStorage.getItem(LAN_LIST); } catch (e) {}
      A.host.classList.add('lan-win');
      A.body.innerHTML =
        '<div class="lan-top"><button type="button" class="app-btn lan-list-btn" aria-expanded="false" aria-controls="lan-buddies" title="Who is online"><span class="lan-dot" aria-hidden="true"></span> <b class="lan-n">' + (onlineN == null ? '…' : onlineN) + '</b> online</button>' +
        '<span class="lan-room">#pond</span><span class="grow"></span><button type="button" class="app-btn lan-help" aria-label="Help: how to link Haze for tips" title="Help: how to link Haze">?</button><button type="button" class="app-btn lan-alerts" aria-label="Change LAN Party notification settings">Alerts: All</button><span class="lan-host-tag" hidden title="You can delete messages and mute people">Mod</span>' +
        '<details class="lan-haze-tools" hidden><summary class="app-btn">◇ Haze</summary><div class="lan-haze-actions"></div></details></div>' +
        '<div class="lan-drop" hidden aria-label="PEP Drop"></div>' +
        '<div class="lan-main"><div class="lan-log" role="log" aria-live="polite"><p class="bin-tip">Connecting to the pond…</p></div>' +
        '<aside class="lan-buddies" id="lan-buddies" aria-label="Who is online"><div class="lan-bl"><p class="lan-bh">Loading…</p></div></aside></div>' +
        '<div class="emo-pop" hidden role="group" aria-label="Pepe emotes and GIFs"><div class="emo-head"><input type="search" class="emo-q" placeholder="Search KLIPY GIFs &amp; Pepes… (gm, wagmi)" aria-label="Search KLIPY GIFs and Pepes" autocomplete="off" maxlength="50">' +
        '<div class="emo-tabs" aria-label="Jump to"><button type="button" data-t="recent" title="Recently used">⏱</button>' + EMO_FAM.map(function (f) { return '<button type="button" data-t="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '<button type="button" data-t="gif" title="Animated Pepes">Animated</button></div></div>' +
        '<div class="emo-grid" role="group" aria-label="Emotes and GIFs"></div><div class="gif-foot" hidden><span class="gif-by">GIFs powered by KLIPY</span></div></div>' +
        '<form class="app-row lan-form"><button type="button" class="app-btn emo-btn" aria-expanded="false" aria-label="Pepes and GIFs" title="Pepes and GIFs"><img src="' + EMO_DIR + 'peepo_happy.webp' + EMO_V + '" alt="" width="22" height="22"></button><button type="button" class="app-btn lan-duel-btn" aria-expanded="false" aria-label="Throw a challenge to the chat" title="Throw a challenge to the chat">⚔️</button><button type="button" class="app-btn lan-poll-btn" aria-expanded="false" aria-label="Start a poll" title="Start a poll" hidden>📊</button><input name="n" class="lan-nick" maxlength="20" autocomplete="nickname" placeholder="Nickname" aria-label="Nickname" hidden><input name="t" maxlength="200" autocomplete="off" placeholder="Say gm…" aria-label="Message"><button type="submit" class="app-btn">Send</button></form>' +
        '<p class="hs-note lan-note"></p><p class="hs-note lan-ment" hidden><button type="button" class="app-btn lan-ment-btn"></button> <span></span></p>' +
        '<div class="lan-status"><span class="lan-st">Connecting…</span><span class="lan-grip" role="separator" tabindex="0" aria-orientation="horizontal" aria-label="Chat height. Drag, or use the arrow keys, to make the chat taller or shorter" title="Drag to make the chat taller"><i></i><i></i><i></i></span></div>';
      var log = A.body.querySelector('.lan-log'), form = A.body.querySelector('.lan-form'), inp = form.querySelector('input[name=t]'), note = A.body.querySelector('.lan-note');
      // Characters-left hint near the server's 200-character limit (the input stops at maxlength without telling why).
      var lanCount = document.createElement('p'); lanCount.className = 'hs-note lan-count'; lanCount.hidden = true; lanCount.setAttribute('aria-live', 'polite'); form.after(lanCount);
      function paintCount() {
        var max = inp.maxLength > 0 ? inp.maxLength : 200, left = max - inp.value.length;
        lanCount.hidden = left > 40; lanCount.textContent = left <= 0 ? 'Limit reached: ' + max + ' characters max.' : left + (left === 1 ? ' character left' : ' characters left');
        lanCount.style.color = left <= 10 ? '#e66' : '';
      }
      inp.addEventListener('input', paintCount); inp.addEventListener('focus', paintCount);
      // ⚔ in the chat bar (owner, 2026-12-05): throw an open challenge to everyone here. Curling: the challenge is
      // posted to the chat with a Take button once your shot is in; Pond King: rock, paper, scissors for the throne.
      var duelBtn = form.querySelector('.lan-duel-btn'), duelBar = null;
      duelBtn.addEventListener('click', function () {
        if (duelBar) { duelBar.remove(); duelBar = null; duelBtn.setAttribute('aria-expanded', 'false'); return; }
        duelBar = el('div', { class: 'app-row lan-duel-bar' }, '<span class="grow">Challenge the chat:</span><button type="button" class="app-btn go" data-d="curl">🥌 Pond Curling</button><button type="button" class="app-btn" data-d="golf">⛳ Pond Golf</button><button type="button" class="app-btn" data-d="king">👑 Pond King</button>');
        form.before(duelBar); duelBtn.setAttribute('aria-expanded', 'true');
        duelBar.addEventListener('click', function (e) {
          var b = e.target.closest('[data-d]'); if (!b) return;
          var k = b.getAttribute('data-d'); duelBar.remove(); duelBar = null; duelBtn.setAttribute('aria-expanded', 'false');
          if (k === 'king') { pondKingApp(); return; }
          // ⛳ golf (owner, 2026-12-07): today's ranked round already in → it goes to the chat as "Who beats that?";
          // no round yet → the course opens, and its "Challenge the chat" button posts the round when it is done
          if (k === 'golf') {
            golfDuel = null;
            rpc('gry_golf_board', {}).then(function (b) {
              if (!b || !b.mine || !b.mine.id) { golfApp(); return; }
              return golfPost(b.mine.id, b.mine.strokes).then(function (r) { if (r && r.error) throw new Error(r.error); force = true; poll(); });
            }).catch(function () { golfApp(); });
            return;
          }
          if (!anySession()) { logOn(); return; }
          curlDuel = { nick: null, at: Date.now() }; curlingApp('new');
        });
      });
      var main = A.body.querySelector('.lan-main'), listBtn = A.body.querySelector('.lan-list-btn'), bl = A.body.querySelector('.lan-bl');
      A.body.querySelector('.lan-help').addEventListener('click', hazeHowto);
      var stEl = A.body.querySelector('.lan-st'), hostTag = A.body.querySelector('.lan-host-tag'), alertsBtn = A.body.querySelector('.lan-alerts');
      var canMod = false, who = null, whoT = 0;
      var lastNew = Date.now(), last = 0, seen = {}, timer = 0, alive = true, first = true, live = false, ringT = 0, want = 0, force = false, busy = false, rerun = false, unread = 0;
      var hazeTips = null;
      var drop = pepDrop(A.body.querySelector('.lan-drop'), { said: function () { force = true; poll(); }, review: function (id) { if (hazeTips && id) hazeTips.reviewGroup(id); else if (hazeTips) { var t = A.body.querySelector('.lan-haze-tools'); if (t) t.open = true; } else if (id) lanPendingReview = id; } });
      import(BASE + 'games/js/haze-tips.mjs?v=20261220link').then(function (m) {
        if (!alive) return;
                // messageTips: false: 💚 Tip lives on the fren card (click a name), not on every message (Lemon, 2026-11-20)
        hazeTips = m.createHazeTips({ rpc: chatRpc, session: anySession, login: logOn, notify: function (text) { note.textContent = text; }, chatLog: log, chatInput: inp, messageTips: false,
          frogPost: GOCHI, invoke: hazeInvoke });
        if (hazeTips) {
          var hazeTools = A.body.querySelector('.lan-haze-tools');
          hazeTools.hidden = false;
          hazeTips.mount(hazeTools.querySelector('.lan-haze-actions'));
          Object.keys(seen).forEach(function (id) { hazeTips.bindMessage(seen[id], seen[id]._m); });
          hazeTips.sync();
          lanHaze = hazeTips;
          // Community drops start as a thin closed bar under the chat (owner, 2026-12-05): the summary still says
          // how many and how many are live; the frog opens it when they want, and the choice is remembered
          var DROPS_OPEN = 'pondos-lan-drops-open';
          // a drop you can still join lights the closed bar up (owner, 2026-12-05): the gift on the taskbar is not
          // enough, the bar itself must say "join"
          var markJoin = function (pn) {
            var n = pn.querySelectorAll('.haze-drop-card.is-joinable').length, sm = pn.querySelector('summary'); if (!sm) return;
            pn.classList.toggle('has-join', n > 0);
            var b = sm.querySelector('.lan-drops-join');
            if (n && !b) sm.appendChild(el('b', { class: 'lan-drops-join' }, '🎁 ' + n + ' to join'));
            else if (n && b) { var t = '🎁 ' + n + ' to join'; if (b.textContent !== t) b.textContent = t; }
            else if (!n && b) b.remove();
          };
          var shut = function (pn) {
            if (pn._pondos) return; pn._pondos = true;
            markJoin(pn);
            if (window.MutationObserver) new MutationObserver(function () { markJoin(pn); }).observe(pn, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
            var want = false; try { want = localStorage.getItem(DROPS_OPEN) === '1'; } catch (e) {}
            pn.open = want;
            pn.addEventListener('toggle', function () { try { localStorage.setItem(DROPS_OPEN, pn.open ? '1' : '0'); } catch (e) {} });
          };
          var pnNow = A.body.querySelector('.haze-drop-panel'); if (pnNow) shut(pnNow);
          else if (window.MutationObserver) { var mo = new MutationObserver(function () { var pn = A.body.querySelector('.haze-drop-panel'); if (pn) { mo.disconnect(); shut(pn); } }); mo.observe(A.body, { childList: true, subtree: true }); }
          if (lanPendingReview) { var pend = lanPendingReview; lanPendingReview = null; hazeTips.reviewGroup(pend); }
        }
      }).catch(function () { /* Tipping must never interrupt the ordinary chat. */ });
      var alertMode = 'all';
      try { alertMode = localStorage.getItem(LAN_ALERTS) || 'all'; } catch (e) {}
      if (['all', 'mentions', 'mute'].indexOf(alertMode) < 0) alertMode = 'all';
      var isMinimized = function () { return A.host.classList.contains('is-min'); };
      // Only show a counter on a minimized window. Never mark a new mention as read until LAN Party is visible.
      var paintUnread = function () {
        if (!A.taskBtn) return;
        var count = alertMode === 'mute' ? 0 : unread;
        A.taskBtn.classList.toggle('lan-has-unread', count > 0);
        if (count > 0) A.taskBtn.setAttribute('data-unread', count > 99 ? '99+' : String(count));
        else A.taskBtn.removeAttribute('data-unread');
        var name = 'LAN Party - #pond chat' + (count ? ' (' + count + ' unread)' : '');
        A.taskBtn.title = name;
        A.taskBtn.setAttribute('aria-label', name);
      };
      var paintAlerts = function () {
        var labels = { all: 'All', mentions: '@Only', mute: 'Muted' };
        alertsBtn.textContent = 'Alerts: ' + labels[alertMode];
        alertsBtn.dataset.short = labels[alertMode];
        alertsBtn.title = alertMode === 'all' ? 'Badge for all new messages; popups only for mentions' :
          alertMode === 'mentions' ? 'Badge and popup only for mentions (game invites in a future update)' : 'No LAN Party badges or mention popups';
      };
      alertsBtn.addEventListener('click', function () {
        alertMode = alertMode === 'all' ? 'mentions' : alertMode === 'mentions' ? 'mute' : 'all';
        unread = 0;
        try { localStorage.setItem(LAN_ALERTS, alertMode); } catch (e) {}
        paintAlerts(); paintUnread();
      });
      paintAlerts();

      // ----- who is online: a buddy list beside the log (a wide window) or folded under the top bar (a phone)
      var wide = function () { return A.host.offsetWidth >= 600; };
      var showList = function (on) {
        main.classList.toggle('list-on', on); listBtn.setAttribute('aria-expanded', String(on)); listBtn.setAttribute('aria-pressed', String(on));
        if (on) loadWho();
      };
      listBtn.addEventListener('click', function () {
        var on = !main.classList.contains('list-on'); showList(on);
        try { localStorage.setItem(LAN_LIST, on ? '1' : '0'); } catch (e) {}
      });
      if (window.innerWidth > 760 && A.host.offsetWidth < 600) A.host.style.width = 'min(660px, calc(100vw - 16px))';
      var row = function (p, kind) {
        var tip = kind === 'fren' ? (p.me ? 'You' : 'Online now, verified with Discord') : 'Guest, wrote here in the last 15 minutes';
        var tag = FREN && kind === 'fren' && FREN_ID.test(p.user_id || '') ? 'button' : 'span';
        return '<li><' + tag + (tag === 'button' ? ' type="button"' : '') + ' class="lan-who lan-buddy is-' + kind + '" data-u="' + esc(p.user_id || '') + '" data-n="' + esc(p.nick) + '" title="' + tip + '">' +
          (kind === 'fren' && p.av ? '<span class="lan-bav" aria-hidden="true" data-i="' + whoAv.push(p.av) + '"><span class="lan-flower"></span></span>' : '<span class="lan-flower" aria-hidden="true"></span>') + '<span class="lan-bn">' + esc(p.nick) + (p.me ? ' <i>(you)</i>' : '') + '</span>' + (kind === 'fren' ? '<span class="hs-ok" aria-label="verified">✓</span>' + stSlot(p.user_id) : '') + '</' + tag + '></li>';
      };
      // the Fren of each fren (from their Passport) as a small face in the list; the flower stays until it loads
      var whoAv = [];
      var paintWhoAv = function () {
        var spots = bl.querySelectorAll('.lan-bav'); if (!spots.length) return;
        var av = whoAv;
        avatarOptions().then(function (o) {
          passportCss();
          spots.forEach(function (sp) {
            var look = avatarLook(o, av[+sp.getAttribute('data-i') - 1]);
            if (look && sp.isConnected) sp.replaceChildren(avatarStack(o, look));
          });
        }, function () {});
      };
      var paintWho = function () {
        if (!who) return;
        whoAv = [];
        var fr = who.frens || [], gu = who.guests || [], lurk = Math.max(0, who.lurkers || 0);
        bl.innerHTML = '<p class="lan-bh">Frens online (' + fr.length + ')</p>' + (fr.length ? '<ul>' + fr.map(function (p) { return row(p, 'fren'); }).join('') + '</ul>' : '<p class="lan-empty">No verified frens right now.</p>') +
          (gu.length ? '<p class="lan-bh">Guests chatting (' + gu.length + ')</p><ul>' + gu.map(function (p) { return row(p, 'guest'); }).join('') + '</ul>' : '') +
          (lurk ? '<p class="lan-lurk">+ ' + lurk + (lurk === 1 ? ' fren reading quietly' : ' frens reading quietly') + '</p>' : '') +
          (who.local ? '<p class="lan-empty">Names from the last 15 minutes of chat.</p>' : '');
        paintWhoAv();
      };
      // until gry_lobby_who is in the database, the list is made from the chat itself (who wrote in the last 15 minutes)
      var localWho = function () {
        var cut = Date.now() - 15 * 60000, fr = {}, gu = {};
        Object.keys(seen).forEach(function (id) {
          var m = seen[id]._m; if (!m || new Date(m.at).getTime() < cut) return;
          if (m.verified) fr[m.user_id || m.nick] = { user_id: m.user_id, nick: m.nick }; else gu[m.nick.toLowerCase()] = { nick: m.nick };
        });
        var f = Object.keys(fr).map(function (k) { return fr[k]; }), g = Object.keys(gu).map(function (k) { return gu[k]; });
        return { frens: f, guests: g, lurkers: Math.max(0, (onlineN || 0) - f.length - g.length), local: true };
      };
      var noWhoRpc = false;
      var loadWho = function () {
        clearTimeout(whoT);
        if (!alive) return;
        if ((!who || main.classList.contains('list-on')) && !document.hidden && !A.host.classList.contains('is-min')) {
          (noWhoRpc ? Promise.reject() : chatRpc('gry_lobby_who', { p_visitor: visitorId() })).then(function (r) { who = r || {}; paintWho(); },
            function (err) { if (err && /gry_lobby_who|function|schema cache/i.test(err.message || '')) noWhoRpc = true; who = localWho(); paintWho(); });
        }
        whoT = setTimeout(loadWho, 30000);
      };
      showList(listPref ? listPref === '1' : wide());

      // ----- the fren card: click any name (in the log or the list)
      var card = null, cardInfo = {};
      var closeCard = function () { if (card) { card.remove(); card = null; } };
      var openCard = function (b) {
        closeCard();
        var u = b.getAttribute('data-u') || '', nick = b.getAttribute('data-n') || '';
        if (!FREN || !FREN_ID.test(u)) return;   // fren cards come with the Fren Passport (beta only, verified frens only)
        var mine = anySession(), isMe = !!(mine && mine.user && mine.user.id === u);
        card = el('div', { class: 'lan-card win', role: 'dialog', 'aria-label': 'Fren card: ' + nick });
        card.innerHTML = '<div class="win-bar"><span class="win-t">Fren card</span><span class="win-ctl"><button type="button" class="w-x lan-card-x" title="Close">' + ICO.x + '<span class="sr">Close</span></button></span></div>' +
          '<div class="lan-card-in"><div class="lan-card-pic"><img src="' + BASE + 'games/img/emotes/gmfren.webp" alt="" width="56" height="56"></div><div>' +
          '<b class="lan-card-n">' + esc(nick) + (isMe ? ' <i>(you)</i>' : '') + ' <span class="hs-ok" title="Verified with Discord">✓</span></b>' +
          '<span class="lan-card-m">Member since <b class="lan-since">…</b></span>' +
          (stList(u).length ? '<span class="lan-card-st">' + stList(u).map(function (x) { return '<span>' + esc(x.b) + ' ' + esc(x.l) + '</span>'; }).join('') + '</span>' : '') + '</div></div>' +
          '<div class="lan-card-act"><button type="button" class="app-btn lan-c-pass">📘 Fren Passport</button>' +
          (!isMe && verifiedHere() ? '<button type="button" class="app-btn lan-c-at">@ Mention</button>' : '') +
          (!isMe && hazeTips ? '<button type="button" class="app-btn lan-c-tip">💚 Tip</button>' : '') +
          (!isMe ? '<button type="button" class="app-btn go lan-c-duel">⚔ Challenge</button>' : '') + '</div>' +
          (!isMe && hazeTips ? '<p class="lan-card-tipnote" hidden></p>' : '');
        A.body.appendChild(card);
        var br = b.getBoundingClientRect(), hr = A.body.getBoundingClientRect();
        card.style.top = Math.max(4, Math.min(br.bottom - hr.top + 4, A.body.clientHeight - card.offsetHeight - 4)) + 'px';
        card.style.left = Math.max(4, Math.min(br.left - hr.left, A.body.clientWidth - card.offsetWidth - 4)) + 'px';
        card.querySelector('.lan-card-x').addEventListener('click', closeCard);
        var pb = card.querySelector('.lan-c-pass'); pb.addEventListener('click', function () { closeCard(); frenPassport(false, { id: u, nick: nick }); });
        // 💚 Tip: a tip belongs to one chat message on the server, so it goes with this fren's newest message here
        var tb = card.querySelector('.lan-c-tip');
        if (tb) {
          var tip = hazeTips.tipFor(u, nick), tn = card.querySelector('.lan-card-tipnote');
          // Frog Post (PepeGochi): no message of theirs here is no longer a dead end; the server checks their wallet
          if (tip.state === 'post') { tb.textContent = '🐸 Frog Post'; }
          var why = { none: nick + ' has no message in the chat right now. Tip them after they write.', unlinked: nick + ' has not linked a receiving wallet yet.', checking: 'Checking ' + nick + '’s receiving wallet…' }[tip.state];
          tb.disabled = tip.state === 'none' || tip.state === 'unlinked';
          tb.title = why || (tip.state === 'post' ? 'Your PepeGochi carries native PEP to ' + nick + ' (Haze)' : 'Send ' + nick + ' native PEP with Haze');
          if (why && tip.state !== 'checking') { tn.textContent = why; tn.hidden = false; card.style.top = Math.max(4, Math.min(parseFloat(card.style.top) || 4, A.body.clientHeight - card.offsetHeight - 4)) + 'px'; }
          tb.addEventListener('click', function () { closeCard(); tip.open(); });
        }
        // ⚔ Challenge (owner, 2026-12-05): a private board-game table, announced in the chat with an @mention, so the
        // fren gets pinged and a "Sit down" button; everyone else can only watch. The challenger sits down right away.
        var db = card.querySelector('.lan-c-duel'); if (db) db.addEventListener('click', function () {
          var act = card.querySelector('.lan-card-act');
          act.innerHTML = '<p class="lan-duel-q">Challenge ' + esc(nick) + ' to…</p>' + [['curling', '🥌 Pond Curling'], ['golf', '⛳ Pond Golf'], ['connect4', '🔴 Connect Four'], ['checkers', '⚪ Checkers'], ['chess', '♟ Chess'], ['battleship', '🚢 Sea Battle']].map(function (g) {
            return '<button type="button" class="app-btn" data-g="' + g[0] + '">' + g[1] + '</button>'; }).join('') + '<p class="lan-duel-n" aria-live="polite"></p>';
          act.querySelectorAll('[data-g]').forEach(function (gb) { gb.addEventListener('click', function () {
            var key = gb.getAttribute('data-g'), dn = act.querySelector('.lan-duel-n');
            if (!anySession()) { closeCard(); logOn(); return; }
            if (key === 'curling') { curlDuel = { nick: nick, at: Date.now() }; closeCard(); curlingApp('new'); return; }
            // ⛳ golf: your ranked round of today goes to the chat with an @mention; no round yet: play first, then post
            if (key === 'golf') {
              act.querySelectorAll('[data-g]').forEach(function (x) { x.disabled = true; }); dn.textContent = 'Looking for your round today…';
              rpc('gry_golf_board', {}).then(function (b) {
                if (b && b.mine && b.mine.id) {
                  golfDuel = { nick: nick, at: Date.now() };
                  return golfPost(b.mine.id, b.mine.strokes).then(function (r) { if (r && r.error) throw new Error(r.error); closeCard(); force = true; poll(); });
                }
                golfDuel = { nick: nick, at: Date.now() }; closeCard(); golfApp();
              }).catch(function (err) { dn.textContent = err.message || 'Could not reach the course.'; act.querySelectorAll('[data-g]').forEach(function (x) { x.disabled = false; }); });
              return;
            }
            act.querySelectorAll('[data-g]').forEach(function (x) { x.disabled = true; }); dn.textContent = 'Setting up the table…';
            var gnick = ''; try { gnick = localStorage.getItem('pepgry-nick') || localStorage.getItem('pondos-wp-nick') || ''; } catch (e) {}
            var make = function (n) { return wpRpc('gry_table_create', { p_game: key, p_nick: n, p_private: true, p_spectators: true }); };
            make('').catch(function (err) { if (/nickname/i.test(err.message || '')) return make(gnick || 'Frog'); throw err; }).then(function (code) {
              return chatRpc('gry_lobby_say', { p_text: '@' + nick + ' ⚔ I challenge you to ' + BOARD_NAME[key] + '! [table:' + code + ']', p_nick: gnick }).then(function (r) {
                if (r && r.error) throw new Error(r.error);
                closeCard(); force = true; poll(); gameTable('table', code);
              });
            }).catch(function (err) { dn.textContent = err.message || 'Could not set up the table.'; act.querySelectorAll('[data-g]').forEach(function (x) { x.disabled = false; }); });
          }); });
          card.style.top = Math.max(4, Math.min(parseFloat(card.style.top) || 4, A.body.clientHeight - card.offsetHeight - 4)) + 'px';
        });
        var ab = card.querySelector('.lan-c-at'); if (ab) ab.addEventListener('click', function () {
          closeCard(); var v = inp.value; inp.value = (v && !/\s$/.test(v) ? v + ' ' : v) + '@' + nick + ' '; inp.focus(); paintCount();
        });
        pb.focus();
        // the Fren (avatar) and the join date, from the same read-only public passport the Passport window uses
        var mineCard = card, since = card.querySelector('.lan-since');
        (cardInfo[u] || (cardInfo[u] = passportOf(u).catch(function () { delete cardInfo[u]; return null; }))).then(function (d) {
          if (card !== mineCard) return;
          var st = d && d.state || {};
          since.textContent = st.member_since ? fmt.date(st.member_since) : 'unknown';
          var look = d && d.opts && avatarLook(d.opts, st.avatar);
          if (look) { passportCss(); var pic = card.querySelector('.lan-card-pic'); pic.replaceChildren(avatarStack(d.opts, look, 'The Fren of ' + nick + ': ' + avatarSay(d.opts, look))); }
        });
      };
      A.body.addEventListener('click', function (e) {
        var b = e.target.closest('button.lan-who'); if (b) { e.preventDefault(); openCard(b); return; }
        // the click's path, not e.target.closest(): "⚔ Challenge" swaps its own button for the game list, so by the
        // time the click gets here its target is no longer inside the card and the card used to close at once (2026-12-06)
        var path = e.composedPath ? e.composedPath() : [];
        if (card && path.indexOf(card) < 0 && !e.target.closest('.lan-card')) closeCard();
      });
      A.body.addEventListener('keydown', function (e) { if (e.key === 'Escape' && card) { closeCard(); e.stopPropagation(); } });

      // ----- host: delete one message, or mute the writer for 24 h (the database checks games.is_host_user)
      var modSay = function (t) { stEl.textContent = t; };
      var dropRow = function (id) { if (seen[id]) { seen[id].remove(); delete seen[id]; } };
      // the ✕ opens a small host menu on that message: Delete it, or mute whoever wrote it for 24 h
      var closeMod = function () { log.querySelectorAll('.lan-modbox').forEach(function (x) { x.remove(); }); };
      log.addEventListener('click', function (e) {
        var stb = e.target.closest('.lan-st'); if (stb) { e.preventDefault(); e.stopPropagation(); note.textContent = stb.getAttribute('title'); return; }
        var cu = e.target.closest('.lan-curl'); if (cu && cu.getAttribute('data-golf')) { golfApp(cu.getAttribute('data-golf')); return; }
        if (cu && cu.getAttribute('data-pep')) { var pr = cu.closest('.lan-msg'), pd = cu.getAttribute('data-pep').split(':'); pepDuelOpen(+pd[0], +pd[1], pr && pr._m ? pr._m.nick : ''); return; }
        if (cu) { if (cu.getAttribute('data-table')) gameTable('table', cu.getAttribute('data-table')); else curlingApp(cu.getAttribute('data-curl')); return; }
        var r = e.target.closest('.lan-msg'), m = r && r._m;
        var d = e.target.closest('.lan-del');
        if (d && m) { var had = r.querySelector('.lan-modbox'); closeMod(); if (had) return;
          r.appendChild(el('span', { class: 'lan-modbox' }, '<button type="button" class="lan-m-del">Delete</button><button type="button" class="lan-m-mute">Mute 24 h</button>')); return; }
        var del = e.target.closest('.lan-m-del'), mute = e.target.closest('.lan-m-mute');
        if (!m || !(del || mute)) return;
        (del || mute).disabled = true;
        if (del) chatRpc('gry_lobby_hide', { p_id: m.id }).then(function () { dropRow(m.id); modSay('Message deleted'); }, function (err) { closeMod(); modSay(err.message); });
        else chatRpc('gry_lobby_mute_msg', { p_id: m.id, p_hours: 24 }).then(function () { closeMod(); modSay(m.nick + ' is muted for 24 hours, their messages from today are hidden'); force = true; poll(); }, function (err) { closeMod(); modSay(err.message); });
      });
      var modBtns = function (r) {
        if (!canMod || r.querySelector('.lan-del')) return;
        r.appendChild(el('button', { type: 'button', class: 'lan-del', title: 'Delete this message (host)', 'aria-label': 'Delete this message' }, '✕'));
      };

      // ----- drag the bottom bar to make the chat taller or shorter (remembered in this browser)
      var grip = A.body.querySelector('.lan-grip'), stBar = A.body.querySelector('.lan-status');
      // --lan-h is the chat height setting; the log can be shorter than it (on a phone the open frens list takes
      // 118px of it). Work on the setting, never on log.offsetHeight: saving the log height made every drag with the
      // list open shrink the chat by 118px, so it "bounced back" (tester video, 2026-11-16).
      var curH = function () { var v = parseFloat(A.body.style.getPropertyValue('--lan-h')); return v > 0 ? v : Math.min(window.innerHeight * 0.52, 420); };
      var maxH = function () { return Math.max(180, window.innerHeight - log.getBoundingClientRect().top - (window.innerWidth <= 760 ? 210 : 150)) + Math.max(0, curH() - log.offsetHeight); };
      var setH = function (h, save) {
        h = Math.round(Math.min(Math.max(h, 140), maxH()));
        A.body.style.setProperty('--lan-h', h + 'px');
        if (save) try { localStorage.setItem(LAN_H, String(h)); } catch (e) {}
      };
      try { var h0 = +localStorage.getItem(LAN_H); if (h0) setH(h0); } catch (e) {}
      stBar.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || A.host.classList.contains('is-max')) return;
        e.preventDefault();
        A.host.style.height = '';   // a window sized from the corner goes back to following its content
        var y0 = e.clientY, h0 = curH();
        stBar.setPointerCapture(e.pointerId); stBar.classList.add('drag');
        var mv = function (ev) { setH(h0 + ev.clientY - y0); if (log.scrollHeight - log.scrollTop - log.clientHeight < 80) log.scrollTop = log.scrollHeight; };
        var up = function () { stBar.classList.remove('drag'); setH(curH(), true); stBar.removeEventListener('pointermove', mv); stBar.removeEventListener('pointerup', up); stBar.removeEventListener('pointercancel', up); };
        stBar.addEventListener('pointermove', mv); stBar.addEventListener('pointerup', up); stBar.addEventListener('pointercancel', up);
      });
      grip.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowDown' ? 40 : e.key === 'ArrowUp' ? -40 : 0; if (!d) return;
        e.preventDefault(); setH(curH() + d, true);
      });

      var pop = A.body.querySelector('.emo-pop'), eb = A.body.querySelector('.emo-btn');
      // One picker for everything (owner, 2026-12-18): all Pepes, Apus, Peepos and Pepegas plus the animated ones in one
      // scrolling list, the buttons on top jump to a family. Typing filters the Pepes, and from 2 letters on the same
      // words also search GIFs on KLIPY (our gif-search function), shown under the Pepes. A GIF is sent at once.
      var grid = pop.querySelector('.emo-grid'), q = pop.querySelector('.emo-q'), gfoot = pop.querySelector('.gif-foot');
      var recent = function () { try { return JSON.parse(localStorage.getItem('pondos-emo-recent') || '[]').filter(function (c) { return PEPE_EMO && PEPE_EMO.by[c]; }); } catch (e) { return []; } };
      var emoBtn = function (e) { return '<button type="button" data-e="' + e.c + '" title=":' + e.c + ':"><img src="' + EMO_DIR + e.c + '.webp' + EMO_V + '" alt=":' + e.c + ':" width="40" height="40" loading="lazy"></button>'; };
      var sec = function (key, label, list) { return list.length ? '<h4 class="emo-sec" data-s="' + key + '">' + label + '</h4><div class="emo-set">' + list.map(emoBtn).join('') + '</div>' : ''; };
      var gifs = {}, gT = 0, gTok = 0, gSending = false;   // gifs[query] = { items, more, page }
      var gifTiles = function (items) {
        return items.map(function (i) {
          return '<button type="button" data-g="' + esc(i.p) + '" title="' + esc(i.t || 'GIF') + '"><img src="' + GIF_CDN + esc(i.s) + '" alt="' + esc(i.t || 'GIF') + '" width="' + (+i.w || 1) + '" height="' + (+i.h || 1) + '" loading="lazy" decoding="async"></button>';
        }).join('');
      };
      var paintGifs = function (s) {
        var set = grid.querySelector('.gif-set'), more = grid.querySelector('.gif-more'); if (!set) return;
        var g = gifs[s];
        if (s.length < 2) { set.innerHTML = '<p class="bin-tip">Type one more letter to search GIFs.</p>'; more.hidden = true; return; }
        if (!g) { set.innerHTML = '<p class="bin-tip">Searching GIFs…</p>'; more.hidden = true; return; }
        if (g.error) { set.innerHTML = '<p class="bin-tip">' + esc(g.error) + '</p>'; more.hidden = true; return; }
        set.innerHTML = g.items.length ? gifTiles(g.items) : '<p class="bin-tip">No GIFs for “' + esc(s) + '”. Try another word.</p>';
        more.hidden = !g.more;
      };
      var gifLoad = function (s, page) {
        var tok = ++gTok;
        fetch(SB_URL + '/functions/v1/gif-search?q=' + encodeURIComponent(s) + '&page=' + page)
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error((j && j.error) || 'GIFs are not available right now.'); return j; }); })
          .then(function (j) {
            var g = gifs[s] && page > 1 ? gifs[s] : { items: [] };
            g.items = g.items.concat(j.items || []); g.more = !!j.more; g.page = page; g.error = '';
            gifs[s] = g;
          }, function (err) {
            if (page === 1) gifs[s] = { items: [], error: err.message }; else note.textContent = err.message;
          }).then(function () { if (tok === gTok && curQ() === s) paintGifs(s); });
      };
      var curQ = function () { return q.value.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 50); };
      var paintEmo = function () {
        if (!PEPE_EMO) { grid.innerHTML = '<p class="bin-tip">Loading Pepes…</p>'; return; }
        var s = curQ(), html;
        pop.classList.toggle('emo-searching', !!s);
        if (s) {
          var hit = PEPE_EMO.list.filter(function (e) { return e.n.toLowerCase().indexOf(s) >= 0 || e.c.indexOf(s.replace(/\s+/g, '_')) >= 0; });
          html = sec('hit', 'Pepes', hit) +
            '<h4 class="emo-sec">GIFs</h4><div class="emo-set gif-set"></div><button type="button" class="app-btn gif-more" hidden>More GIFs</button>';
          grid.innerHTML = html; gfoot.hidden = false;
          paintGifs(s);
          clearTimeout(gT);
          if (s.length >= 2 && !gifs[s]) gT = setTimeout(function () { if (curQ() === s) gifLoad(s, 1); }, 450);
        } else {
          var rc = recent().map(function (c) { return PEPE_EMO.by[c]; });
          html = sec('recent', 'Recently used', rc) +
            EMO_FAM.map(function (f) { return sec(f[0], f[1], PEPE_EMO.list.filter(function (e) { return !e.a && e.f === f[0]; })); }).join('') +
            sec('gif', 'Animated Pepes', PEPE_EMO.list.filter(function (e) { return e.a; }));
          grid.innerHTML = html; gfoot.hidden = true;
        }
        grid.scrollTop = 0;
      };
      // the buttons on top jump to that family in the list (the search box is cleared first)
      pop.querySelector('.emo-tabs').addEventListener('click', function (e) {
        var b = e.target.closest('[data-t]'); if (!b) return;
        if (q.value) { q.value = ''; paintEmo(); }
        var h = grid.querySelector('.emo-sec[data-s="' + b.getAttribute('data-t') + '"]');
        if (h) grid.scrollTop = h.offsetTop - grid.offsetTop - 2;
      });
      q.addEventListener('input', paintEmo);
      q.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); var f = grid.querySelector('[data-e]'); if (f) f.click(); }
        if (e.key === 'Escape') { pop.hidden = true; eb.setAttribute('aria-expanded', 'false'); inp.focus(); }
      });
      // the picker floats over the bottom of the chat, right above the message box, at a fixed height. In the window's
      // own flow it pushed the message box out of view on a phone, the window scrolled, and with the keyboard up the
      // emotes ended up drawn over the messages without their search bar (Lemon, iPhone video, 2026-11-21).
      var placePop = function () {
        if (pop.hidden) return;
        var body = A.body, br = body.getBoundingClientRect(), fr = form.getBoundingClientRect(), lr = log.getBoundingClientRect();
        var bottom = fr.top - br.top + body.scrollTop - 4, room = Math.max(0, fr.top - Math.max(lr.top, br.top) - 8);
        // one long list now, so a fixed, comfortable height: up to 300px, never more than the chat has room for
        var h = Math.round(Math.min(300, Math.max(170, room)));
        pop.style.height = h + 'px'; pop.style.top = Math.max(body.scrollTop + 4, bottom - h) + 'px';
      };
      window.addEventListener('resize', placePop);
      if (window.visualViewport) window.visualViewport.addEventListener('resize', placePop);
      if (window.ResizeObserver) new ResizeObserver(placePop).observe(log);
      eb.addEventListener('click', function () {
        pop.hidden = !pop.hidden; eb.setAttribute('aria-expanded', String(!pop.hidden)); placePop();
        if (!pop.hidden) loadPepeEmotes().then(function () { paintEmo(); placePop(); });
      });
      pop.addEventListener('click', function (e) {
        if (e.target.closest('.gif-more')) { var s0 = curQ(); if (gifs[s0]) { e.target.closest('.gif-more').hidden = true; gifLoad(s0, (gifs[s0].page || 1) + 1); } return; }
        var b = e.target.closest('[data-e]'); if (!b || inp.disabled) return;
        try { var rc = JSON.parse(localStorage.getItem('pondos-emo-recent') || '[]').filter(function (c) { return c !== b.getAttribute('data-e'); }); rc.unshift(b.getAttribute('data-e')); localStorage.setItem('pondos-emo-recent', JSON.stringify(rc.slice(0, 24))); } catch (err) {}
        var v = inp.value, at = inp.selectionStart == null ? v.length : inp.selectionStart, code = ':' + b.getAttribute('data-e') + ':';
        var pre = v.slice(0, at), post = v.slice(at);
        inp.value = (pre && !/\s$/.test(pre) ? pre + ' ' : pre) + code + ' ' + post.replace(/^\s+/, '');
        pop.hidden = true; eb.setAttribute('aria-expanded', 'false'); inp.focus(); paintCount();
      });
      var nickIn = form.querySelector('.lan-nick');
      try { nickIn.value = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
      // a GIF from the picker is sent at once (owner, 2026-12-17)
      pop.addEventListener('click', function (e) {
        var b = e.target.closest('[data-g]'); if (!b || inp.disabled || gSending) return;
        var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || ''; } catch (err) {}
        var close = function () { pop.hidden = true; eb.setAttribute('aria-expanded', 'false'); };
        if (!nickIn.hidden) {
          nick = nickIn.value.trim();
          if (nick.length < 2) { close(); note.textContent = 'Pick a nickname first (2 to 20 letters or digits).'; nickIn.focus(); return; }
          try { localStorage.setItem('pepgry-nick', nick); } catch (err) {}
        }
        gSending = true; b.classList.add('gif-sending');
        chatRpc('gry_lobby_say', { p_text: '[gif:' + b.getAttribute('data-g') + ']', p_nick: nick }).then(function (r) {
          if (r && r.error) note.textContent = r.error; else { close(); paintNote(); }
          if (r && r.error && /nickname/i.test(r.error)) { close(); nickIn.hidden = false; nickIn.focus(); }
          poll();
        }, function (err) {
          note.textContent = err.message;
          if (/nickname/i.test(err.message)) { close(); nickIn.hidden = false; nickIn.focus(); }
        }).then(function () { gSending = false; b.classList.remove('gif-sending'); });
      });
      // a GIF that finishes loading keeps the chat at the bottom if you were reading the newest messages
      log.addEventListener('load', function (e) {
        var g = e.target; if (!g || !g.classList || !g.classList.contains('lan-gif')) return;
        if (log.scrollHeight - log.scrollTop - log.clientHeight < g.offsetHeight + 120) log.scrollTop = log.scrollHeight;
      }, true);
      // @mentions: highlight messages for me, suggest names after "@", ring on new ones, a switch to turn them off
      var PM = null, me = { verified: false }, mrow = A.body.querySelector('.lan-ment'), mbtn = mrow.querySelector('button');
      var forMe = function (m) { var s = anySession(); return !!(PM && me.verified && !me.optout && !(s && s.user && s.user.id === m.user_id) && (m.broadcast === true || PM.mentionsMe(m.body, me.nick))); };
      var seenMentions = function () { if (alive && !document.hidden && !isMinimized()) chatRpc('gry_mentions_seen', { p_upto: null }).catch(function () {}); };
      var paintMent = function () {
        mrow.hidden = !me.verified;
        mbtn.textContent = me.optout ? '🔕 Mentions off' : '🔔 Mentions on';
        mbtn.title = me.optout ? 'Nobody can @mention you. Click to turn mentions on.' : 'Type @ to mention a verified fren. You get a ping when someone mentions you. Click to turn off.';
        mrow.querySelector('span').textContent = '';
        Object.keys(seen).forEach(function (id) { if (seen[id]._m) seen[id].classList.toggle('lan-me', forMe(seen[id]._m)); });
      };
      mbtn.addEventListener('click', function () {
        chatRpc('gry_mention_optout', { p_off: !me.optout }).then(function (v) { me.optout = !!v; if (!v && PM) PM.askNotify(); paintMent(); }, function (err) { note.textContent = err.message; });
      });
      if (verifiedHere()) loadMentions().then(function (pm) {
        PM = pm;
        PM.attach(inp, function (q) { return me.verified ? chatRpc('gry_mention_names', { p_q: q }) : []; });
        return chatRpc('gry_my_mentions');
      }).then(function (r) {
        if (!alive || !r) return;
        me = r; paintMent();
        if (r.items && r.items.length) seenMentions();
      }).catch(function () {});
      // ----- chat polls (games/supabase/update_chat_polls.sql): a Discord fren starts one with 📊, the server writes the
      // line "📊 Poll: <question>" and the ballot is drawn under it. Same voting as the Gazette polls: one vote per account,
      // guests one per network, the split shows after you vote or once the poll closes. Typing "📊 Poll:" by hand draws nothing.
      var pollBtn = form.querySelector('.lan-poll-btn'), pollMk = null, polls = {}, pollT = 0;
      var POLL_RE = /^📊 Poll: /;
      var pollLeft = function (at) {
        var ms = new Date(at).getTime() - Date.now(); if (ms <= 0) return '';
        var m = Math.ceil(ms / 60000); return m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' d';
      };
      // the ballot itself, for a chat line and for the pinned bar alike
      var pollHtml = function (p) {
        var left = p.open ? pollLeft(p.closes_at) : '', votes = p.voters || 0, html = '';
        if (p.show_results) {
          var tot = p.total || 0, max = 0;
          p.options.forEach(function (o) { max = Math.max(max, o.votes || 0); });
          html = '<ul class="lan-pbars">' + p.options.map(function (o) {
            var n = o.votes || 0, pc = tot ? Math.round(100 * n / tot) : 0;
            return '<li class="' + (n && n === max ? 'lead' : '') + (o.id === p.my_choice ? ' mine' : '') + '"><span class="lan-pl">' + esc(o.label) + (o.id === p.my_choice ? ' ✓' : '') +
              '</span><span class="lan-pbar"><i style="width:' + pc + '%"></i></span><span class="lan-pn">' + pc + '%</span></li>';
          }).join('') + '</ul>';
        } else {
          html = '<div class="lan-popts">' + p.options.map(function (o) {
            return '<button type="button" class="app-btn lan-pv" data-c="' + esc(o.id) + '"' + (p.can_vote || (p.open && !anySession()) ? '' : ' disabled') + '>' + esc(o.label) + '</button>';
          }).join('') + '</div>';
        }
        // a goal poll (owner, 2026-12-19, Pepmas Eve): a bar counts the votes up to the goal, then the gift is "unwrapped"
        if (p.goal) {
          var gpc = Math.min(100, Math.round(100 * votes / p.goal));
          html += votes >= p.goal
            ? (p.id === PE_POLL ? '<p class="lan-pgoal done">🎅 <b>Ho ho ho! Santa is coming to PondOS!</b> ' + fmt.int(p.goal) + ' frens voted: Pepmas Eve will be exciting. <button type="button" class="pe-btn pe-tv">▶ Watch on PEP-TV</button></p>'
              : '<p class="lan-pgoal done">🎁 <b>Unwrapped!</b> ' + fmt.int(p.goal) + ' votes reached. The reveal is coming in PEP TV and The Pond Gazette 🐸</p>')
            : '<div class="lan-pgoal"><span>🎁 <b>' + fmt.int(votes) + ' / ' + fmt.int(p.goal) + '</b> votes ' + (p.id === PE_POLL ? 'unlock a <b>bonus pool on Pepmas Eve</b>' : 'to unwrap the gift') + '</span><span class="lan-pbar"><i style="width:' + gpc + '%"></i></span></div>';
        }
        var foot = (p.open ? '🗳 ' : '🔒 ') + fmt.int(votes) + (votes === 1 ? ' vote' : ' votes') +
          (p.open ? (left ? ' · closes in ' + left : '') : ' · closed') + (p.by ? ' · by ' + esc(p.by) : '');
        if (p.open && !p.show_results && !anySession()) foot += ' · guests can vote, just tap an answer';
        else if (p.open && p.show_results) foot += ' · results so far';
        if (canMod) foot += ' · <button type="button" class="lan-ppin">' + (p.pinned ? 'Unpin' : '📌 Pin on top') + '</button>';
        return html + '<p class="lan-pfoot">' + foot + '</p><p class="lan-perr" hidden></p>';
      };
      // the Pepmas Eve poll after 100 votes (owner, 2026-12-20): it has done its job and only invited to the PEP-TV ad,
      // so it leaves the chat, both the pinned bar and its line. The ad and the lines elsewhere (drop window, PEPMAS.EXE,
      // /pepmas) stay; the server's pin still tells them that Santa has come.
      var peGone = function (p) { return !!(p && p.id === PE_POLL && p.goal && (p.voters || 0) >= p.goal); };
      var paintPoll = function (p) {
        if (!p || !p.options) return;
        polls[p.chat_id] = p;
        if (pinned && pinned.chat_id === p.chat_id) { pinned = p; paintPin(); }
        var row = seen[p.chat_id]; if (!row) return;
        if (peGone(p)) { row.hidden = true; return; }
        var box = row.querySelector('.lan-poll');
        if (!box) { box = el('div', { class: 'lan-poll', 'aria-live': 'polite' }); row.appendChild(box); }
        box.setAttribute('data-cid', p.chat_id);
        box.innerHTML = pollHtml(p);
      };
      // ----- the pinned poll (hosts and moderators pin one): a slim bar over the chat, under the online list.
      // Folded it is one line (the question, votes, time); open it shows the ballot. Open by itself while you can vote.
      var pinBar = el('div', { class: 'lan-pin', hidden: '' }), pinned = null, pinOpen = null;
      // Midnight in the Pond (owner, 2026-12-07) sits over the pinned poll; both live in one box over the chat
      var tops = el('div', { class: 'lan-tops', hidden: '' }), nightBar = el('div', { class: 'lan-pin lan-night', hidden: '' });
      main.insertBefore(tops, log); tops.appendChild(nightBar); tops.appendChild(pinBar);
      var syncTops = function () { tops.hidden = nightBar.hidden && pinBar.hidden; };
      var night = null, nightOpen = false, noNight = false;
      var nNames = function (a) { a = a || []; return a.slice(0, 3).map(function (x) { return esc(x.nick); }).join(' &amp; ') + (a.length > 3 ? ' +' + (a.length - 3) : ''); };
      var paintNight = function () {
        var c = night && night.card;
        if (!c) { nightBar.hidden = true; nightBar.innerHTML = ''; syncTops(); return; }
        var line = [], row = function (ic, label, list, unit, played) {
          if (!list || !list.length) return '';
          var n = list[0].n;
          return '<li>' + ic + ' <b>' + label + ':</b> ' + nNames(list) + ', ' + fmt.int(n) + ' ' + unit + (list.length > 1 ? ' each' : '') + (played ? ' <small>(' + played + ')</small>' : '') + '</li>';
        };
        if (c.week && c.week.nick) line.push('🏆 ' + esc(c.week.nick));
        if (c.curl && c.curl.length) line.push('🥌 ' + nNames(c.curl));
        if (c.pk && c.pk.length) line.push('👑 ' + nNames(c.pk));
        if (c.wp && c.wp.length) line.push('🔎 ' + nNames(c.wp));
        if (c.golf && c.golf.length) line.push('⛳ ' + nNames(c.golf));
        line.push('🐸 ' + fmt.int(c.new_frogs || 0) + ' new frogs');
        var when = new Date(String(c.day) + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' });
        var games = (c.curl_games || 0) + (c.pk_games || 0) + (c.wp_games || 0) + (c.golf_games || 0);
        nightBar.hidden = false;
        nightBar.innerHTML = '<button type="button" class="lan-pin-h" aria-expanded="' + nightOpen + '"><span aria-hidden="true">🌙</span><b>Yesterday: ' + line.join(' · ') + '</b><i aria-hidden="true">' + (nightOpen ? '▴' : '▾') + '</i></button>' +
          (nightOpen ? '<div class="lan-night-card"><p class="lan-night-t">🌙 MIDNIGHT IN THE POND</p><p class="lan-night-f">Yesterday’s recap · ' + esc(when) + '</p><ul>' +
            (c.week && c.week.nick ? '<li>🏆 <b>Pepe Guesser of the week:</b> ' + esc(c.week.nick) + '</li>' : '') +
            row('🥌', 'Curling Champ', c.curl, 'wins', c.curl_games ? fmt.int(c.curl_games) + ' matches played' : '') +
            row('👑', 'Pond King', c.pk, 'wins', c.pk_games ? fmt.int(c.pk_games) + ' duels' : '') +
            row('🔎', 'Best Pepe Guesser', c.wp, 'pts', c.wp_games ? fmt.int(c.wp_games) + ' players' : '') +
            row('⛳', 'Pond Golf, best round', c.golf, 'strokes', c.golf_games ? fmt.int(c.golf_games) + ' rounds' : '') +
            (c.drop ? '<li>🎁 <b>' + esc(c.drop.title || 'PEP Drop') + ':</b> ' + fmt.int(Math.round(+c.drop.pep || 0)) + ' PEP to ' + fmt.int(c.drop.frens || 0) + ' frens</li>' : '') +
            '<li class="lan-night-pond">🐸 <b>The whole day:</b> ' + fmt.int(c.new_frogs || 0) + ' new frogs (' + fmt.int(c.new_discord || 0) + ' with Discord ✓) · ' + fmt.int(c.chatters || 0) + ' frens chatting · ' + fmt.int(c.messages || 0) + ' messages · ' + fmt.int(games) + ' games played</li>' +
            '</ul><p class="lan-night-f">Yesterday’s winners wear a status next to their name until midnight tonight. Tap one to read it.</p></div>' : '');
        syncTops();
      };
      nightBar.addEventListener('click', function (e) { if (!e.target.closest('.lan-pin-h')) return; nightOpen = !nightOpen; paintNight(); });
      var paintSts = function () { A.body.querySelectorAll('.lan-sts[data-u]').forEach(function (sp) { var h = stHtml(sp.getAttribute('data-u')); if (sp.innerHTML !== h) sp.innerHTML = h; }); };
      var loadNight = function () {
        if (noNight || !alive) return;
        chatRpc('gry_pond_night', {}).then(function (r) {
          if (!alive || !r) return;
          pondSt = r.status || {}; night = r.card ? r : null; paintNight(); paintSts();
        }, function (err) { if (err && /gry_pond_night|function|schema cache/i.test(err.message || '')) noNight = true; });
      };
      loadNight();
      var nightI = setInterval(function () { if (!alive) { clearInterval(nightI); return; } if (!document.hidden) loadNight(); }, 300000);
      var paintPin = function () {
        if (!pinned || !pinned.options || peGone(pinned)) { pinBar.hidden = true; pinBar.innerHTML = ''; syncTops(); return; }
        var p = pinned, open = pinOpen == null ? !!p.can_vote : pinOpen, votes = p.voters || 0;
        var meta = (p.goal ? '🎁 ' + fmt.int(Math.min(votes, p.goal)) + '/' + fmt.int(p.goal) : fmt.int(votes) + (votes === 1 ? ' vote' : ' votes')) + (p.open ? (pollLeft(p.closes_at) ? ' · ' + pollLeft(p.closes_at) + ' left' : '') : ' · closed');
        pinBar.hidden = false; syncTops();
        // a poll with a goal (owner, 2026-12-19: the 100-vote Pepmas Eve poll got lost under newer polls) is the
        // pond's big moment: a festive bar, the progress always visible, and a "Vote" call while you have not voted
        var goal = !!p.goal && p.open, gpc = p.goal ? Math.min(100, Math.round(votes * 100 / p.goal)) : 0;
        pinBar.classList.toggle('is-goal', goal);
        pinBar.innerHTML = '<button type="button" class="lan-pin-h" aria-expanded="' + open + '"><span aria-hidden="true">' + (goal ? '🎁' : '📌') + '</span><b>' + esc(p.question) + '</b>' +
          (goal && p.can_vote && !open ? '<em class="lan-pin-cta">Vote</em>' : '') + '<small>' + meta + '</small><i aria-hidden="true">' + (open ? '▴' : '▾') + '</i></button>' +
          (goal && !open ? '<span class="lan-pin-gbar" aria-hidden="true"><i style="width:' + gpc + '%"></i></span>' : '') +
          (open ? '<div class="lan-poll" data-cid="' + p.chat_id + '">' + pollHtml(p) + '</div>' : '');
      };
      lanPinHook = function () {
        if (!lanPinReq) return;
        if (!pinned) { loadPinned(); return; }
        lanPinReq = false; pinOpen = true; paintPin();
        try { pinBar.scrollIntoView({ block: 'nearest' }); } catch (e) {}
      };
      pinBar.addEventListener('click', function (e) {
        if (e.target.closest('.pe-tv')) { peAddAd(); var ai = adByFile('santa_came.mpg'); if (ai >= 0) adPlayer(ai); return; }
        if (!e.target.closest('.lan-pin-h')) return;
        pinOpen = !(pinOpen == null ? !!(pinned && pinned.can_vote) : pinOpen); paintPin();
      });
      var noPinRpc = false;
      var gotPinned = function (p) {
        var was = pinned && pinned.chat_id;
        pinned = p && p.options ? p : null;
        if (pinned) { if (was !== pinned.chat_id) pinOpen = null; polls[pinned.chat_id] = pinned; }
        paintPin();
        if (pinned && lanPinReq) lanPinHook();
        if (pinned && pinned.id === PE_POLL && (pinned.voters || 0) >= pinned.goal) { try { localStorage.setItem(PE_KEY, '1'); } catch (e) {} peAddAd(); }
        if (pinned && seen[pinned.chat_id]) paintPoll(pinned);
      };
      // The chat and the pinned poll come in one answer (gry_lobby_feed, games/supabase/update_lobby_feed.sql, 23 Dec 2026):
      // one request instead of two, so fewer Supabase logs. Until the function is in the database, the page asks for the
      // two separately, as before.
      var noFeed = false, feedPin = '', feedPinAt = 0;
      var askChat = function () {
        var a = { p_after: last, p_visitor: visitorId() };
        if (noFeed) return chatRpc('gry_lobby_chat', a);
        return chatRpc('gry_lobby_feed', a).catch(function (err) {
          if (!/gry_lobby_feed|schema cache/i.test((err && err.message) || '')) throw err;
          noFeed = true; loadPinned();
          return chatRpc('gry_lobby_chat', a);
        });
      };
      // the same poll again is not redrawn on every new message (somebody may be pressing a button in it); every 20 s it
      // is, for the time left
      var pinFromFeed = function (r) {
        if (!('pinned' in r)) return;
        var j = JSON.stringify(r.pinned);
        if (j === feedPin && Date.now() - feedPinAt < 20000) return;
        feedPin = j; feedPinAt = Date.now(); gotPinned(r.pinned);
      };
      var loadPinned = function () {
        if (noPinRpc) return Promise.resolve();
        return chatRpc('gry_chat_poll_pinned', {}).then(gotPinned, function (err) { if (err && /gry_chat_poll_pinned|function|schema cache/i.test(err.message || '')) noPinRpc = true; });
      };
      var loadPolls = function (ids) {
        ids = ids.filter(function (id) { return seen[id]; }).slice(-100);
        if (!ids.length) return Promise.resolve();
        return chatRpc('gry_chat_polls', { p_ids: ids }).then(function (list) { (list || []).forEach(paintPoll); }, function () {});
      };
      // open ballots in view are refreshed every 20 s; nothing runs when there are none. The pinned one comes with the chat
      var pollTick = function () {
        clearTimeout(pollT); if (!alive) return;
        if (!document.hidden && !isMinimized()) {
          var open = Object.keys(polls).filter(function (id) { return polls[id].open && seen[id]; }).map(Number);
          if (open.length) loadPolls(open);
          if (noFeed) loadPinned();
        }
        pollT = setTimeout(pollTick, slow(20000));
      };
      // voting and pinning work the same in the chat and in the pinned bar
      A.body.addEventListener('click', function (e) {
        var lg = e.target.closest('.lan-plog'); if (lg) { e.preventDefault(); logOn(); return; }
        var b = e.target.closest('.lan-pv, .lan-ppin'), box = b && b.closest('[data-cid]'), cid = box && +box.getAttribute('data-cid'), p = cid && polls[cid];
        if (!p || b.disabled) return;
        var er = box.querySelector('.lan-perr'), fail = function (err) { if (er) { er.textContent = err.message; er.hidden = false; } b.disabled = false; };
        b.disabled = true;
        if (b.classList.contains('lan-ppin')) {
          chatRpc('gry_chat_poll_pin', { p_poll: p.id, p_on: !p.pinned }).then(function () {
            Object.keys(polls).forEach(function (k) { polls[k].pinned = false; });
            return loadPinned().then(function () { return loadPolls(Object.keys(polls).map(Number)); });
          }, fail);
          return;
        }
        box.querySelectorAll('.lan-pv').forEach(function (x) { x.disabled = true; });
        // no sign-in yet (a guest from the Vote button on /pepmas): make a guest player quietly, the same bot check as the chat
        freshSession().then(function (s) {
          if (s) return s;
          if (er) { er.textContent = 'Quick bot check…'; er.hidden = false; }
          return guestSignIn().then(function (s2) { if (er) er.hidden = true; return s2; });
        }).then(function () {
          return chatRpc('gry_poll_vote', { p_poll: p.id, p_choice: b.getAttribute('data-c') });
        }).then(function () {
          if (pinned && pinned.chat_id === cid) pinOpen = true;
          return Promise.all([loadPolls([cid]), pinned && pinned.chat_id === cid ? loadPinned() : null]);
        }, function (err) { fail(err); box.querySelectorAll('.lan-pv').forEach(function (x) { x.disabled = !(p.can_vote || (p.open && !anySession())); }); });
      });
      var closePollMk = function () { if (pollMk) { pollMk.remove(); pollMk = null; } pollBtn.setAttribute('aria-expanded', 'false'); };
      pollBtn.addEventListener('click', function () {
        if (pollMk) { closePollMk(); return; }
        pop.hidden = true; eb.setAttribute('aria-expanded', 'false');
        pollMk = el('form', { class: 'lan-pollmk', 'aria-label': 'Start a poll' });
        pollMk.innerHTML = '<p class="lan-pmh">📊 Start a poll</p>' +
          '<input name="q" maxlength="120" placeholder="Your question, e.g. Pizza or tacos?" aria-label="Question" required>' +
          '<input name="o" maxlength="40" placeholder="Answer 1" aria-label="Answer 1" required><input name="o" maxlength="40" placeholder="Answer 2" aria-label="Answer 2" required>' +
          '<input name="o" maxlength="40" placeholder="Answer 3 (optional)" aria-label="Answer 3"><input name="o" maxlength="40" placeholder="Answer 4 (optional)" aria-label="Answer 4">' +
          '<div class="lan-pmrow"><label>Open for <select name="d"><option value="15">15 min</option><option value="60" selected>1 hour</option><option value="360">6 hours</option><option value="1440">24 hours</option></select></label>' +
          '<span class="grow"></span><button type="button" class="app-btn lan-pmx">Cancel</button><button type="submit" class="app-btn go">Post poll</button></div>' +
          '<p class="hs-note lan-pmnote">Everyone can vote once (guests too, after Log On). Results show after you vote. Up to 3 polls a day, no links.</p>';
        form.before(pollMk);
        pollBtn.setAttribute('aria-expanded', 'true');
        pollMk.querySelector('.lan-pmx').addEventListener('click', closePollMk);
        pollMk.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closePollMk(); pollBtn.focus(); } });
        pollMk.addEventListener('submit', function (e) {
          e.preventDefault();
          var f = pollMk, nt = f.querySelector('.lan-pmnote'), go = f.querySelector('[type=submit]');
          var opts = Array.prototype.map.call(f.querySelectorAll('[name=o]'), function (x) { return x.value.trim(); }).filter(Boolean);
          if (opts.length < 2) { nt.textContent = 'Give at least 2 answers.'; return; }
          go.disabled = true;
          chatRpc('gry_chat_poll_create', { p_question: f.q.value.trim(), p_options: opts, p_minutes: +f.d.value }).then(function () {
            closePollMk(); force = true; poll();
          }, function (err) { nt.textContent = err.message; go.disabled = false; });
        });
        pollMk.q.focus();
      });
      var paintNote = function () {
        var s = anySession();
        // no sign-in needed to write: without one, a nickname goes with each message (limits are per network)
        // signed in but no nickname saved in this browser (e.g. a Discord sign-in on a new phone): ask for one too;
        // a verified player's reserved name still wins on the server
        var saved = ''; try { saved = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
        // a Discord sign-in: start from the Discord name; lookalike letters become plain ones (Ᵽ→P), emoji and symbols go
        var me0 = whoAmI(), raw = me0 && me0.discord ? String(me0.name || '') : '';
        var cut = function (v) { return v.replace(/[^A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim(); };
        var dn = raw ? cut(foldNick(raw)) : '';
        // no name saved yet, or the one the old cleaning saved (Ᵽsilocybe became silocybe): use the Discord name
        if (s && dn.length >= 2 && (saved.length < 2 || (saved === cut(raw) && saved !== dn))) { saved = dn; nickIn.value = dn; try { localStorage.setItem('pepgry-nick', dn); } catch (e) {} }
        nickIn.hidden = !!s && saved.length >= 2;
        pollBtn.hidden = !verifiedHere();
        // signed in: no standing line (more room for the chat, owner 2026-12-05); the rules sit on the message box
        inp.title = 'Text and our emotes only, no links. Be nice, frens.';
        note.innerHTML = s ? '' : 'Pick a nickname and say gm, no sign-in needed. <a href="#" class="lan-login">Log on with Discord</a> to keep your name and get the ✓. No links, be nice.';
        var l = note.querySelector('.lan-login'); if (l) l.addEventListener('click', function (e) { e.preventDefault(); logOn(); });
      };
      var poll = function () {
        clearTimeout(timer);
        if (!alive) return;
        // Coalesce doorbells and timer ticks while a request is in flight.
        if (busy) { rerun = true; return; }
        busy = true;
        askChat().then(function (r) {
          if (!alive) return;
          paintOnline(r.online);
          if (!!r.can_mod !== canMod) { canMod = !!r.can_mod; hostTag.hidden = !canMod; A.host.classList.toggle('lan-mod', canMod); Object.keys(seen).forEach(function (id) { modBtns(seen[id]); }); Object.keys(polls).forEach(function (k) { paintPoll(polls[k]); }); paintPin(); }
          stEl.textContent = (live ? 'Connected' : 'Connected (checking every few seconds)') + ' · #pond';
          var initial = first;
          if (first) { log.innerHTML = ''; first = false; }
          (r.hidden || []).forEach(dropRow);
          var atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60, newPolls = [];
          (r.messages || []).forEach(function (m) {
            if (seen[m.id]) return;
            var row = el('div', { class: 'lan-msg' + (emoOnly(m.body) ? ' lan-big' : '') }, '<span class="lan-t">' + new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</span> ' + lanWho(m) + (m.verified ? ' <span class="hs-ok" title="Verified with Discord">✓</span>' + stSlot(m.user_id) : '') + ': ' + chatBody(m.body));
            var golfB = row.querySelector('.lan-golf'), gses = golfB && anySession();
            if (golfB && gses && gses.user && gses.user.id === m.user_id) golfB.textContent = '⛳ My round';
            var tgtC = row.querySelector('.lan-curl:not(.lan-duel):not(.lan-golf):not(.lan-pep)');
            if (tgtC && /^@/.test(String(m.body))) { var cme = whoAmI(), cses = anySession();
              var cMine = !!(cses && cses.user && cses.user.id === m.user_id), cFor = !!(cme && cme.name && String(m.body).toLowerCase().indexOf('@' + String(cme.name).toLowerCase()) >= 0);
              if (cMine) tgtC.textContent = '🥌 My challenge'; else if (!cFor) tgtC.remove(); }
            var duelB = row.querySelector('.lan-duel');
            if (duelB) { var dme = whoAmI(), dses = anySession(), mineMsg = !!(dses && dses.user && dses.user.id === m.user_id);
              var forMeDuel = !!(dme && dme.name && String(m.body).toLowerCase().indexOf('@' + String(dme.name).toLowerCase()) >= 0);
              if (!mineMsg && !forMeDuel) { duelB.textContent = '👀 Watch'; duelB.classList.add('watch'); } else if (mineMsg) duelB.textContent = '⚔ Back to the table'; }
            var tipEl = log.querySelector('.bin-tip'); if (tipEl) tipEl.remove();
            var mentioned = forMe(m), sess = anySession();
            var mine = !!(sess && sess.user && sess.user.id === m.user_id);
            if (!initial && (isMinimized() || document.hidden) && !mine &&
                (alertMode === 'all' || alertMode === 'mentions' && mentioned)) unread++;
            row._m = m;
            if (POLL_RE.test(m.body || '')) { row.classList.add('lan-pollrow'); newPolls.push(m.id); }
            if (hazeTips) hazeTips.bindMessage(row, m);
            if (mentioned) {
              row.classList.add('lan-me');
              if (!initial) {
                if (alertMode !== 'mute') PM.ring(m.nick, m.body, function () { if (A.restore) A.restore(); });
                seenMentions();
              }
            }
            modBtns(row);
            seen[m.id] = row; log.appendChild(row); last = Math.max(last, m.id);
          });
          if (!isMinimized() && !document.hidden) unread = 0;
          paintUnread();
          if (hazeTips) hazeTips.sync();
          if (!log.children.length) log.innerHTML = '<p class="bin-tip">No messages in the last 24 hours. Say gm!</p>';
          if (r.messages && r.messages.length) lastNew = Date.now();
          if (atBottom || r.messages && r.messages.length) log.scrollTop = log.scrollHeight;
          pinFromFeed(r);
          if (newPolls.length) loadPolls(newPolls).then(function () { if (atBottom || initial) log.scrollTop = log.scrollHeight; });
          if (initial || noWhoRpc && r.messages && r.messages.length) loadWho();
        }, function (err) { stEl.textContent = 'Offline: ' + err.message; if (first) log.innerHTML = '<p class="bin-tip">' + esc(err.message) + '. Trying again…</p>'; })
          .then(function () {
            busy = false;
            if (!alive) return;
            if (rerun) { rerun = false; poll(); return; }
            // Keep the Realtime doorbell while minimized; only slow down fallback polling.
            // fallback polling only (no Realtime doorbell): 8 s while you watch, slower when quiet (Supabase logs, 2 Dec 2026)
            // In the background (hidden tab or minimized window) ring the cheap doorbell instead: it asks only
            // for the newest message id, and the full chat loads when that changes (8 Dec 2026).
            if (!live && (document.hidden || isMinimized())) { timer = setTimeout(peek, slow(document.hidden ? 45000 : 20000)); return; }
            // from 100 online the server rings at most every online/100 s (update_crowd_cache.sql): check on our own more often
            timer = setTimeout(poll, slow(live ? ((Number(onlineN) || 0) >= 100 ? 20000 : 60000) : Date.now() - lastNew > 120000 ? 15000 : 8000));
          });
      };
      var peek = function () {
        clearTimeout(timer);
        if (!alive) return;
        if (busy || !(document.hidden || isMinimized())) { poll(); return; }
        chatRpc('gry_lobby_last', {}).then(function (n) {
          if (!alive) return;
          if (Number(n) > last) poll(); else timer = setTimeout(peek, slow(document.hidden ? 45000 : 20000));
        }, function () { if (alive) poll(); });
      };
      // a burst of rings makes one call, spread out so not every open chat asks at the same moment: over a second
      // normally, longer in a crowd (20 ms per fren online, up to 12 s), so the server gets about 50 calls a second
      // per new message however many frens are watching (crowd mode, 11 Dec 2026)
      var ring = function (id) {
        if (id) want = Math.max(want, id); else force = true;
        var spread = Math.min(12000, Math.max(700, (Number(onlineN) || 0) * 20));
        if (!ringT) ringT = setTimeout(function () { ringT = 0; if (alive && (force || want > last)) { force = false; poll(); } }, 300 + Math.random() * spread);
      };
      var stopBell = lobbyBell(function (ev, p) { if (ev === 'tip' && hazeTips) hazeTips.invalidate(); ring(ev === 'new' ? Number(p && p.id) || 0 : 0); },
        function (ok) { var was = live; live = ok; if (ok && !was) ring(); else if (!ok && was && alive) poll(); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var t = inp.value.trim(); if (!t) return;
        var tip = hazeTips && hazeTips.command(t);   // /tip opens the Haze tip dialog; nothing is posted to the chat
        if (tip) { if (tip === 'opened') { inp.value = ''; paintNote(); paintCount(); } return; }
        var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || ''; } catch (err) {}
        if (!nickIn.hidden) {
          nick = nickIn.value.trim();
          if (nick.length < 2) { note.textContent = 'Pick a nickname first (2 to 20 letters or digits).'; nickIn.focus(); return; }
          try { localStorage.setItem('pepgry-nick', nick); } catch (err) {}
        }
        var b = form.querySelector('[type=submit]'); b.disabled = true;
        chatRpc('gry_lobby_say', { p_text: t, p_nick: nick }).then(function (r) {
          if (r && r.error) note.textContent = r.error; else { inp.value = ''; paintNote(); paintCount(); chatSecretCheck(t); }
          if (r && r.error && /nickname/i.test(r.error)) { nickIn.hidden = false; nickIn.focus(); }
          poll();
        }, function (err) { note.textContent = err.message; if (/nickname/i.test(err.message)) { nickIn.hidden = false; nickIn.focus(); } }).then(function () { setTimeout(function () { b.disabled = false; }, 3000); });
      });
      // the first load waits at most 1.5 s for the emote list (owner, 19 Dec 2026: on slow phones the chat sat on "Connecting…");
      // codes that arrive before the list are marked and redrawn once it is there (emoRetry)
      paintNote(); Promise.race([loadPepeEmotes(), new Promise(function (r) { setTimeout(r, 1500); })]).then(poll, poll); pollT = setTimeout(pollTick, 20000);
      // Restoring the taskbar window marks its messages as read and immediately syncs any missed events.
      A.resume = function () { if (!alive) return; drop.refresh(); unread = 0; paintUnread(); seenMentions(); poll(); };
      // coming back to the tab: load the chat now instead of waiting for the next doorbell
      var wake = function () { if (alive && !document.hidden) poll(); };
      document.addEventListener('visibilitychange', wake);
      A.stop = function () { alive = false; document.removeEventListener('visibilitychange', wake); drop.stop(); clearTimeout(timer); clearTimeout(pollT); clearTimeout(ringT); clearTimeout(whoT); stopBell(); if (hazeTips) { if (lanHaze === hazeTips) lanHaze = null; hazeTips.destroy(); } };
    }, 480);
    return A;
  }
