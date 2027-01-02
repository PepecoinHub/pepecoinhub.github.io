  // ---------- PEP Drop: a daily PEP airdrop in LAN Party that guests can join with only an address (owner, 2026-11-25).
  // Server: games/supabase/update_guest_drops.sql. The pool is split equally among everyone who joins; the host pays
  // it as one Haze group payout (reviewed in this chat, approved in Haze). The card hides itself while drops are off.
  var DROP_ADDR = 'pondos-wp-addr', DROP_MINI = 'pondos-drop-mini', DROP_DC = 'pondos-drop-dc';
  function dropLeft(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m + 'm ' + String(s % 60).padStart(2, '0') + 's';
  }
  function dropMins(m) { m = Number(m) || 0; return m >= 60 && m % 60 === 0 ? (m / 60) + (m === 60 ? ' hour' : ' hours') : m + ' minutes'; }
  function dropPep(x) { return (Math.floor(Number(x) * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  // address,amount lines for a finished drop: the same equal split as the Haze payout (in 0.00000001 PEP, the remainder to the first joiners)
  function dropCsv(g) {
    var n = g.list.length, tot = Math.round(Number(g.pool) * 1e8), q = Math.floor(tot / n), rem = tot - q * n;
    // once the first payout batch is prepared the server has fixed every share: use those
    return g.list.map(function (e, i) { var a = e.share != null ? Number(e.share) : q + (i < rem ? 1 : 0); return e.address + ',' + (a / 1e8).toFixed(8).replace(/\.?0+$/, ''); }).join('\n');
  }
  function dropRules() {
    openApp('droprules', 'PEP Drop - rules.txt', 'news', function (A) {
      A.body.innerHTML = '<div class="drop-rules"><p><b>PEP Drop: free PEP, shared equally.</b></p><ul>' +
        '<li>Free. Nothing to buy, no entry fee. 18+ only.</li>' +
        '<li>Join while the timer runs. When it ends, the pool is split equally among everyone who joined (at least 1 PEP each, so a drop has room for as many frens as it has whole PEP, up to 10 000).</li>' +
        '<li>One entry per person and per address. Guests: one entry per network (on a shared network, log on with Discord). Extra accounts are removed, and so is their share.</li>' +
        '<li>The host pays from their own wallet with Haze, usually soon after the timer ends, sometimes a few hours later (big drops go out in batches of up to 1420 addresses). You see the transaction here when it is done.</li>' +
        '<li>Leave only a PEP address (it starts with P). Never give anyone your seed phrase or a password. PondOS never asks for them.</li>' +
        '<li>The host can remove entries that break the rules and can pause drops at any time.</li>' +
        '<li>A small gift to try PEP, not an investment and no promise about the price. DYOR.</li></ul>' +
        '<p>No wallet yet? <a href="wallets.html#wl-h">Pick one on the Wallets page</a>: install it, copy your receive address (P…), paste it here.</p></div>';
    }, 360);
  }
  function pepDrop(box, ctx) {
    var st = null, timer = 0, tick = 0, alive = true, msg = '', bad = false, hostOpen = false, zeroAt = 0;
    // after joining: challenge a fren (owner, 2026-12-05). myCurl = your open Pond Curling challenge, if any
    var myCurl = null, CURL_TOLD = 'pondos-curl-told', curlTold = function () { try { return JSON.parse(localStorage.getItem(CURL_TOLD) || '[]'); } catch (e) { return []; } };
    var loadCurl = function () {
      if (!anySession()) return;
      chatRpc('gry_curl_my', {}).then(function (r) {
        var o = (r && r.matches || []).filter(function (m) { return m.status === 'open' && m.side === 0 && !m.invitee; })[0];
        var id = o ? o.id : null; if (id !== myCurl) { myCurl = id; if (alive && st) paint(); }
      }, function () {});
    };
    // Pepmas counter (update_pepmas_stats.sql): PEP sent so far and frens, through 1 January 2027; hidden if it cannot be read
    var pm = null, PM_END = Date.UTC(2027, 0, 2);
    var loadPm = function () {
      if (Date.now() > PM_END) return;
      pepmasStats().then(function (d) { if (!alive) return; pm = d && d.days ? d : null; if (st) paint(); }, function () { pm = null; });
    };
    // A Pond Vote with a goal (owner, 27 Dec 2026): the frens who are in today's drop read about it here, instead of
    // one more window or post. Asked only while a letter is out and the fren is in, at most every 10 minutes or right after a vote.
    var pv = null, pvAt = 0, pvBusy = false, pvOut = function () { var n = Date.now(); return ballots().filter(function (b) { return /^r\d+$/.test(b.id) && n >= Date.parse(b.from) && n < Date.parse(b.to); }); };
    var loadPv = function (now) {
      if (!anySession() || pvBusy) return;
      if (!pvOut().length) { if (pv) { pv = null; paint(); } return; }
      if (!now && Date.now() - pvAt < 6e5) return;
      pvBusy = true; pvAt = Date.now();
      chatRpc('gry_referendums', {}).then(function (r) {
        pvBusy = false; if (!alive) return;
        pv = (r && r.items || []).filter(function (x) { return x.goal && x.open && (x.mine || /^(discord|guest|guest_new|linked)$/.test(x.can)); })[0] || null; if (st) paint();
      }, function () { pvBusy = false; });
    };
    var onVote = function () { if (!box.isConnected) { document.removeEventListener('pond-ballot', onVote); return; } if (st && st.drop && st.drop.mine) loadPv(true); };
    document.addEventListener('pond-ballot', onVote);
    var voteLine = function () {
      if (!pv || Date.now() >= Date.parse(pv.closes_at)) return '';
      var n = pv.discord_n + pv.guest_n, hit = n >= pv.goal, count = '<b>' + (hit ? '🎁 Goal reached: ' + n.toLocaleString('en-US') : '🗳️ ' + n.toLocaleString('en-US') + ' of ' + pv.goal.toLocaleString('en-US')) + ' frens voted</b>';
      // a guest who may not vote yet reads what to do: with Discord they can vote at once (owner, 27 Dec 2026)
      var may = !!pv.mine || pv.can === 'discord' || pv.can === 'guest';
      return '<div class="drop-vote' + (pv.mine ? ' is-in' : '') + '"><span>' + count + '<small>' + (pv.mine ? '✓ Your vote is in. ' : '') + esc(pv.goal_text) + (may ? '' : ' <b class="drop-vote-how">Log on with Discord and you can vote too.</b>') + '</small><i class="drop-vote-bar" aria-hidden="true"><i style="width:' + Math.min(100, n * 100 / pv.goal).toFixed(1) + '%"></i></i></span>' +
        (pv.mine ? '' : '<button type="button" class="app-btn go drop-vote-b" title="The letter is in your Frog Mail">' + (may ? 'Vote' : 'How?') + '</button>') + '</div>';
    };
    var say = function (t, isBad) { msg = t || ''; bad = !!isBad; var p = box.querySelector('.drop-msg'); if (p) { p.textContent = msg; p.classList.toggle('bad', bad); } };
    var load = function () {
      clearTimeout(timer);
      loadPm();
      wpRpc('gry_gdrop_state').then(function (s) { if (!alive) return; st = s; paint(); if (s && s.drop && s.drop.mine) { loadCurl(); gzLoadIndex().then(function () { if (alive) loadPv(); }); } }, function () { if (alive) { st = null; paint(); } })
        .then(function () { if (alive) timer = setTimeout(load, slow(document.hidden ? 180000 : st && st.drop ? 90000 : 120000)); });   // 45 s → 90 s and poll_factor (12 Dec 2026); joining and the clock reaching zero still reload at once
    };
    var at = function (t) { return new Date(t).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }); };
    var paintClock = function () {
      var c = box.querySelector('.drop-clock'), dg = box.querySelector('.pm-digits'); if ((!c && !dg) || !st) return;
      var d = st.drop, t = d ? Date.parse(d.closes_at) - Date.now() : st.next_at ? Date.parse(st.next_at) - Date.now() : null;
      if (t == null) return;
      // digital clock by the Pepmas title (owner, 16 Dec 2026): one clock up top instead of a second "drop is open" line
      if (dg) { var ss = Math.max(0, Math.ceil(t / 1000)); dg.textContent = [Math.floor(ss / 3600), Math.floor(ss % 3600 / 60), ss % 60].map(function (x) { return String(x).padStart(2, '0'); }).join(':'); }
      if (!c) { if (t <= 0 && Date.now() - zeroAt >= 30000) { zeroAt = Date.now(); load(); } return; }
      // at zero, reload at most once every 30 s (13 Dec 2026): a browser clock that runs ahead of the server used to
      // reload, repaint, see zero again and reload in a tight loop, plus one more loop every second (~9 400 calls from one tab)
      if (t <= 0) {
        c.textContent = d ? '0m 00s left' : 'any moment now';
        if (Date.now() - zeroAt >= 30000) { zeroAt = Date.now(); load(); }
        return;
      }
      c.textContent = (d ? '' : 'in ') + dropLeft(t) + (d ? ' left' : '');
    };
    // No drop open: one thin line for the game contest on PEPSTATION, in the place of the Pepmas card (owner, 2 Jan 2027).
    // The dates are the ones on /pepstation/. It can be put away; it comes back once when the contest enters its next part.
    var AD = 'pondos-lan-ad', adPart = function () {
      var t = Date.now(), d = function (n) { return Date.UTC(2027, 0, n); };
      return !CA_ON || t >= d(31) ? '' : t < d(27) ? 'send' : t < d(30) ? 'vote' : 'win';
    };
    var adLine = function () {
      var p = adPart(), host = !!(st && st.is_host), off = ''; try { off = localStorage.getItem(AD) || ''; } catch (e) {}
      if (!p || (off === p && !host)) return false;
      if (st && (st.drop || st.next_at || hostOpen || (st.last && /^(waiting|paying)$/.test(st.last.phase)))) return false;
      var T = { send: ['Make a game, win PEP', 'Send it by 26 January', 'Enter'], vote: ['Pick the best frog game', 'Vote until 29 January', 'Vote'], win: ['The winners are in!', 'The best games by frens', 'See'] }[p];
      box.className = 'lan-drop lan-ad'; box.hidden = false;
      box.innerHTML = '<img src="' + ico('pep-console') + '" alt="" width="36" height="36"><span><b>' + T[0] + '</b><small>' + T[1] + '</small></span><button type="button" class="app-btn go lan-ad-go">' + T[2] + '</button>' +
        (host ? '<button type="button" class="app-btn lan-ad-x" title="PEP Drop host tools (only you see this)" aria-label="PEP Drop host tools">⚙</button>' : '<button type="button" class="app-btn lan-ad-x" title="Hide" aria-label="Hide">×</button>');
      box.querySelector('.lan-ad-go').addEventListener('click', function () { if (p === 'send') communityArcade('send'); else communityArcade(); });
      box.querySelector('.lan-ad-x').addEventListener('click', function () {
        if (host) hostOpen = true; else try { localStorage.setItem(AD, p); } catch (e) {}
        paint();
      });
      return true;
    };
    var paint = function () {
      if (adLine()) return;
      box.classList.remove('lan-ad');
      if (!st || (!st.enabled && !st.drop && !st.last && !st.is_host)) { box.hidden = true; return; }
      if (adPart() && !st.is_host && !st.drop && !st.next_at && !(st.last && /^(waiting|paying)$/.test(st.last.phase))) { box.hidden = true; return; }   // put away: the room goes to the chat
      box.hidden = false;
      var d = st.drop, l = st.last, h = '';
      var xmas = !!(pm && Number(pm.total) > 0 && pm.days && pm.days.length);
      box.classList.toggle('pepmas', xmas);
      // fold the card to one line (owner, 2026-12-05): more room for the chat. Remembered per drop, so a new
      // drop opens big again. Open to everyone, also before joining (owner, 20 Dec 2026); the folded bar then
      // says "Join" so nobody misses the drop, and joining changes the key, so the card opens big to show "You are in"
      var miniKey = d ? 'd' + d.id + (d.mine ? 'in' : '') : l ? 'l' + (l.id || '') + l.phase : 'none';
      var canMini = true, mini = false;
      try { mini = canMini && localStorage.getItem(DROP_MINI) === miniKey; } catch (e) {}
      box.classList.toggle('drop-mini', mini);
      var setMini = function (on) { try { localStorage.setItem(DROP_MINI, on ? miniKey : ''); } catch (e) {} paint(); };
      if (mini) {
        var dn = 0; if (xmas) pm.days.forEach(function (x, i) { if (String(x.day) === String(pm.today)) dn = i + 1; });
        box.innerHTML = (xmas ? DROP_FALL : '') + '<button type="button" class="drop-unfold" aria-expanded="false" title="Show the drop">' +
          '<span>' + (xmas ? PM_ICON + ' Pepmas' + (dn ? ' day ' + dn : '') : '🪂 PEP Drop') + '</span>' +
          (d ? '<span>' + (d.mine ? '<b class="drop-in">✓ You are in</b> · ' : '<b class="drop-join">Not in yet</b> · ') + d.entries + ' frens · <b class="drop-clock"></b></span>'
            : l ? '<span>' + (l.phase === 'paid' ? 'Paid ✓' : 'Payout on its way') + '</span>' : '<span>No drop right now</span>') +
          '<span class="drop-unfold-i">' + (d && !d.mine ? '▾ Join' : '▾ Show') + '</span></button>';
        paintClock();
        box.querySelector('.drop-unfold').addEventListener('click', function () { setMini(false); });
        return;
      }
      var top = '';
      if (xmas) {
        var di = 0; pm.days.forEach(function (x, i) { if (String(x.day) === String(pm.today)) di = i + 1; });
        top = '<div class="pm-top"><img class="pm-santa" src="' + PM_PIC + '" alt="" width="64" height="62"><div class="pm-tt"><p class="pm-title">' + (NYE ? 'Happy New Year' : 'Happy Pepmas') + '</p>' +
          '<p class="pm-sub">' + (di ? '<b>Day ' + di + ' of ' + pm.days.length + '</b> · ' : '') + 'a free PEP drop every day until New Year</p>' +
          (d ? '<div class="pm-clock" role="timer" aria-label="Today\u2019s drop closes in"><small><span class="pm-wide">Drop </span>closes in</small><b class="pm-digits">--:--:--</b></div>' : '') + '</div>' +
          '<div class="pm-right">' + (canMini ? '<button type="button" class="drop-fold" aria-expanded="true" title="Fold the drop to one line">▴ Hide</button>' : '') +
          '<button type="button" class="pm-book" hidden title="Win a free book"><img src="img/dogecoin-tricks.jpg" alt="Dogecoin Tricks ebook" width="56" height="84"><span class="pm-book-tag">WIN ME</span></button></div></div>' +
          (NYE ? nyeFuse('nf-days', 'The fuse of ' + NYE_YEAR + '. The rocket goes up at midnight, your time.') : '<ol class="pm-lights" aria-label="Pepmas drops: ' + di + ' of ' + pm.days.length + '">' + pm.days.map(function (x, i) {
            var now = String(x.day) === String(pm.today), past = !now && String(x.day) < String(pm.today);
            return '<li class="' + (now ? 'now' : past ? 'past' : 'soon') + ' c' + (i % 4) + '"' + (now ? ' aria-current="date"' : '') + ' title="' + Number(String(x.day).slice(8, 10)) + ' Dec' + (now ? ': today' : Number(x.frens) ? ': ' + x.frens + ' frens' : '') + '"></li>';
          }).join('') + '</ol>');
      }
      // Pepmas counter + bar. When you are in, it sits right under the drop (owner, 16 Dec 2026): drop, bar, book,
      // Help the Pond, then the games; otherwise at the end as before
      var pmH = '';
      if (pm && Number(pm.total) > 0) {
        var pct = Math.min(100, Number(pm.sent) / Number(pm.total) * 100);
        pmH = '<div class="drop-pm"><p class="drop-line">' + PM_ICON + ' <b>Pepmas:</b> ' + (Number(pm.sent) > 0 ? dropPep(pm.sent) + ' of 1,350,000 PEP sent' : '1,000,000 PEP to give away') + ' · ' + Number(pm.frens).toLocaleString('en-US') + (pm.frens === 1 ? ' fren' : ' frens') + ' so far · <a href="' + BASE + 'pepmas/" target="_blank" rel="noopener">every payout ↗</a></p>' +
          '<div class="drop-pm-bar" role="progressbar" aria-label="Pepmas PEP sent" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct.toFixed(1) + '"><i style="width:' + Math.max(pct, Number(pm.sent) > 0 ? 1 : 0) + '%"></i></div>' +
          // wallet tip and "bring a fren" right by the totals and every payout (owner, 17 Dec 2026)
          '<div class="drop-pm-more"><p class="drop-line">👛 <b>No wallet yet?</b> <a href="https://hazewallet.com" target="_blank" rel="noopener">Haze Wallet ↗</a> is free and works with tips here. Or pick <a href="wallets.html#wl-h">another PEP wallet</a>.</p>' +
          (PEPMAS_ON ? '<p class="drop-line drop-bring"><span>' + PM_ICON + ' <b>Bring a fren:</b> free PEP is better with frens.</span><button type="button" class="app-btn drop-share-l">🎁 Copy the Pepmas link</button></p>' : '') + '</div></div>';
      }
      if (d) {
        var n = d.entries, each = Number(d.pool) / Math.max(1, n + (d.mine ? 0 : 1));
        // the New Year drop stays open for 36 hours (owner, 30 Dec 2026): then the day belongs to the hour
        var long = Date.parse(d.closes_at) - Date.parse(d.opens_at) > 9e7;
        var utc = (long ? new Date(d.closes_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) + ', ' : '') + new Date(d.closes_at).toISOString().slice(11, 16) + ' UTC';
        var vl = d.mine ? voteLine() : '', guide = '<p class="drop-guide"><img src="' + ico('guide') + '" alt="" width="22" height="22"><span><b>New here?</b> It\u2019s all in the Pond Guide.</span><button type="button" class="app-btn drop-guide-b">Open</button></p>';
        h = (xmas ? '<p class="drop-kick">🪂 ' + esc(d.title) + ' is open</p>' : '<p class="drop-head"><b>🪂 ' + esc(d.title) + ' is open</b> · <b class="drop-clock"></b></p>') +
          '<div class="drop-stats"><p><b>' + dropPep(d.pool) + '</b><small>PEP shared equally</small></p><p><b>' + n.toLocaleString('en-US') + '</b><small>' + (n === 1 ? 'fren' : 'frens') + ' in</small></p>' +
          '<p><b>≈ ' + dropPep(each) + '</b><small>PEP each' + (d.mine ? '' : ' if you join') + '</small></p></div>' +
          (long ? '<p class="drop-line drop-long">🌍 <b>Open until the last midnight on Earth:</b> ' + utc + '. One join per fren.</p>' : '') +
          // one thin line to the Pond Guide where the Santa line was (owner, 24 Dec 2026)
          (vl ? '' : guide);
        if (d.mine) {
          h += '<p class="drop-youin"><b>✓ You are in</b> with <code>' + esc(d.mine.address.slice(0, 6) + '…' + d.mine.address.slice(-4)) + '</code><span title="Usually soon after the timer ends, sometimes a few hours later">Paid after ' + utc + ', can take a few hours.</span></p>';
          // one thin line to the community server (owner, 23 Dec 2026: small, must not take over the drop). Only once you
          // are in, so it never competes with Join; "I'm in it" or a click on Join hides it for good on this device
          // While a Pond Vote with a goal is out (owner, 27 Dec 2026): the vote comes right after "You are in", and the Pond Guide
          // and the Discord share one row under it. Nothing is hidden, and the card is only a little longer.
          var dcSeen = false; try { dcSeen = !!localStorage.getItem(DROP_DC); } catch (e) {}
          var dcGo = '<a class="drop-dc-go" href="https://discord.gg/pepecoin" target="_blank" rel="noopener noreferrer" title="Join the Pepecoin Discord server">Join</a>',
            dcOk = '<button type="button" class="drop-dc-ok" title="I am in the Pepecoin Discord already: hide this line">✓ I\u2019m in it</button>', dcPic = '<img src="' + ico('discord') + '" alt="" width="22" height="22">';
          if (vl) h += vl + (dcSeen ? guide : '<div class="drop-duo"><p class="drop-guide"><img src="' + ico('guide') + '" alt="" width="22" height="22"><span><b>Pond Guide</b><small>New here?</small></span><button type="button" class="app-btn drop-guide-b">Open</button></p>' +
            '<p class="drop-dc">' + dcPic + '<span><b>Discord</b>' + dcOk + '</span>' + dcGo + '</p></div>');
          else if (!dcSeen) h += '<p class="drop-dc">' + dcPic + '<span><i>In the </i>Pepecoin Discord?</span>' + dcGo + dcOk + '</p>';
          h += pmH; pmH = '';
          h += '<div class="drop-book" hidden></div>';   // Scrypt Family Giveaway: bonus book draw for drop frens (until 25 Dec 8 PM PT)
          // Help the Pond (owner, 9 Dec 2026): one line from the drop to PEP Spotted's raids and daily votes
          var hl = helpVotesLeft();
          h += '<button type="button" class="drop-help"><img src="' + ico('mentioned') + '" alt="" width="34" height="21"><span><b>Got 30 sec? Help the Pond</b><small>' +
            (spLive || hl ? (spLive ? spLive + (spLive === 1 ? ' raid live · ' : ' raids live · ') : '') + hl + (hl === 1 ? ' vote' : ' votes') + ' left today' : 'All done today ✓ Thanks, fren!') +
            '</small></span><span class="app-btn">Open</span></button>';
          var told = myCurl && curlTold().indexOf(myCurl) >= 0;
          // compact duel row (owner, 17 Dec 2026): three small tiles, the long how-to moved into tooltips
          var duel = function (cls, ico2, t, sub, tip) { return '<button type="button" class="drop-duel-b ' + cls + '" title="' + tip + '"><i aria-hidden="true">' + ico2 + '</i><span><b>' + t + '</b><small>' + sub + '</small></span></button>'; };
          h += '<div class="drop-duel"><p class="drop-duel-h">⚔️ Take on the frens</p><div class="drop-duel-row">' +
            (myCurl ? (told ? duel('drop-curl-open', '🥌', 'Curling', 'Your challenge waits', 'Open your Curling challenge')
              : duel('drop-tell hot', '📣', 'Post it', 'Your Curling challenge', 'A fren in the chat takes it with one click, even when you are gone'))
              : duel('drop-curl hot', '🥌', 'Curling', 'Leave a challenge', 'Slide your frog now, a fren plays when they come')) +
            duel('drop-king', '👑', 'Pond King', 'Take the throne', 'Rock, paper, scissors for the throne') +
            duel('drop-golf', '⛳', 'Pond Golf', 'Today\u2019s holes', 'Post your score and dare the pond to beat it') + '</div></div>';
        }
        else if (st.is_host) h += '<p class="drop-line">You are the host: you pay this one.</p>';
        else h += '<form class="app-row drop-form"><input class="ac-in drop-addr" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your PEP address" placeholder="Your PEP address (P…)"><button type="submit" class="app-btn">' + (st.signed_in ? 'Join' : 'Join as guest') + '</button></form>';
      } else if (l && (l.phase === 'waiting' || l.phase === 'paying' || l.phase === 'paid')) {
        var share = Number(l.pool) / Math.max(1, l.entries);
        h = '<p class="drop-head"><b>🪂 ' + esc(l.title) + '</b> · ' + l.entries + (l.entries === 1 ? ' fren' : ' frens') + ' · ' + dropPep(share) + ' PEP each</p>' +
          '<p class="drop-line">' + (l.phase === 'paid' ? 'Paid ✓ <a href="https://pepeblocks.com/tx/' + esc(l.txid) + '" target="_blank" rel="noopener">see the transaction</a>' + (l.mine ? ': your ' + dropPep(share) + ' PEP went to <code>' + esc(l.mine.address.slice(0, 6) + '…') + '</code>' : '') + '.'
            : (l.mine ? '✓ You are in. ' : '') + 'The payout is on its way: the host sends it with Haze, usually soon after the timer ends, sometimes a few hours later.' + (l.batches > 1 ? ' Batches paid: ' + l.batches_done + ' of ' + l.batches + '.' : '')) + '</p>';
        if (st.next_at && st.enabled) h += '<p class="drop-line">Next drop: <b>' + at(st.next_at) + '</b> (<span class="drop-clock"></span>).</p>';
      } else if (st.enabled && st.next_at) {
        h = '<p class="drop-head"><b>🪂 Next PEP Drop: ' + at(st.next_at) + '</b> · <span class="drop-clock"></span></p>' +
          '<p class="drop-line">' + dropPep(st.pool) + ' PEP shared equally by everyone who joins in ' + dropMins(st.minutes) + '. Free, guests welcome: you only need a PEP address.</p>';
      } else if (st.enabled) {
        h = '<p class="drop-head"><b>🪂 PEP Drop</b></p><p class="drop-line">No drop right now. The host starts them from time to time: keep an eye on the chat.</p>';
      } else {
        h = '<p class="drop-head"><b>🪂 PEP Drop</b> (off)</p><p class="drop-line">Only you see this, host. Turn drops on below.</p>';
      }
      h += pmH;
            h += '<p class="drop-foot"><a href="#" class="drop-rules-l">Rules</a>' + (st.is_host ? ' · <a href="#" class="drop-host-l">' + (hostOpen ? 'Hide host tools' : 'Host tools') + '</a>' : '') + '</p>' +
        '<p class="drop-msg' + (bad ? ' bad' : '') + '" aria-live="polite">' + esc(msg) + '</p>' + (hostOpen ? '<div class="drop-host"><p class="drop-line">Loading…</p></div>' : '');
      box.innerHTML = (xmas ? DROP_FALL : '') + (canMini && !top ? '<button type="button" class="drop-fold" aria-expanded="true" title="Fold the drop to one line">▴ Hide</button>' : '') + top + h;
      paintClock();
      var bf = box.querySelector('.drop-fold'); if (bf) bf.addEventListener('click', function () { setMini(true); });
      box.querySelector('.drop-rules-l').addEventListener('click', function (e) { e.preventDefault(); dropRules(); });
      // Share: always the short Pepmas link, never a link to one day (owner, 2026-12-06)
      var bsh = box.querySelector('.drop-share-l');
      if (bsh) bsh.addEventListener('click', function (e) {
        e.preventDefault();
        var link = 'https://pepecoinhub.com/pepmas';
        var ok = function () { say('Link copied: pepecoinhub.com/pepmas. Paste it anywhere, fren.'); };
        var no = function () { say('Copy this link: ' + link); };
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(ok, no); else no(); } catch (err) { no(); }
      });
      box.querySelectorAll('.drop-dc-go, .drop-dc-ok').forEach(function (b) {
        b.addEventListener('click', function () {
          try { localStorage.setItem(DROP_DC, '1'); } catch (e) {}
          var go = b.classList.contains('drop-dc-go'), row = box.querySelector('.drop-dc');
          setTimeout(function () { if (box.querySelector('.drop-duo')) paint(); else if (row) row.remove(); }, go ? 300 : 0);   // the link opens first
        });
      });
      var bc = box.querySelector('.drop-curl'); if (bc) bc.addEventListener('click', function () { curlingApp('new'); });
      var bhp = box.querySelector('.drop-help'); if (bhp) bhp.addEventListener('click', function () { pepSpotted(); });
      var bo = box.querySelector('.drop-curl-open'); if (bo) bo.addEventListener('click', function () { curlingApp(myCurl); });
      var bk = box.querySelector('.drop-king'); if (bk) bk.addEventListener('click', function () { pondKingApp(); });
      var bg = box.querySelector('.drop-golf'); if (bg) bg.addEventListener('click', function () { golfApp(); });
      var bt = box.querySelector('.drop-tell'); if (bt) bt.addEventListener('click', function () {
        var id = myCurl; if (!id) return; bt.disabled = true;
        var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
        chatRpc('gry_lobby_say', { p_text: '🥌 My Pond Curling challenge is waiting. Who takes it? [curl:' + id + ']', p_nick: nick }).then(function (r) {
          if (r && r.error) { bt.disabled = false; say(r.error, true); return; }
          try { var t = curlTold(); t.push(id); localStorage.setItem(CURL_TOLD, JSON.stringify(t.slice(-20))); } catch (e) {}
          say('Posted in the chat ✓'); paint(); if (ctx.said) ctx.said();
        }, function (err) { bt.disabled = false; say(err.message, true); });
      });
      var bgd = box.querySelector('.drop-guide-b'); if (bgd) bgd.addEventListener('click', function () { guideApp(); });
      var bvo = box.querySelector('.drop-vote-b'); if (bvo) bvo.addEventListener('click', function () { frogMail('votes=' + pv.id); });
      var bkb = box.querySelector('.drop-book'); if (bkb) bookBox(bkb);
      var pbk = box.querySelector('.pm-book'); if (pbk) bookCover(pbk);
      var hl = box.querySelector('.drop-host-l'); if (hl) hl.addEventListener('click', function (e) { e.preventDefault(); hostOpen = !hostOpen; paint(); });
      if (hostOpen) host(box.querySelector('.drop-host'));
      var f = box.querySelector('.drop-form');
      if (f) {
        var inp = f.querySelector('.drop-addr');
        try { inp.value = localStorage.getItem(DROP_ADDR) || ''; } catch (e) {}
        // start the bot checks while the player pastes the address, so Join is quick (most people never see them)
        var early = function () {
          if (!st || !st.drop || st.drop.mine) return;
          freshSession().then(function (se) {
            if (!se) tsPrefetch(TS_KEY, 'guest');
            if (st && st.human) tsPrefetch(DROP_TS_KEY, 'gdrop');
            if (st && st.human) fetch(SB_URL + '/functions/v1/human-pass', { method: 'OPTIONS' }).catch(function () {});   // wake the function
          });
        };
        inp.addEventListener('focus', early, { once: true });
        if (inp.value) setTimeout(early, 600);
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var ad = inp.value.replace(/\s+/g, ''), btn = f.querySelector('button');
          addrVerdict(ad).then(function (v) {
            if (!v || v[0] !== 'ok') { say(v ? v[1] : 'Paste your PEP address first (it starts with P).', true); return; }
            btn.disabled = true;
            try { localStorage.setItem(DROP_ADDR, ad); } catch (err) {}
            var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || localStorage.getItem('pondos-wp-nick') || ''; } catch (err) {}
            var join = function () { return wpRpc('gry_gdrop_join', { p_address: ad, p_nick: nick }); };
            if (st && st.human) tsPrefetch(DROP_TS_KEY, 'gdrop');   // both checks at once, not one after the other
            freshSession().then(function (s) { if (s) return s; say('Quick bot check…'); return guestSignIn(); })
              .then(function () { return st && st.human ? dropHumanPass(say) : null; })
              .then(join)
              .catch(function (err) {   // the server asked for a check the page did not know about (switch just turned on)
                if (!/^HUMAN_CHECK/.test(String(err && err.message))) throw err;
                return dropHumanPass(say).then(join);
              })
              .then(function () { say('You are in! Your share comes after the timer ends.'); load(); }, function (err) { btn.disabled = false; say(String(err.message || err).replace(/^HUMAN_CHECK:\s*/, ''), true); });
          });
        });
      }
    };
    // Scrypt Family Giveaway (owner + chromatic, 2026-12-15): 1 ebook of "Dogecoin Tricks" is drawn among Pepmas drop
    // frens who tick this box (until 25 Dec 8 PM PT). Needs a contact so the author can reach the winner. Server rules:
    // gry_scrypt_pepmas_state / gry_scrypt_pepmas_enter (games/supabase/update_scrypt_giveaway.sql).
    var bookSt = null, bookAt = 0, bookWait = [];
    var bookLoad = function (cb) {
      if (bookSt) cb();
      if (bookSt && Date.now() - bookAt < 300000) return;
      bookWait.push(cb); if (bookWait.length > 1) return;
      bookAt = Date.now();
      wpRpc('gry_scrypt_pepmas_state').then(function (r) { bookSt = r || { open: false }; var w = bookWait; bookWait = []; w.forEach(function (f) { f(); }); }, function () { bookAt = 0; bookWait = []; });
    };
    // the cover in the empty corner under Hide (owner, 16 Dec 2026): makes the book draw easy to spot
    var bookCover = function (el) {
      bookLoad(function () {
        if (!el.isConnected) return;
        var on = !!(bookSt && bookSt.open); el.hidden = !on; if (!on) return;
        var inn = !!bookSt.entered, mine = !!(st && st.drop && st.drop.mine);
        el.classList.toggle('in', inn);
        el.querySelector('.pm-book-tag').textContent = inn ? '✓ IN DRAW' : 'WIN ME';
        el.title = inn ? 'You are in the book draw' : mine ? 'Tick the box to win this ebook' : 'Join today\u2019s drop, then tick the box to win this ebook';
        el.onclick = function () {
          var card = box.querySelector('.drop-book:not([hidden])') || box.querySelector('.drop-form');
          if (!card) { window.open(SCRYPT_URL, '_blank', 'noopener'); return; }
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          var tk = card.querySelector('input[type=checkbox]');
          if (tk && !tk.checked) { tk.checked = true; tk.dispatchEvent(new Event('change')); }
          else { var a = card.querySelector('input:not([type=checkbox])'); if (a) a.focus({ preventScroll: true }); }
          card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
        };
      });
    };
    // how long the book draw still runs (owner, 17 Dec 2026): a tag with the time left + the closing time in PT
    var bookLeft = function () {
      var ms = new Date(bookSt.closes_at) - Date.now();
      if (!(ms > 0)) return '';
      var m = Math.floor(ms / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
      return d >= 2 ? d + ' days left' : h >= 1 ? h + ' h left' : Math.max(1, m) + ' min left';
    };
    var bookEnds = 'Ends 25 Dec, 8 PM PT';
    var bookBox = function (el) {
      var draw = function () {
        if (!bookSt || !bookSt.open) { el.hidden = true; return; }
        el.hidden = false;
        if (bookSt.entered) {
          el.innerHTML = '<div class="drop-book-card"><img src="img/dogecoin-tricks.jpg" alt="" width="40" height="60"><span><b>📚 You\u2019re in the book draw ✓</b><small>One <i>Dogecoin Tricks</i> ebook goes to a Pepmas fren. ' + bookEnds + (bookLeft() ? ' (' + bookLeft() + ')' : '') + '.</small></span></div>';
          return;
        }
        el.innerHTML = '<label class="drop-book-card drop-book-tick"><img src="img/dogecoin-tricks.jpg" alt="" width="48" height="72"><span><span class="drop-book-tags"><em class="drop-book-free">FREE BOOK</em>' + (bookLeft() ? '<em class="drop-book-left" title="' + bookEnds + '">⏳ ' + bookLeft() + '</em>' : '') + '</span><b>Win <i>Dogecoin Tricks</i> by chromatic</b><small>1 ebook just for Pepmas frens. One tick, no purchase. ' + bookEnds + '. <a href="' + SCRYPT_URL + '" target="_blank" rel="noopener">About it ↗</a></small></span><span class="drop-book-cta"><input type="checkbox"> Count me in</span></label>' +
          '<form class="app-row drop-book-form" hidden><select class="ac-in" aria-label="Where to find you"><option>Email</option><option>X</option><option>Reddit</option><option>Discord</option></select>' +
          '<input class="ac-in" type="text" maxlength="100" placeholder="Where do we find you if you win?" aria-label="Your contact"><button type="submit" class="app-btn">Enter</button></form>' +
          '<p class="drop-line wp-small drop-book-note" hidden>Only the organisers and the author see this, just to send the book. Deleted after the giveaway.</p>';
        var tk = el.querySelector('input[type=checkbox]'), fm = el.querySelector('form'), nt = el.querySelector('.drop-book-note');
        tk.addEventListener('change', function () { fm.hidden = nt.hidden = !tk.checked; if (tk.checked) fm.querySelector('input').focus(); });
        fm.addEventListener('submit', function (e) {
          e.preventDefault();
          var bt = fm.querySelector('button'); bt.disabled = true;
          wpRpc('gry_scrypt_pepmas_enter', { p_kind: fm.querySelector('select').value, p_contact: fm.querySelector('input').value })
            .then(function () { bookSt.entered = true; draw(); var pb = box.querySelector('.pm-book'); if (pb) bookCover(pb); say('You are in the book draw ✓ Good luck, fren!'); },
              function (err) { bt.disabled = false; say(err.message, true); });
        });
      };
      bookLoad(function () { if (el.isConnected) draw(); });
    };
    var host = function (hb) {
      wpRpc('gry_gdrop_host').then(function (d) {
        if (!alive || !hb.isConnected) return;
        var s = d.settings;
        hb.innerHTML = '<form class="drop-set"><p class="drop-line"><b>Daily drop</b> (time in ' + esc(s.tz) + ')</p>' +
          '<label><input type="checkbox" name="en"' + (s.enabled ? ' checked' : '') + '> Drops on</label> <label><input type="checkbox" name="dy"' + (s.daily ? ' checked' : '') + '> Every day at</label> <input class="ac-in" name="at" type="time" value="' + esc(s.daily_at) + '">' +
          '<label>Pool <input class="ac-in" name="pool" type="number" min="1" max="100000" step="1" value="' + Number(s.pool) + '"> PEP</label> <label>for <input class="ac-in" name="min" type="number" min="5" max="1440" value="' + s.minutes + '"> min</label>' +
          '<label>max <input class="ac-in" name="max" type="number" min="1" max="10000" value="' + s.max_entries + '"> people</label> <button type="submit" class="app-btn">Save</button></form>' +
          (d.schedule && d.schedule.days ? '<p class="drop-line wp-small">Schedule: ' + d.schedule.days + ' days (' + esc(d.schedule.first) + ' to ' + esc(d.schedule.last) + '), ' + dropPep(d.schedule.total) + ' PEP in total. Each day\'s pool comes from the schedule; the pool above is used only for days without one.' + (s.until_day ? ' No daily drop after ' + esc(s.until_day) + '.' : '') + '</p>' : '') +
          '<div class="app-row"><button type="button" class="app-btn drop-now">🪂 Start a drop now</button><span class="wp-small">uses the pool and minutes above</span></div>' +
          (d.haze_linked ? '' : '<p class="drop-line bad">Link your Haze wallet (◇ Haze above) to pay drops.</p>') +
          '<ol class="drop-list">' + d.drops.map(function (g) {
            var bt = g.batches > 1 ? ' (' + g.batches_done + '/' + g.batches + ' batches paid)' : g.entries > 1420 && !g.locked ? ' (' + Math.ceil(g.entries / 1420) + ' batches of 1420)' : '';
            var pay = g.phase === 'waiting' ? '<button type="button" class="app-btn" data-pay="' + g.id + '">💚 Pay with Haze' + (g.locked && g.batches > 1 ? ': next batch' : '') + '</button>' : g.phase === 'paying' ? '<button type="button" class="app-btn" data-review="' + g.id + '">Review payout</button>' : '';
            if (g.phase === 'waiting' || g.phase === 'paying') pay += ' <button type="button" class="app-btn" data-mark="' + g.id + '">Mark paid…</button>';
            var can = (g.phase === 'open' || g.phase === 'waiting');
            var rm = can && !g.locked;
            var flags = function (e) {
              var fl = []; if (!e.verified) fl.push('guest'); if (e.same_network) fl.push('⚠ ' + e.same_network + ' more on this network'); if (e.account_days != null && e.account_days < 2) fl.push('⚠ new account');
              if (e.other_drops) fl.push(e.other_drops + ' earlier drop(s)'); if (e.wp_other_players) fl.push('⚠ address used by ' + e.wp_other_players + ' other Guesser player(s)');
              return fl;
            };
            var item = function (e) {
              return '<li>' + esc(e.nick) + (e.verified ? ' ✓' : '') + ' <code>' + esc(e.address) + '</code> <span class="wp-small">' + flags(e).join(' · ') + '</span>' + (rm ? ' <button type="button" class="app-btn" data-rm="' + g.id + '" data-u="' + esc(e.user_id) + '">Remove</button>' : '') + '</li>';
            };
            var warn = g.list.filter(function (e) { return flags(e).some(function (f) { return f.charAt(0) === '⚠'; }); });
            return '<li><b>' + esc(g.title) + '</b> · ' + dropPep(g.pool) + ' PEP · ' + g.entries + ' in · <i>' + g.phase + '</i>' + bt + (g.txid ? ' · <a href="https://pepeblocks.com/tx/' + esc(g.txid) + '" target="_blank" rel="noopener">tx</a>' : '') +
              ' ' + pay + (can ? ' <button type="button" class="app-btn" data-cancel="' + g.id + '">Cancel</button>' : '') +
              (g.list.length && g.phase !== 'open' && g.phase !== 'cancelled' ? '<details><summary class="wp-small">Copy the list (address,amount)</summary><textarea class="sc-in drop-csv" rows="4" readonly>' + esc(dropCsv(g)) + '</textarea><button type="button" class="app-btn" data-copy>Copy</button></details>' : '') +
              (warn.length ? '<details><summary class="wp-small">⚠ Check these first (' + warn.length + ')</summary><ul>' + warn.map(item).join('') + '</ul></details>' : '') +
              (g.list.length ? '<details><summary class="wp-small">Who joined (' + g.list.length + ')</summary><ul>' + g.list.map(item).join('') + '</ul></details>' : '') + '</li>';
          }).join('') + '</ol>';
        var act = function (p, ok) { p.then(function (r) { if (ok) ok(r); load(); }, function (e) { say(e.message, true); }); };
        hb.querySelectorAll('[data-copy]').forEach(function (b) { b.addEventListener('click', function () {
          var t = b.parentNode.querySelector('textarea'); t.select();
          if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(function () { b.textContent = 'Copied ✓'; }, function () { say('Select the text and copy it.', true); });
        }); });
        hb.querySelector('.drop-set').addEventListener('submit', function (e) {
          e.preventDefault(); var f = e.target;
          act(wpRpc('gry_gdrop_host_settings', { p: { enabled: f.en.checked, daily: f.dy.checked, daily_at: f.at.value, pool: +f.pool.value, minutes: +f.min.value, max_entries: +f.max.value } }), function () { say('Saved.'); });
        });
        hb.querySelector('.drop-now').addEventListener('click', function () {
          var f = hb.querySelector('.drop-set');
          if (!confirm('Start a ' + f.pool.value + ' PEP drop for ' + f.min.value + ' minutes now?')) return;
          act(wpRpc('gry_gdrop_host_start', { p_pool: +f.pool.value, p_minutes: +f.min.value }), function () { say('The drop is open. Tell the chat!'); });
        });
        hb.querySelectorAll('[data-pay]').forEach(function (b) { b.addEventListener('click', function () {
          b.disabled = true; say('Preparing the Haze payout…');
          act(wpRpc('gry_gdrop_host_payout', { p_id: +b.getAttribute('data-pay') }), function (r) { say('Ready' + (r.batches > 1 ? ' (batch ' + r.batch + ' of ' + r.batches + ')' : '') + ': ' + r.addresses + ' addresses, ' + dropPep(r.each) + ' PEP each. Check it and approve it in Haze.' + (r.batch < r.batches ? ' When it is sent, press Pay again for the next batch.' : '')); if (ctx.review) ctx.review(r.id); });
        }); });
        hb.querySelectorAll('[data-mark]').forEach(function (b) { b.addEventListener('click', function () {
          var t = prompt('Paid outside Haze (e.g. Pepecoin Core with the copied list)? Paste the transaction id. This marks the whole drop as paid.');
          if (t) act(wpRpc('gry_gdrop_host_mark_paid', { p_id: +b.getAttribute('data-mark'), p_txid: t.trim() }), function () { say('Marked as paid.'); });
        }); });
        hb.querySelectorAll('[data-review]').forEach(function (b) { b.addEventListener('click', function () { say('Open ◇ Haze → Community drops → Review payout.'); if (ctx.review) ctx.review(null); }); });
        hb.querySelectorAll('[data-cancel]').forEach(function (b) { b.addEventListener('click', function () {
          if (confirm('Cancel this drop? Nobody in it gets paid.')) act(wpRpc('gry_gdrop_host_cancel', { p_id: +b.getAttribute('data-cancel') }), function () { say('Cancelled.'); });
        }); });
        hb.querySelectorAll('[data-rm]').forEach(function (b) { b.addEventListener('click', function () {
          act(wpRpc('gry_gdrop_host_remove', { p_id: +b.getAttribute('data-rm'), p_user: b.getAttribute('data-u') }), function () { say('Removed.'); });
        }); });
      }, function (e) { hb.innerHTML = '<p class="drop-line bad">' + esc(e.message) + '</p>'; });
    };
    tick = setInterval(paintClock, 1000);
    load();
    return { refresh: load, stop: function () { alive = false; clearTimeout(timer); clearInterval(tick); } };
  }
  var LAN_H = 'pondos-lan-h', LAN_LIST = 'pondos-lan-list', LAN_ALERTS = 'pondos-lan-alerts';
