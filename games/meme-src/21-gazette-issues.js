  // ---------- Frog Mail: the Pond Gazette, a weekly paper in a mailbox in the tray ----------
  var MAIL_ISSUE = 13, MAIL_KEY = 'pondos-mail-read';
  var WP_LAUNCH = Date.parse('2026-11-03T00:00:00Z');   // Pepe Guesser opens for everyone (the Gazette and the PEP-TV ad count down to it)
  function launchText() {
    var ms = WP_LAUNCH - Date.now();
    if (ms <= 0) return '🟢 <b>It\'s live!</b> A new Pepe every day at 00:00 UTC.';
    var d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
    var at = new Date(WP_LAUNCH).toLocaleString('en-US', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
    return '⏳ Starts in <b class="gz-clock">' + (d ? d + 'd ' : '') + h + 'h ' + ('0' + m).slice(-2) + 'm ' + ('0' + sec).slice(-2) + 's</b> (' + at + ' your time)';
  }
  function mailRead() { try { return +(localStorage.getItem(MAIL_KEY) || -1) >= gzLatest(); } catch (e) { return false; } }
  // Ballots in Frog Mail (update_referendums.sql, owner, 22 Dec 2026): which ones are out comes with the Gazette list, so there
  // is no extra request while there is no vote. This browser remembers: o = read, v = voted, x = read but may not vote, r = result read.
  // The red number stays until the fren votes; the result rings once more, only for those who had the letter.
  var BALLOT_KEY = 'pondos-ballots';
  function ballots() { return Array.isArray(gzRemote.ballots) ? gzRemote.ballots : []; }
  function ballotNotes() { try { return JSON.parse(localStorage.getItem(BALLOT_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function ballotMark(id, st) {
    var s = ballotNotes(); if (s[id] === st) return; s[id] = st;
    try { localStorage.setItem(BALLOT_KEY, JSON.stringify(s)); } catch (e) {} paintMail();
    if (st === 'v') document.dispatchEvent(new Event('pond-ballot'));   // the drop window counts it at once
  }
  function ballotsNew() {
    var s = ballotNotes(), now = Date.now();
    return ballots().filter(function (b) { return now >= Date.parse(b.from) && (now < Date.parse(b.to) ? !/^[vx]$/.test(s[b.id] || '') : !!s[b.id] && s[b.id] !== 'r'); }).length;
  }
  function ballotsReload(force) { return gzLoadIndex(force !== false); }
  function paintMail() {
    var gz = !mailRead() ? 1 : 0, lt = (letterBox && letterBox.unread) || 0, bl = ballotsNew(), n = gz + lt + bl;
    var t = bl ? 'Frog Mail: a Pond Vote is waiting for you' : lt ? 'Frog Mail: ' + lt + (lt === 1 ? ' new letter' : ' new letters') + ' for you' : gz ? 'Frog Mail: 1 unread, a new Pond Gazette' : 'Frog Mail';
    document.querySelectorAll('.tray-mail').forEach(function (b) { b.classList.toggle('has-mail', n > 0); if (bl) b.setAttribute('data-votes', bl); else b.removeAttribute('data-votes'); b.title = t; b.setAttribute('aria-label', b.title); });
    document.querySelectorAll('.mail-new').forEach(function (e) { e.hidden = !n; e.textContent = n + ' new'; });
    document.querySelectorAll('.gz-new').forEach(function (e) { e.hidden = !gz; });
    if (apps.mail && apps.mail.paintVotes) apps.mail.paintVotes();
  }
  // Letters from visitors to the site owner. Anyone can write (guests after one quick bot check),
  // only the owner's Discord account can read them (games.owners on the server).
  var letterBox = null;   // the owner's last inbox answer, or null for everyone else
  function checkLetters() {
    var s = sbSession(); if (!s || !s.discord) { letterBox = null; return Promise.resolve(null); }
    return rpc('gry_letters', { p_limit: 200 }).then(function (j) { letterBox = j && j.letters ? j : null; paintMail(); return letterBox; }, function () { return null; });
  }
  if (mainEl) setTimeout(checkLetters, 1500);
  // Issue #13 (Saturday 21 Nov 2026): the last day of Pepe Guesser week 1 (4 frens can still win), the first Crown Breaker,
  // the small ads right under it (a joke today; one day frens will remember them), and a light-or-dark poll (gz13_theme). (#12 is the Newsroom special; Newsroom issues continue at #14.)
  // The kingslayer box prints only once GZ13_KS has a name (checked in Supabase: pk_kings + passport_badges).
  var GZ13_KS = { nick: 'PepeChad', id: '86c71e16-a2a8-467a-9a37-c2dc6b6400ee', stamp: true, avatar: false };
  // Issue #11 (Thursday 19 Nov 2026): Dissection's 13-defense Pond King record, the guest kingslayer and the Crown Breaker
  // stamp, Naux finds all 12 secrets (+ Jack's letter), the new-game poll (15 YES opens Pepe Gold Hook), Pepe Guesser week 1
  var GZ11_KING = { bg: 'bg_snow', hat: 'hat_crown', eyes: 'eyes_angry', mouth: 'mouth_tongue', special: 'special_king', clothing: 'clothing_blue', accessory: 'accessory_none', schema_version: 2 };
  var GZ11_NAUX = { bg: 'bg_night', hat: 'hat_none', eyes: 'eyes_classic', mouth: 'mouth_flat', special: 'special_vampire', clothing: 'clothing_black_hoodie', accessory: 'accessory_none', schema_version: 2 };
  // Share row at the end of every Gazette issue: post on X, copy the link, or the phone's own share sheet.
  // The link opens PondOS straight on that issue (#gazette=11).
  function gzShare(pane, num) {
    var art = pane.querySelector('article.gazette'); if (!art || !num || art.querySelector('.gz-share')) return;
    var it = gzInfo(num);
    var url = 'https://pepecoinhub.com/play/gazette/?' + num;
    var text = (it.leaf ? 'Pepmas leaflet ' + it.label.replace('🎄 ', '') + ' from The Pond Gazette' : 'The Pond Gazette ' + it.label + ', news from the Pepecoin pond') + (it.title ? ': ' + it.title : '') + (it.leaf ? ' 🎄🐸' : ' 🐸📰');
    var box = el('section', { class: 'gz-share' });
    box.innerHTML = '<p class="gz-kick">Share this issue</p><div class="app-row">' +
      '<a class="app-btn go" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(text) + '&url=' + encodeURIComponent(url) + '">Post on X</a>' +
      '<a class="app-btn" target="_blank" rel="noopener" href="https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text) + '">Telegram</a>' +
      '<button type="button" class="app-btn gz-copy">Copy link</button>' +
      (navigator.share ? '<button type="button" class="app-btn gz-native">Share…</button>' : '') + '</div><p class="gz-fine gz-copied" aria-live="polite"></p>';
    var foot = art.querySelector('.gz-foot'); art.insertBefore(box, foot || null);
    var msg = box.querySelector('.gz-copied');
    box.querySelector('.gz-copy').addEventListener('click', function () {
      var done = function () { msg.textContent = 'Copied! Paste it anywhere: Discord, Telegram, Reddit…'; };
      var all = text + ' ' + url;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(done, function () { msg.textContent = all; });
      else msg.textContent = all;
    });
    var nat = box.querySelector('.gz-native');
    if (nat) nat.addEventListener('click', function () { navigator.share({ title: it.leaf ? 'Pepmas leaflet' : 'The Pond Gazette ' + it.label, text: text, url: url }).catch(function () {}); });
  }
  // Pond Poll in the Gazette (games/supabase/update_polls.sql): the server counts; the page only shows its answer
  function paintPoll(box) {
    var id = box.getAttribute('data-poll');
    var say = function (t) { box.innerHTML = '<p class="gz-poll-msg">' + t + '</p>'; };
    var left = function (iso) {
      var ms = Date.parse(iso) - Date.now(); if (!(ms > 0)) return 'Closed';
      var h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60;
      return 'Closes in ' + (h >= 24 ? Math.floor(h / 24) + 'd ' + (h % 24) + 'h' : h + 'h ' + m + 'm');
    };
    var show = function (p) {
      if (!p || !Array.isArray(p.options)) return say('The ballot box opens soon. Come back in a bit.');
      var html = '<p class="gz-poll-when">' + (p.open ? left(p.closes_at) : 'Closed') + (p.total != null ? ' · ' + fmt.int(p.total) + (p.total === 1 ? ' vote' : ' votes') : '') + '</p>';
      if (p.show_results) {
        var max = Math.max(1, p.total || 0);
        var top = Math.max.apply(null, p.options.map(function (o) { return o.votes || 0; }));
        // the bigger the result, the bigger the row: --s (0…1) is the option's share and scales the label, bar and number
        html += '<ul class="gz-bars">' + p.options.map(function (o) {
          var n = o.votes || 0, pc = Math.round(n * 100 / max);
          var cls = (o.id === p.my_choice ? 'mine' : '') + (top > 0 && n === top ? ' lead' : '');
          return '<li style="--s:' + (n / max).toFixed(3) + '"' + (cls.trim() ? ' class="' + cls.trim() + '"' : '') + '><b>' + esc(o.label) + (o.id === p.my_choice ? ' ✓' : '') + '</b><span class="gz-bar"><i style="width:' + pc + '%"></i></span><span>' + pc + '% (' + fmt.int(n) + ')</span></li>';
        }).join('') + '</ul>';
        if (p.my_choice) html += '<p class="gz-poll-msg">Thanks for voting, fren.</p>';
      } else if (p.open) {
        // everyone votes: with no session yet, a click makes a guest player first (one quick bot check)
        html += '<div class="app-row gz-votes">' + p.options.map(function (o) { return '<button type="button" class="app-btn go gz-vote" data-c="' + esc(o.id) + '">' + esc(o.label) + '</button>'; }).join('') + '</div>';
        if (!anySession()) html += '<p class="gz-poll-msg">No account needed: your vote starts a guest log-on with a quick bot check.</p>';
      }
      box.innerHTML = html;
      box.querySelectorAll('.gz-vote').forEach(function (b) {
        b.addEventListener('click', function () {
          box.querySelectorAll('.gz-vote').forEach(function (x) { x.disabled = true; });
          var c = b.getAttribute('data-c');
          freshSession().then(function (s) { if (s) return s; say('Quick bot check…'); return guestSignIn(); })
            .then(function () { return chatRpc('gry_poll_vote', { p_poll: id, p_choice: c }); }).then(show, function (e) {
              var m = (e && e.message) || '';
              say(/closed/i.test(m) ? 'This poll is closed.' : /network has already voted/.test(m) ? esc(m) : /guest player|captcha|bot/i.test(m) ? 'The bot check did not pass. Try again, or log on with Discord.' : 'Your vote did not go through. Try again in a moment.');
            });
        });
      });
    };
    wpRpc('gry_poll', { p_poll: id }).then(show, function () { say('The ballot box opens soon. Come back in a bit.'); });
  }
