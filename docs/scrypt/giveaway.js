// Scrypt Family Giveaway page.
// Entries go to the edge function scrypt-enter (Cloudflare Turnstile check, then the database applies every rule:
// one entry per contact, max 3 per network, referral tickets). See games/supabase/update_scrypt_giveaway.sql.
// The leaderboard and "my tickets" come from the public read-only functions scrypt_stats and scrypt_my.
// ?state=done shows the "You're in" window, for preview.
(function () {
  'use strict';
  var SUPA = 'https://azbwciqfbsdpwubznncg.supabase.co';
  var KEY = 'sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX'; // public by design
  var SITEKEY = '0x4AAAAAAGgQsRG3EgAb1woc';                     // public Turnstile site key: widget "PondOS Pepmas" (its secret = TURNSTILE_SECRET in Supabase)
  // short invite links: pepecoinhub.com/s?CODE (docs/s/ sends the visitor on to /scrypt/?r=CODE)
  var SHARE = 'pepecoinhub.com/s';
  var COINS = ['LTC', 'DOGE', 'PEP', 'BELLS', 'LKY', 'JKC', 'DINGO', 'SHIC'];
  // Dates come from the database (scrypt_stats). Until the owner starts the giveaway, opens_at is far in the future.
  var opensAt = new Date('2099-01-01T00:00:00Z'), closesAt = new Date('2099-01-08T00:00:00Z');
  function scheduled() { return opensAt.getUTCFullYear() < 2090; }
  // The giveaway ends at 8 PM Los Angeles time (owner, 2026-12-16), so dates are shown in that zone.
  var TZ = 'America/Los_Angeles';
  function day(dt) { return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: TZ }); }
  function hourPT(dt) { return dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: dt.getUTCMinutes() ? '2-digit' : undefined, timeZone: TZ }) + ' PT'; }
  function fillDates() {
    document.querySelectorAll('[data-close-day]').forEach(function (e) { e.textContent = scheduled() ? day(closesAt) + ' at ' + hourPT(closesAt) + ' (Los Angeles time)' : 'the last day'; });
    document.querySelectorAll('[data-draw-day]').forEach(function (e) { e.textContent = scheduled() ? day(closesAt) : 'the last day'; });
    var w = document.querySelector('[data-when]');
    if (w) w.textContent = !scheduled() ? 'Entries open soon' : Date.now() < opensAt ? 'Entries open ' + day(opensAt) : 'Entries until ' + day(closesAt) + ', ' + hourPT(closesAt) + ' · then a PEP block picks the winners';
  }

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function rpc(name, args) {
    return fetch(SUPA + '/rest/v1/rpc/' + name, {
      method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {})
    }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function isOpen() { var t = Date.now(); return t >= opensAt && t < closesAt; }

  // ----- referral code from the link: first link wins, kept for the visit and later visits -----
  try {
    var r0 = new URLSearchParams(location.search).get('r');
    if (r0 && /^[0-9a-f]{7}$/.test(r0) && !store('scrypt-ref')) store('scrypt-ref', r0);
  } catch (e) {}

  // ----- countdown -----
  var cd = document.querySelector('[data-countdown]');
  function tick() {
    if (!cd) return;
    var now = Date.now(), target = now < opensAt ? opensAt : closesAt, ms = target - now;
    if (!scheduled()) { cd.textContent = 'starting soon'; return; }
    if (now >= closesAt) { cd.textContent = 'entries closed'; return; }
    var d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24;
    cd.textContent = (now < opensAt ? 'opens in ' : '') + d + ' days ' + h + ' h' + (now < opensAt ? '' : ' left to enter');
  }
  tick(); setInterval(tick, 60000);

  // ----- leaderboard -----
  var board = document.querySelector('[data-board]'), total = document.querySelector('[data-board-total]');
  function drawBoard(st) {
    if (!board) return;
    var c = (st && st.coins) || {}, n = (st && st.entries) || 0;
    var rows = COINS.map(function (k) { return [k, c[k] || 0]; }).sort(function (a, b) { return b[1] - a[1]; });
    board.textContent = '';
    rows.forEach(function (row) {
      var pct = n ? Math.round(row[1] * 100 / n) : 0;
      var li = document.createElement('li'); if (!row[1]) li.className = 'zero';
      var a = document.createElement('span'); a.textContent = row[0];
      var bar = document.createElement('i'); bar.style.setProperty('--w', pct + '%');
      var b = document.createElement('b'); b.textContent = pct + '%';
      li.append(a, bar, b); board.append(li);
    });
    // the bars count only this page (frens who picked a coin); the total also counts the Pepmas drop frens who ticked
    // the book box (owner, 17 Dec 2026)
    var pm = (st && st.pepmas) || 0, all = n + pm;
    if (total) total.textContent = all
      ? all + (all === 1 ? ' fren' : ' frens') + ' entered so far' + (pm ? ' (' + n + ' here + ' + pm + ' from the Pepmas drop)' : '') + '.' +
        (n ? ' The bars show the ' + n + ' who picked a coin here' + (c.Other ? ', ' + c.Other + ' of them another coin' : '') + '.' : '')
      : (isOpen() ? 'No entries yet. Be the first!' : 'The board fills up when entries open.');
  }
  function loadStats() {
    rpc('scrypt_stats').then(function (st) {
      if (st && st.opens_at) { opensAt = new Date(st.opens_at); closesAt = new Date(st.closes_at); tick(); setSubmit(); fillDates(); }
      drawBoard(st);
    });
  }

  // ----- entry window -----
  var box = document.querySelector('[data-entry]');
  function openEntry() {
    if (!box) return;
    if (typeof box.showModal === 'function') { if (!box.open) box.showModal(); }
    else { location.hash = '#how'; }
    if (box.getAttribute('data-state') !== 'done') renderCaptcha();
  }
  function closeEntry() { if (box && box.open) box.close(); }
  document.querySelectorAll('[data-open-entry]').forEach(function (b) { b.addEventListener('click', openEntry); });
  var xb = document.querySelector('[data-close-entry]');
  if (xb) xb.addEventListener('click', closeEntry);
  if (box) box.addEventListener('click', function (e) { if (e.target === box) closeEntry(); });
  window.scryptOpenEntry = openEntry;
  document.querySelectorAll('[data-scroll]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = document.querySelector(a.getAttribute('href'));
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });
  });

  var form = document.querySelector('[data-form]');
  var err = document.querySelector('[data-err]');
  var submit = document.querySelector('[data-submit]');
  var ta = form && form.querySelector('textarea[name=answer]');
  var cnt = document.querySelector('[data-count]');
  if (ta && cnt) ta.addEventListener('input', function () { cnt.textContent = ta.value.length + ' / 280'; });
  var where = form && form.querySelector('select[name=where]'), handle = form && form.querySelector('input[name=handle]');
  if (where && handle) where.addEventListener('change', function () {
    handle.placeholder = { Email: 'you@mail.com', X: '@yourhandle', Reddit: 'u/yourname', Discord: 'your Discord username' }[where.value] || '';
    handle.type = where.value === 'Email' ? 'email' : 'text';
  });
  if (handle && where) where.dispatchEvent(new Event('change'));

  var busy = false;
  function setSubmit() {
    if (!submit) return;
    var now = Date.now();
    submit.disabled = busy || !isOpen();
    submit.textContent = busy ? 'Sending…' : now < opensAt ? (scheduled() ? 'Entries open ' + day(opensAt) : 'Entries open soon') : now >= closesAt ? 'Entries are closed' : 'Enter the giveaway';
  }
  function showErr(m) { if (!err) return; err.textContent = m || ''; err.hidden = !m; }

  // Cloudflare Turnstile, loaded only when the window opens.
  var tsId = null, tsToken = '', tsLoading = null;
  function loadTs() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    return tsLoading || (tsLoading = new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; sc.async = true;
      sc.onload = function () { window.turnstile ? res(window.turnstile) : rej(); };
      sc.onerror = function () { tsLoading = null; sc.remove(); rej(); };
      document.head.append(sc);
    }));
  }
  function renderCaptcha() {
    var el = document.querySelector('[data-captcha]');
    if (!el || tsId !== null || !isOpen()) return;
    loadTs().then(function (ts) {
      if (tsId !== null) return;
      tsId = ts.render(el, {
        sitekey: SITEKEY, action: 'scrypt', theme: 'auto', size: 'flexible',
        callback: function (t) { tsToken = t; },
        'expired-callback': function () { tsToken = ''; },
        'error-callback': function () { tsToken = ''; }
      });
    }).catch(function () { showErr('The human check did not load. Turn off blockers for this page and try again.'); });
  }

  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    showErr('');
    var f = form.elements;
    var data = {
      coin: f.coin.value, answer: f.answer.value.trim(), name: f.name.value.trim(),
      kind: f.where.value, contact: f.handle.value.trim(), ref: store('scrypt-ref') || ''
    };
    if (!data.coin) return showErr('Pick your favorite Scrypt coin.');
    if (data.answer.length < 3) return showErr('Tell us why, in a sentence or two.');
    if (!data.name) return showErr('Pick a display name.');
    if (data.contact.length < 2) return showErr('Tell us where to find you if you win.');
    if (!form.querySelector('.check input').checked) return showErr('Please tick the box: you\'ve read the rules.');
    if (!tsToken) { renderCaptcha(); return showErr('Please finish the quick human check above.'); }
    data.token = tsToken;
    busy = true; setSubmit();
    fetch(SUPA + '/functions/v1/scrypt-enter', {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (out) {
        if (out && out.ok && out.code) {
          store('scrypt-code', out.code);
          entered(out.code, 1);
          loadStats();
        } else {
          showErr((out && out.message) || 'Could not save your entry. Try again.');
        }
      })
      .catch(function () { showErr('No connection. Try again in a moment.'); })
      .then(function () {
        busy = false; setSubmit();
        tsToken = ''; try { if (tsId !== null) window.turnstile.reset(tsId); } catch (x) {}
      });
  });

  // ----- "You're in" -----
  var tix = document.querySelector('[data-tix]');
  function showTickets(n, refs) {
    if (tix) tix.textContent = '🎟️ ' + n + (n === 1 ? ' ticket' : ' tickets') + (refs ? ' (1 + ' + refs + ' from frens)' : '');
  }
  // live numbers of today's PEP drop for the "Join today's airdrop" card (public, read-only)
  function dropLive() {
    var el = document.querySelector('[data-drop-live]'); if (!el) return;
    rpc('gry_gdrop_state').then(function (st) {
      var d = st && st.drop; if (!d || d.phase !== 'open') return;
      var ms = Date.parse(d.closes_at) - Date.now(); if (ms <= 0) return;
      var h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60;
      el.textContent = Number(d.pool).toLocaleString('en-US') + ' PEP · ' + d.entries + (d.entries === 1 ? ' fren' : ' frens') + ' in · ' + h + 'h ' + m + 'm left';
    });
  }
  function entered(code, tickets) {
    if (!box) return;
    box.setAttribute('data-state', 'done');
    if (code) box.querySelector('.ref input').value = SHARE + '?' + code;
    showTickets(tickets || 1, 0);
    openEntry();
    dropLive();
    if (window.scryptShowNudge) window.scryptShowNudge();
  }
  window.scryptEntered = entered;

  // Already entered on this browser: the buttons open "You're in" with the current ticket count.
  var mine = store('scrypt-code');
  if (mine && box) {
    box.setAttribute('data-state', 'done');
    box.querySelector('.ref input').value = SHARE + '?' + mine;
    document.querySelectorAll('.hero [data-open-entry]').forEach(function (b) { b.textContent = 'You\'re in: see your tickets'; });
    dropLive();
    rpc('scrypt_my', { p_code: mine }).then(function (m) { if (m && m.tickets) showTickets(m.tickets, m.referrals || 0); });
    setTimeout(function () { if (window.scryptShowNudge) window.scryptShowNudge(true); }, 0);
  }

  var copy = document.querySelector('[data-copy]');
  if (copy) copy.addEventListener('click', function () {
    var inp = copy.previousElementSibling, url = 'https://' + inp.value.replace(/^https?:\/\//, '');
    var ok = function () { copy.textContent = 'Copied!'; setTimeout(function () { copy.textContent = 'Copy'; }, 2000); };
    try { navigator.clipboard.writeText(url).then(ok, function () { inp.select(); }); } catch (e) { inp.select(); }
  });

  setSubmit();
  fillDates();
  loadStats();
  // light on the database when a big subreddit sends traffic: refresh every 5 minutes, only while the tab is visible
  setInterval(function () { if (!document.hidden) loadStats(); }, 300000);
})();

