  // a signed-in session that is still valid; an expired one is refreshed once (the PEP Games pages do the same)
  var wpRefreshing = null;
  function freshSession() {
    var s = anySession(); if (s) return Promise.resolve(s);
    var raw = null; try { raw = JSON.parse(localStorage.getItem(SB_STORE) || 'null'); } catch (e) {}
    if (!raw || !raw.refresh_token) return Promise.resolve(null);
    if (!wpRefreshing) wpRefreshing = fetch(SB_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: raw.refresh_token }) })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        wpRefreshing = null;
        if (!j || !j.access_token) return null;
        var s2 = Object.assign({}, raw, j); if (!s2.expires_at && j.expires_in) s2.expires_at = Math.floor(Date.now() / 1000) + j.expires_in;
        try { localStorage.setItem(SB_STORE, JSON.stringify(s2)); } catch (e) {}
        return s2;
      }, function () { wpRefreshing = null; return null; });
    return wpRefreshing;
  }
  // a guest player made right here (the same Supabase guest sign-in as PEP Games, with the same bot check)
  var TS_KEY = '0x4AAAAAAFUZHXoXT2P6KI_s';   // the public Turnstile site key from games/js/config.js
  // Turnstile tokens fetched early (while the player pastes the address) and used once, within 4 minutes (they last 5)
  var tsEarly = {};
  function tsToken(key, action) {
    var k = key + action, e = tsEarly[k]; delete tsEarly[k];
    if (e && Date.now() - e.t < 240000) return e.p.catch(function () { return tsToken(key, action); });
    return import(new URL(BASE + 'games/js/human.js', location.href).href).then(function (m) { return m.humanToken(key, action); });
  }
  function tsPrefetch(key, action) {
    var k = key + action, e = tsEarly[k];
    if (e && Date.now() - e.t < 240000) return;
    var p = import(new URL(BASE + 'games/js/human.js', location.href).href).then(function (m) { return m.humanToken(key, action); });
    p.catch(function () { if (tsEarly[k] && tsEarly[k].p === p) delete tsEarly[k]; });
    tsEarly[k] = { t: Date.now(), p: p };
  }
  function guestSignIn() {
    return tsToken(TS_KEY, 'guest').then(function (tok) {
      return fetch(SB_URL + '/auth/v1/signup', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: {}, gotrue_meta_security: { captcha_token: tok } }) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j.access_token) throw new Error((j && (j.msg || j.message || j.error_description)) || 'Could not make a guest player. Try again, or log on with Discord.');
        if (!j.expires_at && j.expires_in) j.expires_at = Math.floor(Date.now() / 1000) + j.expires_in;
        try {
          localStorage.setItem(SB_STORE, JSON.stringify(j));
          // a name for Pepe Guesser only; the chat keeps asking guests to pick their own nickname
          if (!(localStorage.getItem('pondos-wp-nick') || '').trim()) localStorage.setItem('pondos-wp-nick', 'Frog' + (1000 + Math.floor(Math.random() * 9000)));
        } catch (e) {}
        paintLogon();
        return j;
      });
    });
  }
  // PEP Drop human check (owner, 2026-12-04): Cloudflare Turnstile widget "PondOS Pepmas" (action gdrop), checked by
  // the edge function human-pass, which gives the player a 30-minute pass for gry_gdrop_join. games.gdrop_human says
  // who needs it (off / guests / all); the drop state tells the page ("human").
  var DROP_TS_KEY = '0x4AAAAAAGgQsRG3EgAb1woc';
  function dropHumanPass(say) {
    if (say) say('One quick human check…');
    return tsToken(DROP_TS_KEY, 'gdrop').then(function (tok) {
      return freshSession().then(function (s) {
        if (!s || !s.access_token) throw new Error('Your login expired. Reload the page and try again.');
        return fetch(SB_URL + '/functions/v1/human-pass', { method: 'POST', headers: { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok }) });
      });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error((j && j.message) || 'The human check did not pass. Try again, or log on with Discord.'); return j; });
    });
  }
  // payout lines for a Discord tip bot, e.g. "send 12.5 PEPE to P..." for Filippy
  var WP_PAYOUT_TEMPLATE = 'send {amount} PEPE to {address}';   // Filippy's word for PEP
  // Start of the Pepe Guesser reward week (Monday 00:00 UTC), as on the server.
  function wpWeekStart(t) { var d = new Date(t == null ? Date.now() : t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7); }
  function wpTpl() { var t = ''; try { t = localStorage.getItem('wp-payout-template') || ''; } catch (e) {} return t || WP_PAYOUT_TEMPLATE; }
  function wpPayoutLines(sum, tpl) {
    tpl = tpl && tpl.indexOf('{address}') >= 0 && tpl.indexOf('{amount}') >= 0 ? tpl : WP_PAYOUT_TEMPLATE;
    return Object.keys(sum).map(function (a) {
      var amt = String(Math.round(Number(sum[a]) * 100) / 100);
      return tpl.split('{amount}').join(amt).split('{address}').join(a);
    });
  }
  function wpRpc(name, args) { return freshSession().then(function () { return chatRpc(name, args || {}); }); }
  var leafletReady = null;
  function loadLeaflet() {
    if (window.L && window.L.map) return Promise.resolve();
    if (!leafletReady) leafletReady = new Promise(function (res, rej) {
      var dir = BASE + 'games/vendor/leaflet-1.9.4/';
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = dir + 'leaflet.css'; document.head.appendChild(css);
      var sc = document.createElement('script'); sc.src = dir + 'leaflet.js'; sc.onload = res; sc.onerror = function () { leafletReady = null; rej(new Error('The map could not be loaded')); }; document.head.appendChild(sc);
    });
    return leafletReady;
  }
  function flagOf(cc) { return /^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) : ''; }
  function fmtKm(k) { return k == null ? '–' : k < 10 ? k.toFixed(1) + ' km' : Math.round(k).toLocaleString('en-US') + ' km'; }
