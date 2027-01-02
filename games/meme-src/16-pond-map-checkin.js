  // ---------- Pond Map: six pieces behind the Golden Foot painting (games/supabase/update_pond_map.sql) ----------
  // The server decides everything: whether the map is on for this player and every code and word. Nothing here
  // knows an answer. Before the launch (map_config.open) only hosts and testers see these little doors at all.
  var mapSt = null, mapP = null;
  function mapState() {
    var s = sbSession();
    if (!s || !s.discord) return Promise.resolve(null);
    if (!mapP) mapP = rpc('gry_map_state', {}).then(function (st) { mapSt = st; window.__pondMapOn = !!(st && st.allowed); return st; }, function () { mapP = null; return null; });
    return mapP;
  }
  function mapOn(st) { st = st === undefined ? mapSt : st; return !!(st && (st.allowed || st.reason === 'locked')); }
  setTimeout(mapState, 1500);
  function mapWord(title, how, word) {
    osDialog(title, '<div class="dlg-row"><img src="img/pepe-search.webp" alt="" width="96" height="96"><div><h3>' + esc(how) + '</h3>' +
      '<p class="map-word">' + esc(word) + '</p><p class="src">A word for a slot somewhere in the pond. Remember it.</p></div></div>', [{ label: 'OK', go: true }]);
  }
  // Recycle Bin > map_piece.zip: the password is a number the PondOS clock shows (checked by the server, new every day)
  // one window, and only after a double click is over: its last click used to land next to the window and close it
  var zipT = 0;
  function mapZip() {
    clearTimeout(zipT);
    zipT = setTimeout(function () { if (!document.querySelector('.map-zip')) mapZipOpen(); }, 420);
  }
  function mapZipOpen() {
    mapState().then(function (st) {
      if (!mapOn(st)) { osDialog('map_piece.zip', '<p>The archive is damaged and cannot be opened.</p>', [{ label: 'OK', go: true }]); return; }
      var d = osDialog('map_piece.zip - Password', '<div class="dlg-row"><img src="img/zipper.webp" alt="" width="96" height="96"><div><h3>This archive is password protected.</h3>' +
        '<p>Password hint, in very old handwriting: <i>how long have we been holding?</i></p>' +
        '<form class="app-row map-zip"><input class="ac-in" inputmode="numeric" maxlength="6" autocomplete="off" aria-label="Password"><button type="submit" class="app-btn go">Extract</button></form>' +
        '<p class="bin-tip map-say" aria-live="polite"></p></div></div>', [{ label: 'Close' }], 'recycle-bin');
      var f = d.querySelector('.map-zip'), say = d.querySelector('.map-say'), inp = f.querySelector('input');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = inp.value.replace(/\D/g, ''); if (!v) return;
        rpc('gry_map_unlock', { p_piece: 2, p_answer: v }).then(function (r) {
          if (r && r.ok && r.word) { d.close(); mapWord('map_piece.zip', 'Extracted: piece_2.txt. It says one word:', r.word); return; }
          say.textContent = r && r.wait ? 'Too many wrong passwords. The archive locks itself for 10 minutes.' : r && r.reason === 'locked' ? 'The archive will not open for you yet. Find more PondOS secrets first.' : 'Wrong password.';
          inp.select();
        }, function () { say.textContent = 'The archive did not answer. Try again in a moment.'; });
      });
      setTimeout(function () { inp.focus(); }, 30);
    });
  }
  // Find: a day typed into the search box goes to the server; only the right day gives a map piece
  function mapFind(q, otherwise) {
    rpc('gry_map_unlock', { p_piece: 3, p_answer: q }).then(function (r) {
      if (r && r.ok && r.word) mapWord('Find', 'Find found something that is not in any folder:', r.word); else otherwise();
    }, otherwise);
  }

  function discoverSecret(id) {
    if (!FREN) return;
    var session=sbSession();
    if(!session||!session.discord||!session.userId) return;
    var k='pondos-passport-secret-v1:'+session.userId+':'+id;
    // Test mode does not read or write the production discovery suppression marker.
    if (!FREN_TEST) {
      try { if(localStorage.getItem(k)==='1') return; } catch(e) {}
    }
    frenRpc('gry_passport_discover',{p_secret:id}).then(function(result){
      if(!result||result.id!==id) return;
      // public beta: the server keeps no secrets yet, so this browser must not remember it as claimed
      if(result.beta) { balloon('Nice find, fren!','Secrets start counting on Monday. Find it again then and it goes into your Fren Passport.','gif-045-still'); return; }
      if (!FREN_TEST) { try { localStorage.setItem(k,'1'); } catch(e) {} }
      if (FREN_TEST) passportLoad(sbSession()).then(function () {
        if (apps.passport && apps.passport.render) apps.passport.render();
      }).catch(function () {});
      if(result.new) {
        if (!FREN_TEST) notifyGochiSecret(session.userId);
        var names={wrong_frog:'The Wrong Frog',why_tho:'Why Do You Need This?',magic_word:'The Magic Word',bsod_fren:'Blue Screen of Fren',midnight_fren:'Midnight Fren',nerd_alert:'Nerds Only',bali_dreamer:'Bali Dreamer',find_fren:'Looking Glass',address_check:'Trust, But Verify'};
        var av={why_tho:1,midnight_fren:1,nerd_alert:1,bali_dreamer:1,find_fren:1,address_check:1};
        rewardNotice({ bar: 'Fren Passport - Secret Found', title: 'Secret discovered: ' + (names[id] || 'A mysterious find'),
          text: 'It is in your Fren Passport now.' + (av[id] ? ' A special avatar is waiting for you in Create Your Fren.' : ''),
          img: ico('gif-045-still'), go: av[id] ? 'Open Create Your Fren' : 'Open Fren Passport', open: av[id] ? avatarMaker : frenPassport });
        if (result.new === true) notifyGochi('secret', session.userId, [id]);
      }
    },function(){ /* Migration may not be installed yet; retry on next discovery. */ });
  }

  // May animate the companion after a confirmed read/write response, never grants a secret.
  function notifyGochiSecret(owner) {
    var s = sbSession();
    if (GOCHI && !FREN_TEST && s && s.discord && s.userId === owner)
      window.dispatchEvent(new CustomEvent('pondos:secret-found', { detail: { owner: owner } }));
  }

  // Chat secrets (Happy Fren for a smiley, Born to Fren for the word "fren") are given by the server's chat trigger,
  // so nothing on the page knew about them. After a message that could earn one, ask the server once and show the
  // same Windows 98 notice as every other secret. Only for a find made just now: an old one stays quiet.
  function chatSecretCheck(text) {
    if (!FREN || FREN_TEST) return;
    var s = sbSession(); if (!s || !s.discord || !s.userId) return;
    var want = [];
    if (/(:-?\)|\(:)/.test(text)) want.push('happy_fren');
    if (/(^|[^a-z])frens?([^a-z]|$)/i.test(String(text).replace(/@\S+/g, ''))) want.push('born_to_fren');
    want = want.filter(function (id) { try { return localStorage.getItem('pondos-passport-secret-v1:' + s.userId + ':' + id) !== '1'; } catch (e) { return true; } });
    if (!want.length) return;
    var sent = Date.now();
    setTimeout(function () {
      rpc('gry_passport_state', {}).then(function (st) {
        var current = sbSession();
        if (!current || current.userId !== s.userId || !current.discord) return;
        var got = (st && Array.isArray(st.secrets)) ? st.secrets : [];
        var info = { happy_fren: 'Happy Fren', born_to_fren: 'Born to Fren' };
        var fresh = [];
        want.forEach(function (id) {
          var x = got.find(function (g) { return g.id === id; }); if (!x) return;
          try { localStorage.setItem('pondos-passport-secret-v1:' + s.userId + ':' + id, '1'); } catch (e) {}
          if (sent - Date.parse(x.discovered_at) > 5 * 60000) return;   // found long ago: no notice now
          fresh.push(id);
          rewardNotice({ bar: 'Fren Passport - Secret Found', title: 'Secret discovered: ' + info[id],
            text: 'It is in your Fren Passport now. A special avatar is waiting for you in Create Your Fren.',
            img: ico('gif-045-still'), go: 'Open Create Your Fren', open: avatarMaker });
        });
        if (fresh.length) { notifyGochiSecret(s.userId); notifyGochi('secret', s.userId, fresh); passportLoad(sbSession()).then(function () { if (apps.passport && apps.passport.render) apps.passport.render(); }).catch(function () {}); }
      }, function () {});
    }, 1200);
  }

  function logOn() {
    openApp('logon', 'Log On to the Pond', 'pep-logo', function (A) {
      var paint = function () {
        var me = whoAmI();
        A.body.innerHTML = '<div class="tip"><img src="img/' + (me ? 'gif-045' : 'gif-085') + '.webp" alt="" width="96" height="96"><div>' +
          (me ? '<b>Signed in as ' + esc(me.name) + (me.discord ? ' <span class="hs-ok" title="Verified with Discord">✓</span>' : ' (guest)') + '</b><p>' + (me.discord ? 'Your reserved name shows with a ✓ in LAN Party and on the High Scores.' : 'Guests can chat and submit scores. Log in with Discord to get the ✓ verified badge.') + '</p>'
            : '<b>Who goes there, fren?</b><p>Sign in once and use it everywhere: LAN Party chat, High Scores, PEPaint and the other PEP Games.</p>') +
          '</div></div>' +
          '<div class="app-row">' + (me && me.discord ? '' : '<a class="app-btn logon-discord" href="' + signInHref() + '">' + (me ? 'Log in with Discord' : 'Log in with Discord or as a guest') + '</a>') +
          (me ? '<button type="button" class="app-btn logon-out">Log off</button>' : '') + '</div>' +
          // the community server (owner, 23 Dec 2026): logging in here does not make you a member there, so everyone gets the button.
          // What Discord shares at login is on the PEP Games privacy page (linked where you log in); no small print here (owner)
          '<a class="logon-join" target="_blank" rel="noopener noreferrer" href="https://discord.gg/pepecoin"><img src="' + ico('discord') + '" alt="" width="52" height="52">' +
          '<span><b>Join the Pepecoin Discord</b><small>' + (me && me.discord ? 'One more hop! Logging in here does not add you to the server.' : 'Real frens, pond news first, gm at any hour.') + '</small></span><i aria-hidden="true">→</i></a>';
        var out = A.body.querySelector('.logon-out');
        if (out) out.addEventListener('click', function () {
          try { Object.keys(localStorage).forEach(function (k) { if (/^sb-azbwciqfbsdpwubznncg-auth-token/.test(k)) localStorage.removeItem(k); }); } catch (e) {}
          paintLogon(); paint();
          window.dispatchEvent(new Event('pondos:auth-changed'));
        });
      };
      paint();
    }, 440);
  }
  function paintLogon() {
    var me = whoAmI();
    document.querySelectorAll('.logon-name').forEach(function (e) { e.textContent = me ? me.name : 'Log on…'; });
    document.querySelectorAll('.logon-ok').forEach(function (e) { e.hidden = !(me && me.discord); });
  }
  if (mainEl) {
    var tLog = el('button', { type: 'button', class: 'tray-logon', title: 'Log On to the Pond' }, '<span aria-hidden="true">👤</span><span class="sr">Log on</span>');
    tLog.addEventListener('click', logOn);
    var trayEl3 = document.querySelector('.tray'); if (trayEl3) trayEl3.insertBefore(tLog, trayEl3.firstChild);
    paintLogon();
    if (/[?&]signedin=1/.test(location.search)) {
      try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]signedin=1/, '').replace(/^&/, '?') + location.hash); } catch (e) {}
      var linkNote = '';
      try { linkNote = sessionStorage.getItem('pepgry-oauth-note') || ''; if (linkNote) sessionStorage.removeItem('pepgry-oauth-note'); } catch (e) {}
      var me0 = whoAmI();
      if (me0 || linkNote) setTimeout(function () {
        balloon('Welcome to the pond, ' + (me0 ? me0.name : 'fren'),
          linkNote || (me0 && me0.discord ? 'Signed in with Discord ✓. LAN Party and High Scores now use your name.' : 'Signed in as a guest. You can chat and submit scores.'),
          'gif-045-still');
      }, 900);
    }
  }

  // ---------- Fren Passport check-in (games/supabase/update_passport_awards.sql) ----------
  // A Discord player's PondOS page asks once (at most every 5 minutes per tab). The server notes the UTC day
  // for Welcome Back! and the 14- and 30-day runs, and returns the stamps it has not announced yet; each one is announced only once.
  // The browser sends nothing but the request itself.
  if (mainEl) (function () {
    var s = sbSession();
    if (!FREN || !s || !s.discord || !s.userId) return;
    var k = 'pondos-checkin:' + s.userId, now = Date.now();
    try { if (now - (+sessionStorage.getItem(k) || 0) < 300000) return; sessionStorage.setItem(k, String(now)); } catch (e) {}
    setTimeout(function () {
      var current = sbSession();
      if (!current || !current.discord || current.userId !== s.userId) return;
      frenRpc('gry_passport_checkin', {}).then(function (r) {
        var fresh = r && Array.isArray(r.new_badges) ? r.new_badges : [];
        if (!fresh.length) return;
        if (passportCache && passportCache.userId === s.userId) passportCache = null;   // the next Passport opens fresh
        return fetch(PP_CATALOG).then(function (x) { return x.ok ? x.json() : null; }).catch(function () { return null; }).then(function (c) {
          var stamps = fresh.map(function (b) {
            return c && Array.isArray(c.achievements) ? c.achievements.filter(function (a) { return a.id === b.id; })[0] : null;
          }).filter(Boolean);
          stamps.forEach(function (x) {
            rewardNotice({ bar: 'Fren Passport - New Stamp', stamp: x, title: x.title, text: x.description || 'It is in your Fren Passport now.' });
          });
          notifyGochi('stamp', s.userId, fresh.map(function (b) { return b && b.id; }));
        });
      }, function () { /* the migration may not be installed yet; nothing to show */ });
    }, 2500);
  })();
  // ---------- the "Bali 2027?" stamp (owner, 27 Dec 2026; games/supabase/update_passport_nye.sql) ----------
  // For being here on New Year's Eve, 22:00 to 02:00 by the player's own clock. One question to the server when that
  // evening is on: at the visit, at 22:00 in a tab that was open before, after sleep and after a lost connection. The server
  // checks the time itself. No polling, and ?season=nye gives nothing: it does not move any clock.
  // A log-on in the browser lasts an hour, so an expired one is renewed first (freshSession): a tab open since the afternoon,
  // or yesterday's visitor coming back, must not miss the evening.
  if (mainEl) (function () {
    var ID = 'bali_nye_2027', busy = false, last = 0, fails = 0, timer = 0;
    if (!FREN || FREN_TEST || Date.now() > Date.UTC(2027, 0, 1, 14)) return;
    function player() { try { var u = JSON.parse(localStorage.getItem(SB_STORE) || 'null').user; return u && !u.is_anonymous && discordOf(u).linked ? u.id : ''; } catch (e) { return ''; } }
    function key(id) { return 'pondos-nye27:' + id; }
    function got(id) { try { return localStorage.getItem(key(id)) === '1'; } catch (e) { return false; } }
    function later(ms) { clearTimeout(timer); timer = setTimeout(ask, Math.min(ms, 2e9)); }
    function ask() {
      var now = Date.now(), from = new Date(2026, 11, 31, 22).getTime(), id = player();
      if (busy || !id || got(id) || now >= new Date(2027, 0, 1, 2).getTime()) return;
      if (now < from) { later(from - now + 1000 + Math.random() * 20000); return; }   // not everybody in the same second
      if (now - last < 15000) { later(15000 - (now - last)); return; }
      var zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
      busy = true; last = now;
      freshSession().then(function () {
        var s = sbSession(); if (!s || !s.discord || s.userId !== id) throw new Error('no session');
        return rpc('gry_passport_nye', { p_zone: zone });
      }).then(function (r) {
        busy = false; fails = 0;
        if (r && r.opens_in > 0 && r.opens_in < 7200) { later(r.opens_in * 1000 + 1000); return; }
        if (!r || !r.got) return;
        try { localStorage.setItem(key(id), '1'); } catch (e) {}
        if (!r['new']) return;
        if (passportCache && passportCache.userId === id) passportCache = null;   // the next Passport opens fresh
        rewardNotice({ bar: 'Fren Passport - New Stamp', stamp: { id: ID, title: 'Bali 2027?' }, title: 'Bali 2027?', text: 'You were here for New Year’s Eve. Still waiting for Bali.' });
        notifyGochi('stamp', id, [ID]);
      }, function () { busy = false; if (++fails < 6) later(30000 * fails); });
    }
    later(4000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) ask(); });
    addEventListener('online', ask); addEventListener('pageshow', function (e) { if (e.persisted) ask(); });
  })();
  // ?fren=<user id> opens that fren's passport (a verified name in the PEP Games lobby chat links here). Beta only.
  if (mainEl && FREN) (function () {
    var id = ''; try { id = new URLSearchParams(location.search).get('fren') || ''; } catch (e) {}
    if (!FREN_ID.test(id)) return;
    try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]fren=[^&]*/, '').replace(/^&/, '?') + location.hash); } catch (e) {}
    setTimeout(function () { frenPassport(false, { id: id.toLowerCase() }); }, 600);
  })();