// Corner Pepe. Before entering: a quiet Pepe; tapping him says "enter first, then come back".
// After entering: the bubble pops up by itself and points to PondOS and the Pepmas drop.
(function () {
  var n = document.querySelector('[data-nudge]');
  if (!n) return;
  n.classList.add('mini');
  setTimeout(function () { n.classList.add('on'); }, 4000);

  // quiet = true: a returning entrant gets the "after" text, but the bubble stays folded until they tap Pepe.
  window.scryptShowNudge = function (quiet) {
    n.classList.add('on', 'entered');
    if (!quiet) setTimeout(function () { n.classList.remove('mini'); }, 700);
  };

  var img = n.querySelector('img');
  if (img) img.addEventListener('click', function () { n.classList.toggle('mini'); });
  var go = n.querySelector('[data-nudge-enter]');
  if (go) go.addEventListener('click', function (e) {
    e.preventDefault(); n.classList.add('mini');
    if (window.scryptOpenEntry) window.scryptOpenEntry();
  });
  var x = n.querySelector('[data-nudge-close]');
  if (x) x.addEventListener('click', function () { n.classList.add('mini'); });
})();

(function () {
  try { if (new URLSearchParams(location.search).get('state') === 'done') window.scryptEntered('', 1); } catch (e) {}
})();
