  // PEP SPOTTED (owner idea, 28 Nov 2026): frens pin links where Pepecoin got a mention (a post on X, a Reddit
  // thread, a video, an article) and other frens tip the finder with Haze. The server (update_pep_spotted.sql)
  // checks every link, keeps 3 finds a day per Discord fren and writes one line in LAN Party for each find:
  // a Haze tip belongs to a chat message, so the 💚 Tip here is the tip on that line (open for 24 hours).
  var SPOT_SRC = { x: ['𝕏', 'Post on X'], reddit: ['r/', 'Reddit'], youtube: ['▶', 'Video'], tiktok: ['♪', 'TikTok'], telegram: ['✈', 'Telegram'], article: ['📰', 'Article'] };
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
  function helpVotesLeft() {
    var s = helpGet(), mine = helpServer && helpServer.day === s.day ? helpServer.mine || [] : [];
    return HELP_VOTES.filter(function (v) { return !s.done[v.id] && mine.indexOf(v.id) < 0; }).length;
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
  function pepSpotted() { openPart('pep-spotted', 'pepSpotted', arguments); }
