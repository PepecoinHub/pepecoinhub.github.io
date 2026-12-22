  // PEP SPOTTED (owner idea, 28 Nov 2026): frens pin links where Pepecoin got a mention (a post on X, a Reddit
  // thread, a video, an article) and other frens tip the finder with Haze. The server (update_pep_spotted.sql)
  // checks every link, keeps 3 finds a day per Discord fren and writes one line in LAN Party for each find:
  // a Haze tip belongs to a chat message, so the 💚 Tip here is the tip on that line (open for 24 hours).
  var SPOT_SRC = { x: ['𝕏', 'Post on X'], reddit: ['r/', 'Reddit'], youtube: ['▶', 'Video'], tiktok: ['♪', 'TikTok'], telegram: ['✈', 'Telegram'], article: ['📰', 'Article'] };
  function spotAgo(t) {
    var s = Math.max(0, (Date.now() - Date.parse(t)) / 1000);
    return s < 90 ? 'just now' : s < 5400 ? Math.round(s / 60) + ' min ago' : s < 129600 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' d ago';
  }
  // what the link looks like in the list: host and a short path, never the raw string as HTML
  function spotShort(u) {
    var m = /^https:\/\/(?:www\.|m\.|mobile\.|old\.)?([^/?#]+)([^?#]*)/.exec(String(u || ''));
    if (!m) return '';
    var path = decodeURIComponent(m[2].replace(/%(?![0-9a-f]{2})/gi, '%25')).replace(/\/+$/, '');
    return m[1] + (path.length > 34 ? path.slice(0, 33) + '…' : path);
  }
  // NEW RAID: a red RAID badge on the PEP Spotted icon (and one balloon) while there is a find of the last 24 hours
  // that this browser has not seen in PEP Spotted yet. Opening PEP Spotted clears it.
  function spottedSeen(id) {
    var seen = 0; try { seen = +localStorage.getItem('sp-seen') || 0; } catch (e) {}
    if (id > seen) try { localStorage.setItem('sp-seen', String(id)); } catch (e) {}
    document.querySelectorAll('.icons a[href="#spotted"] .pond-new').forEach(function (b) { b.classList.remove('sp-raid-badge'); });
    helpBadge();
  }
  var spNoted = 0;
  function spottedPulse() {
    if (document.hidden || apps.spotted) return;
    rpc('gry_spotted_latest', {}).then(function (r) {
      spLive = (r && +r.live) || 0;
      var id = r && +r.id; if (!id || apps.spotted) { if (!apps.spotted) helpBadge(); return; }
      var seen = 0; try { seen = +localStorage.getItem('sp-seen') || 0; } catch (e) {}
      if (id <= seen) { helpBadge(); return; }
      pondBadge('spotted', 'RAID');
      document.querySelectorAll('.icons a[href="#spotted"] .pond-new').forEach(function (b) { b.classList.add('sp-raid-badge'); b.title = 'New raid in PEP Spotted'; });
      if (spNoted === id) return; spNoted = id;
      var src = SPOT_SRC[r.kind] || SPOT_SRC.article;
      pondNote('NEW RAID ⚔️', '<b>' + esc(r.nick) + '</b> spotted PEP (' + esc(src[1]) + '). Go say something of your own and press I raided ✅' +
        (r.live > 1 ? ' <small>(' + r.live + ' raids open)</small>' : ''), 'mentioned', function () { pepSpotted(); }, 1);
    }, function () {});
  }
  if (mainEl) { setTimeout(spottedPulse, 5000); every(300000, function () { if (!document.hidden) spottedPulse(); }); document.addEventListener('visibilitychange', function () { if (!document.hidden) spottedPulse(); }); }
  // a Pepecoin address: Base58Check (the last 4 bytes are the double SHA-256 of the rest), starts with P. Empty is fine.
  function pepAddrOk(a) {
    if (!a) return Promise.resolve(true);
    if (!/^P[1-9A-HJ-NP-Za-km-z]{25,34}$/.test(a)) return Promise.resolve(false);
    if (!(window.crypto && crypto.subtle)) return Promise.resolve(true);   // the server checks the shape anyway
    // plain numbers in bytes (no BigInt): base-58 digits multiplied into a byte array
    var ALPHA = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', bytes = [];
    for (var i = 0; i < a.length; i++) {
      var carry = ALPHA.indexOf(a[i]);
      for (var k = bytes.length - 1; k >= 0; k--) { carry += bytes[k] * 58; bytes[k] = carry & 255; carry >>= 8; }
      while (carry) { bytes.unshift(carry & 255); carry >>= 8; }
    }
    if (bytes.length !== 25) return Promise.resolve(false);
    var body = new Uint8Array(bytes.slice(0, 21)), sum = bytes.slice(21);
    return crypto.subtle.digest('SHA-256', body).then(function (h) { return crypto.subtle.digest('SHA-256', h); }).then(function (h2) {
      var v = new Uint8Array(h2); return v[0] === sum[0] && v[1] === sum[1] && v[2] === sum[2] && v[3] === sum[3];
    }, function () { return true; });
  }
  // HELP THE POND (owner, 9 Dec 2026): PEP Spotted is the "what can I do for PEP today" window. Raids as before,
  // DAILY VOTES on four coin sites and a one-time STARTER PACK. A vote on another site cannot be checked from here,
  // so "I voted" is a tick and earns nothing (no PEP, no points). Ticks live in this browser (hp-v1, per UTC day);
  // signed-in frens also tell the server (update_help_the_pond.sql) for the streak and the pond's numbers of the day.
  var HELP_VOTES = [
    { id: 'blockspot', name: 'Blockspot', url: 'https://blockspot.io/coin/pepecoin/#vote', login: 'no login', how: 'Click <b>Bullish</b> under the price. The 5 most bullish coins of the week get a spot on their homepage.' },
    { id: 'cmc', name: 'CoinMarketCap', url: 'https://coinmarketcap.com/currencies/pepecoin-org/', login: 'no login needed?', how: 'Top right, card <b>Social Insights</b> → green <b>Bullish</b> next to “24h Sentiment”. On a phone, scroll down a bit.' },
    { id: 'coingecko', name: 'CoinGecko', url: 'https://www.coingecko.com/en/coins/pepecoin-network', login: 'login: Google / email', how: 'Under the price chart: “How do you feel about PEP today?” → 🚀' },
    { id: 'capitoday', name: 'Capitoday', url: 'https://capitoday.com/meme/pepecoin-network?tab=votes', login: 'login: Google', how: 'Opens on the Votes tab: press <b>VOTE</b> at the top.' }
  ];
  var HELP_STARTER = [
    { id: 'cg-star', label: 'Add PEP to your CoinGecko watchlist (the ☆ star)', url: 'https://www.coingecko.com/en/coins/pepecoin-network' },
    { id: 'cmc-star', label: 'Add PEP to your CoinMarketCap watchlist', url: 'https://coinmarketcap.com/currencies/pepecoin-org/' },
    // the official Pepecoin account is back (owner, 9 Dec 2026)
    { id: 'x', label: 'Follow Pepecoin on X', url: 'https://x.com/PepecoinNetwork' },
    { id: 'reddit', label: 'Join r/pepecoin', url: 'https://www.reddit.com/r/pepecoin/' },
    { id: 'discord', label: 'Join the Pepecoin Discord', url: 'https://discord.gg/pepecoin' }
  ];
  function utcDay(t) { return new Date(t == null ? Date.now() : t).toISOString().slice(0, 10); }
  function helpGet() {
    var s = null; try { s = JSON.parse(localStorage.getItem('hp-v1') || 'null'); } catch (e) {}
    if (!s || typeof s !== 'object') s = {};
    if (s.day !== utcDay()) { s.day = utcDay(); s.opened = {}; s.done = {}; }
    s.opened = s.opened || {}; s.done = s.done || {}; s.starter = s.starter || {}; s.streak = s.streak || { last: '', n: 0 };
    return s;
  }
  function helpPut(s) { try { localStorage.setItem('hp-v1', JSON.stringify(s)); } catch (e) {} }
  // a UTC day with a vote or a raid keeps the streak going (this browser; the server counts its own for signed-in frens)
  function helpStreakTick(s) {
    var today = utcDay();
    if (s.streak.last === today) return;
    s.streak = { last: today, n: s.streak.last === utcDay(Date.now() - 864e5) ? s.streak.n + 1 : 1 };
  }
  function helpLocalStreak(s) { return s.streak.last === utcDay() || s.streak.last === utcDay(Date.now() - 864e5) ? s.streak.n : 0; }
  function helpVotesLeft() {
    var s = helpGet(), mine = helpServer && helpServer.day === s.day ? helpServer.mine || [] : [];
    return HELP_VOTES.filter(function (v) { return !s.done[v.id] && mine.indexOf(v.id) < 0; }).length;
  }
  function helpUntilReset() {
    var d = new Date(), m = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - d.getTime();
    var h = Math.floor(m / 36e5), mi = Math.max(1, Math.round((m % 36e5) / 6e4)); if (mi === 60) { h++; mi = 0; }
    return (h ? h + ' h ' : '') + mi + ' min';
  }
  var helpServer = null;   // the last gry_help_state answer
  var spLive = 0;          // raids open right now (gry_spotted_latest)
  // the PEP Spotted icon: RAID while a new raid waits unseen, otherwise how many daily votes are left today
  function helpBadge() {
    var raid = false;
    document.querySelectorAll('.icons a[href="#spotted"] .pond-new').forEach(function (b) { if (!b.hidden && b.classList.contains('sp-raid-badge')) raid = true; });
    if (raid) return;
    // only for frens who have opened Help the Pond at least once: a new guest gets no number on the icon (owner, 9 Dec 2026)
    var known = false; try { known = !!localStorage.getItem('hp-v1'); } catch (e) {}
    var n = known ? helpVotesLeft() : 0;
    pondBadge('spotted', n || 0);
    document.querySelectorAll('.icons a[href="#spotted"] .pond-new').forEach(function (b) { b.title = n + (n === 1 ? ' daily vote' : ' daily votes') + ' left today'; });
  }
  function helpLoad(then) {
    chatRpc('gry_help_state', {}).then(function (d) { if (d && d.day) { helpServer = d; if (then) then(); } }, function () { /* before update_help_the_pond.sql: browser only */ });
  }
  function pepSpotted() {
    return openApp('spotted', 'PEP SPOTTED.EXE', 'mentioned', function (A) {
      A.body.classList.add('sp-body', 'hp-body');
      var openG = {}; try { openG = JSON.parse(localStorage.getItem('hp-groups') || '{}') || {}; } catch (e) {}
      var grp = function (id, title, inner, def) {
        var on = openG[id] == null ? def : !!openG[id];
        return '<section class="hp-grp" data-g="' + id + '"><button type="button" class="hp-gh" aria-expanded="' + on + '"><span class="hp-chev" aria-hidden="true"></span>' +
          '<span class="hp-gt">' + title + '</span><span class="hp-gs"></span></button><div class="hp-gb"' + (on ? '' : ' hidden') + '>' + inner + '</div></section>';
      };
      A.body.innerHTML = '<div class="sp-head hp-head"><img src="' + ico('mentioned') + '" alt="" width="64" height="64"><div><b>Help the Pond today</b>' +
        '<p>Raids, daily votes and a few one-time clicks. About 3 minutes.</p></div>' +
        '<div class="hp-prog"><p><b class="hp-done"></b><span class="hp-streak"></span></p><div class="hp-bar" role="progressbar" aria-label="Done today" aria-valuemin="0" aria-valuemax="100"><i></i></div></div></div>' +
        '<p class="sp-msg" role="status" aria-live="polite"></p>' +
        grp('raids', 'RAIDS',
          '<p class="sp-how"><b>Raid it:</b> open the link, like it, reply with something <i>of your own</i> (copy-paste replies look like bots), then press <b>I raided ✅</b>.</p>' +
          '<ol class="sp-list" aria-label="PEP sightings, newest first"><li class="sp-empty">Looking for PEP sightings…</li></ol>' +
          '<div class="sp-queue" hidden></div>' +
          '<p class="hp-sub"><b>Spotted PEP in the wild?</b> Pin the link: a post on X, a Reddit thread, a video, an article. Frens tip the best finds 💚</p>' +
          '<form class="sp-form" hidden><input class="ac-in sp-url" type="text" inputmode="url" maxlength="400" placeholder="https://x.com/…/status/…" aria-label="Link to the post or article" autocomplete="off" autocapitalize="off" spellcheck="false">' +
          '<input class="ac-in sp-note" type="text" maxlength="140" placeholder="What is in it? (optional)" aria-label="A short note (optional)" autocomplete="off">' +
          '<button type="submit" class="app-btn go sp-pin">📌 Pin it</button>' +
          '<input class="ac-in sp-addr" type="text" maxlength="40" placeholder="Your PEP address for tips (optional)" aria-label="Your PEP address for tips (optional)" autocomplete="off" autocapitalize="off" spellcheck="false" hidden>' +
          '<p class="sp-review" hidden>Guest finds go live after a quick check by the Editor. Then the 24-hour raid starts. Log on with Discord to skip the queue and get Haze tips.</p></form>' +
          '<div class="sp-gate app-row" hidden><span class="grow">Log on (Discord or guest) to pin a find. Everyone can read the links.</span><button type="button" class="app-btn go sp-logon">Log on</button></div>' +
          '<div class="sp-foot"><span class="sp-count"></span><span class="sp-haze"></span></div>', true) +
        grp('votes', 'DAILY VOTES', '<ol class="hp-list hp-votes" aria-label="Daily votes"></ol>', true) +
        grp('starter', 'STARTER PACK <small>once, then it goes away</small>', '<ol class="hp-list hp-starter" aria-label="One-time clicks"></ol>', window.innerWidth <= 760) +
        '<div class="hp-foot"><span class="hp-pond"></span><button type="button" class="app-btn hp-pin">📌 Pin a find</button></div>' +
        '<p class="sp-fine">Links come from frens, not from the editor. Never connect your wallet or type a seed phrase because a link asks you to.</p>';
      var $ = function (q) { return A.body.querySelector(q); };
      var list = $('.sp-list'), msg = $('.sp-msg'), form = $('.sp-form'), gate = $('.sp-gate');
      var tips = null, alive = true, last = null, busy = false;
      var discord = function () { var s = anySession(); return !!(s && s.user && !s.user.is_anonymous); };
      import(BASE + 'games/js/haze-tips.mjs?v=20261220link').then(function (m) {
        if (!alive) return;
        tips = m.createHazeTips({ rpc: chatRpc, session: anySession, login: logOn, invoke: hazeInvoke, messageTips: true,
          notify: function (t) { msg.textContent = t; } });
        if (!tips) return;
        // only "◇ Link Haze for tips" here: group drops belong to the LAN Party chat
        var tmp = el('div'); tips.mount(tmp); if (tmp.firstChild) $('.sp-haze').appendChild(tmp.firstChild);
        if (last) paint(last);
      }).catch(function () { /* the list works without tips */ });
      var act = function (label, cls, fn, title) {
        var b = el('button', { type: 'button', class: 'app-btn ' + cls }); b.textContent = label;
        if (title) b.title = title;
        b.addEventListener('click', fn); return b;
      };
      function item(x, mod) {
        var src = SPOT_SRC[x.kind] || SPOT_SRC.article;
        var li = el('li', { class: 'sp-item' + (x.featured ? ' is-featured' : '') + (x.mine ? ' is-mine' : '') });
        var badge = el('span', { class: 'sp-src sp-src-' + (SPOT_SRC[x.kind] ? x.kind : 'article'), title: src[1] }); badge.textContent = src[0]; li.appendChild(badge);
        var main = el('div', { class: 'sp-main' }), meta = el('p', { class: 'sp-meta' });
        var who = el('b'); who.textContent = x.nick; meta.appendChild(who);
        meta.appendChild(document.createTextNode(' · ' + spotAgo(x.at)));
        if (x.featured) { var f = el('span', { class: 'sp-star' }); f.textContent = '📰 In the Gazette'; meta.appendChild(f); }
        main.appendChild(meta);
        if (x.note) { var n = el('p', { class: 'sp-note-t' }); n.textContent = '“' + x.note + '”'; main.appendChild(n); }
        if (/^https:\/\//.test(x.url)) {
          var a = el('a', { class: 'sp-link', href: x.url, target: '_blank', rel: 'noopener noreferrer nofollow ugc' });
          a.textContent = spotShort(x.url) + ' ↗'; a.title = x.url; main.appendChild(a);
        }
        li.appendChild(main);
        var side = el('div', { class: 'sp-acts' });
        // the 💚 Tip and its receipts get their own full-width row under the find, so a receipt never squeezes the link
        var slot = el('div', { class: 'sp-tip' });
        var t = el('small', { class: 'sp-tips' });
        var open = !x.guest && x.tip_until && Date.parse(x.tip_until) > Date.now();
        t.textContent = (x.tips ? '💚 ' + x.tips + (x.tips === 1 ? ' tip' : ' tips') : open ? 'No tips yet' : '') +
          (open ? (x.tips ? ' · ' : ' · ') + 'open ' + Math.max(1, Math.round((Date.parse(x.tip_until) - Date.now()) / 36e5)) + ' h' : '');
        if (t.textContent) side.appendChild(t);
        // I raided ✅: one click per fren while the find is fresh (24 h), never on your own find
        var live = x.raid_until && Date.parse(x.raid_until) > Date.now();
        if (live && !x.mine) {
          var rb = act(x.raided ? '✅ Raided' : 'I raided ✅', 'sp-raid' + (x.raided ? ' is-done' : ''), function () { raid(x, rb); },
            x.raided ? 'You were there. Thanks, fren!' : 'Press after you liked it and wrote something of your own');
          rb.disabled = !!x.raided; side.appendChild(rb);
        }
        if (x.raids || live) { var rc = el('small', { class: 'sp-raids' }); rc.textContent = x.raids ? '⚔️ ' + x.raids + (x.raids === 1 ? ' fren raided' : ' frens raided') : 'Be the first raider'; side.appendChild(rc); }
        if (live) li.classList.add('is-live');
        // a guest's find: their own PEP address. Click it (or 💚 Tip with Haze) to tip through Haze from a linked
        // wallet (gry_haze_tip_spotted, owner 2 Dec 2026), or Copy it into any other wallet.
        if (x.guest && x.tip_address) {
          var ad = el('p', { class: 'sp-addr-t' });
          var canHaze = !x.mine && x.status === 'live' && /^P[1-9A-HJ-NP-Za-km-z]{33}$/.test(x.tip_address);
          var hz = function () {
            if (!tips) { msg.textContent = 'Haze tips are still loading. Try again in a second, or Copy the address.'; return; }
            tips.tipSpot(+x.id, x.nick);
          };
          var code = el(canHaze ? 'button' : 'code', canHaze ? { type: 'button', class: 'sp-addr-btn', title: 'Tip ' + x.nick + ' with Haze' } : {});
          code.textContent = x.tip_address; if (canHaze) code.addEventListener('click', hz);
          ad.appendChild(document.createTextNode('💚 Tip ' + x.nick + ': ')); ad.appendChild(code);
          if (canHaze) ad.appendChild(act('💚 Tip with Haze', 'sp-mini sp-hztip', hz, 'Send PEP to this address from your linked Haze wallet'));
          var cp = act('Copy', 'sp-mini sp-copy', function () {
            var done = function () { cp.textContent = 'Copied ✓'; setTimeout(function () { cp.textContent = 'Copy'; }, 1600); };
            if (navigator.clipboard) navigator.clipboard.writeText(x.tip_address).then(done, function () { msg.textContent = x.tip_address; });
            else msg.textContent = x.tip_address;
          }, 'Copy the address, then send PEP from any wallet');
          ad.appendChild(cp); main.appendChild(ad);
        }
        if (x.status === 'pending') { li.classList.add('is-pending'); var w8 = el('small', { class: 'sp-wait' }); w8.textContent = '⏳ Waiting for the Editor'; side.appendChild(w8); }
        if (mod && x.status === 'pending') {
          side.appendChild(act('✓ Approve', 'sp-mini sp-ok', function () { review(x, true); }, 'Goes live now: the 24-hour raid starts'));
          side.appendChild(act('✕ Reject', 'sp-mini', function () { review(x, false); }));
          li.appendChild(side); return li;
        }
        if (mod) side.appendChild(act(x.featured ? '★ Unmark' : '☆ Gazette', 'sp-mini', function () { feature(x); }, 'Mark this find as picked for the Gazette'));
        if (x.mine || mod) side.appendChild(act('Take down', 'sp-mini', function () { hide(x); }));
        li.appendChild(side); li.appendChild(slot);
        // the 💚 Tip: the Haze tip on this find's LAN Party line, for 24 hours (not on your own find)
        if (tips && open && !x.mine && x.chat_id && x.status !== 'pending') tips.bindMessage(slot, { id: x.chat_id, user_id: x.user_id, nick: x.nick, verified: true });
        return li;
      }
      function paint(d) {
        last = d;
        // a raid lives 24 hours after it was pinned, then it leaves the board (owner, 30 Nov 2026)
        var items = (d.items || []).filter(function (x) { return Date.parse(x.at) > Date.now() - 864e5; });
        spottedSeen((d.items || []).reduce(function (a, x) { return Math.max(a, +x.id || 0); }, 0));
        list.textContent = '';
        items.forEach(function (x) { list.appendChild(item(x, d.mod)); });
        if (!items.length) {
          var e = el('li', { class: 'sp-empty' });
          e.innerHTML = '<img src="img/peek.webp" alt="" width="72" height="54"><span><b>No raid right now.</b> Seen Pepecoin on X, Reddit or in an article? Pin it and start the next one.</span>';
          list.appendChild(e);
        }
        $('.sp-count').textContent = (items.length ? items.length + (items.length === 1 ? ' raid live' : ' raids live') + ' · ' : '') +
          (d.total ? fmt.int(d.total) + (d.total === 1 ? ' find' : ' finds') + ' so far' : '');
        // the 💚 Tip buttons ask the server once whether each finder has a receiving wallet linked; without this they stay on "Checking wallet…"
        if (tips) tips.sync();
        var can = !!d.can_pin;
        form.hidden = !can; gate.hidden = can;
        $('.sp-addr').hidden = !d.needs_review; $('.sp-review').hidden = !d.needs_review;
        // the Editor's queue (guest finds) and my own finds that wait for it
        var q = $('.sp-queue'), wait = (d.mod ? d.queue : d.waiting) || [];
        q.textContent = ''; q.hidden = !wait.length;
        if (wait.length) {
          var h = el('p', { class: 'sp-queue-h' }); h.textContent = d.mod ? '📥 Waiting for review (' + wait.length + ')' : '⏳ Your finds waiting for the Editor';
          var ql = el('ol', { class: 'sp-list sp-qlist' });
          wait.forEach(function (x) { ql.appendChild(item(x, d.mod)); });
          q.appendChild(h); q.appendChild(ql);
        }
        helpPaint();
      }
      // the votes, the starter pack, today's progress and the streak (repainted after every tick and every load)
      function helpPaint() {
        if (!alive) return;
        var s = helpGet(), srv = helpServer && helpServer.day === s.day ? helpServer : null;
        if (srv) (srv.mine || []).forEach(function (id) { s.done[id] = 1; });
        helpPut(s);
        var vl = $('.hp-votes'), vDone = 0; vl.textContent = '';
        HELP_VOTES.forEach(function (v) {
          var done = !!s.done[v.id]; if (done) vDone++;
          var li = el('li', { class: 'hp-row' + (done ? ' is-done' : '') });
          li.innerHTML = '<div class="hp-name"><b>' + esc(v.name) + '</b> <span class="hp-tag">' + esc(v.login) + '</span></div>' + (done ? '' : '<p class="hp-how">' + v.how + '</p>');
          var acts = el('div', { class: 'hp-acts' });
          if (done) { var ok = act('✓ Voted', 'sp-raid is-done', function () {}, 'Thanks, fren! Again tomorrow.'); ok.disabled = true; acts.appendChild(ok); }
          else {
            var a = el('a', { class: 'app-btn hp-open', href: v.url, target: '_blank', rel: 'noopener noreferrer' }); a.textContent = 'Open ↗';
            var vb = act('I voted', 'hp-voted', function () { vote(v); }, s.opened[v.id] ? 'Press after you voted' : 'Open the page first');
            vb.disabled = !s.opened[v.id];
            a.addEventListener('click', function () { var t = helpGet(); t.opened[v.id] = Date.now(); helpPut(t); vb.disabled = false; vb.title = 'Press after you voted'; });
            acts.appendChild(a); acts.appendChild(vb);
          }
          li.appendChild(acts); vl.appendChild(li);
        });
        $('[data-g="votes"] .hp-gs').textContent = vDone + ' / ' + HELP_VOTES.length + ' · new votes in ' + helpUntilReset() + ' (UTC)';
        var sl = $('.hp-starter'), sDone = 0; sl.textContent = '';
        HELP_STARTER.forEach(function (x) {
          var done = !!s.starter[x.id]; if (done) sDone++;
          var li = el('li', { class: 'hp-srow' + (done ? ' is-done' : '') });
          var t = el(done ? 's' : 'span', { class: 'hp-st' }); t.textContent = x.label; li.appendChild(t);
          if (!done) {
            var a = el('a', { class: 'app-btn hp-open', href: x.url, target: '_blank', rel: 'noopener noreferrer' }); a.textContent = 'Open ↗';
            var d = act('Done ✓', 'hp-sdone', function () { var u = helpGet(); u.starter[x.id] = 1; helpPut(u); msg.textContent = 'Nice one, fren. 🐸'; helpPaint(); });
            d.hidden = true; a.addEventListener('click', function () { d.hidden = false; });
            li.appendChild(a); li.appendChild(d);
          }
          sl.appendChild(li);
        });
        var sg = $('[data-g="starter"]'); sg.hidden = sDone === HELP_STARTER.length;
        sg.querySelector('.hp-gs').textContent = sDone + ' / ' + HELP_STARTER.length;
        // today: the open raids that are not mine, and the four votes
        var raids = ((last && last.items) || []).filter(function (x) { return x.raid_until && Date.parse(x.raid_until) > Date.now() && !x.mine && x.status !== 'pending'; });
        var rDone = raids.filter(function (x) { return x.raided; }).length;
        $('[data-g="raids"] .hp-gs').innerHTML = raids.length ? '<span class="hp-live">' + raids.length + ' LIVE</span> ' + rDone + ' / ' + raids.length : '';
        var total = raids.length + HELP_VOTES.length, done = rDone + vDone, pct = Math.round(done / total * 100);
        $('.hp-done').textContent = 'Today ' + done + ' / ' + total;
        var bar = $('.hp-bar'); bar.setAttribute('aria-valuenow', pct); bar.firstChild.style.width = pct + '%';
        var st = srv ? +srv.streak : helpLocalStreak(s);
        $('.hp-streak').textContent = st ? '🔥 Streak: ' + st + (st === 1 ? ' day' : ' days') : '';
        $('.hp-pond').innerHTML = srv && srv.pond ? '<b>The Pond today:</b> ' + fmt.int(+srv.pond.votes || 0) + (+srv.pond.votes === 1 ? ' vote' : ' votes') + ' · ' + fmt.int(+srv.pond.raids || 0) + (+srv.pond.raids === 1 ? ' raid' : ' raids') : '';
        helpBadge();
      }
      function vote(v) {
        var s = helpGet(); s.done[v.id] = 1; helpStreakTick(s); helpPut(s);
        msg.textContent = 'Thanks, fren! ' + v.name + ' is ticked for today. 🐸';
        helpPaint();
        if (anySession()) chatRpc('gry_help_vote', { p_target: v.id }).then(function (d) { if (d && d.day) { helpServer = d; helpPaint(); } }, function () {});
      }
      function review(x, ok) {
        if (busy) return; busy = true;
        chatRpc('gry_spotted_review', { p_id: x.id, p_ok: ok }).then(function () { msg.textContent = ok ? 'Approved: the raid is live for 24 hours. ⚔️' : 'Rejected.'; return load(); },
          function (e) { msg.textContent = e.message || 'That did not work.'; }).then(function () { busy = false; });
      }
      function load() {
        helpLoad(helpPaint);
        return chatRpc('gry_spotted_list', { p_limit: 30 }).then(function (d) { if (alive && d) paint(d); }, function (e) {
          if (!alive) return;
          list.innerHTML = '<li class="sp-empty">' + esc(/function|not find|404/i.test(e.message || '') ? 'PEP Spotted opens soon. Check back in a bit.' : 'The pond did not answer. Try again in a minute.') + '</li>';
          gate.hidden = discord(); form.hidden = true;
        });
      }
      function raid(x, b) {
        if (!anySession()) { msg.textContent = 'Log on first (Discord or guest), then press I raided ✅ again.'; logOn(); return; }
        b.disabled = true;
        chatRpc('gry_spotted_raid', { p_id: x.id }).then(function (r) {
          x.raided = true; x.raids = (r && r.raids) || (x.raids || 0) + 1; msg.textContent = 'Raid logged. Thanks, fren! ⚔️';
          var hs = helpGet(); helpStreakTick(hs); helpPut(hs); if (last) paint(last); helpLoad(helpPaint);
        }, function (e) { b.disabled = false; msg.textContent = e.message || 'That did not work. Try again.'; });
      }
      function hide(x) {
        if (busy) return; busy = true;
        chatRpc('gry_spotted_hide', { p_id: x.id }).then(function () { msg.textContent = 'Taken down.'; return load(); }, function (e) { msg.textContent = e.message; })
          .then(function () { busy = false; });
      }
      function feature(x) {
        if (busy) return; busy = true;
        chatRpc('gry_spotted_feature', { p_id: x.id, p_on: !x.featured }).then(load, function (e) { msg.textContent = e.message; }).then(function () { busy = false; });
      }
      form.addEventListener('submit', function (e) {
        e.preventDefault(); if (busy) return;
        var url = $('.sp-url').value.trim(), note = $('.sp-note').value.trim(), guest = !!(last && last.needs_review);
        var addr = guest ? $('.sp-addr').value.trim() : '';
        if (!/^https:\/\/\S+\.\S+/.test(url)) { msg.textContent = 'Paste a full link that starts with https://'; $('.sp-url').focus(); return; }
        busy = true; $('.sp-pin').disabled = true; msg.textContent = addr ? 'Checking your address…' : 'Pinning it to the board…';
        pepAddrOk(addr).then(function (good) {
          if (!good) throw new Error('That PEP address does not check out. Copy it again from your wallet (it starts with P).');
          // p_address only for guests: until update_pep_spotted_guests.sql runs, the old two-argument pin still answers Discord frens
          var args = { p_url: url, p_note: note }; if (guest) args.p_address = addr || null;
          return chatRpc('gry_spotted_pin', args);
        }).then(function (r) {
          $('.sp-url').value = ''; $('.sp-note').value = '';
          msg.textContent = r && r.status === 'pending' ? 'Sent! The Editor checks it soon, then the 24-hour raid starts. 🐸'
            : 'Pinned! LAN Party heard about it too. Frens can tip you for the next 24 hours. 💚';
          return load();
        }, function (err) { msg.textContent = err.message || 'That did not work. Try again.'; })
          .then(function () { busy = false; $('.sp-pin').disabled = false; });
      });
      $('.sp-logon').addEventListener('click', function () { logOn(); });
      A.body.querySelectorAll('.hp-gh').forEach(function (b) {
        b.addEventListener('click', function () {
          var on = b.getAttribute('aria-expanded') !== 'true', g = b.parentNode.getAttribute('data-g');
          b.setAttribute('aria-expanded', String(on)); b.nextElementSibling.hidden = !on;
          openG[g] = on; try { localStorage.setItem('hp-groups', JSON.stringify(openG)); } catch (e) {}
        });
      });
      $('.hp-pin').addEventListener('click', function () {
        var g = $('[data-g="raids"] .hp-gh'); if (g.getAttribute('aria-expanded') !== 'true') g.click();
        var target = !form.hidden ? $('.sp-url') : gate;
        if (target.scrollIntoView) target.scrollIntoView({ block: 'center' });
        if (target === gate) $('.sp-logon').focus(); else target.focus();
      });
      helpPaint();
      var vis = function () { if (!document.hidden && alive) load(); };
      document.addEventListener('visibilitychange', vis);
      var timer = setInterval(vis, 90000);
      A.stop = function () { alive = false; clearInterval(timer); document.removeEventListener('visibilitychange', vis); if (tips) tips.destroy(); };
      load();
    }, 640);
  }
