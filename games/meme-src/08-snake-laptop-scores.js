  // ---------- PEP Snake: eat blocks, grow, don't fork yourself ----------
  function snake() {
    openApp('snake', 'PEP Snake - eat blocks, not your tail', 'pep-logo', function (A) {
      A.body.innerHTML = '<canvas width="480" height="360" aria-label="PEP Snake. Steer with the arrow keys or by swiping. Esc pauses."></canvas>' +
        '<div class="app-row"><span class="grow sn-msg">Arrows, WASD or swipe to steer. Esc pauses. Click to start.</span>' +
        '<button type="button" class="app-btn sn-pause" hidden>⏸ Pause</button><button type="button" class="app-btn sn-again" hidden>▶ Play again</button><span class="sn-hi"></span></div>' +
        '<div class="app-row touch-pad"><button type="button" class="app-btn" data-k="left">◀</button><button type="button" class="app-btn" data-k="up">▲</button><button type="button" class="app-btn" data-k="down">▼</button><button type="button" class="app-btn" data-k="right">▶</button></div>';
      var cv = A.body.querySelector('canvas'), c = cv.getContext('2d'), msg = A.body.querySelector('.sn-msg'), hiEl = A.body.querySelector('.sn-hi');
      var pauseB = A.body.querySelector('.sn-pause'), againB = A.body.querySelector('.sn-again');
      var CS = 24, CW = 20, CH = 15, face = new Image(); face.src = 'img/pep-logo.webp';
      var s = null, dir, next, food, timer = null, tickMs, overAt = 0, held = false, dead = false, deadWhy = '', deadBlocks = 0;
      // after a game over only Space (after a moment) or Play again starts a new game, so the score form stays put.
      // held means paused (minimize / hidden tab / Pause button): never treat that as "not started".
      var mayStart = function (how) { return !held && (!overAt || how === 'again' || (how === 'space' && Date.now() - overAt > 900)); };
      var DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      var EAT = ['Block found. +10,000 PEP (on paper).', 'Another block. The chain grows, so do you.', 'Mined. Not minted.', 'One block every ~60 seconds. You are faster.'];
      var showHi = function () { hiEl.textContent = 'Best: ' + hiScore('pondos-snake') + ' blocks'; };
      var paintPause = function () {
        var live = !!(timer || held) && !dead;
        pauseB.hidden = !live; pauseB.textContent = held ? '▶ Resume' : '⏸ Pause';
        pauseB.setAttribute('aria-pressed', held ? 'true' : 'false');
      };
      showHi();
      var place = function () { do { food = [Math.floor(Math.random() * CW), Math.floor(Math.random() * CH)]; } while (s.some(function (p) { return p[0] === food[0] && p[1] === food[1]; })); };
      // Compare the queued turn to both the current and next heading so a quick up+left cannot reverse into the body.
      var turn = function (k) {
        var d = DIRS[k]; if (!d || !s || held || dead || !timer) return;
        var against = next || dir;
        if (d[0] === -against[0] && d[1] === -against[1]) return;
        if (d[0] === -dir[0] && d[1] === -dir[1]) return;
        next = d;
      };
      var drawBoard = function () {
        c.fillStyle = '#071009'; c.fillRect(0, 0, 480, 360);
        c.strokeStyle = 'rgba(120,200,140,0.06)';
        for (var x = 0; x <= CW; x++) { c.beginPath(); c.moveTo(x * CS, 0); c.lineTo(x * CS, 360); c.stroke(); }
        for (var y = 0; y <= CH; y++) { c.beginPath(); c.moveTo(0, y * CS); c.lineTo(480, y * CS); c.stroke(); }
      };
      var drawSnake = function () {
        if (food) drawCoin(c, food[0] * CS + CS / 2, food[1] * CS + CS / 2, 9);
        for (var i = s.length - 1; i > 0; i--) { c.fillStyle = i % 2 ? '#3f9c5c' : '#4fb36d'; c.fillRect(s[i][0] * CS + 2, s[i][1] * CS + 2, CS - 4, CS - 4); }
        var h = s[0];
        if (face.complete && face.naturalWidth) c.drawImage(face, h[0] * CS - 2, h[1] * CS - 2, CS + 4, CS + 4); else drawCoin(c, h[0] * CS + CS / 2, h[1] * CS + CS / 2, 11);
        c.fillStyle = '#7fd196'; c.font = '12px Tahoma, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
        c.fillText('Blocks ' + (s.length - 3) + '   PEP on paper ' + fmt.int((s.length - 3) * 10000), 6, 4);
      };
      var draw = function () {
        drawBoard();
        if (dead && s) {
          drawSnake();
          c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, 0, 480, 360);
          c.fillStyle = '#7fd196'; c.font = 'bold 22px Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('GAME OVER', 240, 150);
          c.font = '13px Tahoma, sans-serif'; c.fillStyle = '#cfe8d4';
          c.fillText(deadWhy, 240, 182);
          c.fillText(deadBlocks + ' block' + (deadBlocks === 1 ? '' : 's') + ' · Space or Play again', 240, 206);
          return;
        }
        if (!s) {
          c.fillStyle = '#7fd196'; c.font = 'bold 22px Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('PEP SNAKE', 240, 150); c.font = '13px Tahoma, sans-serif'; c.fillStyle = '#cfe8d4';
          c.fillText('Eat blocks. Each one is worth 10,000 PEP, on paper.', 240, 182); c.fillText('Click to start', 240, 206); return;
        }
        drawSnake();
        if (held) {
          c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, 0, 480, 360);
          c.fillStyle = '#7fd196'; c.font = 'bold 22px Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('PAUSED', 240, 168); c.font = '13px Tahoma, sans-serif'; c.fillStyle = '#cfe8d4';
          c.fillText('Esc or Resume to continue', 240, 196);
        }
      };
      var over = function (why) {
        clearInterval(timer); timer = null; held = false;
        deadBlocks = s.length - 3; deadWhy = why; dead = true;
        hiScore('pondos-snake', deadBlocks); showHi(); offerSubmit(A, 'snake', deadBlocks, Date.now() - t0);
        overAt = Date.now(); againB.hidden = false; paintPause();
        msg.textContent = why + ' Blocks mined: ' + deadBlocks + ' (' + fmt.int(deadBlocks * 10000) + ' PEP, on paper). Space or Play again for a new game.';
        draw(); // keep the corpse + GAME OVER overlay (no flash back to the title screen)
      };
      var tick = function () {
        dir = next;
        var h = [s[0][0] + dir[0], s[0][1] + dir[1]];
        if (h[0] < 0 || h[1] < 0 || h[0] >= CW || h[1] >= CH) return over('Hit the edge of the pond.');
        if (s.some(function (p) { return p[0] === h[0] && p[1] === h[1]; })) return over('Ate your own tail. That is a fork.');
        s.unshift(h);
        if (h[0] === food[0] && h[1] === food[1]) {
          place(); msg.textContent = EAT[Math.floor(Math.random() * EAT.length)];
          if (tickMs > 70) { tickMs -= 4; clearInterval(timer); timer = setInterval(tick, tickMs); }
        } else s.pop();
        draw();
      };
      var t0 = 0;
      var start = function (how) {
        if (timer || held || !mayStart(how)) return false;
        overAt = 0; dead = false; deadWhy = ''; againB.hidden = true; t0 = Date.now();
        var o = A.body.querySelector('.hs-submit'); if (o) o.remove();
        s = [[8, 7], [7, 7], [6, 7]]; dir = next = [1, 0]; place(); tickMs = 140;
        msg.textContent = 'Go, fren. Blocks are coins. Esc pauses.';
        draw(); timer = setInterval(tick, tickMs); paintPause(); return true;
      };
      againB.addEventListener('click', function () { start('again'); });
      pauseB.addEventListener('click', function () { if (held) A.resume(); else A.pause(); });
      cv.addEventListener('pointerdown', function (e) {
        if (dead) return; // score form stays; Space / Play again only
        if (!timer) { if (!held) start('tap'); return; }
        if (held) return;
        var sx = e.clientX, sy = e.clientY;
        var up = function (ev) { cv.removeEventListener('pointerup', up); var dx = ev.clientX - sx, dy = ev.clientY - sy; if (Math.abs(dx) + Math.abs(dy) < 18) return; turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); };
        cv.addEventListener('pointerup', up);
      });
      A.body.querySelectorAll('[data-k]').forEach(function (b) { b.addEventListener('pointerdown', function () { if (held || dead) return; if (!timer && !start('tap')) return; turn(b.getAttribute('data-k')); }); });
      var K = function (k) { return function (d) { if (d) { if (held || dead) return; if (!timer && !start('key')) return; turn(k); } }; };
      var unkey = gameKeys(A, {
        ArrowLeft: K('left'), ArrowRight: K('right'), ArrowUp: K('up'), ArrowDown: K('down'),
        a: K('left'), d: K('right'), w: K('up'), s: K('down'),
        ' ': function (d) { if (d && !timer && !held) start('space'); },
        Escape: function (d) { if (!d || dead) return; if (held) A.resume(); else if (timer) A.pause(); }
      });
      face.onload = draw; draw();
      A.stop = function () { clearInterval(timer); timer = null; held = false; unkey(); };
      A.pause = function () { if (timer) { clearInterval(timer); timer = null; held = true; msg.textContent = 'Paused. Esc or Resume to continue.'; paintPause(); draw(); } };
      A.resume = function () { if (held && s && !dead) { held = false; timer = setInterval(tick, tickMs); msg.textContent = 'Back in the pond!'; paintPause(); draw(); } };
    }, 520);
  }

  // ---------- the Legendary Laptop ----------
  // A community legend: 40 million PEP once bought a laptop, shortly before PEP's all-time high.
  // The window prices that laptop with today's PEP price and with the all-time high (CoinGecko).
  function laptop() {
    openApp('laptop', 'LaptopIndex.exe - the Legendary Laptop', 'gif-012-still', function (A) {
      var LAP = 40000000;
      A.body.innerHTML = '<div class="lap"><div class="lap-art" aria-hidden="true">💻</div><div><p class="lap-k">1 Legendary Laptop = 40,000,000 PEP</p>' +
        '<table class="lap-t"><tr><th>Today</th><td class="lap-now">…</td></tr><tr><th>At the all-time high <small class="lap-athd"></small></th><td class="lap-ath">…</td></tr><tr><th>Laptop’s best day vs today</th><td class="lap-x">…</td></tr></table>' +
        '<p class="lap-story">As the pond tells it: a fren once paid 40 million PEP for a laptop. Not long after, PEP climbed to its all-time high, and that laptop became the most expensive laptop in the pond. The legend ends with paper hands and a lot of feelings. We hope the laptop is doing fine.</p>' +
        '<p class="lap-src">Prices: CoinGecko, hourly snapshot and all-time high. A legend, not financial advice. Laptops are not an investment either.</p></div></div>';
      var q = window.PepPrices ? window.PepPrices.quote() : Promise.reject();
      Promise.all([q.catch(function () { return null; }), json('market-prices.json').catch(function () { return null; })]).then(function (r) {
        var now = r[0] && r[0].usd, mk = r[1] && (r[1].markets || []).filter(function (m) { return m.id === 'pepecoin-network'; })[0];
        var ath = mk && mk.ath;
        A.body.querySelector('.lap-now').textContent = now ? fmt.usd(now * LAP) : '—';
        A.body.querySelector('.lap-ath').textContent = ath ? fmt.usd(ath * LAP) : '—';
        if (mk && mk.ath_date) A.body.querySelector('.lap-athd').textContent = '(' + fmt.date(mk.ath_date) + ')';
        A.body.querySelector('.lap-x').textContent = now && ath ? (ath / now).toFixed(1) + '× pricier' : '—';
      });
    }, 460);
  }

  // ---------- High scores (Supabase, the same project as PEP Games) ----------
  // Public URL and publishable key, the same ones PEP Games uses in games/js/config.js. The data is
  // protected by the database functions (rate limits, plausibility checks), not by hiding these.
  var SB_URL = 'https://azbwciqfbsdpwubznncg.supabase.co', SB_KEY = 'sb_publishable_GRByiqlX6v67phR8xcM6VA_6eXXwTKX';
  var SB_STORE = 'sb-azbwciqfbsdpwubznncg-auth-token';   // where the PEP Games sign-in keeps its session
  // 2 Nov 2026: Pepe Guesser briefly saved an automatic "Frog1234" as the chat nickname, so the chat stopped asking for one
  try { var autoNick = localStorage.getItem('pepgry-nick') || ''; if (/^Frog\d{4}$/.test(autoNick)) { localStorage.setItem('pondos-wp-nick', autoNick); localStorage.removeItem('pepgry-nick'); } } catch (e) {}
  var GAME_NAME = { fud: 'FUD Invaders', snake: 'PEP Snake' };
  // a PEP Games sign-in (Discord) lives in this browser's storage; a valid one makes the score "verified"
  // Discord on a linked guest: identities[].provider, or app_metadata.providers once is_anonymous is false.
  // The name is on identity_data (global_name / full_name / name). user_metadata is only filled for a fresh Discord signup.
  function discordOf(user) {
    var ids = (user && user.identities) || [], d = null, i;
    for (i = 0; i < ids.length; i++) if (ids[i] && ids[i].provider === 'discord') { d = ids[i]; break; }
    var providers = (user && user.app_metadata && user.app_metadata.providers) || [];
    var linked = !!d || providers.indexOf('discord') >= 0;
    var idd = (d && d.identity_data) || {}, claims = idd.custom_claims || {}, m = (user && user.user_metadata) || {};
    var name = linked ? (claims.global_name || idd.full_name || idd.name || idd.user_name || idd.preferred_username || m.full_name || m.name || m.user_name || m.preferred_username) : null;
    return { linked: linked, name: name };
  }
  function sbSession() {
    try {
      var s = JSON.parse(localStorage.getItem(SB_STORE) || 'null');
      if (s && s.access_token && s.expires_at * 1000 > Date.now() + 30000 && !(s.user && s.user.is_anonymous)) {
        return { token: s.access_token, userId: s.user && s.user.id, discord: discordOf(s.user).linked };
      }
    } catch (e) {}
    return null;
  }
  function rpc(name, args) {
    var s = sbSession(), h = { apikey: SB_KEY, 'Content-Type': 'application/json' };
    if (s) h.Authorization = 'Bearer ' + s.token;
    return fetch(SB_URL + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(args) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error((j && j.message) || 'The high score server did not answer'); return j; });
    });
  }
  function offerSubmit(A, game, score, ms) {
    var old = A.body.querySelector('.hs-submit'); if (old) old.remove();
    if (!(score > 0)) return;
    var s = sbSession(), nick = ''; try { nick = localStorage.getItem('pondos-nick') || ''; } catch (e) {}
    var box = el('form', { class: 'app-row hs-submit' });
    box.innerHTML = (s && s.discord ? '<span class="grow">Send <b>' + fmt.int(score) + '</b> to the High Scores as your Discord name <span class="hs-ok" title="Verified with Discord">✓</span></span>'
      : '<label class="grow">Nickname <input name="nick" maxlength="20" autocomplete="nickname" value="' + esc(nick) + '" placeholder="2-20 letters"></label>') +
      '<button type="submit" class="app-btn">Submit score</button><button type="button" class="app-btn hs-see">🏆 LEADERS</button>' +
      (s && s.discord ? '' : '<span class="hs-note"><a href="#" class="hs-logon">Log on with Discord</a> to get a ✓ next to your name.</span>');
    A.body.appendChild(box);
    box.querySelector('.hs-see').addEventListener('click', function () { highScores(game); });
    var hl = box.querySelector('.hs-logon'); if (hl) hl.addEventListener('click', function (e) { e.preventDefault(); logOn(); });
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = box.querySelector('input[name=nick]'), n = inp ? inp.value.trim() : '';
      if (inp) { if (n.length < 2) { inp.focus(); return; } try { localStorage.setItem('pondos-nick', n); } catch (err) {} }
      var btn = box.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Sending…';
      rpc('gry_arcade_submit', { p_game: game, p_nick: n, p_score: score, p_ms: Math.round(ms) }).then(function (r) {
        box.innerHTML = '<span class="grow">Saved as <b>' + esc(r.nick) + '</b>' + (r.verified ? ' <span class="hs-ok">✓</span>' : '') + '. Place #' + r.place + ' in ' + GAME_NAME[game] + '.</span><button type="button" class="app-btn hs-see">🏆 LEADERS</button>';
        box.querySelector('.hs-see').addEventListener('click', function () { highScores(game); });
        if (apps.hs) apps.hs.load(game);
      }, function (err) { btn.disabled = false; btn.textContent = 'Submit score'; box.querySelector('.hs-err') ? box.querySelector('.hs-err').textContent = err.message : box.appendChild(el('span', { class: 'hs-err' }, esc(err.message))); });
    });
  }
  // names in score tables: Discord players in bold with a small frog, guests in grey (to make logging on worth it)
  // Pepe Guesser: the host's own row comes back only to the host (marked hidden); others never get it
  function hostHidden(x) { return x && x.hidden ? ' <small class="wp-hidden" title="You are the host, so other players do not see your score">(hidden, only you see this)</small>' : ''; }
  // id (sent by the server only to Discord frens, for Discord players): the name opens that fren's Passport
  function who(nick, verified, id) {
    if (verified && id && FREN && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
      return '<button type="button" class="who who-ok who-pass" data-pass="' + esc(String(id).toLowerCase()) + '" data-nick="' + esc(nick) + '" title="Open the Fren Passport of ' + esc(nick) + '"><img src="img/pep-logo.webp" alt="" width="14" height="14">' + esc(nick) + '</button>';
    return verified ? '<b class="who who-ok" title="Discord player"><img src="img/pep-logo.webp" alt="" width="14" height="14">' + esc(nick) + '</b>'
      : '<span class="who who-guest" title="Guest">' + esc(nick) + '</span>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.who-pass'); if (!b) return;
    frenPassport(false, { id: b.getAttribute('data-pass'), nick: b.getAttribute('data-nick') || '' });
  });
  function whoLegend() { return '<p class="who-legend"><b class="who who-ok"><img src="img/pep-logo.webp" alt="" width="14" height="14">Bold</b> = Discord player · <span class="who-guest">grey</span> = guest. <a href="#" class="who-logon">Log on with Discord</a> to get the frog.</p>'; }
  function wireLegend(box) { var a = box.querySelector('.who-logon'); if (a) a.addEventListener('click', function (e) { e.preventDefault(); logOn(); }); }
  // LEADERS: every top 10 in one window (FUD Invaders, PEP Snake, YEET THE PEP, Pepe Guesser today and this week, Pepe Miner)
  var LEAD = [['fud', 'FUD Invaders'], ['snake', 'PEP Snake'], ['yeet', 'YEET THE PEP'], ['wp', "Pepe Guesser"], ['miner', 'Pepe Miner']];
  if (GOLDHOOK) LEAD.push(['goldhook', 'Pepe Gold Hook']);
  var LEAD_TIP = {
    fud: 'Best score per player. Scores run in your browser, so the server checks them for plausibility and rate.',
    snake: 'Best score per player, in blocks. The server checks every score against the length of the game.',
    yeet: 'Best flight per pilot. Guests add a flight with a nickname after landing.',
    wp: 'Points from the daily photo hunts. Guests count once per network.',
    miner: 'Blocks mined (10,000 game PEP each), from the cloud saves of Discord players. A guest’s mine stays in their browser.',
    goldhook: 'Best run per player: PEP dug up over up to 20 levels. The game sends the levels played and the server replays the whole run.'
  };
  function highScores(game) {
    var A = openApp('hs', 'LEADERS - top 10', 'leaders', function (A) {
      A.body.innerHTML = '<div class="lead-head"><img src="' + ico('leaders') + '" alt="" width="40" height="40"><div><b>LEADERS</b><span>The best frogs in the pond</span></div></div>' +
        '<div class="app-row hs-tabs" role="tablist">' + LEAD.map(function (g) { return '<button type="button" class="app-btn" data-g="' + g[0] + '" role="tab">' + g[1] + '</button>'; }).join('') + '</div>' +
        '<div class="lead-lists"></div>' + whoLegend() + '<p class="bin-tip lead-tip"></p>';
      wireLegend(A.body);
      var row = function (r, i, sc) { return '<li><span>' + (i + 1) + '.</span><span>' + who(r.nick, r.verified !== false, r.id) + '</span><small>' + sc + '</small></li>'; };
      var empty = '<li><span></span><span>No scores yet. Be the first frog.</span><small></small></li>';
      var fail = function (ol) { return function (err) { ol.innerHTML = '<li><span></span><span>' + (/function|PGRST/.test(err.message) ? 'Coming soon.' : esc(err.message)) + '</span><small></small></li>'; }; };
      var list = function (title) { return (title ? '<p class="lead-sub">' + title + '</p>' : '') + '<ol class="bin-list hs-list"><li>Loading…</li></ol>'; };
      A.load = function (g) {
        A.game = g;
        A.body.querySelectorAll('[data-g]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-g') === g)); });
        A.body.querySelector('.lead-tip').textContent = LEAD_TIP[g];
        var box = A.body.querySelector('.lead-lists');
        box.className = 'lead-lists' + (g === 'wp' ? ' two' : '');
        box.innerHTML = g === 'wp' ? '<div>' + list('Today') + '</div><div>' + list('This week') + '</div><div>' + list('Last 7 days') + '</div>' : list('');
        var ols = box.querySelectorAll('ol');
        if (g === 'fud' || g === 'snake' || g === 'goldhook') rpc('gry_arcade_top', { p_game: g }).then(function (rows) {
          ols[0].innerHTML = rows && rows.length ? rows.map(function (r, i) { return row(r, i, fmt.int(r.score) + (g === 'snake' ? ' blocks' : g === 'goldhook' ? ' pts' : '')); }).join('') : empty;
        }, fail(ols[0]));
        else if (g === 'yeet') rpc('gry_yeet_state', {}).then(function (r) {
          var rows = (r && r.top) || [];
          ols[0].innerHTML = rows.length ? rows.map(function (x, i) { return row(x, i, (x.score / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m'); }).join('') : empty;
        }, fail(ols[0]));
        else if (g === 'wp') ['day', 'week', 'last7'].forEach(function (sc, k) {
          rpc('gry_wp_top', { p_scope: sc }).then(function (rows) {
            ols[k].innerHTML = rows && rows.length ? rows.map(function (x, i) { return row(x, i, Number(x.points).toLocaleString('en-US') + ' pts' + hostHidden(x)); }).join('') : empty;
          }, fail(ols[k]));
        });
        else rpc('gry_miner_top', {}).then(function (rows) {
          ols[0].innerHTML = rows && rows.length ? rows.map(function (x, i) { return row(x, i, minerBlocks(x.score) + ' blocks'); }).join('') : empty;
        }, fail(ols[0]));
      };
      A.body.querySelectorAll('[data-g]').forEach(function (b) { b.addEventListener('click', function () { A.load(b.getAttribute('data-g')); }); });
    }, 560);
    A.load(game || A.game || 'fud');
  }

