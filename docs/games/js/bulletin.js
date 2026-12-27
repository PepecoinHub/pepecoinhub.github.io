// POND BULLETIN: open duels and pond news (public.gry_bulletin). Only public metadata ever reaches this page.
(function () {
  'use strict';
  var N = window.PondNet, mk = N.mk, $ = function (id) { return document.getElementById(id); };
  function btn(label, cls, fn) { var b = mk('button', cls, label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function passBtn(nick, id) { return btn(nick + '’s Passport', '', function () { N.open('passport', id); }); }

  // PEP Boy cartridge names, as in meme.js pepCart(). The New Year ones stay unknown until 27 December.
  function pepCart(id) {
    if (id >= 10000 && Date.now() < new Date(2026, 11, 27).getTime()) return '';
    return id >= 1 && id <= 9999 ? ['Lily Leap', 'Pond Tank', 'Fly Feast', 'Pond Rush', 'Pond Dive', 'Duck Duty'][(id - 1) % 6] + ' #' + ('000' + id).slice(-4)
      : { 10000: 'Brick Party', 10001: 'Firework Fren', 10002: 'The Morning After' }[id] || '';
  }
  // what each kind of event says; names are always set as text, never as HTML
  var HEAD = { curl_win: 'Pond Curling · result', curl_draw: 'Pond Curling · draw', king_crowned: 'Pond King · new king', king_defended: 'Pond King · long reign' };
  function story(e) {
    switch (e.kind) {
      case 'curl_win': return [e.actor, ' beat ', e.other, ' ' + (e.data && e.data.score ? e.data.score.join(':') + ' ' : '') + 'at Pond Curling' + (e.data && e.data.walkover ? ' (walkover).' : '. The crowd on the docks goes wild.')];
      case 'curl_draw': return [e.actor, ' and ', e.other, ' slid to a ' + (e.data && e.data.score ? e.data.score.join(':') + ' ' : '') + 'draw at Pond Curling. Nobody blinked.'];
      case 'king_crowned': return [e.actor, ' took the throne from ', e.other, '. Long live the Pond King.'];
      case 'king_defended': return [e.actor, ' has defended the throne ' + (e.data && e.data.defenses) + ' times. Latest to fall: ', e.other, '.'];
      default: return [e.actor, ' did something in the pond.'];
    }
  }
  function render(b) {
    var k = b.king, kl = $('king-line');
    if (k) {
      // the leader: their Fren avatar and name (Discord players with a saved avatar), otherwise the king frog
      var face = $('king-face');
      if (k.avatar) N.avatar(k.avatar, k.nick + '’s Fren avatar').then(function (av) { if (av) { face.textContent = ''; face.appendChild(av); } });
      // the king's face opens their Passport (when they have one)
      face.classList.toggle('has-pass', !!k.passport);
      if (k.passport) {
        face.setAttribute('role', 'button'); face.tabIndex = 0; face.title = 'Open ' + k.nick + '’s Passport';
        face.onclick = function () { N.open('passport', k.passport); };
        face.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); N.open('passport', k.passport); } };
      }
      kl.textContent = '';
      kl.appendChild(mk('b', null, k.nick));
      kl.appendChild(document.createTextNode(k.house ? ' keeps the throne warm. Somebody take it.' : ' rules the pond: ' + k.defenses + (k.defenses === 1 ? ' defence' : ' defences') + ' so far.'));
    } else $('king').hidden = true;

    var ul = $('open'), notes = []; ul.textContent = '';
    // every game's open challenges on one board, newest first (owner, 2026-12-22)
    var note = function (o) {
      var li = mk('li', 'note' + (o.mine ? ' mine' : '')), bar = mk('div', 'note-bar'), ic = mk('img'); ic.src = o.icon; ic.alt = ''; bar.appendChild(ic);
      bar.appendChild(document.createTextNode(o.file)); li.appendChild(bar);
      li.appendChild(mk('p', 'who', o.who)); li.appendChild(mk('p', null, o.text)); li.appendChild(mk('small', null, o.small));
      var acts = mk('div', 'acts'); acts.appendChild(btn(o.mine ? o.mineLabel : o.label, o.mine ? '' : 'go', o.go)); li.appendChild(acts);
      notes.push({ at: o.at, li: li });
    };
    var d = b.duels || {};
    (d.pep || []).forEach(function (c) {
      var name = pepCart(c.cart); if (!name) return;
      note({ mine: c.mine, icon: '/pepboy/present/station.svg', file: 'PEPBOY.TXT', who: c.nick, at: c.at,
        text: Number(c.score).toLocaleString('en-US') + ' pts in ' + name + (c.n > 1 ? '. Best of ' + c.n + ' tries today.' : '.') + (c.mine ? ' Nobody has beaten you yet.' : ' Can you beat that?'),
        small: 'posted ' + N.ago(c.at), label: 'Beat ' + c.score, mineLabel: 'Play again', go: function () { N.open('pepboy', c.cart + ':' + c.score + ':' + (c.mine ? '' : c.nick)); } });
    });
    (d.bros || []).forEach(function (c) {   // Pepe Bros: a run against the shadow of a fren (owner, 2026-12-26)
      if (Date.now() < new Date(2026, 11, 27).getTime()) return;
      note({ mine: c.mine, icon: '/pepboy/present/station.svg', file: 'SHADOW.TXT', who: c.nick, at: c.at,
        text: 'Pepe Bros stage ' + c.stage + ' in ' + (c.ms / 1000).toFixed(2) + ' s, ' + c.bros + (c.bros === 1 ? ' bro' : ' bros') + ' saved.' + (c.mine ? ' Your shadow still leads.' : ' Outrun the shadow.'),
        small: 'posted ' + N.ago(c.at), label: 'Race the shadow', mineLabel: 'Race yourself', go: function () { N.open('bros', c.id); } });
    });
    (d.golf || []).forEach(function (c) {
      note({ mine: c.mine, icon: 'img/golf/icon.webp', file: 'GOLF.TXT', who: c.nick, at: c.at,
        text: c.strokes + ' strokes on today\u2019s Pond Golf.' + (c.mine ? ' Your round is on the board.' : ' Same holes, their ball as a ghost.'),
        small: 'today only \u00b7 posted ' + N.ago(c.at), label: 'Play the same holes', mineLabel: 'My round', go: function () { N.open('golf', c.id); } });
    });
    (b.frog || []).forEach(function (c) {
      note({ icon: 'img/icon.svg', file: 'FROGAGEDDON.TXT', who: c.host, at: c.created_at, text: 'has a battle room open and is waiting for a second frog. Bring a bazooka.',
        small: 'opened ' + N.ago(c.created_at), label: 'Join the battle', go: function () { N.open('frog', c.code); } });
    });
    // POND CURLING challenges
    (b.curl || []).forEach(function (c) {
      var li = mk('li', 'note' + (c.mine ? ' mine' : ''));
      var bar = mk('div', 'note-bar'), ic = mk('img'); ic.src = 'img/curling.svg'; ic.alt = ''; bar.appendChild(ic);
      bar.appendChild(document.createTextNode(c.invitee ? 'REMATCH.TXT' : 'CURLING.TXT')); li.appendChild(bar);
      li.appendChild(mk('p', 'who', c.creator));
      li.appendChild(mk('p', null, c.invitee ? 'wants a curling rematch with ' + c.invitee + '. Three rounds, no excuses.'
        : 'already slid a frog at the lily pad, in secret. Three rounds, play whenever you like. Take the challenge?'));
      li.appendChild(mk('small', null, N.left(c.expires_at) + ' · posted ' + N.ago(c.created_at)));
      var acts = mk('div', 'acts');
      if (c.mine) acts.appendChild(btn('Your challenge', '', function () { N.open('curling', c.id); }));
      else if (!c.invitee || c.for_me) acts.appendChild(btn('Play Curling', 'go', function () { N.open('curling', c.id); }));
      if (c.creator_passport) acts.appendChild(btn('Passport', '', function () { N.open('passport', c.creator_passport); }));
      li.appendChild(acts); notes.push({ at: c.created_at, li: li });
    });
    notes.sort(function (x, y) { return Date.parse(y.at) - Date.parse(x.at); }).slice(0, 24).forEach(function (x) { ul.appendChild(x.li); });
    if (!ul.children.length) ul.appendChild(mk('li', 'note empty', 'No open challenges right now. The pond is quiet. Post the first one!'));

    var news = $('news'); news.textContent = '';
    // the 10 newest notes only; the list scrolls inside its box (lilies.css .news)
    var events = (b.events || []).filter(function (e) { return e.game !== 'lilies'; }).slice(0, 10);   // Three Lilies retired 2026-12-11
    events.forEach(function (e) {
      var li = mk('li', 'clip'), parts = story(e);
      var ic = mk('img'); ic.src = e.game === 'pond_king' ? 'img/pond/king-stamp.png' : 'img/curling.svg'; ic.alt = ''; li.appendChild(ic);
      li.appendChild(mk('span', 'head', HEAD[e.kind] || 'Pond news'));
      var p = mk('span');
      parts.forEach(function (x, i) { p.appendChild(i % 2 ? document.createTextNode(x) : mk('b', null, x)); });
      var tx = mk('div'); tx.appendChild(p); tx.appendChild(document.createTextNode(' ')); tx.appendChild(mk('time', null, N.ago(e.at))); li.appendChild(tx);
      var acts = mk('div', 'acts');
      if (e.game === 'curling' && e.ref) acts.appendChild(btn('View Match', '', function () { N.open('curling', e.ref); }));
      if (e.game === 'pond_king') acts.appendChild(btn('Throne', '', function () { N.open('king'); }));
      if (e.actor_passport) acts.appendChild(passBtn(e.actor, e.actor_passport));
      else if (e.other_passport) acts.appendChild(passBtn(e.other, e.other_passport));
      li.appendChild(acts); news.appendChild(li);
    });
    if (!news.children.length) news.appendChild(mk('li', 'clip empty', 'No news yet. The pond is waiting for its first legend.'));
    $('status').textContent = notes.length + ' open · ' + events.length + ' notes on the board';
  }
  // ---------- open tables of every game: PEPaint and Pepe Pictures rooms (gry_lobby), board games (gry_tables_lobby) ----------
  var GAME = { chess: ['Chess', '♟'], checkers: ['Checkers', '⛀'], connect4: ['Connect Four', '🔴'], battleship: ['Sea Battle', '🚢'] };
  function tables(rooms, boards) {
    var ul = $('tables'), rows = [];
    (rooms || []).filter(function (r) { return r.players > 0; }).forEach(function (r) {
      var paint = r.mode === 'kalambury';
      rows.push({ at: r.created_at, icon: paint ? '🎨' : '🖼', name: paint ? 'PEPaint' : 'Pepe Pictures', title: r.title || '',
        line: r.players + (r.players === 1 ? ' player' : ' players') + (r.max_players ? ' of ' + r.max_players : '') + (r.phase && r.phase !== 'lobby' ? ' · playing' : ' · waiting'),
        label: 'Join', go: function () { N.open(paint ? 'pepaint' : 'room', r.code); } });
    });
    (boards || []).filter(function (t) { return t.status === 'waiting' || t.status === 'playing'; }).forEach(function (t) {
      var g = GAME[t.game] || [t.game, '🎲'], who = (t.players || []).join(' vs ') || t.creator || 'a fren';
      var sit = t.status === 'waiting';
      if (!sit && !t.spectators) return;
      rows.push({ at: t.created_at, icon: g[1], name: g[0], title: t.tc || '',
        line: sit ? who + ' is waiting for a player' : who + (t.watching ? ' · ' + t.watching + ' watching' : ''),
        label: sit ? 'Sit down' : 'Watch', go: function () { N.open('table', t.code); }, wait: sit });
    });
    rows.sort(function (a, b) { return (b.wait ? 1 : 0) - (a.wait ? 1 : 0) || (b.at > a.at ? 1 : -1); });
    ul.textContent = '';
    rows.slice(0, 12).forEach(function (x) {
      var li = mk('li', 'tbl' + (x.wait ? ' wait' : ''));
      li.appendChild(mk('span', 'ic', x.icon));
      var t = mk('div'); var p = mk('p'); p.appendChild(mk('b', null, x.name)); if (x.title) p.appendChild(document.createTextNode(' · ' + x.title));
      t.appendChild(p); t.appendChild(mk('small', null, x.line)); li.appendChild(t);
      li.appendChild(btn(x.label, x.wait || x.label === 'Join' ? 'go' : '', x.go));
      ul.appendChild(li);
    });
    if (!ul.children.length) ul.appendChild(invite());
  }
  // ---------- no open table: an invitation instead of an empty box (owner, 2026-11-28) ----------
  // One game leads (it changes every day), the others wait in a row of small buttons. Every button opens the
  // real "start a game with a fren" step, so the next thing the player sees is their own invite link.
  var INVITE = [
    { id: 'curling', ic: '🥌', name: 'Pond Curling', line: 'Slide a frog, three rounds. Your fren plays whenever.', go: function () { N.open('curling', 'new'); } },
    { id: 'chess', ic: '♟', name: 'Chess', line: 'The pieces are set. The opponent is missing.', go: function () { N.open('newtable', 'chess'); } },
    { id: 'connect4', ic: '🔴', name: 'Connect Four', line: 'Four in a row. Zero frens at the table.', go: function () { N.open('newtable', 'connect4'); } },
    { id: 'battleship', ic: '🚢', name: 'Sea Battle', line: 'Hide five ships. Dare a fren to find them.', go: function () { N.open('newtable', 'battleship'); } },
    { id: 'pepaint', ic: '🎨', name: 'PEPaint', line: 'Draw badly, guess wildly. Better with frens.', go: function () { N.open('pepaint'); } }
  ];
  function invite() {
    var day = Math.floor(Date.now() / 864e5), lead = INVITE[day % INVITE.length];
    var li = mk('li', 'invite');
    li.appendChild(mk('span', 'ic', lead.ic));
    var t = mk('div'), p = mk('p');
    p.appendChild(mk('b', null, lead.name)); p.appendChild(document.createTextNode(' · ' + lead.line));
    t.appendChild(p); t.appendChild(mk('small', null, 'No open tables yet. Open one, send the link to a fren, and it shows up here.'));
    li.appendChild(t);
    li.appendChild(btn(lead.id === 'curling' ? 'Post a challenge' : 'Open a table', 'go', lead.go));
    var row = mk('div', 'invite-more'); row.appendChild(mk('span', null, 'Or:'));
    INVITE.forEach(function (g) {
      if (g === lead) return;
      var b = btn(g.ic + ' ' + g.name, '', g.go); b.title = g.line; row.appendChild(b);
    });
    li.appendChild(row);
    return li;
  }
  function loadTables() {
    var none = function () { return []; };
    Promise.all([N.rpc('gry_lobby', {}).then(function (l) { return l && l.rooms || []; }, none), N.rpc('gry_tables_lobby', {}).then(function (t) { return t || []; }, none)])
      .then(function (r) { tables(r[0], r[1]); });
  }
  function load() {
    loadTables();
    // curling challenges come from their own list; without update_curling.sql the board shows the rest
    Promise.all([N.rpc('gry_bulletin', { p_limit: 20 }), N.rpc('gry_curl_open', { p_limit: 12 }).catch(function () { return []; }),
      N.rpc('gry_open_duels', {}).catch(function () { return null; }), N.rpc('gry_fg_open', {}).catch(function () { return []; })])
      .then(function (r) { r[0].curl = r[1] || []; r[0].duels = r[2]; r[0].frog = r[3] || []; return r[0]; }).then(render, function (e) {
      $('status').textContent = e.status === 404 ? 'The POND BULLETIN opens soon.' : 'The pond did not answer. Try again in a minute.';
      $('open').textContent = ''; $('news').textContent = '';
    });
  }
  $('king-go').addEventListener('click', function () { N.open('king'); });
  $('new').addEventListener('click', function () { N.open('curling', 'new'); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
  setInterval(function () { if (!document.hidden) load(); }, 60000);
  load();
})();
