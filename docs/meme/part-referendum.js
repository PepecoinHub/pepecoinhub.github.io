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
  function mineHas(r, id) { return (r.mine || []).indexOf(id) >= 0; }
  var drafts = {};   // answers ticked but not sent yet: they are still there after a letter to the editor
  function bars(r, key, total) {
    var ul = OS.el('ul', { class: 'gz-bars' }), top = Math.max.apply(null, r.options.map(function (o) { return o[key] || 0; }));
    r.options.forEach(function (o) {
      var n = o[key] || 0, pc = total ? Math.round(n * 100 / total) : 0, li = OS.el('li', { style: '--s:' + (total ? n / total : 0).toFixed(3) });
      if (top && n === top) li.classList.add('lead'); if (mineHas(r, o.id)) li.classList.add('mine');
      li.appendChild(text('b', '', o.label + (mineHas(r, o.id) ? ' ✓' : '')));
      li.appendChild(OS.el('span', { class: 'gz-bar' }, '<i style="width:' + pc + '%"></i>')); li.appendChild(text('span', '', pc + '% (' + OS.fmt.int(n) + ')')); ul.appendChild(li);
    });
    return ul;
  }

  // a goal for the whole pond (owner, 26 and 27 Dec 2026), counted in frens: one fren is one, Discord or guest, whatever the answer
  function goalBar(r) {
    var n = r.discord_n + r.guest_n, hit = n >= r.goal, g = OS.el('div', { class: 'rf-goal' + (hit ? ' is-hit' : '') });
    g.appendChild(text('b', '', hit ? '🎁 Goal reached: ' + OS.fmt.int(n) + ' frens voted' : '🎁 ' + OS.fmt.int(n) + ' of ' + OS.fmt.int(r.goal) + ' frens voted' + (r.over ? '. So close, frens.' : '')));
    var bar = OS.el('span', { class: 'rf-goalbar', role: 'progressbar', 'aria-label': 'Frens who voted, towards the goal', 'aria-valuemin': '0', 'aria-valuemax': String(r.goal), 'aria-valuenow': String(Math.min(n, r.goal)) });
    bar.appendChild(OS.el('i', { style: 'width:' + Math.min(100, n * 100 / r.goal).toFixed(1) + '%' })); g.appendChild(bar);
    g.appendChild(text('p', '', r.goal_text)); return g;
  }

  // the result so far, for the host only (owner, 27 Dec 2026): the server sends r.peek to nobody else
  function peekBox(r) {
    var n = r.discord_n + r.guest_n, box = OS.el('section', { class: 'rf-peek' }), k = r.peek;
    var x = { mine: [], options: r.options.map(function (o) { var c = k[o.id] || {}, d = c.discord || 0, g = c.guests || 0; return { id: o.id, label: o.label, all: d + g, discord: d, guests: g }; }) };
    box.appendChild(text('h4', 'rf-h', '👀 Only you see this · ' + many(n, 'vote', 'votes') + ' so far')); box.appendChild(bars(x, 'all', n));
    var more = OS.el('details'); more.appendChild(text('summary', '', 'Discord and guests apart'));
    more.appendChild(text('h4', 'rf-h', 'Discord frens · ' + many(r.discord_n, 'vote', 'votes'))); more.appendChild(bars(x, 'discord', r.discord_n));
    more.appendChild(text('h4', 'rf-h', 'Guests · ' + many(r.guest_n, 'vote', 'votes'))); more.appendChild(bars(x, 'guests', r.guest_n)); box.appendChild(more);
    var d = new Date(), z = function (v) { return ('0' + v).slice(-2); };
    box.appendChild(text('p', 'gz-fine', 'Updated ' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()) + ' UTC, fresh every minute.')); return box;
  }

  // the whole "Pond Vote" page of Frog Mail
  function referendumPage(pane, want) {
    var D = null, open = null, alive = function () { return pane.isConnected && pane.dataset.v === 'votes'; };
    pane.textContent = ''; var wait = paper('Pond Vote', '', 'Opening the ballot box…'); pane.appendChild(wait);
    var load = function () {
      return OS.freshSession().then(function () { return OS.chatRpc('gry_referendums', {}); }).then(function (d) {
        if (!d || !Array.isArray(d.items)) throw new Error('no list'); D = d; return d;
      });
    };
    var fail = function () { if (alive()) { pane.textContent = ''; pane.appendChild(paper('Pond Vote', '', 'The ballot box is stuck. Try again in a minute.')); } };

    // the host's box refreshes by itself; only the box is swapped, so ticked answers and the scroll stay
    function peekLive(r) {
      var box = peekBox(r), t = setInterval(function () {
        if (!box.isConnected) return clearInterval(t);
        if (document.hidden) return;
        load().then(function (d) {
          var x = d.items.filter(function (y) { return y.id === r.id; })[0]; if (!x || !x.peek || !box.isConnected) return;
          var b = peekBox(x); b.querySelector('details').open = box.querySelector('details').open; box.replaceWith(b); box = b;
        }, function () {});
      }, 60000);
      return box;
    }

    function letter(r) {
      var a = paper(r.over ? 'The pond has spoken' : r.open ? 'Pond Vote' : 'Waiting for its day', r.over ? 'Closed ' + utc(r.closes_at) : r.open ? left(r.closes_at) : 'Opens ' + utc(r.opens_at), r.question);
      r.body.split(/\n+/).forEach(function (t) { if (t.trim()) a.appendChild(text('p', 'rf-body', t)); });
      if (r.goal) a.appendChild(goalBar(r));
      if (D.owner && r.open && r.peek) a.appendChild(peekLive(r));
      var say = text('p', 'rf-say', ''); say.setAttribute('role', 'status');
      if (r.over) {
        a.appendChild(text('h4', 'rf-h', 'Discord frens · ' + many(r.discord_n, 'vote', 'votes'))); a.appendChild(bars(r, 'discord', r.discord_n));
        if (r.guest_n) { a.appendChild(text('h4', 'rf-h', 'Guests · ' + many(r.guest_n, 'vote', 'votes'))); a.appendChild(bars(r, 'guests', r.guest_n)); }
        if (r.picks > 1) a.appendChild(text('p', 'rf-body', 'Frens could pick up to ' + r.picks + ' answers, so the numbers add up to more than 100%.'));
        a.appendChild(text('p', 'gz-fine', r.only_discord ? 'PEP was at stake, so the Discord result decides. The guests’ result is an opinion.' : 'Two results, counted apart: one Discord account, one vote. Guests: one vote per network.'));
      } else if (r.open) {
        var may = r.can === 'discord' || r.can === 'guest', f = OS.el('form', { class: 'rf-ballot' }), many1 = r.picks > 1, mine = (r.mine || []).slice().sort().join(), pick = may && drafts[r.id] || (r.mine || []).slice(), boxes = [], hint = null;
        var tick = function () {   // the send button and, with more than one pick, the counter; a full ballot locks the rest
          var now = pick.slice().sort().join(); send.disabled = !now || now === mine; if (now === mine) delete drafts[r.id]; else drafts[r.id] = pick;
          if (!many1) return;
          hint.textContent = pick.length >= r.picks ? 'That is ' + r.picks + ' of ' + r.picks + '. Untick one to swap it.' : pick.length ? pick.length + ' of ' + r.picks + ' picked.' : 'Pick up to ' + r.picks + '.';
          boxes.forEach(function (b) { b.disabled = !may || (!b.checked && pick.length >= r.picks); });
        };
        if (many1) { hint = text('p', 'rf-hint', 'Pick up to ' + r.picks + '.'); hint.setAttribute('role', 'status'); f.appendChild(hint); }
        r.options.forEach(function (o) {
          var l = OS.el('label', { class: 'rf-o' }), i = OS.el('input', { type: many1 ? 'checkbox' : 'radio', name: 'rf' + r.id, value: o.id });
          i.checked = pick.indexOf(o.id) >= 0; i.disabled = !may; boxes.push(i);
          i.addEventListener('change', function () { pick = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; }); tick(); });
          l.appendChild(i); l.appendChild(text('span', '', o.label)); f.appendChild(l);
        });
        var send = OS.el('button', { type: 'submit', class: 'app-btn go' }); send.textContent = r.mine ? 'Change my vote' : 'Cast my vote'; send.disabled = true;
        if (may) { f.appendChild(row(send)); tick(); }
        f.addEventListener('submit', function (e) {
          e.preventDefault(); if (!pick.length || send.disabled) return; send.disabled = true; say.textContent = 'Counting…';
          OS.chatRpc('gry_referendum_vote', { p_id: r.id, p_choice: pick }).then(function (x) {
            delete drafts[r.id]; OS.ballotMark('r' + r.id, 'v'); D.items = D.items.map(function (y) { return y.id === x.id ? x : y; }); if (alive()) paint();
          }, function (e2) { send.disabled = false; say.textContent = e2.message; });
        });
        a.appendChild(f);
        if (r.mine) a.appendChild(text('p', 'rf-done', '✓ Your vote is in. You can change it until the end.'));
        if (r.can === 'guest') a.appendChild(text('p', 'rf-note', 'You vote as a guest. Guest votes are counted apart' + (r.only_discord ? ' and shown as an opinion. Log on with Discord to make it decide.' : '.')));
        if (!may) { a.appendChild(text('p', 'rf-note', whyNot(r.can, r.guest_drops))); if (/^(logon|guest_new|linked)$/.test(r.can)) a.appendChild(row(btn('Log on with Discord', 'go', function () { OS.logOn(); }))); }
        a.appendChild(say);
        // something that is not on the list goes to the editor's desk as a letter (owner, 26 Dec 2026)
        var other = OS.el('div', { class: 'rf-other' }); other.appendChild(text('p', '', 'Not on the list? Tick the closest answer so your vote counts, then tell me the rest in your own words.'));
        other.appendChild(btn('✉️ Write me a letter', '', function () {
          OS.frogMail('write'); var b = pane.querySelector('.lt-body');
          if (b && !b.value) { b.value = 'About the Pond Vote “' + r.question + '”:\n\n'; b.dispatchEvent(new Event('input')); setTimeout(function () { b.focus(); b.setSelectionRange(b.value.length, b.value.length); }, 60); }
        })); a.appendChild(other);
        a.appendChild(text('p', 'gz-fine', many(r.discord_n + r.guest_n, 'fren has', 'frens have') + ' voted. Until ' + utc(r.closes_at) + ' only the host sees the result, then everybody sees it here.' + (r.only_discord ? ' PEP is at stake: only Discord votes decide.' : '')));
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
      var a = paper('Only you see this', '', 'New Pond Vote'), f = OS.el('form', { class: 'letter rf-form' });
      f.innerHTML = '<label>The question<input class="ac-in" name="question" maxlength="140" required placeholder="What should we do about…?"></label>' +
        '<label>The letter <i>(optional: why you ask, what each answer means)</i><textarea class="ac-in" name="body" rows="4" maxlength="900"></textarea></label>' +
        '<fieldset><legend>Answers, 2 to 6</legend></fieldset>' +
        '<div class="rf-two"><label>Opens (UTC, empty = now)<input class="ac-in" name="opens" type="datetime-local"></label><label>Open for<select class="ac-in" name="days"><option value="1">1 day</option><option value="2">2 days</option><option value="3" selected>3 days</option><option value="5">5 days</option><option value="7">7 days</option></select></label>' +
        '<label>A fren can pick<select class="ac-in" name="picks"><option value="1">1 answer</option><option value="2">up to 2</option><option value="3">up to 3</option><option value="4">up to 4</option><option value="5">up to 5</option></select></label></div>' +
        '<div class="rf-two"><label>Goal, in frens who vote <i>(optional)</i><input class="ac-in" name="goal" type="number" inputmode="numeric" min="5" max="5000" placeholder="200"></label>' +
        '<label>What happens at the goal<input class="ac-in" name="goal_text" maxlength="140" placeholder="If 200 frens vote, we add 100,000 PEP to…"></label></div>' +
        '<label class="rf-ck"><input type="checkbox" name="pep"> PEP is at stake: only Discord votes decide, guests are an opinion</label>';
      var set = f.querySelector('fieldset');
      for (var i = 1; i <= 6; i++) set.appendChild(OS.el('input', { class: 'ac-in', name: 'o', maxlength: '60', 'aria-label': 'Answer ' + i, placeholder: i < 3 ? 'Answer ' + i : 'Answer ' + i + ' (optional)' }));
      var say = text('p', 'rf-say', ''); say.setAttribute('role', 'status'); var go = OS.el('button', { type: 'submit', class: 'app-btn go' }); go.textContent = 'Send it to every mailbox';
      f.appendChild(row(go, btn('Back', '', function () { open = null; paint(); }))); f.appendChild(say); f.appendChild(text('p', 'gz-fine', 'Everybody gets the letter and a notification when it opens. It cannot be changed after that.'));
      f.addEventListener('submit', function (e) {
        e.preventDefault(); if (!go.dataset.sure) { go.dataset.sure = '1'; go.textContent = 'Sure? Send it'; return; }
        var E = f.elements, p = { question: E.question.value, body: E.body.value, options: [].map.call(f.querySelectorAll('[name=o]'), function (x) { return x.value; }), picks: +E.picks.value, days: +E.days.value, only_discord: E.pep.checked, goal: E.goal.value, goal_text: E.goal_text.value };
        if (E.opens.value) p.opens_at = E.opens.value + ':00Z';
        go.disabled = true;
        OS.chatRpc('gry_referendum_host', { p_action: 'create', p: p }).then(function (r) { open = r.id; OS.ballotsReload(); return load(); }).then(paint, function (er) { go.disabled = false; go.dataset.sure = ''; go.textContent = 'Send it to every mailbox'; say.textContent = er.message; });
      });
      f.addEventListener('input', function () { go.dataset.sure = ''; go.textContent = 'Send it to every mailbox'; });
      a.appendChild(f); return a;
    }

    // the game contest: the same letter, the games are the answers. Every game gets a picture of the same size; the order is
    // another one for every fren and stays the same for that fren, so nobody wins by being first. From 7 games there are
    // filters, and pictures come in 24 at a time, so 5 games and 100 games both work (owner, 22 Dec 2026).
    var PICS = fetch(OS.BASE + 'data/pepstation.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });   // taken by the PEPSTATION robot
    var STEP = 24, shown = STEP, filter = 'all', seed = 0;
    try { seed = +localStorage.getItem('pondos-vote-seed') || 0; if (!seed) localStorage.setItem('pondos-vote-seed', seed = 1 + Math.floor(Math.random() * 1e6)); } catch (e) { seed = seed || 1; }
    function spot(id) { var x = Math.sin(id * 127.1 + seed * 0.0311) * 43758.5453; return x - Math.floor(x); }
    function arcade(A) {
      var vote = A.phase === 'vote', done = A.phase === 'done', may = A.can === 'discord' || A.can === 'guest', list = A.items.filter(function (g) { return g.contest; });
      var a = paper(done ? 'The pond has spoken' : 'Pond Vote · Community Choice', vote ? left(A.vote_to) : '', done ? 'The best games made by frens' : 'Which game is the best?');
      a.appendChild(text('p', 'rf-body', done ? 'Thank you for playing, voting and making games.' : 'Frens made these games. Tap a picture to play. After a minute you can vote for the game. Vote for as many as you want, the one with the most votes wins. Likes from before do not count here.'));
      var say = text('p', 'rf-say', ''); say.setAttribute('role', 'status');
      if (done) list.sort(function (x, y) { return (y.award ? 1 : 0) - (x.award ? 1 : 0) || (y.votes || 0) - (x.votes || 0) || x.id - y.id; });
      else list.sort(function (x, y) { return spot(x.id) - spot(y.id); });
      var others = list.filter(function (g) { return !g.mine; }), count = function (k) { return others.filter(function (g) { return g[k]; }).length; };
      var KINDS = { all: ['All', function () { return true; }], 'new': ['Not played yet', function (g) { return !g.played && !g.mine; }], liked: ['Voted', function (g) { return g.voted; }] };
      var grid = OS.el('ul', { class: 'rf-games' + (done ? ' is-done' : list.length < 5 ? ' is-few' : '') }), more = OS.el('div', { class: 'app-row rf-moregames' }), bar = null;
      var status = function () {
        if (!bar) return;
        bar.querySelector('.rf-count').textContent = 'You played ' + count('played') + ' of ' + others.length + ' and voted for ' + count('voted') + '.';
        bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === filter)); });
      };
      var play = function (g) { g.played = true; OS.communityArcade(String(g.id)); status(); };
      var card = function (g) {
        var li = OS.el('li', { class: g.award ? 'is-winner' : '' }), p = OS.el('button', { type: 'button', class: 'rf-pic', 'aria-label': 'Play ' + g.title }), im = OS.el('img', { alt: '', width: '320', height: '180', loading: 'lazy', decoding: 'async' });
        PICS.then(function (b) { var f = b[g.id] || {}; if (/^[0-9]+-[0-9a-f]+\.jpg$/.test(f.pic || '')) im.src = OS.BASE + 'data/pepstation/' + f.pic; else { im.remove(); p.insertBefore(text('strong', '', g.title), p.firstChild); } });
        p.appendChild(im); var tag = text('span', '', g.played && vote ? '✓ Played' : '▶ Play'); p.appendChild(tag); p.addEventListener('click', function () { play(g); if (vote) tag.textContent = '✓ Played'; }); li.appendChild(p);
        if (g.award) li.appendChild(text('em', '', { jury: '🏆 Jury Pick', community: '💚 Community Choice' }[g.award] || '🏆 Jury Pick + 💚 Community Choice'));
        var t = text('b', '', g.title); t.title = g.title; li.appendChild(t); li.appendChild(text('small', '', 'by ' + g.nick));
        if (done) li.appendChild(text('strong', '', '👍 ' + OS.fmt.int(g.votes || 0) + (g.guest_votes ? ' · guests ' + OS.fmt.int(g.guest_votes) : '')));
        else if (g.mine) li.appendChild(text('i', '', 'Your game'));
        else if (vote && may) {
          var v = btn('', '', function () {
            v.disabled = true; say.textContent = '';
            OS.chatRpc('gry_ca_vote', { p_id: g.id, p_on: !g.voted }).then(function (x) { v.disabled = false; g.voted = x.voted; if (x.voted) OS.ballotMark('arcade', 'v'); face(); status(); },
              function (e) { v.disabled = false; if (/for a minute/.test(e.message)) { say.textContent = 'Play ' + g.title + ' for a minute first, then come back and vote.'; play(g); } else say.textContent = e.message; });
          }), face = function () { v.textContent = g.voted ? '✓ Voted' : '👍 Vote'; v.setAttribute('aria-pressed', String(!!g.voted)); v.setAttribute('aria-label', (g.voted ? 'Take back your vote for ' : 'Vote for ') + g.title); };
          face(); li.appendChild(v);
        }
        return li;
      };
      var fill = function () {
        var pick = list.filter(KINDS[filter][1]); grid.textContent = ''; more.textContent = '';
        pick.slice(0, shown).forEach(function (g) { grid.appendChild(card(g)); });
        if (!pick.length) grid.appendChild(text('li', 'rf-empty', filter === 'new' ? 'You played them all. Respect, fren!' : 'Nothing here yet.'));
        if (pick.length > shown) more.appendChild(btn('Show ' + Math.min(STEP, pick.length - shown) + ' more of ' + (pick.length - shown), '', function () { shown += STEP; fill(); }));
        status();
      };
      if (vote && list.length > 6) {
        bar = OS.el('div', { class: 'rf-bar' }, '<p class="rf-count"></p>');
        Object.keys(KINDS).forEach(function (k) { var b = btn(KINDS[k][0], '', function () { filter = k; shown = STEP; fill(); }); b.setAttribute('data-f', k); bar.appendChild(b); });
        a.appendChild(bar);
      }
      if (vote && !may) { a.appendChild(text('p', 'rf-note', A.can === 'host' ? 'The host and the jury do not vote here.' : A.can === 'new' ? 'Your Discord account is too new to vote in this contest.' : whyNot(A.can, 5))); if (/^(logon|guest_new|linked)$/.test(A.can)) a.appendChild(row(btn('Log on with Discord', 'go', function () { OS.logOn(); }))); }
      if (vote && A.can === 'guest') a.appendChild(text('p', 'rf-note', 'You vote as a guest: your votes are shown as an opinion. PEP is at stake, so only Discord votes decide.'));
      a.appendChild(say); a.appendChild(grid); a.appendChild(more); fill();
      if (vote) a.appendChild(text('p', 'gz-fine', 'Everybody sees the games in a different order. The count stays secret until the results on 30 January. Voting ends ' + utc(A.vote_to) + '.'));
      if (done) a.appendChild(text('p', 'gz-fine', 'Discord votes decided. Guest votes are an opinion.'));
      OS.ballotMark('arcade', done ? 'r' : count('voted') ? 'v' : may ? 'o' : 'x');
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
      else if (open === 'none') { var e = paper('Pond Vote', '', 'No Pond Vote right now.'); e.appendChild(text('p', 'rf-body', 'When the pond has something big to decide, the ballot lands here, in every mailbox.')); pane.appendChild(e); }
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
      if (D.owner) art.appendChild(row(btn('✏️ New Pond Vote', '', function () { open = 'new'; paint(); })));
    }
    // the mailbox list says if the contest ballot is out; a link from a notification can be faster than that list
    load().then(function () { return OS.ballotsReload(want === 'arcade'); }).then(function () { return OS.ballots().some(function (b) { return b.id === 'arcade'; }) ? OS.chatRpc('gry_ca_list', {}).then(function (x) { if (x && (x.phase === 'vote' || x.phase === 'done')) AR = x; }, function () {}) : null; }).then(paint).catch(fail);
  }
    return { referendumPage: referendumPage };
  };
})();
