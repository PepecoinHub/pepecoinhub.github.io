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
  // A fren's airdrop that is open to guests (owner, 2 Jan 2027): the same checks as the PEP Drop, then the pasted address goes in
  function airdropGuestJoin(id, ad, say) {
    return addrVerdict(ad).then(function (v) {
      if (!v || v[0] !== 'ok') throw new Error(v ? v[1] : 'Paste your PEP address first (it starts with P).');
      try { localStorage.setItem(DROP_ADDR, ad); } catch (e) {}
      var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || localStorage.getItem('pondos-wp-nick') || ''; } catch (e) {}
      var join = function () { return chatRpc('gry_haze_group_join_address', { p_id: id, p_address: ad, p_nick: nick }); };
      return freshSession().then(function (s) { if (s) return s; say('Quick bot check…'); return guestSignIn(); }).then(join).catch(function (e) {
        if (!/^HUMAN_CHECK/.test(String(e && e.message))) throw e;
        return dropHumanPass(say).then(join);
      });
    });
  }
  // payout lines for a Discord tip bot, e.g. "send 12.5 PEPE to P..." for Filippy
  var WP_PAYOUT_TEMPLATE = 'send {amount} PEPE to {address}';   // Filippy's word for PEP
  function wpPayoutLines(sum, tpl) {
    tpl = tpl && tpl.indexOf('{address}') >= 0 && tpl.indexOf('{amount}') >= 0 ? tpl : WP_PAYOUT_TEMPLATE;
    return Object.keys(sum).map(function (a) {
      var amt = String(Math.round(Number(sum[a]) * 100) / 100);
      return tpl.split('{amount}').join(amt).split('{address}').join(a);
    });
  }
  function wpRpc(name, args) { return freshSession().then(function () { return chatRpc(name, args || {}); }); }
  var leafletReady = null;
