/* PondOS, loaded only when it is opened: the ballots in Frog Mail (games/supabase/update_referendums.sql).
   One letter for the whole pond; the server decides who may vote. Also the ballot of the game contest.
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {}).referendum = function (OS) {
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function utc(t) { var d = new Date(Date.parse(t)), z = function (n) { return ('0' + n).slice(-2); }; return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ', ' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()) + ' UTC'; }
  function left(t) {
    var ms = Date.parse(t) - Date.now(), h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60;
    return ms <= 0 ? 'Closed' : h >= 24 ? Math.floor(h / 24) + ' d ' + (h % 24) + ' h left' : h ? h + ' h ' + m + ' min left' : Math.max(1, m) + ' min left';
  }
  function many(n, one, more) { return OS.fmt.int(n) + ' ' + (n === 1 ? one : more); }
  function text(tag, cls, t) { var x = OS.el(tag, cls ? { class: cls } : {}); x.textContent = t; return x; }
  function btn(label, cls, fn) { var b = OS.el('button', { type: 'button', class: 'app-btn ' + (cls || '') }); b.textContent = label; b.addEventListener('click', fn); return b; }
  function row() { var r = OS.el('div', { class: 'app-row' }); for (var i = 0; i < arguments.length; i++) if (arguments[i]) r.appendChild(arguments[i]); return r; }
  function paper(kick, right, title) {
    var a = OS.el('article', { class: 'gazette rf' }), top = OS.el('p', { class: 'gz-top' });
    top.appendChild(text('span', '', kick)); top.appendChild(text('span', '', right)); a.appendChild(top); a.appendChild(text('h3', 'rf-q', title)); return a;
  }
  // why a vote is not possible, in one sentence each
  function whyNot(can, days) {
    return { logon: 'Log on with Discord to vote. Regular guests from the PEP Drops can vote as guests, from the browser they join the drop with.',
      'new': 'Your Discord account is newer than this letter, so it cannot vote here. The next one is yours!',
      guest_new: 'Guests can vote after ' + days + ' PEP Drops from before this letter. Log on with Discord and you can vote right now.',
      linked: 'Your PEP address belongs to a Discord fren. Log on with that Discord account to vote.',
      host: 'You are the host. When PEP is at stake, the host does not vote.' }[can] || '';
  }
  function bars(r, key, total) {
    var ul = OS.el('ul', { class: 'gz-bars' }), top = Math.max.apply(null, r.options.map(function (o) { return o[key] || 0; }));
    r.options.forEach(function (o) {
      var n = o[key] || 0, pc = total ? Math.round(n * 100 / total) : 0, li = OS.el('li', { style: '--s:' + (total ? n / total : 0).toFixed(3) });
      if (top && n === top) li.classList.add('lead'); if (o.id === r.mine) li.classList.add('mine');
      li.appendChild(text('b', '', o.label + (o.id === r.mine ? ' ✓' : '')));
      li.appendChild(OS.el('span', { class: 'gz-bar' }, '<i style="width:' + pc + '%"></i>')); li.appendChild(text('span', '', pc + '% (' + OS.fmt.int(n) + ')')); ul.appendChild(li);
    });
    return ul;
  }

  // the whole "Referendum" page of Frog Mail
  function referendumPage(pane, want) {
    var D = null, open = null, alive = function () { return pane.isConnected && pane.dataset.v === 'votes'; };
    pane.textContent = ''; var wait = paper('Pond referendum', '', 'Opening the ballot box…'); pane.appendChild(wait);
    var load = function () {
      return OS.freshSession().then(function () { return OS.chatRpc('gry_referendums', {}); }).then(function (d) {
        if (!d || !Array.isArray(d.items)) throw new Error('no list'); D = d; return d;
      });
    };
    var fail = function () { if (alive()) { pane.textContent = ''; pane.appendChild(paper('Pond referendum', '', 'The ballot box is stuck. Try again in a minute.')); } };

    function letter(r) {
      var a = paper(r.over ? 'The pond has spoken' : r.open ? 'Pond referendum' : 'Waiting for its day', r.over ? 'Closed ' + utc(r.closes_at) : r.open ? left(r.closes_at) : 'Opens ' + utc(r.opens_at), r.question);
      r.body.split(/\n+/).forEach(function (t) { if (t.trim()) a.appendChild(text('p', 'rf-body', t)); });
      var say = text('p', 'rf-say', ''); say.setAttribute('role', 'status');
      if (r.over) {
        a.appendChild(text('h4', 'rf-h', 'Discord frens · ' + many(r.discord_n, 'vote', 'votes'))); a.appendChild(bars(r, 'discord', r.discord_n));
        if (r.guest_n) { a.appendChild(text('h4', 'rf-h', 'Guests · ' + many(r.guest_n, 'vote', 'votes'))); a.appendChild(bars(r, 'guests', r.guest_n)); }
        a.appendChild(text('p', 'gz-fine', r.only_discord ? 'PEP was at stake, so the Discord result decides. The guests’ result is an opinion.' : 'Two results, counted apart: one Discord account, one vote. Guests: one vote per network.'));
      } else if (r.open) {
        var may = r.can === 'discord' || r.can === 'guest', f = OS.el('form', { class: 'rf-ballot' }), pick = r.mine;
        r.options.forEach(function (o) {
          var l = OS.el('label', { class: 'rf-o' }), i = OS.el('input', { type: 'radio', name: 'rf' + r.id, value: o.id });
          i.checked = o.id === r.mine; i.disabled = !may; i.addEventListener('change', function () { pick = o.id; send.disabled = pick === r.mine; });
          l.appendChild(i); l.appendChild(text('span', '', o.label)); f.appendChild(l);
        });
        var send = OS.el('button', { type: 'submit', class: 'app-btn go' }); send.textContent = r.mine ? 'Change my vote' : 'Cast my vote'; send.disabled = true;
        if (may) f.appendChild(row(send));
        f.addEventListener('submit', function (e) {
          e.preventDefault(); if (!pick || send.disabled) return; send.disabled = true; say.textContent = 'Counting…';
          OS.chatRpc('gry_referendum_vote', { p_id: r.id, p_choice: pick }).then(function (x) {
            OS.ballotMark('r' + r.id, 'v'); D.items = D.items.map(function (y) { return y.id === x.id ? x : y; }); if (alive()) paint();
          }, function (e2) { send.disabled = false; say.textContent = e2.message; });
        });
        a.appendChild(f);
        if (r.mine) a.appendChild(text('p', 'rf-done', '✓ Your vote is in. You can change it until the end.'));
        if (r.can === 'guest') a.appendChild(text('p', 'rf-note', 'You vote as a guest. Guest votes are counted apart' + (r.only_discord ? ' and shown as an opinion. Log on with Discord to make it decide.' : '.')));
        if (!may) { a.appendChild(text('p', 'rf-note', whyNot(r.can, r.guest_drops))); if (/^(logon|guest_new|linked)$/.test(r.can)) a.appendChild(row(btn('Log on with Discord', 'go', function () { OS.logOn(); }))); }
        a.appendChild(say);
        a.appendChild(text('p', 'gz-fine', many(r.discord_n + r.guest_n, 'fren has', 'frens have') + ' voted. The result stays secret until ' + utc(r.closes_at) + ', then everybody sees it here.' + (r.only_discord ? ' PEP is at stake: only Discord votes decide.' : '')));
        OS.ballotMark('r' + r.id, r.mine ? 'v' : may ? 'o' : 'x');
      } else a.appendChild(text('p', 'gz-fine', 'Only you can see this letter until it opens.'));
      if (r.over) OS.ballotMark('r' + r.id, 'r');
      if (D.owner) {
        var net = r.shared_net ? ' · ⚠ ' + many(r.shared_net, 'Discord vote shares', 'Discord votes share') + ' a network' : '';
        a.appendChild(text('p', 'rf-host', 'Host: ' + r.discord_n + ' Discord + ' + r.guest_n + ' guests' + net));
        if (!(r.discord_n + r.guest_n)) { var del = btn('Tear it up', '', function () {
          if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Really tear it up?'; return; }
          OS.chatRpc('gry_referendum_host', { p_action: 'delete', p: { id: r.id } }).then(function () { open = null; return load(); }).then(paint, function (e) { say.textContent = e.message; a.appendChild(say); });
        }); a.appendChild(row(del)); }
      }
      return a;
    }

    // the host writes a letter
    function desk() {
      var a = paper('Only you see this', '', 'New referendum'), f = OS.el('form', { class: 'letter rf-form' });
      f.innerHTML = '<label>The question<input class="ac-in" name="question" maxlength="140" required placeholder="What should we do about…?"></label>' +
        '<label>The letter <i>(optional: why you ask, what each answer means)</i><textarea class="ac-in" name="body" rows="4" maxlength="900"></textarea></label>' +
        '<fieldset><legend>Answers, 2 to 6</legend></fieldset>' +
        '<div class="rf-two"><label>Opens (UTC, empty = now)<input class="ac-in" name="opens" type="datetime-local"></label><label>Open for<select class="ac-in" name="days"><option value="1">1 day</option><option value="2">2 days</option><option value="3" selected>3 days</option><option value="5">5 days</option><option value="7">7 days</option></select></label></div>' +
        '<label class="rf-ck"><input type="checkbox" name="pep"> PEP is at stake: only Discord votes decide, guests are an opinion</label>';
      var set = f.querySelector('fieldset');
      for (var i = 1; i <= 6; i++) set.appendChild(OS.el('input', { class: 'ac-in', name: 'o', maxlength: '60', 'aria-label': 'Answer ' + i, placeholder: i < 3 ? 'Answer ' + i : 'Answer ' + i + ' (optional)' }));
      var say = text('p', 'rf-say', ''); say.setAttribute('role', 'status'); var go = OS.el('button', { type: 'submit', class: 'app-btn go' }); go.textContent = 'Send it to every mailbox';
      f.appendChild(row(go, btn('Back', '', function () { open = null; paint(); }))); f.appendChild(say); f.appendChild(text('p', 'gz-fine', 'Everybody gets the letter and a notification when it opens. It cannot be changed after that.'));
      f.addEventListener('submit', function (e) {
        e.preventDefault(); if (!go.dataset.sure) { go.dataset.sure = '1'; go.textContent = 'Sure? Send it'; return; }
        var E = f.elements, p = { question: E.question.value, body: E.body.value, options: [].map.call(f.querySelectorAll('[name=o]'), function (x) { return x.value; }), days: +E.days.value, only_discord: E.pep.checked };
        if (E.opens.value) p.opens_at = E.opens.value + ':00Z';
        go.disabled = true;
        OS.chatRpc('gry_referendum_host', { p_action: 'create', p: p }).then(function (r) { open = r.id; OS.ballotsReload(); return load(); }).then(paint, function (er) { go.disabled = false; go.dataset.sure = ''; go.textContent = 'Send it to every mailbox'; say.textContent = er.message; });
      });
      f.addEventListener('input', function () { go.dataset.sure = ''; go.textContent = 'Send it to every mailbox'; });
      a.appendChild(f); return a;
    }

    // the game contest: the same letter, the games are the answers
    function arcade(A) {
      var vote = A.phase === 'vote', done = A.phase === 'done', may = A.can === 'discord' || A.can === 'guest', list = A.items.filter(function (g) { return g.contest; });
      var a = paper(done ? 'The pond has spoken' : 'Community vote', vote ? left(A.vote_to) : '', done ? 'The best games made by frens' : 'Which game is the best?');
      a.appendChild(text('p', 'rf-body', done ? 'Thank you for playing, voting and making games.' : 'Frens made these games. Play each one for a minute, then like the ones you want to win. You can like as many as you want.'));
      if (done) list.sort(function (x, y) { return (y.votes || 0) - (x.votes || 0); });
      var ul = OS.el('ul', { class: 'rf-games' }), say = text('p', 'rf-say', ''); say.setAttribute('role', 'status');
      var play = function (g) { OS.communityArcade(String(g.id)); };
      list.forEach(function (g) {
        var li = OS.el('li'), im = OS.el('img', { alt: '', width: '96', height: '54', loading: 'lazy' }); if (g.pic_path) im.src = OS.SB_URL + '/storage/v1/object/public/gazette/' + g.pic_path;
        li.appendChild(im); var t = OS.el('div'); t.appendChild(text('b', '', g.title)); t.appendChild(text('span', '', 'by ' + g.nick + (g.mine ? ' · your game' : '')));
        if (done) t.appendChild(text('strong', '', '👍 ' + OS.fmt.int(g.votes || 0) + (g.guest_votes ? ' · guests 👍 ' + OS.fmt.int(g.guest_votes) : '') + (g.award ? ' · ' + ({ jury: '🏆 Jury Pick', community: '💚 Community Choice' }[g.award] || '🏆 💚 both prizes') : '')));
        li.appendChild(t); var r = row(btn('▶ Play', '', function () { play(g); }));
        if (vote && may && !g.mine) {
          var v = btn(g.voted ? '✓ You like it' : '👍 Like', g.voted ? '' : 'go', function () {
            v.disabled = true;
            OS.chatRpc('gry_ca_vote', { p_id: g.id, p_on: !g.voted }).then(function (x) { g.voted = x.voted; if (x.voted) OS.ballotMark('arcade', 'v'); if (alive()) paint(); },
              function (e) { v.disabled = false; if (/for a minute/.test(e.message)) { say.textContent = 'Play it for a minute first, then come back and like it.'; play(g); } else say.textContent = e.message; });
          });
          v.setAttribute('aria-pressed', String(!!g.voted)); r.appendChild(v);
        }
        li.appendChild(r); ul.appendChild(li);
      });
      a.appendChild(ul); a.appendChild(say);
      if (vote && A.can === 'guest') a.appendChild(text('p', 'rf-note', 'You vote as a guest: your likes are shown as an opinion. PEP is at stake, so only Discord votes decide.'));
      if (vote && !may) { a.appendChild(text('p', 'rf-note', A.can === 'host' ? 'The host and the jury do not vote here.' : A.can === 'new' ? 'Your Discord account is too new to vote in this contest.' : whyNot(A.can, 5))); if (/^(logon|guest_new|linked)$/.test(A.can)) a.appendChild(row(btn('Log on with Discord', 'go', function () { OS.logOn(); }))); }
      if (vote) a.appendChild(text('p', 'gz-fine', 'The count stays secret until the results on 30 January. ' + 'Voting ends ' + utc(A.vote_to) + '.'));
      if (done) a.appendChild(text('p', 'gz-fine', 'Discord votes decided. Guest votes are an opinion.'));
      OS.ballotMark('arcade', done ? 'r' : list.some(function (g) { return g.voted; }) ? 'v' : may ? 'o' : 'x');
      return a;
    }

    var AR = null;
    function paint() {
      if (!alive()) return;
      var now = D.items.filter(function (r) { return r.open; }), ids = D.items.map(function (r) { return r.id; });
      if (typeof open === 'number' && ids.indexOf(open) < 0) open = null;   // torn up meanwhile
      if (open == null) open = AR && (want === 'arcade' || (!want && AR.phase === 'vote')) ? 'arcade' : want && ids.indexOf(+want) >= 0 ? +want : now.length ? now[0].id : AR ? 'arcade' : ids.length ? ids[0] : 'none';
      pane.textContent = '';
      if (open === 'new') pane.appendChild(desk());
      else if (open === 'arcade') pane.appendChild(arcade(AR));
      else if (open === 'none') { var e = paper('Pond referendum', '', 'No referendum right now.'); e.appendChild(text('p', 'rf-body', 'When the pond has something big to decide, the ballot lands here, in every mailbox.')); pane.appendChild(e); }
      else pane.appendChild(letter(D.items.filter(function (r) { return r.id === open; })[0]));
      if (open === 'new') return;
      var more = D.items.filter(function (r) { return r.id !== open; }), art = pane.firstChild;
      if (more.length || (AR && open !== 'arcade')) {
        var box = OS.el('section', { class: 'rf-more' }); box.appendChild(text('h4', 'rf-h', 'More ballots'));
        var item = function (id, label, note) { var b = OS.el('button', { type: 'button' }); b.appendChild(text('b', '', label)); b.appendChild(text('small', '', note)); b.addEventListener('click', function () { open = id; paint(); pane.firstChild.scrollTop = 0; }); box.appendChild(b); };
        if (AR && open !== 'arcade') item('arcade', 'Which game is the best?', AR.phase === 'vote' ? left(AR.vote_to) : 'Results');
        more.forEach(function (r) { item(r.id, r.question, r.over ? 'Result' : r.open ? left(r.closes_at) : 'Opens ' + utc(r.opens_at)); });
        art.appendChild(box);
      }
      if (D.owner) art.appendChild(row(btn('✏️ New referendum', '', function () { open = 'new'; paint(); })));
    }
    // the mailbox list says if the contest ballot is out; a link from a notification can be faster than that list
    load().then(function () { return OS.ballotsReload(want === 'arcade'); }).then(function () { return OS.ballots().some(function (b) { return b.id === 'arcade'; }) ? OS.chatRpc('gry_ca_list', {}).then(function (x) { if (x && (x.phase === 'vote' || x.phase === 'done')) AR = x; }, function () {}) : null; }).then(paint).catch(fail);
  }
    return { referendumPage: referendumPage };
  };
})();
