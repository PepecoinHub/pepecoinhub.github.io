/* PondOS, loaded only when it is opened: Pepe Guesser: the daily game window and the host tools.
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['pepe-guesser'] = function (OS) {
  // Share Fren is a small secret, not a stamp or proof of posting on X.
  // The server checks the player's own finished Pepe Guesser round.
  function passportShare() {
    if (!OS.FREN) return;
    var session = OS.sbSession();
    if (!session || !session.discord || !session.userId) return;
    var k = 'pondos-passport-share-v2:' + session.userId;
    try { if (localStorage.getItem(k) === '1') return; } catch (e) {}
    OS.frenRpc('gry_passport_share', {}).then(function (r) {
      if (!r || !r.found) return;
      try { localStorage.setItem(k, '1'); } catch (e) {}
      if (OS.passportCache && OS.passportCache.userId === session.userId) OS.passportCache = null;
      if (!r['new']) return;
      OS.notifyGochiSecret(session.userId);
      OS.rewardNotice({ bar: 'Fren Passport - Secret Found', title: 'Secret discovered: Share Fren',
        text: 'You found a little PondOS secret by sharing a Pepe Guesser result. It is in your collection now.',
        img: OS.ico('gif-045-still'), go: 'Open Fren Passport', open: OS.frenPassport });
      if (r['new'] === true && !r.beta) OS.notifyGochi('secret', session.userId, ['share_fren']);
    }, function () { /* the migration may not be installed yet */ });
  }
  // Start of the Pepe Guesser reward week (Monday 00:00 UTC), as on the server.
  function wpWeekStart(t) { var d = new Date(t == null ? Date.now() : t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7); }
  function wpTpl() { var t = ''; try { t = localStorage.getItem('wp-payout-template') || ''; } catch (e) {} return t || OS.WP_PAYOUT_TEMPLATE; }
  function loadLeaflet() {
    if (window.L && window.L.map) return Promise.resolve();
    if (!OS.leafletReady) OS.leafletReady = new Promise(function (res, rej) {
      var dir = OS.BASE + 'games/vendor/leaflet-1.9.4/';
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = dir + 'leaflet.css'; document.head.appendChild(css);
      var sc = document.createElement('script'); sc.src = dir + 'leaflet.js'; sc.onload = res; sc.onerror = function () { OS.leafletReady = null; rej(new Error('The map could not be loaded')); }; document.head.appendChild(sc);
    });
    return OS.leafletReady;
  }
  function flagOf(cc) { return /^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) : ''; }
  function fmtKm(k) { return k == null ? '–' : k < 10 ? k.toFixed(1) + ' km' : Math.round(k).toLocaleString('en-US') + ' km'; }
  // dare: { num, pts } from a fren's shared result (#wp=<num>-<points>). It is only a friendly banner: the
  // number comes from the link, nobody checks it and nothing is paid for it.
  function wheresPepe(dare) {
    if (!dare || typeof dare.num !== 'number' || typeof dare.pts !== 'number' || !(dare.num > 0)) dare = null;   // click handlers pass an event
    var A = OS.openApp('wp', "Pepe Guesser", 'wheres-pepe', function (A) {
      A.body.innerHTML = '<div class="wp"><div class="wp-top"><b class="wp-title">Pepe Guesser</b><span class="wp-streak" hidden></span><span class="grow"></span><span class="wp-clock" aria-live="polite"></span></div>' +
        '<p class="wp-dare" hidden></p><div class="wp-main"><p class="bin-tip">Packing the backpack…</p></div><p class="wp-msg" role="status" aria-live="polite"></p></div>';
      var main = A.body.querySelector('.wp-main'), msg = A.body.querySelector('.wp-msg'), clock = A.body.querySelector('.wp-clock'), streakEl = A.body.querySelector('.wp-streak');
      var T = null, play = null, map = null, pin = null, tick = 0, offset = 0, hintAt = {}, leaveT = 0, warned = false, alive = true, sending = false;
      var say = function (t, bad) { msg.textContent = t || ''; msg.classList.toggle('bad', !!bad); };
      var nextIn = function () { if (!T) return ''; var ms = Date.parse(T.next_at) - (Date.now() + offset); if (ms < 0) ms = 0; var h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return h + ':' + ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2); };
      var stopTick = function () { clearInterval(tick); tick = 0; };
      var countdownOnly = function () { stopTick(); clock.textContent = 'Next Pepe in ' + nextIn(); tick = setInterval(function () { clock.textContent = 'Next Pepe in ' + nextIn(); }, 1000); };
      var dareEl = A.body.querySelector('.wp-dare');
      var paintDare = function (mine) {
        if (!dare || !T) return;
        var n = function (x) { return (x || 0).toLocaleString('en-US'); };
        var s = '🐸 A fren scored <b>' + n(dare.pts) + '/5000</b> on Pepe Guesser #' + dare.num + '.';
        if (dare.num === T.num && mine && mine.num === dare.num) {
          var d = (mine.points || 0) - dare.pts;
          s += d > 0 ? ' You beat them by <b>' + n(d) + '</b> points! 🏆 Send it back.' : d === 0 ? ' A perfect tie. Spooky.' : ' They win this one by ' + n(-d) + '. Revenge tomorrow.';
        } else if (dare.num === T.num) s += ' Same photo, your turn. Beat it!';
        else s += ' That photo is gone, but #' + T.num + ' is waiting. Set a score they have to beat.';
        dareEl.innerHTML = s; dareEl.hidden = false;
      };
      var paintStreak = function () { if (T && T.streak > 0) { streakEl.hidden = false; streakEl.textContent = '🔥 Streak: ' + T.streak + (T.streak === 1 ? ' day' : ' days'); } else streakEl.hidden = true; };

      var load = function () {
        say('');
        return OS.wpRpc('gry_wp_today').then(function (t) {
          T = t; offset = Date.parse(t.now) - Date.now(); paintStreak(); paintDare(null);
          if (!t.live) return closed();
          if (t.mine && t.mine.done) return result(t.mine);
          if (t.mine && !t.mine.done) return start();      // came back to a running guess: the clock kept going
          intro();
        }, function (e) { main.innerHTML = '<p class="bin-tip">' + OS.esc(e.message) + '</p>'; });
      };
      var hostBtn = function () { return T && T.is_host ? '<button type="button" class="app-btn wp-host">Host tools</button>' : ''; };
      var wireHost = function () { var b = main.querySelector('.wp-host'); if (b) b.addEventListener('click', hostTools); };
      var closed = function () {
        countdownOnly();
        main.innerHTML = '<div class="wp-intro"><img src="img/wp-pepe.webp" alt="Pepe the explorer with binoculars" width="180" height="169"><div><h3>Pepe is still packing.</h3><p>No photo today yet. Come back soon!</p>' +
          '<div class="app-row"><button type="button" class="app-btn wp-readme">README.TXT</button>' + hostBtn() + '</div><div class="wp-board"></div></div></div>';
        main.querySelector('.wp-readme').addEventListener('click', OS.wpReadme); wireHost(); board(main.querySelector('.wp-board'));
      };
      var intro = function () {
        countdownOnly();
        var me = OS.whoAmI();
        main.innerHTML = '<div class="wp-intro"><img src="img/wp-pepe.webp" alt="Pepe the explorer with binoculars" width="180" height="169"><div><h3>Pepe Guesser #' + T.num + '</h3>' +
          '<p>Pepe sent a new photo. Where is he? You have <b>2 minutes</b> and <b>one guess</b>. The faster, the more points: 5000 in the first minute, then the continent and the flag show up and the maximum drops.</p>' +
          '<p class="wp-small">Leaving the tab during the guess: one warning, then −1000 each time.</p>' +
          (T.signed_in ? '<div class="app-row"><button type="button" class="app-btn wp-start go">▶ Start</button><button type="button" class="app-btn wp-readme">README.TXT</button>' + hostBtn() + '</div>' +
              (T.verified ? '' : '<p class="wp-small">Playing as a guest (' + OS.esc(me ? me.name : 'guest') + '). <a href="#" class="wp-logon">Log on with Discord</a> for a bold name with a frog in the ranking and bigger PEP rewards.</p>')
            : '<div class="app-row"><button type="button" class="app-btn wp-start go">▶ Start</button><button type="button" class="app-btn wp-readme">README.TXT</button></div><p class="wp-small">No account needed: Start makes a guest player for you (after a quick bot check). Or <a href="#" class="wp-logon">log on with Discord</a> for the ranking and bigger PEP rewards.</p>') +
          '<div class="wp-board"></div></div></div>';
        var s = main.querySelector('.wp-start'); if (s) s.addEventListener('click', start);
        main.querySelectorAll('.wp-logon').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); OS.logOn(); }); });
        main.querySelector('.wp-readme').addEventListener('click', OS.wpReadme); wireHost();
        board(main.querySelector('.wp-board'));
      };
      var start = function () {
        say('Opening the photo…');
        if (OS.REF) OS.countOpen('ref-' + OS.REF + '-start');
        var myNick = function () { try { return localStorage.getItem('pepgry-nick') || localStorage.getItem('pondos-wp-nick') || ''; } catch (e) { return ''; } };
        var nick = myNick();
        OS.freshSession().then(function (sess) {
          if (sess) return sess;
          say('Making you a guest player…');
          return OS.guestSignIn().then(function (s2) { nick = myNick(); return s2; });
        }).then(function () { return Promise.all([OS.wpRpc('gry_wp_start', { p_nick: nick }), loadLeaflet()]); }).then(function (r) {
          play = r[0]; offset = Date.parse(play.now) - Date.now();
          if (play.done) return result(play);
          say(''); playing();
        }, function (e) { say(e.message, true); });
      };
      var elapsed = function () { return (Date.now() + offset - Date.parse(play.started_at)) / 1000; };
      var makeMap = function (box) {
        if (map) { map.remove(); map = null; }
        map = L.map(box, { worldCopyJump: true, minZoom: 1, zoomControl: true, attributionControl: true }).setView([25, 10], 1);
        // Esri World Street Map: place names in English, no key (note the {y}/{x} order). If its tiles fail to load
        // (several errors before any tile arrives, or nothing after 8 s), the map switches to OpenStreetMap's own
        // tiles (local place names). CARTO's free tiles needed an API key, so they are gone.
        var loaded = 0, failed = 0, switched = false, m0 = map;
        // If BOTH tile providers fail (zero tiles ever load, only errors), the
        // tiles are almost certainly blocked by the player's network — a VPN,
        // ad/tracker blocker or a restricted network often block arcgisonline.com
        // and tile.openstreetmap.org. Show a plain note on the map box instead of
        // a silent grey square. It clears the moment any tile loads.
        var noteShown = false;
        var mapBlockedNote = function () {
          if (noteShown || loaded || !map || map !== m0) return; noteShown = true;
          var n = OS.el('div', { class: 'wp-map-blocked', role: 'status' },
            '<b>The map could not load.</b><span>A VPN, ad/tracker blocker or your network is probably blocking the map tile servers (OpenStreetMap / Esri). Turn the VPN or blocker off for this page, then reopen the game. You can still place your pin on the grey map.</span>');
          box.appendChild(n);
        };
        var clearNote = function () { var n = box.querySelector('.wp-map-blocked'); if (n) n.remove(); };
        var tileOk = function () { loaded++; clearNote(); };
        var osm = function () {
          var o = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' });
          var oErr = 0;
          o.on('tileload', tileOk);
          // OSM is the fallback; if it ALSO only errors, the network is blocking tiles.
          o.on('tileerror', function () { oErr++; if (!loaded && oErr >= 3) mapBlockedNote(); });
          setTimeout(function () { if (!loaded) mapBlockedNote(); }, 8000);
          return o;
        };
        var esri = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 18, attribution: 'Tiles © <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> · Sources: Esri, HERE, Garmin, USGS, © OpenStreetMap contributors and the GIS user community' });
        var fallback = function () {
          if (switched || map !== m0) return; switched = true;
          m0.removeLayer(esri); osm().addTo(m0);
        };
        esri.on('tileload', tileOk);
        esri.on('tileerror', function () { failed++; if (!loaded && failed >= 3) fallback(); });
        setTimeout(function () { if (!loaded) fallback(); }, 8000);
        esri.addTo(map);
        setTimeout(function () { if (map) map.invalidateSize(); }, 60);
        return map;
      };
      var playing = function () {
        stopTick();
        main.innerHTML = '<div class="wp-play"><div class="wp-photo"><img alt="Today\'s photo: Pepe somewhere in the world" src="' + play.image + '"><button type="button" class="wp-zoom" aria-label="Show the photo bigger">⤢</button></div>' +
          '<div class="wp-side"><div class="wp-hints"><span class="wp-max"></span><span class="wp-h1">🌍 Continent at 1:00</span><span class="wp-h2">🏳️ Flag at 1:30</span></div>' +
          '<div class="wp-map" aria-label="World map: click to put your pin"></div>' +
          '<div class="app-row"><span class="grow wp-pinmsg">Click the map to put your pin.</span><button type="button" class="app-btn wp-guess go" disabled>GUESS!</button></div></div></div>';
        var m = makeMap(main.querySelector('.wp-map')), gb = main.querySelector('.wp-guess'), pm = main.querySelector('.wp-pinmsg');
        pin = null;
        m.on('click', function (e) {
          var ll = e.latlng.wrap();
          if (!pin) pin = L.marker(ll).addTo(m); else pin.setLatLng(ll);
          gb.disabled = false; pm.textContent = 'Pin at ' + ll.lat.toFixed(2) + ', ' + ll.lng.toFixed(2) + '. Move it, or guess.';
        });
        gb.addEventListener('click', function () { guess(false); });
        var ph = main.querySelector('.wp-photo');
        main.querySelector('.wp-zoom').addEventListener('click', function () { ph.classList.toggle('big'); setTimeout(function () { m.invalidateSize(); }, 60); });
        main.querySelector('.wp-photo img').addEventListener('click', function () { ph.classList.toggle('big'); setTimeout(function () { m.invalidateSize(); }, 60); });
        hintAt = {}; paintHints(play);
        var maxEl = main.querySelector('.wp-max');
        var step = function () {
          var el = elapsed(), left = Math.max(0, 120 - el);
          clock.textContent = '⏱ ' + Math.floor(left / 60) + ':' + ('0' + Math.floor(left % 60)).slice(-2);
          clock.classList.toggle('low', left <= 15);
          maxEl.textContent = 'Max ' + (el < 60 ? 5000 : el < 90 ? 4000 : 3000) + ' pts';
          if (el >= 60 && !hintAt[60]) { hintAt[60] = 1; OS.wpRpc('gry_wp_hint').then(paintHints, function () {}); }
          if (el >= 90 && !hintAt[90]) { hintAt[90] = 1; OS.wpRpc('gry_wp_hint').then(paintHints, function () {}); }
          if (left <= 0) { stopTick(); guess(true); }
        };
        step(); tick = setInterval(step, 250);
      };
      var paintHints = function (h) {
        if (!main.querySelector('.wp-hints')) return;
        if (h.continent) main.querySelector('.wp-h1').innerHTML = '🌍 <b>' + OS.esc(h.continent) + '</b>';
        if (h.country_code) main.querySelector('.wp-h2').innerHTML = '<span class="wp-flag">' + flagOf(h.country_code) + '</span> <b>flag</b>';
      };
      var guess = function (timeUp) {
        if (sending || !play) return; sending = true; stopTick();
        var ll = pin ? pin.getLatLng() : null;
        say(timeUp ? 'Time is up!' : 'Checking…');
        OS.wpRpc('gry_wp_guess', ll ? { p_lat: ll.lat, p_lon: ll.lng } : { p_lat: null, p_lon: null }).then(function (r) {
          sending = false; play = null; r.image = r.image || (main.querySelector('.wp-photo img') || {}).src; say('');
          return OS.wpRpc('gry_wp_today').then(function (t) { T = t; paintStreak(); result(r); }, function () { result(r); });
        }, function (e) { sending = false; say(e.message, true); if (timeUp) setTimeout(load, 12000); });
      };
      var shareText = function (r) {
        // the last line says, without the word "faucet", that good guesses pay a little PEP
        var pts = r.points || 0;
        return "🐸 Pepe Guesser #" + r.num + '\n' + (r.g_lat == null ? '📍 no guess' : '📍 ' + fmtKm(r.km)) + ' · ' + pts.toLocaleString('en-US') + '/5000' +
          (T && T.streak > 1 ? ' · 🔥' + T.streak : '') + '\n🎁 Find the frog, earn a little $PEP. Real Pepecoin, in your pocket\nBeat me: https://pepecoinhub.com/play/pepe-guesser/?' + r.num + '-' + pts;
      };
      var result = function (r) {
        countdownOnly(); paintDare(r);
        var a = r.answer || {};
        var img = r.image ? '<div class="wp-photo"><img alt="" src="' + r.image + '"></div>' : '';
        main.innerHTML = '<div class="wp-play wp-done">' + (img || '<div class="wp-photo wp-nophoto"></div>') +
          '<div class="wp-side"><div class="wp-score"><b class="wp-pts">' + (r.points || 0).toLocaleString('en-US') + '</b><span>/ 5000 points</span><span class="wp-km">' + (r.g_lat == null ? 'No guess' : fmtKm(r.km) + ' away') + '</span></div>' +
          '<p class="wp-place">Pepe was at <b>' + OS.esc(a.title || '?') + '</b>, ' + OS.esc(a.country || '') + ' ' + flagOf(a.country_code) + (a.wiki_url ? ' · <a href="' + OS.esc(a.wiki_url) + '" target="_blank" rel="noopener">Wikipedia</a>' : '') + '</p>' +
          '<div class="wp-map"></div>' +
          '<p class="wp-small">Photo: ' + OS.esc(a.credit || '') + ', <a href="' + OS.esc(a.source_url || '#') + '" target="_blank" rel="noopener">' + OS.esc(a.license || 'licence') + '</a>, cropped, Pepe added.' + (r.leaves ? ' Tab left ' + r.leaves + '×.' : '') + '</p>' +
          '<div class="app-row">' + (navigator.share ? '<button type="button" class="app-btn go wp-share">Share…</button>' : '') + '<button type="button" class="app-btn wp-copy">Copy result</button><a class="app-btn wp-x" target="_blank" rel="noopener">Post on X</a><span class="grow"></span><button type="button" class="app-btn wp-readme">README.TXT</button>' + hostBtn() + '</div>' +
          '<div class="wp-reward"></div></div><div class="wp-board"></div></div>';
        main.querySelector('.wp-readme').addEventListener('click', OS.wpReadme); wireHost();
        var txt = shareText(r);
        main.querySelector('.wp-x').href = 'https://x.com/intent/post?text=' + encodeURIComponent(txt);
        main.querySelector('.wp-x').addEventListener('click', function () { passportShare(); });
        var shb = main.querySelector('.wp-share');
        if (shb) shb.addEventListener('click', function () { navigator.share({ text: txt }).then(passportShare, function () {}); });
        main.querySelector('.wp-copy').addEventListener('click', function () {
          var ok = function () { say('Copied. Paste it on Discord or X.'); passportShare(); };
          if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, function () { say('Copy blocked by the browser.', true); }); else say('Copy blocked by the browser.', true);
        });
        loadLeaflet().then(function () {
          var m = makeMap(main.querySelector('.wp-map'));
          if (a.lat == null) return;
          var real = L.latLng(a.lat, a.lon);
          L.marker(real, { title: 'Pepe was here' }).addTo(m).bindTooltip('🐸 Pepe was here', { permanent: true, direction: 'top', offset: [0, -30] });
          if (r.g_lat != null) {
            var g = L.latLng(r.g_lat, r.g_lon);
            L.circleMarker(g, { radius: 7, color: '#b3261e', fillColor: '#ff5a4e', fillOpacity: 1 }).addTo(m).bindTooltip('Your pin', { direction: 'bottom' });
            L.polyline([g, real], { color: '#b3261e', weight: 2, dashArray: '6 6' }).addTo(m);
            m.fitBounds(L.latLngBounds([g, real]).pad(0.3), { maxZoom: 9 });
          } else m.setView(real, 5);
        }, function (e) { say(e.message, true); });
        reward(main.querySelector('.wp-reward'), r);
        board(main.querySelector('.wp-board'));
      };
      var reward = function (box, r) {
        if (r.claim) return rewardBox(box, r, null);
        // the reward rules for this player (Discord or guest), then the form
        OS.wpRpc('gry_wp_rewards').then(function (rw) { rewardBox(box, r, rw); }, function () {
          var rw = T && T.rewards; if (rw) rewardBox(box, r, Object.assign({ verified: T.verified, streak: T.streak, guest_streak: 3, discord_max_day: rw.max_day, budget_left: 1 }, rw));
        });
      };
      var rewardBox = function (box, r, rw) {
        box.className = 'wp-reward wp-faucet';
        var title = '<p class="wp-ftitle">🎁 PEP Faucet <a href="#" class="wp-frules">rules</a></p>';
        var inner = document.createElement('div'); inner.className = 'wp-fbody';
        box.innerHTML = title; box.appendChild(inner);
        box.querySelector('.wp-frules').addEventListener('click', function (e) { e.preventDefault(); OS.wpReadme(); });
        rewardInner(inner, r, rw, box);
      };
      var rewardInner = function (box, r, rw, outer) {
        if (r.claim) {
          box.innerHTML = '<div class="wp-claim"><b>🎁 ' + r.claim.pep + ' PEP</b> ' + (r.claim.status === 'paid' ? 'paid ✓ <a href="https://pepeblocks.com/tx/' + OS.esc(r.claim.txid) + '" target="_blank" rel="noopener">see the transaction</a>' : r.claim.status === 'held' ? 'on hold: the host is checking it' : 'waiting for the weekly payout') + '</div>';
          return;
        }
        if (!rw.open) { box.innerHTML = '<p class="wp-small">PEP rewards are paused right now.</p>'; return; }
        var pep = Math.min(rw.max_day, Math.floor((r.points || 0) / 50) * rw.per_50);
        if (pep <= 0) { box.innerHTML = '<p class="wp-small">No PEP reward this time: it starts at 50 points.</p>'; return; }
        if (rw.budget_left <= 0) { box.innerHTML = '<p class="wp-small">🎁 This week\'s PEP budget is used up. More next week!</p>'; return; }
        var discordLink = ' <a href="#" class="wp-logon">Log on with Discord</a>';
        var wire = function () { var l = box.querySelector('.wp-logon'); if (l) l.addEventListener('click', function (e) { e.preventDefault(); OS.logOn(); }); };
        if (!rw.verified && rw.streak < rw.guest_streak) {
          box.innerHTML = '<p class="wp-small" style="margin:0">Guest rewards start on <b>day ' + rw.guest_streak + ' of your streak</b> (you are on day ' + rw.streak + '). Come back tomorrow! Or' + discordLink + ' for up to ' + rw.discord_max_day + ' PEP from day one.</p>';
          wire(); return;
        }
        box.innerHTML = '<form class="wp-claim"><b>🎁 Your reward: up to ' + pep + ' PEP</b><span class="wp-small">' + (rw.verified ? '' : 'Guest reward: one per network a day.' + discordLink + ' for up to ' + rw.discord_max_day + ' PEP. ') +
          'Paid once a week by the host from the host\'s own wallet. Leave only an address: never a seed phrase or a password.' +
          (rw.budget_left > 0 ? ' Left in this week\'s budget: ' + Math.floor(rw.budget_left).toLocaleString('en-US') + ' PEP.' : '') + '</span>' +
          '<span class="app-row"><input class="ac-in wp-addr" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your PEP address" placeholder="Your PEP address (P…)"><button type="submit" class="app-btn">Claim</button></span></form>';
        var f = box.querySelector('form'), inp = f.querySelector('.wp-addr');
        try { inp.value = localStorage.getItem('pondos-wp-addr') || ''; } catch (e) {}
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var ad = inp.value.replace(/\s+/g, '');
          OS.addrVerdict(ad).then(function (v) {
            if (!v || v[0] !== 'ok') { say(v ? v[1] : 'Paste your PEP address first.', true); return; }
            try { localStorage.setItem('pondos-wp-addr', ad); } catch (err) {}
            OS.wpRpc('gry_wp_claim', { p_address: ad }).then(function (c) {
              r.claim = { pep: c.pep, status: 'open' }; reward(outer, r); say('Claimed. It goes out with the weekly payout.');
            }, function (err) { say(err.message, true); });
          });
        });
      };
      var board = function (box) {
        if (!box) return;
        box.innerHTML = '<div class="tabs98 wp-tabs" role="tablist"><button type="button" role="tab" aria-selected="true" data-s="day">Today</button><button type="button" role="tab" aria-selected="false" data-s="week">This week</button><button type="button" role="tab" aria-selected="false" data-s="last7">7 days</button></div><ol class="wp-top10"><li class="wp-small">Loading…</li></ol>' + OS.whoLegend();
        OS.wireLegend(box);
        var ol = box.querySelector('ol');
        var show = function (s) {
          box.querySelectorAll('[data-s]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-s') === s)); });
          OS.wpRpc('gry_wp_top', { p_scope: s }).then(function (rows) {
            ol.innerHTML = rows.length ? rows.map(function (x) { return '<li><span>' + OS.who(x.nick, x.verified !== false, x.id) + OS.hostHidden(x) + '</span><b>' + Number(x.points).toLocaleString('en-US') + '</b></li>'; }).join('')
              : '<li class="wp-small">Nobody yet. Be the first!</li>';
          }, function () { ol.innerHTML = '<li class="wp-small">The ranking could not be loaded.</li>'; });
        };
        box.querySelectorAll('[data-s]').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-s')); }); });
        show('day');
        var cnt = document.createElement('p'); cnt.className = 'wp-small wp-count'; box.appendChild(cnt);
        OS.wpRpc('gry_wp_count').then(function (c) {
          if (c && c.players) cnt.textContent = '🐸 ' + c.players + (c.players === 1 ? ' player' : ' players') + ' today (' + c.discord + ' on Discord)';
        }, function () {});
      };
      // leaving during a guess: hiding the tab, or moving focus out of the page (another window, the browser's
      // side panel such as an image search). A short blink under 2 s, like a notification, does not count.
      var away = function () { return document.hidden || !document.hasFocus(); };
      var onVis = function () {
        if (!play || play.done) return;
        if (away()) { if (leaveT > 0) return; clearTimeout(leaveT); leaveT = setTimeout(function () { if (!away() || !play || play.done) { leaveT = 0; return; } leaveT = -1; OS.wpRpc('gry_wp_leave').then(function (x) { play.leaves = x.leaves; }, function () {}); }, 2000); }
        else {
          if (leaveT === -1) { say(play.leaves <= 1 && !warned ? '👀 Pepe saw you leave! Next time it costs 1000 points.' : '👀 You left the game: −1000 points.', true); warned = true; }
          clearTimeout(leaveT); leaveT = 0;
        }
      };
      document.addEventListener('visibilitychange', onVis);
      window.addEventListener('blur', onVis);
      window.addEventListener('focus', onVis);
      A.stop = function () { alive = false; stopTick(); clearTimeout(leaveT); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('blur', onVis); window.removeEventListener('focus', onVis); if (map) { map.remove(); map = null; } };
      load();
    }, 1100);
    if (window.innerWidth > 760) { A.host.style.top = '12px'; A.host.style.setProperty('--app-top', '12px'); }
    return A;
  }
  // Host tools: approve the robot's puzzles before they go live, and pay the PEP rewards
  function hostTools() {
    OS.openApp('wp-host', "Pepe Guesser - Host tools", 'wheres-pepe', function (A) {
      A.body.innerHTML = '<div class="tabs98" role="tablist"><button type="button" role="tab" aria-selected="true" data-t="q">Photo queue</button><button type="button" role="tab" aria-selected="false" data-t="p">Payouts</button></div><div class="wp-hostbody"></div><p class="wp-msg" role="status"></p>';
      var body = A.body.querySelector('.wp-hostbody'), msg = A.body.querySelector('.wp-msg');
      var say = function (t, bad) { msg.textContent = t || ''; msg.classList.toggle('bad', !!bad); };
      var queue = function () {
        body.innerHTML = '<p class="wp-small">Loading…</p>';
        OS.wpRpc('gry_wp_host_queue').then(function (rows) {
          if (!rows.length) { body.innerHTML = '<p class="wp-small">The queue is empty. The robot adds new photos every morning (05:23 UTC).</p>'; return; }
          body.innerHTML = '<p class="wp-small">Approved photos go live one per day, oldest approval first. Only you can see this list.</p><ul class="wp-queue">' + rows.map(function (q) {
            return '<li data-id="' + q.id + '"><button type="button" class="wp-thumb" aria-label="Show the photo">🖼️ Show photo</button><div><b>' + OS.esc(q.title) + '</b>, ' + OS.esc(q.country) + ' · ' + OS.esc(q.continent) +
              '<br><span class="wp-small">' + (q.status === 'pending' ? '⏳ waiting for you' : q.day ? '📅 live on ' + q.day : '✓ approved, waiting for its day') + ' · <a href="https://www.openstreetmap.org/?mlat=' + q.lat + '&mlon=' + q.lon + '#map=12/' + q.lat + '/' + q.lon + '" target="_blank" rel="noopener">map</a>' +
              (q.wiki_url ? ' · <a href="' + OS.esc(q.wiki_url) + '" target="_blank" rel="noopener">wiki</a>' : '') + ' · <a href="' + OS.esc(q.source_url) + '" target="_blank" rel="noopener">' + OS.esc(q.license) + '</a></span></div>' +
              (q.day ? '' : '<span class="wp-dec">' + (q.status === 'pending' ? '<button type="button" class="app-btn" data-ok="1">✓ Approve</button>' : '') + '<button type="button" class="app-btn" data-ok="0">✗ Reject</button></span>') + '<div class="wp-qimg"></div></li>';
          }).join('') + '</ul>';
          body.querySelectorAll('.wp-queue li').forEach(function (li) {
            var id = +li.getAttribute('data-id');
            li.querySelector('.wp-thumb').addEventListener('click', function () {
              var box = li.querySelector('.wp-qimg'); if (box.innerHTML) { box.innerHTML = ''; return; }
              box.textContent = 'Loading…';
              OS.wpRpc('gry_wp_host_image', { p_id: id }).then(function (src) { box.innerHTML = src ? '<img alt="" src="' + src + '">' : 'No picture.'; }, function (e) { box.textContent = e.message; });
            });
            li.querySelectorAll('[data-ok]').forEach(function (b) {
              b.addEventListener('click', function () {
                OS.wpRpc('gry_wp_host_decide', { p_id: id, p_ok: b.getAttribute('data-ok') === '1' }).then(function () { say(b.getAttribute('data-ok') === '1' ? 'Approved.' : 'Rejected: the robot will find another one.'); queue(); }, function (e) { say(e.message, true); });
              });
            });
          });
        }, function (e) { body.innerHTML = '<p class="wp-small">' + OS.esc(e.message) + '</p>'; });
      };
      var payouts = function () {
        body.innerHTML = '<p class="wp-small">Loading…</p>';
        OS.wpRpc('gry_wp_host_claims').then(function (d) {
          // Finished weeks are a fixed list (no new rewards can join them); this week's rewards wait until Monday.
          var wk0 = wpWeekStart(), allOpen = d.claims.filter(function (c) { return c.status === 'open'; }), sum = {};
          var open = allOpen.filter(function (c) { return new Date(c.at).getTime() < wk0; }), running = allOpen.filter(function (c) { return new Date(c.at).getTime() >= wk0; });
          var runPep = Math.round(running.reduce(function (t, c) { return t + Number(c.pep); }, 0) * 100) / 100;
          var weeks = {}; open.forEach(function (c) { weeks[wpWeekStart(c.at)] = 1; });
          var weekNames = Object.keys(weeks).sort().map(function (w) { return new Date(+w).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); });
          open.forEach(function (c) { sum[c.address] = Math.round(((sum[c.address] || 0) + Number(c.pep)) * 100) / 100; });
          var total = Object.keys(sum).reduce(function (t, k) { return t + sum[k]; }, 0);
          var st = d.settings;
          body.innerHTML = '<h4 class="wp-h">To pay · ' + (weekNames.length ? 'week of ' + weekNames.join(', ') + ' (finished, fixed list)' : 'no finished week waiting') + ': ' + open.length + ' claims, ' + Object.keys(sum).length + ' addresses, ' + total.toLocaleString('en-US') + ' PEP</h4>' +
            '<p class="wp-small">This week so far: ' + running.length + ' claims, ' + runPep.toLocaleString('en-US') + ' PEP. It is still changing and moves up here on Monday 00:00 UTC (' + new Date(wk0 + 7 * 864e5).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }) + ' your time).</p>' +
            '<p class="wp-small">Budget left this week: <b>' + Number(d.budget_left).toLocaleString('en-US') + ' PEP</b>. ⚠ marks are worth a look before you pay; Hold keeps a reward out of the payout.</p>' +
            (open.length ? '<h4 class="wp-h">💚 Pay with Haze Wallet</h4><p class="wp-small">One payment to every address on the list (up to 200, at least 1 PEP each). It opens in the LAN Party chat: you check the list and the network fee, then approve in Haze. After 2 confirmations these rewards are marked as paid with the transaction id, by themselves.</p>' +
              '<div class="app-row"><button type="button" class="app-btn wp-haze">💚 Pay with Haze</button></div>' +
              '<h4 class="wp-h">Copy the list</h4><p class="wp-small">One line per address: address,amount. Paste it into a spreadsheet, a wallet with multi-send, or keep it as the week\'s record.</p>' +
              '<textarea class="sc-in wp-csv" rows="4" readonly></textarea><div class="app-row"><button type="button" class="app-btn wp-copycsv">Copy address,amount</button></div>' +
              '<h4 class="wp-h">Pay with the tip bot</h4><p class="wp-small">Tap <b>Copy</b>, paste it to the bot (e.g. Filippy in a DM), then tap <b>Paid</b>. One line per address.</p>' +
              '<ol class="wp-bot">' + OS.wpPayoutLines(sum, wpTpl()).map(function (l, i) { var a = Object.keys(sum)[i]; return '<li data-a="' + OS.esc(a) + '"><code>' + OS.esc(l) + '</code><button type="button" class="app-btn" data-copy>Copy</button><button type="button" class="app-btn" data-paid>Paid</button></li>'; }).join('') + '</ol>' +
              '<details class="wp-tplbox"><summary class="wp-small">Bot command pattern</summary><div class="app-row"><input class="ac-in wp-tpl" type="text" spellcheck="false" aria-label="Bot command pattern"><button type="button" class="app-btn wp-tplsave">Save</button></div><p class="wp-small">{amount} and {address} are filled in.</p></details>' +
              '<h4 class="wp-h">All open rewards</h4>' : '') +
            '<ol class="wp-claims">' + d.claims.map(function (c) {
              var fl = [];
              if (!c.verified) fl.push('guest');
              if (c.other_players_on_address) fl.push('⚠ address used by ' + c.other_players_on_address + ' other player(s)');
              if (c.accounts_on_network > 1) fl.push('⚠ ' + c.accounts_on_network + ' accounts on one network');
              if (c.secs != null && c.secs < 5 && c.points > 4700) fl.push('⚠ ' + c.points + ' pts in ' + c.secs + ' s');
              return '<li data-id="' + c.id + '"><span>' + OS.esc(c.nick) + (c.verified ? ' ✓' : '') + ' · #' + c.num + ' · ' + c.points + ' pts · <b>' + c.pep + ' PEP</b><br><code>' + OS.esc(c.address) + '</code>' + (fl.length ? '<br><b class="bad">' + fl.join(' · ') + '</b>' : '') + '</span><button type="button" class="app-btn" data-hold="' + (c.status === 'held' ? 0 : 1) + '">' + (c.status === 'held' ? 'Release' : 'Hold') + '</button></li>'; }).join('') + '</ol>' +
            (open.length ? '<p class="wp-small">1. Send from your own wallet: in Pepecoin Core, the Send tab, one recipient per address (Add Recipient), the amounts from the list. Or in the console: <code>sendmany ""</code> followed by the list. 2. Check the total before you confirm. 3. Paste the transaction id here and mark the rewards as paid.</p>' +
              '<h4 class="wp-h">Or all at once from Pepecoin Core (sendmany)</h4>' +
              '<textarea class="sc-in wp-many" rows="3" readonly></textarea><div class="app-row"><button type="button" class="app-btn wp-copymany">Copy the list</button><input class="ac-in wp-txid" type="text" spellcheck="false" placeholder="Transaction id (64 characters)" aria-label="Transaction id"><button type="button" class="app-btn wp-paid">Mark as paid</button></div>' : '<p class="wp-small">Nothing to pay right now.</p>') +
            '<h4 class="wp-h">Settings</h4><form class="app-row wp-set"><label>PEP per 50 pts <input class="ac-in" name="a" type="number" step="0.01" min="0" value="' + st.per_50 + '"></label>' +
              '<label>Discord: max a day <input class="ac-in" name="b" type="number" min="0" value="' + st.max_day + '"></label><label>a week <input class="ac-in" name="c" type="number" min="0" value="' + st.max_week + '"></label>' +
              '<label>Guests: max a day <input class="ac-in" name="e" type="number" min="0" value="' + st.guest_max_day + '"></label><label>a week <input class="ac-in" name="f" type="number" min="0" value="' + st.guest_max_week + '"></label>' +
              '<label>from streak day <input class="ac-in" name="g" type="number" min="1" max="30" value="' + st.guest_streak + '"></label>' +
              '<label>Budget for all, a week <input class="ac-in" name="h" type="number" min="0" value="' + st.week_budget + '"></label>' +
              '<label><input type="checkbox" name="d"' + (st.open ? ' checked' : '') + '> Rewards on</label><button type="submit" class="app-btn">Save</button></form>' +
            (d.paid.length ? '<h4 class="wp-h">Last payouts</h4><ul class="wp-paidlist">' + d.paid.map(function (p) { return '<li>' + new Date(p.at).toLocaleDateString() + ' · ' + p.n + ' claims · ' + p.pep + ' PEP · ' + (p.txid ? '<a href="https://pepeblocks.com/tx/' + OS.esc(p.txid) + '" target="_blank" rel="noopener">' + OS.esc(p.txid.slice(0, 12)) + '…</a>' : 'tip bot, all so far') + '</li>'; }).join('') + '</ul>' : '');
          var many = body.querySelector('.wp-many');
          if (many) {
            many.value = JSON.stringify(sum);
            var copyBox = function (box) { box.select(); if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(function () { say('Copied.'); }, function () { say('Select the text and copy it.', true); }); };
            body.querySelector('.wp-copymany').addEventListener('click', function () { copyBox(many); });
            var csv = body.querySelector('.wp-csv');
            csv.value = Object.keys(sum).map(function (a) { return a + ',' + String(Math.round(sum[a] * 100) / 100); }).join('\n');
            body.querySelector('.wp-copycsv').addEventListener('click', function () { copyBox(csv); });
            var hz = body.querySelector('.wp-haze');
            // A player with two addresses this week: the server names them; the host may confirm paying all of their
            // rewards to their newest address (owner, 2026-11-23).
            var payHaze = function (merge) {
              hz.disabled = true; say('Preparing the Haze payout…');
              var old = body.querySelector('.wp-merge'); if (old) old.remove();
              OS.wpRpc('gry_wp_host_haze_payout', { p_ids: open.map(function (c) { return c.id; }), p_merge: !!merge }).then(function (r) {
                say('Haze payout ready: ' + r.addresses + ' addresses, ' + r.pep + ' PEP. Opening the LAN Party chat to review it…'); lanReviewGroup(r.id);
              }, function (e) {
                hz.disabled = false; var m = String(e.message || '');
                if (/^TWO_ADDRESSES:/.test(m)) {
                  say(m.replace(/^TWO_ADDRESSES:\s*/, ''), true);
                  var box = OS.el('div', { class: 'app-row wp-merge' }, '<button type="button" class="app-btn">I know. Pay their rewards to the newest address</button>');
                  hz.parentNode.after(box); box.querySelector('button').addEventListener('click', function () { payHaze(true); });
                  return;
                }
                say(m + (/already waiting/.test(m) ? ' Open the LAN Party chat: Community drops → Review payout.' : ''), true);
              });
            };
            hz.addEventListener('click', function () { payHaze(false); });
            var tpl = body.querySelector('.wp-tpl');
            tpl.value = wpTpl();
            body.querySelector('.wp-tplsave').addEventListener('click', function () { try { localStorage.setItem('wp-payout-template', tpl.value); } catch (e) {} payouts(); });
            body.querySelectorAll('.wp-bot li').forEach(function (li) {
              var line = li.querySelector('code').textContent, a = li.getAttribute('data-a');
              li.querySelector('[data-copy]').addEventListener('click', function (ev) {
                var b = ev.currentTarget, done = function () { b.textContent = 'Copied ✓'; li.classList.add('is-copied'); };
                if (navigator.clipboard) navigator.clipboard.writeText(line).then(done, function () { say('Hold the line and copy it by hand.', true); });
                else say('Hold the line and copy it by hand.', true);
              });
              li.querySelector('[data-paid]').addEventListener('click', function () {
                var ids = open.filter(function (c) { return c.address === a; }).map(function (c) { return c.id; });
                OS.wpRpc('gry_wp_host_paid', { p_ids: ids, p_txid: '' }).then(function (n) { say(n + ' reward(s) marked as paid.'); payouts(); }, function (e) { say(e.message, true); });
              });
            });
            body.querySelector('.wp-paid').addEventListener('click', function () {
              var tx = body.querySelector('.wp-txid').value.trim();
              OS.wpRpc('gry_wp_host_paid', { p_ids: open.map(function (c) { return c.id; }), p_txid: tx }).then(function (n) { say(n + ' claims marked as paid.'); payouts(); }, function (e) { say(e.message, true); });
            });
          }
          body.querySelectorAll('[data-hold]').forEach(function (b) {
            b.addEventListener('click', function () { OS.wpRpc('gry_wp_host_hold', { p_id: +b.closest('li').getAttribute('data-id'), p_hold: b.getAttribute('data-hold') === '1' }).then(payouts, function (e) { say(e.message, true); }); });
          });
          body.querySelector('.wp-set').addEventListener('submit', function (e) {
            e.preventDefault(); var f = e.target;
            OS.wpRpc('gry_wp_host_settings2', { p: { per_50: +f.a.value, max_day: +f.b.value, max_week: +f.c.value, open: f.d.checked, guest_max_day: +f.e.value, guest_max_week: +f.f.value, guest_streak: +f.g.value, week_budget: +f.h.value } }).then(function () { say('Saved.'); }, function (err) { say(err.message, true); });
          });
        }, function (e) { body.innerHTML = '<p class="wp-small">' + OS.esc(e.message) + '</p>'; });
      };
      A.body.querySelectorAll('[data-t]').forEach(function (b) {
        b.addEventListener('click', function () { A.body.querySelectorAll('[data-t]').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); }); say(''); if (b.getAttribute('data-t') === 'q') queue(); else payouts(); });
      });
      queue();
    }, 820);
  }
  function lanReviewGroup(id) { if (OS.lanHaze) OS.lanHaze.reviewGroup(id); else OS.lanPendingReview = id; OS.lanParty(); }
    return { wheresPepe: wheresPepe };
  };
})();
