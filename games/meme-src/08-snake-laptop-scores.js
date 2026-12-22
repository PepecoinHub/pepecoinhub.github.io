  // ---------- PEP Snake: eat blocks, grow, don't fork yourself ----------
  function snake() { openPart('arcade', 'snake', arguments); }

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

