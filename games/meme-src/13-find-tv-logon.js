  // ---------- Games folder ----------
  // ---------- the Wallpapers folder and the Pond Guide (owner, 22 Dec 2026): part-walls.js, part-guide.js ----------
  function wallsApp() { openPart('walls', 'wallsApp', arguments); }
  function guideApp() {
    try { localStorage.setItem('pondos-guide-open', '1'); } catch (e) {}
    document.querySelectorAll('.guide-badge').forEach(function (b) { b.remove(); });
    openPart('guide', 'guideApp', arguments);
  }
  // opens anything by a short name: a desktop icon ('#golf'), a word from this list, 'page:price' or 'url:...'. The guide's buttons use it.
  var OPENERS = { guesser: function () { wheresPepe(); }, hof: function () { wpHallOfFame(); }, leaders: function () { highScores(); }, yeet: function () { yeetApp(); },
    sweeper: function () { pepeSweeperApp(); }, miner: function () { minerApp(); }, goldhook: function () { goldHookApp(); }, pepboy: function () { pepstationApp(); }, bros: function () { pepeBrosApp(); }, pictures: function () { pepePictures(); },
    chess: function () { boardGame('chess', 'Chess'); }, checkers: function () { boardGame('checkers', 'Checkers'); }, connect4: function () { boardGame('connect4', 'Connect Four'); }, battleship: function () { boardGame('battleship', 'Sea Battle'); },
    passport: function () { frenPassport(); }, avatar: function () { avatarMaker(); }, gochi: function () { pepegochiApp(); }, gazette: function () { frogMail('gz'); }, mail: function () { frogMail(); }, colours: function () { wallsApp('colours'); }, icons: function () { wallsApp('icons'); }, comfort: function () { wallsApp('comfort'); }, news: function () { pondNewsApp(); }, pondvote: function () { frogMail('votes'); }, laptop: function () { laptop(); },
    hazehowto: function () { hazeHowto(); }, notify: function () { notifyApp(); }, tipsapp: function () { tipsApp(); }, security: function () { MAGIC.seed(); }, theme: function () { if (themeBtn) themeBtn.click(); }, tour: function () { tourApp(); },
    '#home': function () { location.href = './'; } };
  function openAny(k) {
    if (DESK_ACT[k]) DESK_ACT[k](); else if (OPENERS[k]) OPENERS[k]();
    else if (k.indexOf('page:') === 0) location.href = href(k.slice(5)); else if (k.indexOf('url:') === 0) window.open(k.slice(4), '_blank', 'noopener');
  }
  // a question for the frog on the taskbar (Ask me…): the answer comes from the Pond Guide (guideAnswer in part-guide.js), null = no idea
  function askPond(q) { return loadPart('guide').then(function (part) { return part.guideAnswer(q); }); }
  // ---------- Find: type a word, get the games, pages and tools that match ----------
  function findIndex() {
    var act = function (k) { return function () { if (DESK_ACT[k]) DESK_ACT[k](); }; };
    var page = function (p) { return function () { location.href = href(p); }; };
    var L = [
      ["Pepe Guesser", 'Daily photo hunt on the map', 'wheres-pepe', 'game geo guess guesser where map photo travel daily faucet free pep reward points', function () { wheresPepe(); }],
      ['LEADERS', 'Every top 10 in one place', 'leaders', 'scores high score top ranking leaderboard best winners', function () { highScores(); }],
      ['POND KING', 'Rock, paper, scissors for the throne', 'pond-king', 'game rock paper scissors king throne duel crown kamien papier nozyce', function () { pondKingApp(); }],
      ['POND GOLF', '3 new holes every day, beat the chat', 'golf', 'game golf mini minigolf putt holes par course daily challenge leaderboard ghost', function () { golfApp(); }],
      ['POND CURLING', 'Slide a frog, 3 rounds, 1 fren', 'curling', 'game curling slide frog lily pad target spin duel challenge two players async rounds', function () { curlingApp(); }],
      ['POND BULLETIN', 'Open duels and pond news', 'bulletin', 'bulletin board news challenges duels results notice', function () { bulletinApp(); }],
      ['PEP SPOTTED', 'Pepecoin in the wild: links from frens, tips for finders', 'mentioned', 'spotted mention mentions news article post tweet x twitter reddit youtube links share tip community press', function () { pepSpotted(); }],
      ['YEET THE PEP', 'Catapult a frog, three panic flaps', 'yeet', 'game catapult launch fly distance arcade', function () { yeetApp(); }],
      ['PEPE SWEEPER', 'Flag the wrong Pepe', 'pepesweeper', 'game minesweeper saper flags lily pads wrong pepe eth arcade', function () { pepeSweeperApp(); }],
      ['FUD Invaders', 'Shoot receipts at the FUD', 'gif-008-still', 'game arcade shooter invaders fud', invaders],
      ['PEP Snake', 'Eat blocks, not your tail', 'gif-027-still', 'game arcade snake blocks', snake],
      ['Pepe Miner', 'Click, mine, upgrade', 'pickaxe', 'game miner idle clicker mine blocks', minerApp],
      ['Chess', 'vs the bot or with a fren', 'pond-playground', 'game board chess bot friend multiplayer', function () { boardGame('chess', 'Chess'); }],
      ['Checkers', 'vs the bot or with a fren', 'pond-playground', 'game board checkers draughts warcaby bot friend', function () { boardGame('checkers', 'Checkers'); }],
      ['Connect Four', 'vs the bot or with a fren', 'pond-playground', 'game board connect four 4 bot friend', function () { boardGame('connect4', 'Connect Four'); }],
      ['Sea Battle', 'vs the bot or with a fren', 'pond-playground', 'game board battleship ships sea bot friend statki', function () { boardGame('battleship', 'Sea Battle'); }],
      ['PEPaint.exe', 'The party room: draw and guess with frens', 'pepaint', 'game draw guess charades kalambury paint party multiplayer room pepaint', drawGuess],
      ['Pepe Pictures', 'Weekly quiz night: host wanted', 'unclesam', 'game quiz pictures host night', pepePictures],
      ['Arcade folder', 'Games you play alone', 'games-folder', 'games play folder arcade solo single player', gamesFolder],
      ['Board Games folder', 'Chess, Checkers, Connect Four, Sea Battle', 'pond-playground', 'games board chess checkers connect four sea battle folder multiplayer', boardsFolder],
      ['LAN Party', 'The lobby chat', 'gif-085-still', 'chat talk frens online lobby messages', lanParty],
      ['Pond TV', 'Videos from the Pepecoin channel', 'pond-tv', 'tv video youtube channel watch', pondTV],
      ['PEP-TV Ads', 'Fake late-night infomercials', 'pep-tv-ads', 'ads tv commercials videos funny', adsFolder],
      ['NERDS ONLY', 'Charts, whales, math and receipts', 'nerds-folder', 'nerds folder tools data facts', act('#nerds')],
      ['AddressCheck.exe', 'Is this a real PEP address?', 'pepe-search', 'address check scam verify checksum wallet', addressCheck],
      ['Not PEP (0x)', 'PEPE and PEPECOIN are not PEP', 'wrongpep', 'pepe pepecoin ethereum erc20 token wrong scam', act('#notpep')],
      ['Frog Mail', 'The Pond Gazette', 'frog-mail', 'mail news gazette newsletter', frogMail],
      ['Official Store', 'Official Pepecoin store', 'shop-bag', 'shop merch buy store official', act('#shop')],
      ['Kraken', 'PEP on the Kraken exchange', 'kraken-pond', 'kraken exchange buy sell trade pep price market gielda kupic', act('#kraken')],
      ['HazeWallet', 'The wallet behind PEP tips in the pond', 'haze-folder', 'haze wallet hazewallet tips tip pay payout lewisbong', act('#haze')],
      ['How to link Haze', 'Step by step: link your wallet for tips', 'haze-folder', 'haze link linked linking connect wallet tips tip help howto keys', hazeHowto],
      ['Discord', 'The Pepecoin Discord', 'discord', 'discord chat community server invite', act('#discord')],
      ['About me', 'Who builds this pond (and how to support it)', 'night-shift', 'about me byl author tip donate support', aboutMe],
      ['Pond Vote', 'Big questions for the whole pond, and the results', 'frog-mail', 'pond vote ballot referendum question survey results glosowanie', function () { frogMail('votes'); }],
      ['Write a letter', 'Send an idea, a wish or a bug to the builder', 'frog-mail', 'write letter feedback contact message bug idea mail', function () { frogMail('write'); }],
      ['Log On', 'Guest or Discord', 'pep-logo', 'log on login sign in account discord guest', logOn],
      ['LaptopIndex.exe', 'The Legendary Laptop', 'gif-012-still', 'laptop legend 40 million ath', laptop],
      ['Pond Guide', '(Almost) everything in the pond, explained', 'guide', 'help guide manual book how what explain everything contents index all instrukcja pomoc ksiega przewodnik', function () { guideApp(); }],
      ['Wallpapers', 'Pick your desktop picture', 'walls-folder', 'wallpaper wallpapers background theme desktop picture tapeta tapety tlo', function () { wallsApp(); }],
      ['Colours of the windows', 'Paint the windows: purple, night terminal and more', 'walls-folder', 'colour color colours theme scheme paint skin purple terminal kolor kolory motyw', function () { wallsApp('colours'); }],
      ['My desktop icons', 'Pick your own icons, or a ready-made desktop', 'walls-folder', 'desktop icons shortcut favourites personalize customize preset gamer nerd socials pulpit ikony skrot ulubione', function () { wallsApp('icons'); }],
      ['Comfort', 'Calm mode, bigger icons', 'sleep', 'comfort calm slow lag animation motion snow off bigger icons text size accessibility spokojny animacje wieksze muli', function () { wallsApp('comfort'); }],
      ['What’s new', 'Everything that happened in the pond lately', 'news', 'news new whats new updates changelog announcements gazette pep-tv nowosci co nowego aktualnosci ogloszenia', function () { pondNewsApp(); }],
      ['Recycle Bin', 'Paper hands and a strange note', 'recycle-bin', 'bin trash recycle paper hands', paperHands]
    ].concat(FREN ? [
      ['Fren Passport', 'Your Fren, achievements and secrets', 'pep-logo', 'passport profile achievements badges secrets items account', function () { frenPassport(); }],
      ['Create Your Fren', 'Avatar Maker for your Fren Passport', 'fresh-fren', 'avatar maker profile picture face hat outfit glasses look character fresh fren', function () { avatarMaker(); }]
    ] : []).concat(GOCHI ? [
      ['PEPEGOCHI.EXE', 'Your frog: feed it, clean it, keep it happy', 'pep-logo', 'pepegochi tamagotchi pet frog care feed egg hatch', function () { pepegochiApp(); }]
    ] : []).concat(CA_ON ? [['PEPSTATION', 'A console with games made by frens, and the game contest', 'pep-console', 'pepstation console playstation arcade game games community contest frens creators indie submit send vote itch', function () { communityArcade(); }]] : []).concat(GOLDHOOK ? [['Pepe Gold Hook', '20 levels, a shop, one hook', 'goldhook', 'game gold hook claw miner mine nugget crate arcade levels shop upgrades dynamite', function () { goldHookApp(); }]] : []).map(function (x) { return { name: x[0], desc: x[1], icon: x[2], kw: x[3], go: x[4] }; });
    NAV.forEach(function (g) { g[1].forEach(function (p) { L.push({ name: p[1], desc: p[2], icon: p[3], kw: 'page ' + g[0] + ' ' + p[0].replace(/[@#\/-]/g, ' ') + ' ' + (p[4] || ''), go: page(p[0]) }); }); });
    ADS.forEach(function (ad, i) { L.push({ name: ad.file, desc: 'PEP-TV ad: ' + ad.title, icon: ad.icon, kw: 'ad ads tv video ' + ad.title, go: function () { adPlayer(i); } }); });
    return L;
  }
  // The best match shows as a card: its picture, one good line and "Read more" (the Pond Guide's own words, part-guide.js).
  // Until that file is there, or without it, Find works as a plain list.
  function finder(q0) {
    var A = openApp('find', 'Find: games, pages and tools', 'search', function (A) {
      A.body.innerHTML = '<form class="app-row find-form" role="search"><img src="' + ico('search') + '" alt="" width="28" height="28"><input class="ac-in find-in" type="search" placeholder="Type a word or ask a question…" aria-label="Find" autocomplete="off" spellcheck="false"><button type="submit" class="app-btn">Find</button></form>' +
        '<div class="find-card" hidden></div><ul class="find-list" role="listbox" aria-label="Results"></ul><p class="bin-tip find-tip"></p>' +
        '<div class="app-row"><span class="grow">Rather look through everything?</span><button type="button" class="app-btn find-guide">📖 Open the Pond Guide</button></div>';
      var IDX = findIndex(), inp = A.body.querySelector('.find-in'), ul = A.body.querySelector('.find-list'), card = A.body.querySelector('.find-card'), tip = A.body.querySelector('.find-tip'), asks = [], hits = [], answer = null;
      var norm = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0142/g, 'l'); };
      // how well a line fits: the whole name, the start of the name, words in the name, then everything else
      var rank = function (x, q, words) { var n = norm(x.name); return n === q ? 4 : n.indexOf(q) === 0 ? 3 : words.every(function (w) { return n.indexOf(w) >= 0; }) ? 2 : x.g && words.every(function (w) { return (' ' + norm(x.g.kw)).indexOf(' ' + w) >= 0; }) ? 1 : 0; };
      var run = function () {
        var q = norm(inp.value).trim(), words = q.split(/\s+/).filter(Boolean);
        hits = words.length ? IDX.filter(function (x) { var hay = norm(x.name + ' ' + x.desc + ' ' + x.kw); return words.every(function (w) { return hay.indexOf(w) >= 0; }); })
          .map(function (x, i) { return [x, rank(x, q, words), i]; }).sort(function (a, b) { return b[1] - a[1] || a[2] - b[2]; }).map(function (r) { return r[0]; }).slice(0, 14)
          : IDX.slice(0, 8);
        // a whole question ("how do I get free pep"), or a word with a typo: the Guide picks one answer. A name typed as it is stays a name.
        var ans = words.length && answer && !(hits[0] && rank(hits[0], q, words) >= 2) ? answer(inp.value) : null;
        if (ans && (ans.asked || !hits.length)) {
          var byId = function (id) { return IDX.filter(function (x) { return x.g && x.g.id === id; })[0]; }, first = byId(ans.id);
          if (first) hits = [Object.assign({}, first, { ans: ans })].concat(ans.also.map(function (a) { return byId(a.id); }).filter(Boolean));
        }
        var top1 = words.length && hits[0] && hits[0].g ? hits[0] : null;
        card.hidden = !top1;
        if (top1) card.innerHTML = '<img src="' + esc(top1.g.pic) + '" alt=""><div><b>' + esc(top1.ans ? top1.ans.name : top1.name) + '</b><p>' + esc(top1.ans ? top1.ans.text : top1.g.desc) + '</p></div><div class="app-row">' +
          (top1.ans && top1.ans.go.length ? top1.ans.go.map(function (g, i) { return '<button type="button" class="app-btn' + (i ? '' : ' go') + '" data-ans="' + i + '">' + esc(g[0]) + '</button>'; }).join('') + '<button type="button" class="app-btn" data-more="1">Read more</button>'
            : top1.guide ? '<button type="button" class="app-btn go" data-more="1">Read about it</button>' + (top1.g.go ? '<button type="button" class="app-btn" data-go="1">' + esc(top1.g.go[0]) + '</button>' : '')
            : '<button type="button" class="app-btn go" data-open="1">▶ Open</button><button type="button" class="app-btn" data-more="1">Read more</button>') + '</div>';
        // the first questions scroll with the list, so a small window still shows everything
        ul.innerHTML = (words.length || !asks.length ? '' : '<li class="find-ask">' + asks.map(function (t) { return '<button type="button" class="app-btn" data-ask="1">' + esc(t) + '</button>'; }).join('') + '</li>') + hits.map(function (x, i) { return top1 && !i ? '' : '<li><button type="button" data-i="' + i + '"><img src="' + (x.guide ? x.g.pic : ico(x.icon)) + '" alt="" width="28" height="28"><span><b>' + esc(x.name) + '</b><small>' + esc(x.g ? x.g.desc : x.desc) + '</small></span></button></li>'; }).join('');
        ul.hidden = !ul.firstChild;
        tip.textContent = words.length ? (hits.length ? (hits[0].ans && hits[0].ans.asked ? 'Not what you meant? Try one word: drop, wallet, golf…' : hits.length + (hits.length === 1 ? ' match' : ' matches') + '. Enter opens the first one.') : 'Nothing found. Try another word: game, chat, price, mining, wallet…') : 'Popular right now. Type to find anything in the pond.';
      };
      var open = function (x) { if (x) { discoverSecret('find_fren'); x.go(); } };
      ul.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-ask')) { inp.value = b.textContent; run(); } else open(hits[+b.getAttribute('data-i')]); });
      card.addEventListener('click', function (e) {
        var b = e.target.closest('button'), x = hits[0]; if (!b || !x || !x.g) return;
        if (b.hasAttribute('data-ans')) { discoverSecret('find_fren'); openAny(x.ans.go[+b.getAttribute('data-ans')][1]); }
        else if (b.hasAttribute('data-more')) { discoverSecret('find_fren'); guideApp(x.g.to); } else if (b.hasAttribute('data-go')) { discoverSecret('find_fren'); openAny(x.g.go[1]); } else open(x);
      });
      A.body.querySelector('.find-guide').addEventListener('click', function () { guideApp(); });
      A.body.querySelector('.find-form').addEventListener('submit', function (e) {
        e.preventDefault();
        var q = norm(inp.value).trim();
        if (/^format\s*c:?$/.test(q)) { bsod(); return; }
        if (magicWord(q)) return;
        if (mapOn() && /secrets?$/.test(q)) { tip.textContent = 'Try the map. It hangs behind the Golden Foot.'; return; }
        if (mapOn() && /\d{4}|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2}/.test(q)) { mapFind(q, function () { open(hits[0]); }); return; }
        // a question gets its answer first; the button under it goes there
        if (hits[0] && hits[0].ans && hits[0].ans.asked) { var go1 = card.querySelector('.go'); if (go1) go1.focus(); return; }
        open(hits[0]);
      });
      inp.addEventListener('input', run);
      A.run = function (q) { if (q != null) inp.value = q; run(); setTimeout(function () { inp.focus(); }, 30); };
      loadPart('guide').then(function (part) {
        part.guideEntries().forEach(function (g) {
          var x = IDX.filter(function (y) { return norm(y.name) === norm(g.find); })[0];
          if (x) { x.g = g; x.kw += ' ' + g.kw; } else IDX.push({ name: g.name, desc: g.desc, icon: g.icon, kw: g.kw, g: g, guide: true, go: function () { guideApp(g.to); } });
        });
        answer = part.guideAnswer;
        asks = part.guideAsk;
        if (A.host.isConnected) run();
      }, function () {});
    }, 480);
    A.run(q0);
  }

  // Pepe Pictures (the weekly quiz night) has no host yet: its icon plays the "host wanted" ad
  function pepePictures() { for (var k = 0; k < ADS.length; k++) if (ADS[k].file === 'host_wanted.mpg') { adPlayer(k); return; } }
  // a folder window of games: G = [[name, icon (ico name or an emoji), open], ...]
  function gameFolder(id, title, G, tip) {
    openApp(id, title, 'games-folder', function (A) {
      A.body.innerHTML = '<ul class="folder">' + G.map(function (g, i) { var ic = /^[a-z]/.test(g[1]) ? '<img src="' + ico(g[1]) + '" alt="" width="40" height="40">' : '<i class="emo" aria-hidden="true">' + g[1] + '</i>'; return '<li><button type="button" data-i="' + i + '">' + ic + '<span>' + g[0] + '</span></button></li>'; }).join('') + '</ul>' +
        '<p class="bin-tip">' + tip + '</p>';
      A.body.querySelectorAll('.folder button').forEach(function (b) {
        var go = function () { G[+b.getAttribute('data-i')][2](); };
        // Single click opens (desktop used to require double-click, which made FUD/Snake look broken).
        b.addEventListener('click', function () {
          A.body.querySelectorAll('.folder .sel').forEach(function (x) { x.classList.remove('sel'); });
          b.classList.add('sel');
          go();
        });
        b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      });
    }, 520);
  }
  // the ARCADE: games you play alone (the games with frens are on the desktop)
  function gamesFolder() {
    gameFolder('games', 'C:\\Pond\\Arcade', [['🏆 LEADERS', 'leaders', function () { highScores(); }],
      ['FROGAGEDDON', 'pondwars', function () { pondWarsApp(); }], ['YEET THE PEP', 'yeet', function () { yeetApp(); }], ['PEPE SWEEPER', 'pepesweeper', function () { pepeSweeperApp(); }],
      ['FUD Invaders', 'gif-008-still', invaders], ['PEP Snake', 'gif-027-still', snake], ['Pepe Miner', 'pickaxe', minerApp],
      ['Pepe Pictures', 'unclesam', pepePictures]].concat(GOLDHOOK ? [['Pepe Gold Hook', 'goldhook', function () { goldHookApp(); }]] : []),
      'Games you play alone. Click one to open it. 🏆 LEADERS has every top 10. FROGAGEDDON also plays online with a fren. The games with frens sit right on the desktop, the board games are in Start.');
  }
  // BOARD GAMES: with a fren (a link) or against the bot
  function boardsFolder() {
    gameFolder('boards', 'C:\\Pond\\Board Games', [['Chess', '♟️', function () { boardGame('chess', 'Chess'); }], ['Checkers', '⚫', function () { boardGame('checkers', 'Checkers'); }],
      ['Connect Four', '🔴', function () { boardGame('connect4', 'Connect Four'); }], ['Sea Battle', '🚢', function () { boardGame('battleship', 'Sea Battle'); }]],
      'Play the bot, or get a link for a fren.');
  }

  // ---------- Pond TV: a small video player window (YouTube, no-cookie embed, loads only when opened) ----------
  // Pond TV: a CRT set with channel buttons. CH 1 is the Pepecoin film; the next channels are the latest videos of the
  // official channel youtube.com/@pepecoin (data/youtube.json, refreshed by the hourly build); the last one is PEP-TV Ads.
  var TV_FIRST = { id: 'HnfR7KgQqRA', title: 'Pepecoin' };
  function pondTV() {
    var A = openApp('tv', 'Pond TV', 'pond-tv', function (A) {
      A.body.innerHTML = '<div class="crt"><div class="crt-face"><div class="crt-glass"><div class="crt-pic"></div><div class="crt-snow" hidden></div><div class="crt-osd" aria-hidden="true"></div></div>' +
        '<div class="crt-panel"><div class="crt-led" aria-live="polite">CH 01</div>' +
        '<button type="button" class="crt-btn crt-up" aria-label="Next channel">CH ▲</button><button type="button" class="crt-btn crt-dn" aria-label="Previous channel">CH ▼</button>' +
        '<div class="crt-grill" aria-hidden="true"></div><span class="crt-brand" aria-hidden="true">FROGTRON</span></div></div>' +
        '<div class="crt-feet" aria-hidden="true"><i></i><i></i></div></div>' +
        '<div class="app-row"><span class="grow crt-now">Now playing: Pepecoin</span><a class="app-btn crt-yt" target="_blank" rel="noopener">Open on YouTube</a><a class="app-btn" href="https://www.youtube.com/@pepecoin" target="_blank" rel="noopener">@pepecoin</a></div>';
      var pic = A.body.querySelector('.crt-pic'), snow = A.body.querySelector('.crt-snow'), osd = A.body.querySelector('.crt-osd'), led = A.body.querySelector('.crt-led'),
        now = A.body.querySelector('.crt-now'), yt = A.body.querySelector('.crt-yt'), cur = 0, t = 0;
      var CH = [TV_FIRST], ADS_CH = { ads: true, title: 'PEP-TV Ads' };
      var list = function () { return CH.concat([ADS_CH]); };
      var tune = function (k) {
        var L = list(); cur = (k + L.length) % L.length; var c = L[cur], n = ('0' + (cur + 1)).slice(-2);
        led.textContent = 'CH ' + n; osd.textContent = 'CH ' + n;
        clearTimeout(t); snow.hidden = REDUCE; pic.innerHTML = '';
        t = setTimeout(function () {
          snow.hidden = true;
          if (c.ads) {
            pic.innerHTML = '<div class="crt-card"><b>PEP-TV Ads</b><span>Late-night infomercials, recovered from an old VHS.</span><button type="button" class="app-btn">Open the tape folder</button></div>';
            pic.querySelector('button').addEventListener('click', adsFolder);
            now.textContent = 'CH ' + n + ' · PEP-TV Ads'; yt.hidden = true;
          } else {
            pic.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + c.id + '?rel=0&modestbranding=1" title="' + esc(c.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
            now.textContent = 'CH ' + n + ' · ' + c.title + (c.published ? ' (' + c.published + ')' : '');
            yt.hidden = false; yt.href = 'https://youtu.be/' + c.id;
          }
          osd.classList.remove('show'); void osd.offsetWidth; osd.classList.add('show');
        }, REDUCE ? 0 : 450);
      };
      A.body.querySelector('.crt-up').addEventListener('click', function () { tune(cur + 1); });
      A.body.querySelector('.crt-dn').addEventListener('click', function () { tune(cur - 1); });
      tune(0);
      fetch(DATA + 'youtube.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var v = d && d.videos || [];
        CH = [TV_FIRST].concat(v.filter(function (x) { return x && /^[A-Za-z0-9_-]{11}$/.test(x.id) && x.id !== TV_FIRST.id; }).map(function (x) { return { id: x.id, title: String(x.title || 'Pepecoin'), published: x.published }; }));
      }).catch(function () {});
      A.stop = function () { clearTimeout(t); };
    }, 760);
    return A;
  }

  // ---------- Log On: the PEP Games sign-in (Discord or a guest nickname), shared by chat and high scores ----------
  // Discord does not allow its login page inside a frame, so signing in happens on the PEP Games page,
  // which sends the visitor straight back here afterwards.
  // a lookalike letter the names do not take becomes its plain letter (Ᵽ→P, é→e, ｆｒｅｎ→fren) instead of vanishing
  var NICK_MAP = { 'Ᵽ': 'P', 'ᵽ': 'p', '₱': 'P', 'Ꝑ': 'P', 'ꝑ': 'p', 'Ꝓ': 'P', 'ꝓ': 'p', 'Ƥ': 'P', 'ƥ': 'p', 'Ø': 'O', 'ø': 'o', 'Đ': 'D', 'đ': 'd', 'Ħ': 'H', 'ħ': 'h', 'Ŧ': 'T', 'ŧ': 't', 'Ɨ': 'I', 'ɨ': 'i', 'Ƀ': 'B', 'ƀ': 'b', 'ß': 'ss', 'Æ': 'AE', 'æ': 'ae', 'Œ': 'OE', 'œ': 'oe', 'Þ': 'Th', 'þ': 'th', 'Ð': 'D', 'ð': 'd', 'ı': 'i' };
  function foldNick(v) {
    return Array.from(String(v || '')).map(function (c) {
      if (/[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]/.test(c)) return c;
      if (NICK_MAP[c]) return NICK_MAP[c];
      var d = ''; try { d = c.normalize('NFKD').replace(/[̀-ͯ]/g, ''); } catch (e) {}
      return /^[A-Za-z0-9]+$/.test(d) ? d : c;
    }).join('');
  }
  function whoAmI() {
    var s = anySession(); if (!s || !s.user) return null;
    var d = discordOf(s.user);
    var nick = ''; try { nick = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
    return { discord: d.linked, name: d.name || nick || 'guest' };
  }
  function signInHref() { return BASE + 'games/?login=1&back=' + encodeURIComponent(location.pathname + location.search.replace(/[?&]signedin=1/, '')); }
  // Fren Passport: all durable player data comes from the server. The catalog
  // contains labels and hints only; it never awards anything.
  // The last snapshot stays in memory for the same Discord user, so the Avatar Maker can show the saved
  // look and refresh the Passport after a save without asking the server again.
  var passportCache = null; // { userId, state, catalog, opts }
  var PP_CATALOG = 'passport-catalog.json?v=20270102stamps';
  function passportCss() {
    if (!document.getElementById('fren-passport-css')) {
      document.head.appendChild(el('link', {id:'fren-passport-css',rel:'stylesheet',href:'passport.css?v=20270102stamps'}));
    }
  }
  // ?beta=fren test preview: while the passport functions are not on the server yet (or the tester is not
  // signed in with Discord), the Passport and the Avatar Maker run on a local copy kept in this browser only.
  // Nothing is sent to the server and no stamp is real; the Passport says so at the top.
  var FREN_LOCAL = 'pondos-fren-preview';
  var FREN_TEST_LOCAL = 'pondos-fren-owner-sandbox-v1:';
  var frenMissing = function (err) { return /PGRST202|could not find the function|does not exist/i.test((err && err.message) || ''); };
  function frenTestKey() {
    var s = sbSession();
    return FREN_TEST_LOCAL + (s && s.discord && s.userId ? s.userId : 'no-owner');
  }
  // The existing Frog Mail owner RPC checks games.owners on the server.
  // Never infer ownership from a URL, localStorage, or a client-supplied Discord ID.
  function frenTestAuthorize() {
    var s = sbSession();
    if (!s || !s.discord || !s.userId)
      return Promise.reject(new Error('Log on with the owner Discord account to use the test sandbox.'));
    return rpc('gry_letters', { p_limit: 1 }).then(function (j) {
      if (!j || !Array.isArray(j.letters)) throw new Error('Only the verified PondOS owner can use this sandbox.');
      return s;
    }, function () { throw new Error('Owner verification failed. Check your Discord login and try again.'); });
  }
  function frenLocal(v) {
    var key = FREN_TEST ? frenTestKey() : FREN_LOCAL;
    try {
      if (v) localStorage.setItem(key, JSON.stringify(v));
      return JSON.parse(localStorage.getItem(key) || 'null') || {};
    } catch (e) { return v || {}; }
  }
  function frenPreview(name, args) {
    var L = frenLocal(), now = new Date().toISOString();
    if (!L.since) { L.since = now; frenLocal(L); }
    if (name === 'gry_passport_avatar_save') {
      var first = !L.first_avatar;
      L.avatar = { schema_version: 2, bg: args.p_bg, clothing: args.p_clothing, mouth: args.p_mouth, eyes: args.p_eyes, hat: args.p_hat, accessory: args.p_accessory, special: args.p_special };
      if (first) L.first_avatar = now;
      frenLocal(L);
      return { preview: true, avatar: L.avatar, badge: { id: 'first_avatar', earned_at: L.first_avatar, new: first } };
    }
    if (name === 'gry_passport_discover' && FREN_TEST) {
      var id = String(args.p_secret || '');
      var allowed = ['wrong_frog','why_tho','magic_word','bsod_fren','midnight_fren','nerd_alert','bali_dreamer',
        'happy_fren','born_to_fren','find_fren','address_check'];
      if (allowed.indexOf(id) < 0) return {};
      L.secrets = Array.isArray(L.secrets) ? L.secrets : [];
      var old = L.secrets.some(function (x) { return x.id === id; });
      if (!old) L.secrets.push({ id: id, discovered_at: now });
      frenLocal(L);
      return { id: id, new: !old, discovered_at: now };
    }
    if (name === 'gry_passport_state') {
      var me = whoAmI(), badges = FREN_TEST && Array.isArray(L.achievements) ? L.achievements.slice() : [];
      if (L.first_avatar && !badges.some(function (x) { return x.id === 'first_avatar'; }))
        badges.push({ id: 'first_avatar', title: 'Fresh Fren', earned_at: L.first_avatar });
      return { signed_in: true, preview: true, nickname: (me && me.name) || 'Test fren', member_since: L.since, yeet_best: null,
        achievements: badges, secrets: FREN_TEST && Array.isArray(L.secrets) ? L.secrets.slice() : [],
        items: [], progress: {}, avatar: L.avatar || null, test_all_unlocked: FREN_TEST && !!L.all_unlocked };
    }
    return {};
  }
  // In owner test mode passport calls are ALWAYS local: no server award/save/discover RPC is reachable.
  // In ordinary beta mode preserve the existing fallback until migrations launch.
  function frenRpc(name, args) {
    var s = sbSession();
    if (!FREN_BETA) return rpc(name, args);
    if (FREN_TEST) return frenTestAuthorize().then(function () { return frenPreview(name, args || {}); });
    if (!s || !s.discord) return Promise.resolve(frenPreview(name, args));
    return rpc(name, args).catch(function (err) { if (frenMissing(err)) return frenPreview(name, args); throw err; });
  }
  function frenTestChange(action, id) {
    return frenTestAuthorize().then(function () {
      var d = passportMine();
      if (!d || !d.catalog || !d.opts) throw new Error('Open the Passport again to load the test catalog.');
      var L = frenLocal(), now = new Date().toISOString();
      var badges = d.catalog.achievements || [], secrets = d.catalog.secrets || [];
      var badge = badges.find(function (x) { return x.id === id && x.id !== 'bali'; });
      var secret = secrets.find(function (x) { return x.id === id; });
      if (action === 'reset') {
        localStorage.removeItem(frenTestKey());
      } else if (action === 'all') {
        L.all_unlocked = !L.all_unlocked;
        frenLocal(L);
      } else {
        if (action === 'avatar') {
          var av = (d.opts.options.special || []).find(function (x) { return x.id === id && x.unlock; });
          if (!av) throw new Error('Choose a special avatar.');
          id = av.unlock;
          badge = badges.find(function (x) { return x.id === id && x.id !== 'bali'; });
          secret = secrets.find(function (x) { return x.id === id; });
          action = badge ? 'stamp' : 'secret';
        }
        if (action === 'stamp' && badge) {
          L.achievements = Array.isArray(L.achievements) ? L.achievements : [];
          if (!L.achievements.some(function (x) { return x.id === id; }))
            L.achievements.push({ id: id, title: badge.title || id, earned_at: now });
          frenLocal(L);
        } else if (action === 'secret' && secret) {
          L.secrets = Array.isArray(L.secrets) ? L.secrets : [];
          if (!L.secrets.some(function (x) { return x.id === id; }))
            L.secrets.push({ id: id, discovered_at: now });
          frenLocal(L);
        } else throw new Error('Unknown test reward.');
      }
      return passportLoad(sbSession()).then(function () {
        if (apps.passport && apps.passport.render) apps.passport.render();
      });
    });
  }
  // one read: the server snapshot, plus two static files from this site (labels and avatar parts)
  function passportLoad(session) {
    return Promise.all([
      frenRpc('gry_passport_state', {}),
      fetch(PP_CATALOG).then(function (r) { if (!r.ok) throw new Error('catalog'); return r.json(); }).catch(function () { return null; }),
      avatarOptions().catch(function () { return null; }),
      wpStats(null)
    ]).then(function (r) {
      if (r[0] && r[3] && !r[0].preview) r[0].wp_stats = r[3];
      if (r[0] && r[0].signed_in) passportCache = { userId: session ? session.userId : 'preview', preview: !!r[0].preview, state: r[0], catalog: r[1], opts: r[2] };
      return r[0];
    });
  }
  function passportMine() {
    var s = sbSession();
    if (FREN_TEST) return s && s.discord && passportCache && passportCache.preview && passportCache.userId === s.userId ? passportCache : null;
    if (FREN_BETA && passportCache && passportCache.preview) return passportCache;
    return s && s.discord && passportCache && passportCache.userId === s.userId ? passportCache : null;
  }
  // another fren's passport, read only (games/supabase/update_passport_public.sql): the server answers only
  // a fren logged on with Discord, and never sends the owner's progress counters. No local preview here:
  // what you see of somebody else is always what the server has.
  var FREN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function passportOf(id) {
    return Promise.all([
      rpc('gry_passport_public', { p_user: id }),
      fetch(PP_CATALOG).then(function (r) { if (!r.ok) throw new Error('catalog'); return r.json(); }).catch(function () { return null; }),
      avatarOptions().catch(function () { return null; }),
      wpStats(id)
    ]).then(function (r) { var st = r[0] || {}; if (r[3]) st.wp_stats = r[3]; return { userId: id, state: st, catalog: r[1], opts: r[2] }; });
  }
  // Pepe Guesser records for the Passport (games/supabase/update_wheres_pepe_hall_of_fame.sql): Days at #1 and the
  // longest guessing streak, worked out by the server. Discord frens only; null when the migration is not there yet.
  function wpStats(id) {
    var s = sbSession();
    if (FREN_TEST || !s || !s.discord) return Promise.resolve(null);
    return rpc('gry_wp_stats', { p_user: id || null }).then(function (v) { return v && v.found ? v : null; }, function () { return null; });
  }

