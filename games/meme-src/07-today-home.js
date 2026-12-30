  // ---------- "Today in the pond": the daily Pepe Guesser right on the first screen (home page only) ----------
  if (mainEl && PAGE === 'index') (function () {
    var ctas = document.querySelector('.ctas'); if (!ctas) return;
    // December (owner, 2026-12-07): the home page is a Pepmas page. PEPMAS is the main button and the first card,
    // Pepe Guesser moves to one line under it, the whole window goes festive (meme.css .pm-home)
    var PM_HOME = Date.now() >= Date.UTC(2026, 11, 1, 23) && Date.now() < Date.UTC(2027, 0, 1, 11);
    var card;
    if (PM_HOME) {
      document.documentElement.classList.add('pm-home');
      var heroHost = ctas.closest('.win-host'); if (heroHost) heroHost.classList.add('pm-hero-win');
      // the falling dots: a layer of their own that slides as a whole, instead of repainting the window on every frame (27 Dec 2026)
      var fallIn = ctas.closest('.win-body.hero'); if (fallIn) fallIn.appendChild(el('i', { class: 'pm-fall', 'aria-hidden': 'true' }));
      ctas.innerHTML = '<button type="button" class="btn go pm-cta">\ud83c\udf81 Open PEPMAS \u2192</button>' +
        '<a class="btn" href="which-pepecoin.html#compare">What\u2019s this Pepe? \u2192</a>' +
        '<button type="button" class="btn pm-explore">\ud83e\udded Exploring</button>';
      ctas.querySelector('.pm-cta').addEventListener('click', function () { welcomeApp(); });
      ctas.querySelector('.pm-explore').addEventListener('click', function () {
        var ex = null; wins.forEach(function (w) { if (/^Exploring/.test(w.title)) ex = w; });
        if (ex) { setState(ex, 'open'); focusW(ex); reveal(ex); } else location.href = '#ex-h';
      });
      var lights = ''; for (var li = 0; li < 18; li++) lights += '<i></i>';
      card = el('div', { class: 'pm-card', role: 'region', 'aria-label': 'Pepmas today' },
        (NYE ? nyeFuse() : '<div class="pm-card-lights" aria-hidden="true">' + lights + '</div>') +
        '<img class="pm-card-santa" src="' + PM_PIC + '" alt="' + PM_ALT + '" width="104" height="101">' +
        '<div class="pm-card-txt"><p class="pm-card-k">\u2726 Pepmas Drop<span class="pm-day"></span> \u2726</p>' +
        '<b class="pm-card-t">Free PEP for the whole pond, every day</b>' +
        '<span class="pm-card-line">1,350,000 PEP from 2 to 31 December. Paste a PEP address, press Join, done. No sign-up.</span>' +
        '<span class="pm-card-live" hidden></span></div>' +
        '<div class="pm-card-go"><button type="button" class="btn go pm-grab">\ud83e\ude82 Grab today\u2019s PEP \u2192</button>' +
        '<a class="pm-card-all" href="' + BASE + 'pepmas/" target="_blank" rel="noopener">Every payout \u2197</a></div>' +
        '<p class="pm-also"><button type="button" class="pm-wp">\ud83d\udd0e Also today: Pepe Guesser</button> <span class="tp-stats"></span></p>');
      ctas.parentNode.insertBefore(card, ctas.nextSibling);
      card.querySelector('.pm-grab').addEventListener('click', function () { lanParty(); });
      card.querySelector('.pm-wp').addEventListener('click', function () { wheresPepe(); });
      setTimeout(function () {
        var live = card.querySelector('.pm-card-live'), dayEl = card.querySelector('.pm-day'), drop = null, pmS = null;
        var paintLive = function () {
          var bits = [];
          if (drop) {
            var left = Date.parse(drop.closes_at) - Date.now();
            bits.push('Today\u2019s gift: <b>' + dropPep(drop.pool) + ' PEP</b> shared by everyone who joins');
            bits.push('<b>' + drop.entries + '</b> ' + (drop.entries === 1 ? 'fren' : 'frens') + ' in');
            if (left > 0) bits.push('closes in <b>' + dropLeft(left) + '</b>');
          }
          if (pmS && Number(pmS.sent) > 0) bits.push('\ud83c\udf84 ' + dropPep(pmS.sent) + ' of 1,350,000 PEP sent');
          live.innerHTML = bits.join(' \u00b7 '); live.hidden = !bits.length;
        };
        wpRpc('gry_gdrop_state').then(function (st) { drop = st && st.drop || null; paintLive(); }, function () {});
        pepmasStats().then(function (d) {
          pmS = d && d.days ? d : null;
          if (pmS) pmS.days.forEach(function (x, i) { if (String(x.day) === String(pmS.today)) dayEl.textContent = ' \u00b7 day ' + (i + 1) + ' of ' + pmS.days.length; });
          paintLive();
        }, function () {});
        every(30000, function () { if (!document.hidden && drop) paintLive(); });
      }, 0);
    } else {
      card = el('div', { class: 'today-pond', role: 'region', 'aria-label': 'Today in the pond' },
        '<img src="img/wp-pepe.webp" alt="" width="64" height="60"><div><b>Today in the pond: Pepe Guesser</b>' +
        '<span class="tp-line">A new photo every day. Find Pepe on the map in 2 minutes and get some free PEP.</span><span class="tp-stats"></span></div>' +
        '<button type="button" class="btn go tp-play">Play today\u2019s photo \u2192</button>');
      ctas.parentNode.insertBefore(card, ctas.nextSibling);
      card.querySelector('.tp-play').addEventListener('click', function () { wheresPepe(); });
    }
    // "Click around": the pond is more than one page. Five big doors right under today's game.
    var doors = el('div', { class: 'pond-do', role: 'group', 'aria-label': 'Things to do in the pond' }, '<p>Click, check, search. It is a whole pond in here:</p>');
    // rows (owner, 1 Dec 2026): Pond King | Pond Curling, Gazette | Bulletin, LAN Party | PEP Spotted, LEADERS | Find
    [['newspaper-still', 'Read the Gazette', 'The pond\u2019s own newspaper', function () { frogMail('gz'); }],
      ['gif-085-still', 'Drop by the LAN Party', 'Say gm in the chat', function () { lanParty(); }],
      ['mentioned', 'PEP Spotted', 'Pepecoin in the wild, tips for finders', function () { pepSpotted(); }],
      ['leaders', 'See the LEADERS', 'Every top 10 in one place', function () { highScores(); }],
      ['search', 'Find anything', 'Games, pages, tools', function () { finder(); }]].forEach(function (d) {
      var b = el('button', { type: 'button', class: 'pd-door' }, '<img src="' + ico(d[0]) + '" alt="" width="36" height="36" loading="lazy"><span><b>' + d[1] + '</b><small>' + d[2] + '</small></span>');
      b.addEventListener('click', d[3]);
      doors.appendChild(b);
    });
    card.parentNode.insertBefore(doors, card.nextSibling);
    // The Great Book of Pond Awareness (owner, 23 Dec 2026): the first door, for whoever does not know where to start
    var bookDoor = el('button', { type: 'button', class: 'pd-door pd-book' }, '<img src="img/gm-041.webp" alt="" width="84" height="56"><span><b>New here? Open the Great Book</b><small>(Almost) everything in the pond, explained</small></span>');
    bookDoor.addEventListener('click', function () { guideApp(); });
    // One way into the book on this page (owner, 23 Dec 2026): this door until Lily's event ends, from 26 December the card
    // with the gm GIF in the top right corner (#gm-fig, index.html)
    var gmFig = document.getElementById('gm-fig'), gmOn = !!gmFig && !gmFig.hidden;
    if (gmFig) gmFig.addEventListener('click', function (e) { e.preventDefault(); guideApp(); });
    if (!gmOn) doors.insertBefore(bookDoor, doors.children[1] || null);
    // one column (phones, narrow windows): the strip with the card lies far below, so it moves up, over the doors
    else if (gmFig.getBoundingClientRect().top > doors.getBoundingClientRect().top + 60) { gmFig.classList.add('gm-up'); doors.parentNode.insertBefore(gmFig, doors); }
    // POND KING: whoever opens the pond meets the frog on the throne (and a link straight to the duel)
    var cards = doors;   // the gadget card goes after these doors on a phone
    var kingDoor = el('button', { type: 'button', class: 'pd-door pd-king' }, '<img src="' + ico('pond-king') + '" alt="" width="36" height="36" loading="lazy"><span><b>Challenge the Pond King</b><small>Rock, paper, scissors for the throne</small></span>');
    kingDoor.addEventListener('click', function () { pondKingApp(); });
    doors.insertBefore(kingDoor, doors.children[gmOn ? 1 : 2] || null);
    var curlDoor = el('button', { type: 'button', class: 'pd-door pd-king pd-curl' }, '<img src="' + ico('curling') + '" alt="" width="36" height="36" loading="lazy"><span><b>Pond Curling</b><small>Slide a frog, 3 rounds, play anytime</small></span>');
    curlDoor.addEventListener('click', function () { curlingApp(); });
    doors.insertBefore(curlDoor, kingDoor.nextSibling);
    var boardDoor = el('button', { type: 'button', class: 'pd-door pd-king' }, '<img src="' + ico('bulletin') + '" alt="" width="36" height="36" loading="lazy"><span><b>Pond Bulletin</b><small>Duels, results and pond news</small></span>');
    boardDoor.addEventListener('click', function () { bulletinApp(); });
    doors.insertBefore(boardDoor, doors.children[gmOn ? 4 : 5] || null);   // after the Gazette
    // the curling door counts what waits for you, or the open challenges
    setTimeout(function () {
      var small = curlDoor.querySelector('small'), say = function (t) { if (t) small.textContent = t; };
      rpc('gry_curl_open', { p_limit: 30 }).then(function (list) {
        var n = (list || []).filter(function (c) { return !c.mine && (!c.invitee || c.for_me); }).length;
        say(n ? n + (n === 1 ? ' challenge' : ' challenges') + ' waiting for a fren' : '');
      }, function () {});
    }, 0);
    setTimeout(function () {
      rpc('gry_bulletin', { p_limit: 20 }).then(function (b) {
        var n = (b && b.open || []).length; pondOpenN = n; gadgetCount();
      }, function () { boardDoor.hidden = true; });
    }, 0);
    if (location.hash === '#king') setTimeout(function () { pondKingApp(); }, 0);
    var wph = /^#wp(?:=([0-9]{1,6})-([0-9]{1,4}))?$/.exec(location.hash);   // Pepe Guesser, or a fren's dare: #wp=<photo no.>-<points>
    if (wph) setTimeout(function () { wheresPepe(wph[1] ? { num: +wph[1], pts: Math.min(5000, +wph[2]) } : null); }, 0);
    var fg = /^#frog=([A-HJ-NP-Z2-9]{6,8})$/i.exec(location.hash);   // a FROGAGEDDON online invite: #frog=<room code>
    if (fg) setTimeout(function () { pondWarsApp(fg[1].toUpperCase()); }, 0);
    var lh = /^#lilies(?:=([0-9a-f-]{36}))?$/i.exec(location.hash);   // a shared challenge: #lilies=<id>
    if (lh) setTimeout(function () { liliesApp(lh[1]); }, 0);
    var ch = /^#curling(?:=([0-9a-f-]{36}))?$/i.exec(location.hash);   // a shared challenge or a match: #curling=<id>
    if (ch) setTimeout(function () { curlingApp(ch[1]); }, 0);
    var gh = /^#golf(?:=([0-9a-f-]{36}))?$/i.exec(location.hash);   // a shared Pond Golf challenge: #golf=<round id>
    if (gh) setTimeout(function () { golfApp(gh[1]); }, 0);
    var bsh = /^#bros=([0-9a-f]{12})$/i.exec(location.hash);   // a Pepe Bros shadow race: #bros=<shadow id>
    if (bsh) setTimeout(function () { brosOpen(bsh[1].toLowerCase()); }, 0);
    var gdh = /^#guide(?:=([a-z0-9]{2,20}))?$/.exec(location.hash);   // the Pond Guide, or one page of it: #guide=drop
    if (gdh) setTimeout(function () { guideApp(gdh[1]); }, 0);
    if (location.hash === '#wallpapers') setTimeout(function () { wallsApp(); }, 0);
    if (location.hash === '#bulletin') setTimeout(function () { bulletinApp(); }, 0);
    if (location.hash === '#pepstation') setTimeout(function () { pepstationApp(); }, 0);   // legacy shortcut
    if (location.hash === '#spotted') setTimeout(function () { pepSpotted(); }, 0);
    var cah = /^#frenarcade(?:=([0-9]{1,6}|send))?$/.exec(location.hash);   // the Community Arcade, a game in it, or the form: #frenarcade=12
    if (cah && CA_ON) setTimeout(function () { communityArcade(cah[1]); }, 0);
    if (location.hash === '#pepegochi') setTimeout(function () { pepegochiApp(); }, 0);   // back from a Discord sign-in started in PEPEGOCHI.EXE
    var adh = /^#ad=([a-z0-9_]{2,40}\.mpg)$/.exec(location.hash);   // a shared PEP-TV ad: #ad=pepmas_eve_premium.mpg
    if (adh) setTimeout(function () { var i = adByFile(adh[1]); if (i >= 0) adPlayer(i); else adsFolder(); }, 0);
    var gzh = /^#gazette(?:=([0-9]{1,4}))?$/.exec(location.hash);   // a shared issue: #gazette=11
    if (gzh) setTimeout(function () { frogMail(gzh[1] ? 'gz' + gzh[1] : 'gz'); }, 0);
    var rfh = /^#pondvote(?:=([0-9]{1,6}|arcade))?$/.exec(location.hash);   // a ballot in Frog Mail: #pondvote=3
    if (rfh) setTimeout(function () { frogMail('votes' + (rfh[1] ? '=' + rfh[1] : '')); }, 0);
    setTimeout(function () {
      var tk = null; try { tk = localStorage.getItem('pk-token'); } catch (e) {}
      rpc('gry_pk_state', { p_token: tk }).then(function (st) {
        var k = st && st.king; if (!k) return;
        kingDoor.querySelector('b').textContent = k.you ? 'You rule the pond \ud83d\udc51' : 'Dethrone ' + k.nick;
        kingDoor.querySelector('small').textContent = k.you ? 'Defended ' + k.defenses + (k.defenses === 1 ? ' time' : ' times') + '. Check your throne'
          : st.cooldown ? (st.cooldown.won || st.cooldown.network ? 'Next duel ' : 'Still bruised \ud83e\ude79 Next duel ') + 'at ' + new Date(st.cooldown.next_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'Holds the throne: ' + k.defenses + (k.defenses === 1 ? ' defence' : ' defences') + '. One duel every 4 h';
        // the POND KING gadget: a small game window right on the desktop (a card in the page on a phone)
        pondKingGadget(cards, !k.you && !!st.cooldown);
        pondNews(st);
      }, function () { kingDoor.hidden = true; });   // until update_pond_king.sql runs, the door stays out of the way
    }, 0);
    var stats = card.querySelector('.tp-stats'), bits = [];
    var paint = function () { stats.textContent = bits.filter(Boolean).join(' \u00b7 '); };
    setTimeout(function () {   // after the rest of this file has set up the Supabase address
      rpc('gry_wp_count').then(function (c) { if (c && c.players) { bits[0] = '\ud83d\udc38 ' + c.players + (c.players === 1 ? ' player' : ' players') + ' today'; paint(); } }, function () {});
      rpc('gry_wp_top', { p_scope: 'day' }).then(function (rows) { var lead = (rows || []).filter(function (x) { return !x.hidden; })[0]; if (lead) { bits[1] = '🏆 ' + lead.nick + ' leads with ' + Number(lead.points).toLocaleString('en-US'); paint(); } }, function () {});
    }, 0);
    // ---------- December, computer screens (owner, 2026-12-07): "layout B" ----------
    // The whole top is the Pepmas scene (title on the left, Pepe and today's gift on the right), then three columns:
    // the games with live lines, the chat and the Pepmas lights, Lily's event and how to join. No GIF memes until
    // Pepmas ends. Phones and small windows keep the layout above (the card and the doors).
    if (PM_HOME && innerWidth >= 1100) (function () {
      var heroBody = ctas.closest('.win-body') || ctas.closest('.hero'); if (!heroBody) return;
      var copy = ctas.closest('.hero-copy'), lily = heroBody.querySelector('#pepmas'), launch = heroBody.querySelector('.win-launch');
      document.documentElement.classList.add('pm-desk');
      var bulbs = ''; for (var bi = 0; bi < 18; bi++) bulbs += '<i></i>';
      var desk = el('div', { class: 'pmd' },
        '<div class="pmd-top' + (gmOn ? ' has-gm' : '') + '"><div class="pmd-scene">' + (NYE ? nyeFuse() : '<div class="pm-card-lights" aria-hidden="true">' + bulbs + '</div>') + '<div class="pmd-left"></div>' +
          '<div class="pmd-right"><img class="pmd-santa" src="' + PM_PIC + '" alt="' + PM_ALT + '" width="200" height="195">' +
          '<div class="pmd-gift"><p class="pmd-k">✦ Pepmas Drop<span class="pmd-day"></span> ✦</p><p class="pmd-t">HAPPY<br>' + (NYE ? '2027' : 'PEPMAS') + '</p>' +
          '<p class="pmd-line"><b class="pmd-pool">Free PEP</b> today<span class="pmd-n"></span></p>' +
          '<div class="pmd-clock" hidden><small>TODAY’S DROP CLOSES IN</small><b>--:--:--</b></div>' +
          '<button type="button" class="pmd-grab">🪂 Grab today’s PEP →</button><a class="pmd-all" href="' + BASE + 'pepmas/" target="_blank" rel="noopener">Every payout ↗</a></div></div></div></div>' +
        (gmOn ? '' : '<button type="button" class="pmd-book"><img src="img/gm-041.webp" alt="" width="108" height="72"><span><b>The Great Book of Pond Awareness</b><small>First time here? Every game, tool and odd little icon, explained. (Almost) everything.</small></span><em>Open the book →</em></button>') +
        '<div class="pmd-cols"><section class="pmd-box"><h2 class="pmd-h">🎮 Play in the pond</h2><div class="pmd-games"></div></section>' +
          '<div class="pmd-side"><section class="pmd-box pmd-chat"><h2 class="pmd-h">💬 Live in the pond<span class="pmd-on"></span></h2><ul class="pmd-msgs"><li class="pmd-wait">Listening to the pond…</li></ul>' +
            '<p class="pmd-chat-f"><span>Say gm, no sign-up</span><button type="button" class="pmd-lan">Open LAN Party →</button></p></section>' +
            '<section class="pmd-box pmd-cal"><h2 class="pmd-h">' + PM_ICON + ' Pepmas lights<span class="pmd-sent"></span></h2><div class="pmd-bulbs"></div></section></div>' +
          '<div class="pmd-side pmd-lily"><section class="pmd-box pmd-how"><h2 class="pmd-h">🎁 How to join</h2><ol>' +
            '<li><b>Get a PEP address.</b> It starts with P. <a href="wallets.html#wl-h">No wallet? Get one</a></li>' +
            '<li><b>Open today’s drop</b> in LAN Party, paste the address, press Join.</li>' +
            '<li><b>Wait for the timer.</b> It ends at ' + (Date.now() >= Date.UTC(2026, 11, 30, 23) ? '11:00 UTC on 1 January' : '23:00 UTC') + '. Everyone who joined gets an equal share, usually soon after, sometimes a few hours later.</li></ol>' +
            '<p>Free. No sign-up. Never a seed phrase.</p></section></div></div>');
      heroBody.insertBefore(desk, heroBody.firstChild);
      var left = desk.querySelector('.pmd-left');
      ['.badges', 'h1', '.lede'].forEach(function (q) { var n = copy.querySelector(q); if (n) left.appendChild(n); });
      left.appendChild(ctas);
      if (lily) desk.querySelector('.pmd-lily').insertBefore(lily, desk.querySelector('.pmd-how'));
      if (gmOn) desk.querySelector('.pmd-top').appendChild(gmFig);   // top right, seen without scrolling (owner, 23 Dec 2026)
      if (launch) desk.appendChild(launch);
      if (!gmOn) desk.querySelector('.pmd-book').addEventListener('click', function () { guideApp(); });
      desk.querySelector('.pmd-grab').addEventListener('click', function () { lanParty(); });
      desk.querySelector('.pmd-lan').addEventListener('click', function () { lanParty(); });
      // the games, with a live line each
      var gb = desk.querySelector('.pmd-games');
      var game = function (icon, name, sub, go) {
        var b = el('button', { type: 'button', class: 'pmd-game' }, '<img src="' + ico(icon) + '" alt="" width="44" height="44" loading="lazy"><b>' + name + '</b><small>' + sub + '</small><span class="pmd-live"></span>');
        b.addEventListener('click', go); gb.appendChild(b);
        return b.querySelector('.pmd-live');
      };
      // order (owner, 17 Dec 2026): the Gazette first, LAN Party next to it, Pond King third, then the rest
      // the Gazette belongs here too (owner, 7 Dec 2026); the live line says when there is something new to read
      var lvGz = game('newspaper-still', 'The Pond Gazette', 'The pond\u2019s own newspaper', function () { frogMail('gz'); lvGz.textContent = ''; });
      if (!mailRead()) lvGz.textContent = '📰 New to read';
      var lvLan = game('gif-085-still', 'LAN Party', 'The chat: say gm', function () { lanParty(); });
      var lvKing = game('pond-king', 'Pond King', 'Rock, paper, scissors for the throne', function () { pondKingApp(); });
      var lvWp = game('wheres-pepe', 'Pepe Guesser', 'A new photo every day: find Pepe on the map', function () { wheresPepe(); });
      var lvCurl = game('curling', 'Pond Curling', 'Slide a frog, 3 rounds, play anytime', function () { curlingApp(); });
      var lvGolf = game('golf', 'Pond Golf', '3 new holes every day', function () { golfApp(); });
      setTimeout(function () {
        rpc('gry_golf_board', {}).then(function (b) {
          if (b && b.top && b.top[0]) lvGolf.textContent = '⛳ ' + b.top[0].nick + ' leads with ' + b.top[0].strokes;
          else if (b) lvGolf.textContent = '⛳ New course: nobody played yet';
        }, function () {});
      }, 0);
      game('mentioned', 'PEP Spotted', 'Pepecoin in the wild, tips for finders', function () { pepSpotted(); });
      if (CA_ON) game('fren-arcade', 'Community Arcade', 'Games made by frens', function () { communityArcade(); });
      game('pepaint', 'PEPaint', 'Draw and guess with frens', function () { drawGuess(); });
      game('bulletin', 'Pond Bulletin', 'Duels, results and pond news', function () { bulletinApp(); });
      var dropD = null, clockB = desk.querySelector('.pmd-clock'), clockT = clockB.querySelector('b');
      var two = function (n) { return String(n).padStart(2, '0'); };
      var tick = function () {
        if (!dropD) return;
        var ms = Date.parse(dropD.closes_at) - Date.now();
        if (ms <= 0) { clockB.hidden = true; return; }
        var sec = Math.floor(ms / 1000); clockB.hidden = false;
        clockT.textContent = two(Math.floor(sec / 3600)) + ':' + two(Math.floor(sec % 3600 / 60)) + ':' + two(sec % 60);
      };
      setInterval(function () { if (!document.hidden) tick(); }, 1000);
      setTimeout(function () {
        wpRpc('gry_gdrop_state').then(function (st) {
          dropD = st && st.drop || null; if (!dropD) return;
          desk.querySelector('.pmd-pool').textContent = dropPep(dropD.pool) + ' PEP';
          desk.querySelector('.pmd-n').textContent = ' · ' + dropD.entries + (dropD.entries === 1 ? ' fren' : ' frens') + ' in';
          tick();
        }, function () {});
        pepmasStats().then(function (d) {
          if (!d || !d.days) return;
          var di = 0, cal = d.days.map(function (x, i) {
            var now = String(x.day) === String(d.today), past = !now && String(x.day) < String(d.today);
            if (now) di = i + 1;
            return '<span class="' + (now ? 'now' : past ? 'past' : '') + '" title="' + Number(String(x.day).slice(8, 10)) + ' Dec' + (Number(x.frens) ? ': ' + x.frens + ' frens' : '') + '"><i></i>' + Number(String(x.day).slice(8, 10)) + '</span>';
          }).join('');
          desk.querySelector('.pmd-bulbs').innerHTML = cal;
          if (di) desk.querySelector('.pmd-day').textContent = ' · day ' + di + ' of ' + d.days.length;
          if (Number(d.sent) > 0) desk.querySelector('.pmd-sent').textContent = ' · ' + dropPep(d.sent) + ' PEP sent';
        }, function () {});
        rpc('gry_wp_count').then(function (c) { if (c && c.players) lvWp.textContent = '🐸 ' + c.players + (c.players === 1 ? ' player' : ' players') + ' today'; }, function () {});
        var tk = null; try { tk = localStorage.getItem('pk-token'); } catch (e) {}
        rpc('gry_pk_state', { p_token: tk }).then(function (st) { var k = st && st.king; if (k) lvKing.textContent = k.you ? '👑 You hold the throne' : '👑 ' + k.nick + ' holds the throne'; }, function () {});
        rpc('gry_curl_open', { p_limit: 30 }).then(function (list) {
          var n = (list || []).filter(function (c) { return !c.mine && (!c.invitee || c.for_me); }).length;
          if (n) lvCurl.textContent = '🥌 ' + n + (n === 1 ? ' challenge waiting' : ' challenges waiting');
        }, function () {});
        // the chat: the last few lines, read only; refreshed every minute while the page is in view
        var msgs = desk.querySelector('.pmd-msgs'), onEl = desk.querySelector('.pmd-on');
        // a challenge button in the preview works like the one in LAN Party
        msgs.addEventListener('click', function (e) {
          var cb = e.target.closest('.lan-curl'); if (!cb) return;
          if (cb.getAttribute('data-pep')) { var pl = cb.closest('li'), pb = pl && pl.querySelector('b'); pepDuelOpen(+cb.getAttribute('data-pep').split(':')[0], +cb.getAttribute('data-pep').split(':')[1], pb ? pb.textContent.replace(' ✓', '') : ''); }
          else if (cb.getAttribute('data-bros')) brosOpen(cb.getAttribute('data-bros'));
          else if (cb.getAttribute('data-golf')) golfApp(cb.getAttribute('data-golf'));
          else if (cb.getAttribute('data-table')) gameTable('table', cb.getAttribute('data-table'));
          else if (cb.getAttribute('data-curl')) curlingApp(cb.getAttribute('data-curl'));
        });
        // only what is new since the last look (12 Dec 2026): the first call loads the last messages, later calls ask
        // for messages after the newest one kept here, so a quiet minute costs a few bytes instead of 50 messages
        var chatKept = [], chatMax = 0;
        var loadChat = function () {
          if (document.hidden) return;
          chatRpc('gry_lobby_chat', { p_after: chatMax, p_visitor: visitorId() }).then(function (r) {
            if (!r) return;
            if (r.online != null) { crowdFrom(r.online); onEl.textContent = ' · ' + r.online + ' online'; lvLan.textContent = '🟢 ' + r.online + ' online'; }
            var gone = {}; (r.hidden || []).forEach(function (id) { gone[id] = 1; });
            chatKept = chatKept.filter(function (m) { return !gone[m.id] && Date.now() - Date.parse(m.at) < 86400000; }).concat(r.messages || []).slice(-50);
            chatKept.forEach(function (m) { if (m.id > chatMax) chatMax = m.id; });
            var last = chatKept.filter(function (m) { return m && m.body && !/^\[(?:poll|curl|table|duel)/.test(m.body); }).slice(-6);
            msgs.innerHTML = last.length ? last.map(function (m) {
              return '<li><time>' + new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</time> <b>' + esc(m.nick) + (m.verified ? ' ✓' : '') + '</b> ' + chatBody(m.body) + '</li>';
            }).join('') : '<li class="pmd-wait">Quiet right now. Be the first to say gm!</li>';
          }, function () {});
        };
        loadChat(); every(60000, function () { if (!document.hidden) loadChat(); });
      }, 0);
    })();
  })();
  function invaders() { openPart('arcade', 'invaders', arguments); }

