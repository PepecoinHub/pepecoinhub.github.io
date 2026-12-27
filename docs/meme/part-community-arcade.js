/* PondOS, loaded only when it is opened: the Community Arcade (games made by frens) and its contest.
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['community-arcade'] = function (OS) {
  // The frame a fren's game runs in. No popups, no downloads, no way to move this page, no camera, clipboard or payments.
  // allow-same-origin means the GAME'S own origin (it needs it to save its progress), never this site: the server and
  // the CSP only let in other hosts.
  var SANDBOX = 'allow-scripts allow-same-origin allow-pointer-lock', ALLOW = 'fullscreen; autoplay; gamepad';
  var HOSTS = /^https:\/\/(?:itch\.io\/embed-upload\/|(?!pepecoinhub\.)[a-z0-9-]+\.(?:github\.io|netlify\.app|pages\.dev|vercel\.app)(?:\/|$))/;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var openedNow = {};   // games opened on this page load: when (the vote button waits a minute)
  // the last whole day before a deadline at midnight UTC: "27 January"
  function lastDay(t) { var d = new Date(Date.parse(t) - 1000); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }
  function firstDay(t) { var d = new Date(Date.parse(t)); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()]; }
  function shareUrl(g) { return 'https://pepecoinhub.com/meme/?ref=ca-' + g.id + '#frenarcade=' + g.id; }
  function picUrl(g) { return g.pic_path ? OS.SB_URL + '/storage/v1/object/public/gazette/' + g.pic_path : ''; }
  function phaseLine(d) {
    return d.phase === 'soon' ? '<b>Coming soon.</b> Send your game from ' + firstDay(d.submit_from) + '.'
      : d.phase === 'open' ? '<b>The contest is on: send your game until ' + lastDay(d.submit_to) + ', 23:59 UTC.</b> Everybody can play what is in already.'
      : d.phase === 'check' ? '<b>Submissions are closed.</b> Voting opens on ' + firstDay(d.vote_from) + '.'
      : d.phase === 'vote' ? '<b>VOTE NOW, until ' + lastDay(d.vote_to) + ', 23:59 UTC.</b> Play a game for a minute, then give it a 👍. You can like as many as you want.'
      : d.phase === 'count' ? '<b>Voting is closed.</b> The jury is having the last word.' : '<b>The results are in!</b> Thank you to every fren who made a game.';
  }
  // a pasted <iframe …> from itch.io is fine too: take the link out of it
  function cleanLink(t) { var m = /src=["'](https:\/\/[^"']+)["']/.exec(t); return (m ? m[1].replace(/&amp;/g, '&') : t).trim(); }
  // Redraw the chosen picture as a small 16:9 JPEG: phone photos shrink, hidden data (place, camera) disappears.
  function drawPic(file) {
    return new Promise(function (res, rej) {
      if (!file || !/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 15e6) return rej(new Error('Pick a PNG, JPG or WebP picture, up to 15 MB.'));
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var W = 640, H = 360, c = document.createElement('canvas'), x = c.getContext('2d'), k = Math.max(W / im.width, H / im.height);
        c.width = W; c.height = H; x.fillStyle = '#10241a'; x.fillRect(0, 0, W, H);
        x.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
        URL.revokeObjectURL(u);
        var q = 0.86, out = '';
        do { out = c.toDataURL('image/jpeg', q).split(',')[1]; q -= 0.12; } while (out.length > 150000 && q > 0.2);
        res(out);
      };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('That picture could not be opened.')); };
      im.src = u;
    });
  }

  // ---------- one game ----------
  function playGame(g, d, reload) {
    if (!HOSTS.test(g.url)) { OS.balloon('This game cannot be opened', 'Its link is not on the list of safe hosts.', 'fren-arcade'); return; }
    var live = g.status === 'live';
    var A = OS.openApp('cag-' + g.id, g.title, 'fren-arcade', function (A) {
      A.body.classList.add('ca-game');
      A.body.innerHTML = '<div class="ca-bar"><span class="ca-by"><b></b> <span></span></span><span class="grow"></span>' +
        (live && g.contest && d.phase === 'vote' ? '<button type="button" class="app-btn go ca-vote"></button>' : '') +
        '<button type="button" class="app-btn ca-how" aria-expanded="false">How to play</button>' +
        (live ? '<button type="button" class="app-btn ca-share">Share</button>' : '') +
        '<a class="app-btn ca-tab" target="_blank" rel="noopener noreferrer nofollow ugc">New tab ↗</a>' +
        (live ? '<button type="button" class="app-btn ca-report" title="Something wrong with this game?">Report</button>' : '') + '</div>' +
        '<p class="ca-howto" hidden></p><p class="ca-say" role="status" aria-live="polite"></p>' +
        '<iframe class="app-frame ca-frame" sandbox="' + SANDBOX + '" allow="' + ALLOW + '"></iframe>' +
        '<p class="ca-warn">This game runs on its creator’s server, not on Pepecoin Hub. <b>Never connect a wallet, type a seed phrase or log in inside a game.</b></p>';
      var $ = function (q) { return A.body.querySelector(q); }, say = function (t) { $('.ca-say').textContent = t || ''; };
      $('.ca-by b').textContent = g.title; $('.ca-by span').textContent = 'by ' + g.nick;
      $('.ca-howto').textContent = g.how_to; $('.ca-tab').href = g.url;
      $('.ca-how').addEventListener('click', function () { var h = $('.ca-howto'); h.hidden = !h.hidden; this.setAttribute('aria-expanded', String(!h.hidden)); });
      var fr = $('.ca-frame'); fr.title = g.title; fr.src = g.url;
      if (live) {
        if (!openedNow[g.id]) { openedNow[g.id] = Date.now(); OS.chatRpc('gry_ca_open', { p_id: g.id }).catch(function () {}); }
        $('.ca-share').addEventListener('click', function () {
          var t = '🕹️ ' + g.title + ' by ' + g.nick + ': a game made by a fren. Play it in the Community Arcade\n' + shareUrl(g);
          if (navigator.share) navigator.share({ text: t }).catch(function () {});
          else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { say('Copied. Paste it anywhere.'); }, function () { say(shareUrl(g)); });
          else say(shareUrl(g));
        });
        $('.ca-report').addEventListener('click', function () {
          if (!OS.anySession()) { say('Log on first (Discord or guest) to report a game.'); return; }
          OS.openApp('ca-report', 'Report a game', 'fren-arcade', function (R) {
            R.body.innerHTML = '<p class="bin-tip">What is wrong with <b></b>? The host reads every report.</p><textarea class="ac-in" rows="3" maxlength="200" aria-label="What is wrong"></textarea>' +
              '<div class="app-row"><button type="button" class="app-btn go">Send</button><span class="grow ca-say" role="status"></span></div>';
            R.body.classList.add('ca-body'); R.body.querySelector('b').textContent = g.title;
            R.body.querySelector('.go').addEventListener('click', function () {
              OS.chatRpc('gry_ca_report', { p_id: g.id, p_reason: R.body.querySelector('textarea').value }).then(function () { R.close(); say('Reported. Thank you, fren.'); },
                function (e) { R.body.querySelector('.ca-say').textContent = e.message; });
            });
          }, 420);
        });
      }
      var vb = $('.ca-vote');
      if (vb) {
        var paint = function () {
          var left = g.played ? 0 : Math.ceil((openedNow[g.id] + 62000 - Date.now()) / 1000);
          vb.textContent = g.voted ? '✓ You like it' : left > 0 ? '👍 Vote in ' + left + ' s' : '👍 Vote for it';
          vb.disabled = !g.voted && left > 0; vb.setAttribute('aria-pressed', String(!!g.voted));
          return left > 0;
        };
        var tick = setInterval(function () { if (!paint()) clearInterval(tick); }, 1000); paint();
        A.stop = function () { clearInterval(tick); };
        vb.addEventListener('click', function () { castVote(g, d, say, function () { paint(); if (reload) reload(); }); });
      }
    }, 1000);
    return A;
  }
  function castVote(g, d, say, then) {
    if (d.can !== 'discord' && d.can !== 'guest' && !d.discord) { say(d.can === 'guest_new' ? 'Guests can vote after 5 PEP Drops from before the contest. Log on with Discord to vote.' : 'Log on with Discord to vote.'); OS.logOn(); return; }
    OS.chatRpc('gry_ca_vote', { p_id: g.id, p_on: !g.voted }).then(function (r) {
      g.voted = r.voted; say(r.voted ? 'Your 👍 is in' + (d.can === 'guest' ? ', as a guest opinion. Only Discord votes decide the prize.' : '. The count stays secret until the results.') : 'Your 👍 is taken back.'); then();
    }, function (e) { say(e.message); });
  }

  // ---------- the window ----------
  function communityArcade(want) {
    want = typeof want === 'string' ? want : '';
    return OS.openApp('frenarcade', 'Community Arcade', 'fren-arcade', function (A) {
      A.body.classList.add('ca-body');
      A.body.innerHTML = '<div class="sp-head ca-head"><img src="' + OS.ico('fren-arcade') + '" alt="" width="64" height="64"><div><b>Games made by frens</b><p class="ca-phase">Dusting off the machines…</p></div></div>' +
        '<div class="tabs98" role="tablist" aria-label="Community Arcade"><button type="button" role="tab" data-t="games" aria-selected="true">Games</button>' +
        '<button type="button" role="tab" data-t="send" aria-selected="false">Send your game</button><button type="button" role="tab" data-t="desk" aria-selected="false" hidden>Host desk</button></div>' +
        '<div class="ca-pane" role="tabpanel"></div><p class="ca-say" role="status" aria-live="polite"></p>' +
        '<p class="sp-fine">Every game lives on its creator’s own server. Pepecoin Hub only shows it. <a href="' + OS.BASE + 'arcade/" target="_blank" rel="noopener">Contest rules ↗</a></p>';
      var pane = A.body.querySelector('.ca-pane'), D = null, tab = want === 'send' ? 'send' : 'games', seed = Math.random();
      var say = function (t, bad) { var m = A.body.querySelector(':scope > .ca-say'); m.textContent = t || ''; m.classList.toggle('bad', !!bad); };
      var fail = function (e) { say(e.message, true); };
      var tabs = A.body.querySelectorAll('.tabs98 [role=tab]');
      tabs.forEach(function (b) { b.addEventListener('click', function () { tab = b.getAttribute('data-t'); say(''); paint(); }); });
      var load = function () {
        return OS.freshSession().then(function () { return OS.chatRpc('gry_ca_list', {}); }).then(function (d) {
          if (!d || !d.phase) throw new Error('no list'); D = d; paint(); return d;
        }).catch(function () { A.body.querySelector('.ca-phase').textContent = 'The arcade is closed for a moment. Try again later.'; });
      };
      var paint = function () {
        if (!D) return;
        A.body.querySelector('.ca-phase').innerHTML = phaseLine(D);
        var desk = A.body.querySelector('[data-t=desk]'), n = D.queue.filter(function (g) { return g.status === 'pending'; }).length;
        desk.hidden = !(D.owner || D.mod || D.juror); desk.textContent = (D.owner ? 'Host desk' : D.juror ? 'Jury desk' : 'Waiting games') + (n ? ' (' + n + ')' : '');
        if (desk.hidden && tab === 'desk') tab = 'games';
        tabs.forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-t') === tab)); });
        pane.textContent = '';
        ({ games: games, send: send, desk: hostDesk })[tab]();
      };
      var btn = function (label, cls, fn) { var b = OS.el('button', { type: 'button', class: 'app-btn ' + (cls || '') }); b.textContent = label; b.addEventListener('click', fn); return b; };
      var text = function (tag, cls, t) { var x = OS.el(tag, cls ? { class: cls } : {}); x.textContent = t; return x; };

      function card(g) {
        var li = OS.el('li', { class: 'ca-card' + (g.award ? ' is-winner' : '') });
        var pic = OS.el('button', { type: 'button', class: 'ca-pic', 'aria-label': 'Play ' + g.title }), im = OS.el('img', { alt: '', width: '640', height: '360', loading: 'lazy' });
        if (g.pic_path) im.src = picUrl(g); else OS.chatRpc('gry_ca_pic', { p_id: g.id }).then(function (b) { if (b) im.src = 'data:image/jpeg;base64,' + b; }, function () {});
        var go = function () { playGame(g, D, load); };
        pic.appendChild(im); pic.appendChild(text('span', 'ca-play', '▶ Play')); pic.addEventListener('click', go); li.appendChild(pic);
        if (g.award) li.appendChild(text('p', 'ca-award', g.award === 'jury' ? '🏆 Jury Pick' : g.award === 'community' ? '💚 Community Choice' : '🏆 Jury Pick + 💚 Community Choice'));
        li.appendChild(text('h3', '', g.title)); li.appendChild(text('p', 'ca-nick', 'by ' + g.nick)); li.appendChild(text('p', 'ca-pitch', g.pitch));
        var tags = OS.el('p', { class: 'ca-tags' });
        [g.mobile ? '📱 Works on phones' : '🖥️ Best on a computer', g.ai ? 'Made with AI help' : '', g.contest ? '' : 'Outside the contest'].forEach(function (t) { if (t) tags.appendChild(text('span', '', t)); });
        li.appendChild(tags);
        if (g.votes != null && D.phase === 'done' && g.contest) li.appendChild(text('p', 'ca-votes', '👍 ' + g.votes + (g.guest_votes ? ' · guests 👍 ' + g.guest_votes : '')));
        if (g.status === 'live') {
          var row = OS.el('div', { class: 'ca-row' });
          if (D.phase === 'vote' && g.contest && !g.mine) {
            var v = btn(g.voted ? '✓ You like it' : '👍 Vote', g.voted ? '' : 'go', function () { if (!g.voted && !g.played) { go(); say('Play it for a minute first, then vote in the game window.'); return; } castVote(g, D, say, load); });
            v.setAttribute('aria-pressed', String(!!g.voted)); row.appendChild(v);
          }
          if (g.address) row.appendChild(btn('💚 Tip the creator', '', function () { tip(g); }));
          if (row.firstChild) li.appendChild(row);
        }
        return li;
      }
      function tip(g) {
        OS.openApp('ca-tip', 'Tip the creator', 'fren-arcade', function (T) {
          T.body.classList.add('ca-body');
          T.body.innerHTML = '<p class="bin-tip">Send some PEP to <b></b> from any Pepecoin wallet. It goes straight to the creator.</p><p class="ca-addr"></p><div class="app-row"></div><p class="sp-fine">The creator gave this address. Tips are gifts and cannot be taken back.</p>';
          T.body.querySelector('b').textContent = g.nick; T.body.querySelector('.ca-addr').textContent = g.address;
          var c = btn('Copy the address', 'go', function () { navigator.clipboard.writeText(g.address).then(function () { c.textContent = 'Copied'; }, function () { c.textContent = 'Select it and copy'; }); });
          T.body.querySelector('.app-row').appendChild(c);
        }, 440);
      }
      function games() {
        var list = D.items.slice(), ul = OS.el('ul', { class: 'ca-grid' });
        // a fair shelf: another order for every visitor, the same one while this window is open. After the results: winners first.
        if (D.phase === 'done') list.sort(function (a, b) { return (b.award ? 1 : 0) - (a.award ? 1 : 0) || (b.votes || 0) - (a.votes || 0); });
        else list.sort(function (a, b) { return (a.id * 97.13 * (1 + seed)) % 1 - (b.id * 97.13 * (1 + seed)) % 1; });
        list.forEach(function (g) { ul.appendChild(card(g)); });
        if (list.length) pane.appendChild(ul);
        else {
          var e = OS.el('div', { class: 'ca-empty' }); e.appendChild(text('b', '', 'No games on the shelf yet.'));
          e.appendChild(text('p', '', D.phase === 'open' ? 'Made something? Be the first.' : 'Come back soon, fren.'));
          if (D.phase === 'open') e.appendChild(btn('Send your game', 'go', function () { tab = 'send'; paint(); }));
          pane.appendChild(e);
        }
      }

      // ---------- send a game ----------
      function send() {
        D.mine.forEach(function (g) {
          var b = OS.el('div', { class: 'ca-mine is-' + g.status });
          b.appendChild(text('b', '', g.title + ': ' + { live: 'live in the arcade 🎉', pending: 'waiting for a check', changes: 'needs a small fix', off: 'switched off for now', rejected: 'not this time' }[g.status]));
          if (g.note) b.appendChild(text('p', '', 'Note from the host: ' + g.note));
          var r = OS.el('div', { class: 'ca-row' });
          r.appendChild(btn('Try it here', '', function () { playGame(g, D); }));
          if (g.status === 'pending' || g.status === 'changes') r.appendChild(btn('Change it', g.status === 'changes' ? 'go' : '', function () { pane.textContent = ''; form(g); }));
          if (g.status !== 'rejected') { var w = btn('Take it back', '', function () {
            if (!w.dataset.sure) { w.dataset.sure = '1'; w.textContent = g.status === 'live' ? 'Really? It leaves the contest' : 'Really take it back?'; return; }
            OS.chatRpc('gry_ca_withdraw', { p_id: g.id }).then(load, fail); }); r.appendChild(w); }
          b.appendChild(r); pane.appendChild(b);
        });
        if (!D.owner && D.mine.some(function (g) { return g.status !== 'rejected'; })) return;   // one game per person
        if (D.phase !== 'open' && !D.owner) { pane.appendChild(text('p', 'bin-tip', D.phase === 'soon' ? 'Submissions open on ' + firstDay(D.submit_from) + ', 00:00 UTC.' : 'Submissions are closed.')); return; }
        if (!D.discord) {
          var gate = OS.el('div', { class: 'ca-empty' }); gate.appendChild(text('b', '', 'Log on with Discord to send a game.'));
          gate.appendChild(text('p', '', 'So we know whose game it is and can write back.')); gate.appendChild(btn('Log on', 'go', function () { OS.logOn(); })); pane.appendChild(gate); return;
        }
        form(null);
      }
      function form(g) {
        var f = OS.el('form', { class: 'ca-form' });
        f.innerHTML = '<p class="ca-need">You need: your game online, one picture of it, 3 minutes. We never ask for files, passwords or keys.</p>' +
          '<label>Name of the game<input class="ac-in" name="title" maxlength="40" required autocomplete="off"></label>' +
          '<label>Link to the game itself<input class="ac-in" name="url" maxlength="600" required inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://"></label>' +
          '<details class="ca-help"><summary>Which link do I paste?</summary><p><b>itch.io:</b> open your game’s Edit page → <b>Distribute</b> → <b>Embed game</b>, and paste the code or the link that starts with <code>https://itch.io/embed-upload/</code>. The normal game page and the small “Embed” widget do not work.</p>' +
          '<p><b>GitHub Pages, Netlify, Cloudflare Pages, Vercel:</b> paste the address where the game starts, for example <code>https://fren.github.io/my-game/</code>.</p></details>' +
          '<label>One line about it<input class="ac-in" name="pitch" maxlength="140" required autocomplete="off" placeholder="What do you do in it?"></label>' +
          '<label>How to play<textarea class="ac-in" name="how_to" rows="3" maxlength="300" required placeholder="Keys, goal, how a round ends"></textarea></label>' +
          '<div class="ca-shot"><label>A picture from the game<input type="file" name="pic" accept="image/png,image/jpeg,image/webp"></label><img alt="" width="160" height="90" hidden><small>We cut it to a wide 16:9 picture.</small></div>' +
          '<label>Your PEP address for tips and prizes <i>(optional, shown to everyone)</i><input class="ac-in" name="address" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="P…"></label>' +
          '<label class="ca-ck"><input type="checkbox" name="mobile"> It works on phones too</label><label class="ca-ck"><input type="checkbox" name="ai"> I used AI to make it (that is fine, just say so)</label>' +
          '<label class="ca-ck"><input type="checkbox" name="rules" required> <span>It is my own game, I may use everything in it, it asks for no wallets, logins or money, I keep it online until at least 28 February 2027, and I accept the <a href="' + OS.BASE + 'arcade/" target="_blank" rel="noopener">rules</a>.</span></label>' +
          '<div class="ca-row"><button type="button" class="app-btn ca-test">Test it in the window</button><button type="submit" class="app-btn go">Send it</button></div>';
        var pic = '', shot = f.querySelector('.ca-shot img'), E = f.elements;
        if (g) { ['title', 'url', 'pitch', 'how_to', 'address'].forEach(function (k) { E[k].value = g[k] || ''; }); E.mobile.checked = g.mobile; E.ai.checked = g.ai; }
        E.pic.addEventListener('change', function () {
          drawPic(E.pic.files[0]).then(function (b) { pic = b; shot.src = 'data:image/jpeg;base64,' + b; shot.hidden = false; say(''); }, function (e) { pic = ''; shot.hidden = true; fail(e); });
        });
        E.url.addEventListener('change', function () { E.url.value = cleanLink(E.url.value); });
        f.querySelector('.ca-test').addEventListener('click', function () {
          var u = cleanLink(E.url.value);
          if (!HOSTS.test(u)) { say('Paste the link first. For itch.io it starts with https://itch.io/embed-upload/', true); return; }
          say(''); var old = OS.apps['cag-test']; if (old) old.close();
          playGame({ id: 'test', title: E.title.value || 'Test', nick: 'you', url: u, how_to: E.how_to.value, status: 'test' }, D);
        });
        f.addEventListener('submit', function (ev) {
          ev.preventDefault();
          if (!pic && !g) { say('Add a picture of the game.', true); return; }
          var b = f.querySelector('[type=submit]'); b.disabled = true; say('Sending…');
          var p = { title: E.title.value, url: cleanLink(E.url.value), pitch: E.pitch.value, how_to: E.how_to.value, address: E.address.value, mobile: E.mobile.checked, ai: E.ai.checked, rules: E.rules.checked };
          if (pic) p.pic = pic; if (g) p.id = g.id;
          OS.chatRpc('gry_ca_submit', { p: p }).then(function () { return load().then(function () { say('Got it! The host plays every game before it goes live. You will see the answer here.'); }); },
            function (e) { b.disabled = false; fail(e); });
        });
        pane.appendChild(f);
      }

      // ---------- the desk: owner, moderators, jury ----------
      function shelve(g) {   // the waiting picture goes to the public shelf from the owner's browser (only the owner may write there)
        return Promise.all([OS.freshSession(), OS.chatRpc('gry_ca_pic', { p_id: g.id })]).then(function (r) {
          if (!r[0] || !r[1]) throw new Error('The picture could not be read. Refresh and try again.');
          var raw = atob(r[1]), a = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) a[i] = raw.charCodeAt(i);
          var name = 'arcade-' + g.id + '-' + Date.now().toString(36) + '.jpg';
          return fetch(OS.SB_URL + '/storage/v1/object/gazette/' + name, { method: 'POST', headers: { apikey: OS.SB_KEY, Authorization: 'Bearer ' + r[0].access_token, 'Content-Type': 'image/jpeg', 'cache-control': '31536000' }, body: new Blob([a], { type: 'image/jpeg' }) })
            .then(function (x) { if (!x.ok) throw new Error('The picture was not saved. Are you logged on as the owner?'); return name; });
        });
      }
      var host = function (action, id, t) { return OS.chatRpc('gry_ca_host', { p_action: action, p_id: id == null ? null : id, p_text: t == null ? null : t }); };
      function noteBox(li, label, action, g) {
        var old = li.querySelector('.ca-notebox'); if (old) old.remove();
        var w = OS.el('div', { class: 'ca-notebox' }), i = OS.el('textarea', { class: 'ac-in', rows: '2', maxlength: '300', 'aria-label': label, placeholder: label });
        w.appendChild(i); w.appendChild(btn('Send the note', 'go', function () { host(action, g.id, i.value).then(load, fail); })); li.appendChild(w); i.focus();
      }
      function scoreRow(g) {
        var s = OS.el('div', { class: 'ca-score' }); s.appendChild(text('b', '', 'Your score'));
        for (var n = 1; n <= 10; n++) (function (n) {
          var b = btn(String(n), '', function () { OS.chatRpc('gry_ca_score', { p_id: g.id, p_score: n }).then(load, fail); });
          b.setAttribute('aria-pressed', String(g.my_score === n)); s.appendChild(b);
        })(n);
        return s;
      }
      function hostDesk() {
        pane.appendChild(text('h3', 'ca-h', 'Waiting for a check'));
        var ul = OS.el('ul', { class: 'ca-grid' });
        D.queue.forEach(function (g) {
          var li = card(g); li.appendChild(text('p', 'ca-url', g.url));
          if (g.status !== 'pending') li.appendChild(text('p', 'ca-pitch', (g.status === 'off' ? 'Switched off. ' : 'Sent back: ') + (g.note || '')));
          if (D.owner) {
            var r = OS.el('div', { class: 'ca-row' });
            if (g.status === 'pending') {
              var ok = btn('✓ Approve', 'go', function () { ok.disabled = true; say('Putting it on the shelf…'); shelve(g).then(function (n) { return host('approve', g.id, n); }).then(function () { say(g.title + ' is live.'); return load(); }).catch(function (e) { ok.disabled = false; fail(e); }); });
              r.appendChild(ok);
              r.appendChild(btn('Send back', '', function () { noteBox(li, 'What should they fix?', 'changes', g); }));
            }
            if (g.status === 'off') r.appendChild(btn('Switch on again', 'go', function () { host('on', g.id).then(load, fail); }));
            else r.appendChild(btn('Reject', '', function () { noteBox(li, 'Why not? Be kind.', 'reject', g); }));
            li.appendChild(r);
          }
          ul.appendChild(li);
        });
        pane.appendChild(D.queue.length ? ul : text('p', 'bin-tip', 'Nothing is waiting. Good job.'));
        if (!D.items.length) return jury();
        pane.appendChild(text('h3', 'ca-h', 'Live games'));
        var ol = OS.el('ul', { class: 'ca-rows' });
        D.items.forEach(function (g) {
          var li = OS.el('li'); li.appendChild(text('b', '', g.title)); li.appendChild(text('span', 'ca-nick', ' by ' + g.nick + (g.contest ? '' : ' · outside the contest')));
          if (D.owner) li.appendChild(text('p', 'ca-pitch', '👍 ' + g.votes + (g.guest_votes ? ' + ' + g.guest_votes + ' guests' : '') + (g.same_net ? ' (⚠ ' + g.same_net + ' share a network)' : '') + ' · jury ' + (g.jury_n ? g.jury_avg + ' from ' + g.jury_n : 'no scores') + ' · opened ' + g.opens + '×' + (g.award ? ' · award: ' + g.award : '')));
          if (g.reports && g.reports.length) li.appendChild(text('p', 'ca-rep', '⚠ Reported: ' + g.reports.join(' | ')));
          if (D.juror && g.contest && D.phase !== 'done') li.appendChild(scoreRow(g));
          var r = OS.el('div', { class: 'ca-row' }); r.appendChild(btn('▶ Play', '', function () { playGame(g, D, load); }));
          if (D.owner || D.mod) { var off = btn('Switch off', '', function () { if (!off.dataset.sure) { off.dataset.sure = '1'; off.textContent = 'Really switch it off?'; return; } host('off', g.id).then(load, fail); }); r.appendChild(off); }
          if (D.owner && g.contest && (D.phase === 'count' || D.phase === 'done')) {
            var has = function (x) { return g.award === x || g.award === 'both'; }, flip = function (x) { var o = x === 'jury' ? 'community' : 'jury'; return has(x) ? (has(o) ? o : '') : (has(o) ? 'both' : x); };
            [['jury', '🏆 Jury Pick'], ['community', '💚 Community Choice']].forEach(function (a) { var b = btn(a[1], '', function () { host('award', g.id, flip(a[0])).then(load, fail); }); b.setAttribute('aria-pressed', String(has(a[0]))); r.appendChild(b); });
          }
          li.appendChild(r); ol.appendChild(li);
        });
        pane.appendChild(ol); jury();
      }
      function jury() {
        if (!D.owner) return;
        pane.appendChild(text('h3', 'ca-h', 'Jury'));
        var w = OS.el('div', { class: 'ca-row' }), i = OS.el('input', { class: 'ac-in', maxlength: '40', placeholder: 'PondOS nick (a Discord fren)', 'aria-label': 'Nick of the juror' });
        w.appendChild(i); w.appendChild(btn('Add', 'go', function () { host('juror_add', null, i.value).then(load, fail); })); pane.appendChild(w);
        var l = OS.el('div', { class: 'ca-row' });
        D.jury.forEach(function (n) { l.appendChild(btn(n + ' ✕', '', function () { host('juror_del', null, n).then(load, fail); })); });
        pane.appendChild(D.jury.length ? l : text('p', 'bin-tip', 'No jurors yet. They get a "Jury desk" tab here and give every game 1 to 10.'));
        if (D.phase === 'count') {
          var pub = btn('Publish the results', 'go', function () { if (!pub.dataset.sure) { pub.dataset.sure = '1'; pub.textContent = 'Sure? Everybody will see votes and winners.'; return; } host('results').then(load, fail); });
          var pr = OS.el('div', { class: 'ca-row' }); pr.appendChild(pub); pane.appendChild(pr);
        }
      }
      load().then(function (d) {
        if (!d || !/^[0-9]+$/.test(want)) return;
        var g = d.items.filter(function (x) { return String(x.id) === want; })[0]; if (g) playGame(g, d, load); else say('That game is not on the shelf any more.');
      });
    }, 940);
  }
    return { communityArcade: communityArcade };
  };
})();
