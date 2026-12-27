  // the green online counter on the desktop icon and in the tray, refreshed every 45 seconds
  if (mainEl) {
    var pingOnline = function () { chatRpc('gry_lobby_chat', { p_after: 2147483647, p_visitor: visitorId() }).then(function (r) { paintOnline(r.online); }, function () {}); };
    setTimeout(pingOnline, 1500);
    // mentions waiting for me (verified players): a balloon that opens the LAN Party
    setTimeout(function () {
      if (!verifiedHere() || apps.lan) return;
      chatRpc('gry_my_mentions').then(function (r) {
        var it = (r && r.items) || []; if (!it.length || apps.lan) return;
        var lastM = it[it.length - 1];
        autoNotice(5, function () {
        var b = balloon(it.length === 1 ? esc(lastM.from) + ' mentioned you' : 'You were mentioned ' + it.length + '\u00d7',
          esc(String(lastM.body).slice(0, 90)) + '<br><u>Open the LAN Party chat</u>', 'gif-085-still');
        b.style.cursor = 'pointer';
        b.addEventListener('click', function (e) { if (!e.target.closest('button')) { lanParty(); b.remove(); } });
        });
      }, function () {});
    }, 6000);
    // a challenge of mine that was beaten while I was away
    setTimeout(function () { if (verifiedHere() && !apps.lan) loadDuels(); }, 6500);
    every(45000, function () { if (!document.hidden && !apps.lan) pingOnline(); });
    var trayEl2 = document.querySelector('.tray');
    if (trayEl2) {
      var tl = el('button', { type: 'button', class: 'tray-lan lan-badge', hidden: '', title: 'LAN Party chat' }, '<span class="lan-dot" aria-hidden="true"></span><span class="lan-n"></span><span class="sr"> online, open the chat</span>');
      tl.addEventListener('click', lanParty);
      trayEl2.insertBefore(tl, trayEl2.firstChild);
      var mb = el('button', { type: 'button', class: 'tray-mail', title: 'Frog Mail', 'aria-label': 'Frog Mail' },
        '<svg viewBox="0 0 24 20" width="22" height="18" aria-hidden="true"><path class="mb-post" d="M11 13h2v7h-2z"/><path class="mb-box" d="M3 6a5 5 0 0 1 10 0v7H3zM8 1h8a5 5 0 0 1 5 5v7H13V6a5 5 0 0 0-5-5z"/><path class="mb-flag" d="M18 3h1v7h-1zM19 3h4l-1.5 1.5L23 6h-4z"/></svg><span class="mail-new mail-badge" hidden>1</span>');
      mb.addEventListener('click', frogMail);
      trayEl2.insertBefore(mb, trayEl2.firstChild);
      // not "tb": that is the light/dark button, and all parts share one scope
      var tipBtn = el('button', { type: 'button', class: 'tray-tip', title: 'Did you know?', 'aria-label': 'Did you know? Tips about PondOS' }, '<span aria-hidden="true">💡</span>');
      tipBtn.addEventListener('click', function () { tipsApp(); });
      trayEl2.insertBefore(tipBtn, trayEl2.firstChild);
      setTimeout(tipGlow, 0);   // TIPS is set further down this file
      paintMail();
      if (!mailRead()) setTimeout(function () { if (!mailRead()) autoNotice(2, function () { if (mailRead()) return; var gzt = gzInfo(gzLatest()); balloon('You\u2019ve got frog mail!', (gzt.leaf ? 'A new Pepmas leaflet' : 'The Pond Gazette ' + gzt.label) + (gzt.title ? ' is in your mailbox: ' + gzt.title + '.' : ' is in your mailbox.') + ' Click the mailbox in the corner.', 'frog-mail'); }); }, 4000);
    }
  }

  // ---------- 💡 DID YOU KNOW? (owner idea, 3 Dec 2026): the Windows 95 "Tip of the Day", PondOS style ----------
  // Frens learn what the pond can do without more pop-ups: a bulb in the tray glows once a day when there is a tip
  // they have not seen yet; it never opens by itself unless they tick "Show tips when PondOS starts".
  // Order matters: the best ones first. Each tip: [id, text (HTML allowed, our own words), button label, action].
  var TIPS = [
    ['paint', '<b>PEPaint</b> is a drawing game for <b>up to 12 frens</b> at once. Host a room any time, send your frens the code and take turns drawing and guessing.', 'Open PEPaint', function () { drawGuess(); }],
    ['secrets', 'This page hides <b>secrets</b>. Some are in plain sight, some are not. Each one you find goes into your Fren Passport. How many can you collect?', 'My Passport', function () { frenPassport(); }],
    ['phone', 'You can install PondOS like an app, on a phone and on a computer. <b>iPhone:</b> Share → Add to Home Screen. <b>Android:</b> Chrome menu ⋮ → Add to Home screen → Install. <b>PC:</b> the install icon in Chrome’s address bar. Then switch on notifications and the pond pings you.', 'Notifications', function () { notifyApp(); }],
    ['pitch', 'This whole pond started with <b>one email</b>: a pitch about Pepecoin for a journalist. It needed a page with the facts. Then a game. Then another one. It got a little out of hand.', '', null],
    ['yeet', 'In <b>YEET THE PEP</b> a frog can fly <b>6,000 m</b> at most. Hit the full 6,000 and a special stamp lands in your Passport.', 'Play YEET', function () { yeetApp(); }],
    ['discord', 'Guests can play almost everything. <b>Log on with Discord</b> and the pond remembers you: Fren Passport, stamps, avatars, PepeGochi, ranks and the Hall of Fame.', 'Log On', function () { logOn(); }],
    ['ideas', 'Something to change or add in PondOS? <b>Tell us!</b> Write in LAN Party or send a letter. Half of what is here started as a fren’s idea.', 'Open LAN Party', function () { lanParty(); }],
    ['letters', 'Write a <b>letter to the editor</b> of The Pond Gazette. The best ones get published, with your name on them.', 'Write a letter', function () { frogMail('write'); }],
    ['frogageddon', 'Can you guess which game inspired <b>FROGAGEDDON</b>? You will never guess. (Ask in LAN Party, maybe someone will tell you.)', 'Play FROGAGEDDON', function () { pondWarsApp(); }],
    ['curling', '<b>Pond Curling</b> is played turn by turn: you and your fren never need to be online together. Tap 🔔 in a match and the pond pings you when it is your turn.', 'Pond Curling', function () { curlingApp(); }],
    ['guesser', '<b>Pepe Guesser</b> has a new photo every day. Find Pepe on the world map. Best week wins the crown and a spot in the Hall of Fame.', 'Today’s photo', function () { wheresPepe(); }],
    ['king', '<b>Pond King</b> is rock, paper, scissors for the throne. Defend it long enough and you earn the King Fren avatar.', 'Challenge the King', function () { pondKingApp(); }],
    ['gochi', 'Your <b>PepeGochi</b> has a life of its own. It keeps a diary, goes on trips and brings back souvenirs. New things for its room unlock as it grows.', 'Open PepeGochi', function () { pepegochiApp(); }],
    ['spotted', 'Seen Pepecoin somewhere online? Pin it in <b>PEP Spotted</b>. Frens go and say something there, and anyone can tip you PEP for the find.', 'PEP Spotted', function () { pepSpotted(); }],
    ['polls', 'Frens logged on with Discord can start a <b>poll</b> in LAN Party: tap 📊 next to the emotes.', 'Open LAN Party', function () { lanParty(); }],
    ['tips', 'You can <b>tip a fren in PEP</b> right in the chat with Haze. A nice message is worth more with a few PEP attached.', 'Open LAN Party', function () { lanParty(); }],
    ['haze', '<b>HazeWallet</b>, the wallet behind every PEP tip in the pond, is built by <b>lewisbong</b>, a member of the team. Say hi to him in LAN Party.', 'Visit HazeWallet', function () { window.open('https://hazewallet.com/', '_blank', 'noopener'); }],
    ['boards', 'Chess, checkers, Connect Four and Sea Battle: open a <b>table</b>, invite a fren or wait for anyone who wants a game.', 'Board games', function () { boardsFolder(); }],
    ['guide', '(Almost) everything in the pond is explained in one great book: what it is, how it works, when it resets. The <b>Pond Guide</b> is on the desktop and in the Start menu.', 'Open the guide', function () { guideApp(); }],
    ['find', 'Lost? <b>Start → Find…</b> searches the whole pond. Sometimes it finds more than you asked for.', 'Find…', function () { finder(); }],
    ['gazette', '<b>The Pond Gazette</b> comes about once a week to Frog Mail: pond news, records, champions and letters from frens.', 'Frog Mail', function () { frogMail(); }],
    ['saver', 'Leave PondOS alone for two minutes and the <b>screensaver</b> starts: a frog bouncing around the screen, like the old DVD logo. Will it ever hit the corner?', '', null],
    ['cookies', 'PondOS sets <b>no cookies</b>. No third-party trackers, no ad networks. It only keeps a few things in your own browser, like your wallpaper and which tips you have read.', '', null],
    ['wallpaper', 'It is your desktop, so <b>pick your wallpaper</b>. PondOS remembers it here, guests too, every time you come back.', 'Wallpapers', function () { wallsApp(); }],
    ['mydesk', 'An icon you never use? Drag it to the <b>Recycle Bin</b>. Something you always look for? Right-click it in the Start menu (hold it on a phone) and <b>send it to your desktop</b>.', 'My icons', function () { wallsApp('icons'); }],
    ['dark', 'Windows too bright at night? <b>Start → Light / dark windows</b>.', '', null],
    ['tv', '<b>Pond TV</b> plays the ads of the pond. Yes, a TV with ads. Yes, on purpose.', 'Pond TV', function () { pondTV(); }],
    ['passports', 'You can open <b>any fren’s Passport</b>: tap their name in LAN Party or on a board and see their stamps and avatars.', '', null],
    ['facts', 'Behind the fun there are the facts: <b>Internet</b> on the desktop has the rich list, supply, mining and how to buy PEP, with receipts.', '', null],
    ['cheat', 'Old-school cheat codes? Try one on the desktop. No promises.', '', null],
    ['seed', 'The golden rule: PondOS only ever asks for a <b>PEP address</b> (it starts with P). Never type your seed phrase anywhere. Not here, not anywhere.', '', null]
  ];
  var TIP_SEEN = 'pondos-tips-seen', TIP_DAY = 'pondos-tip-day', TIP_START = 'pondos-tips-start';
  function tipStore(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function tipsSeen() { try { return JSON.parse(tipStore(TIP_SEEN) || '[]'); } catch (e) { return []; } }
  function tipNext() {
    var seen = tipsSeen(), i;
    for (i = 0; i < TIPS.length; i++) if (seen.indexOf(TIPS[i][0]) < 0) return i;
    return Math.floor(Math.random() * TIPS.length);
  }
  // the bulb glows when a tip is waiting and the last one was read more than 20 hours ago
  function tipGlow() {
    var b = document.querySelector('.tray-tip'); if (!b) return;
    var last = +tipStore(TIP_DAY) || 0, fresh = tipsSeen().length < TIPS.length && Date.now() - last > 20 * 3600000;
    b.classList.toggle('glow', fresh);
    b.title = fresh ? 'Did you know? (a new tip)' : 'Did you know?';
  }
  function tipsApp(start) {
    var at = start == null ? tipNext() : start;
    return openApp('tips', 'Did you know?', 'pep-logo', function (A) {
      A.body.innerHTML = '<div class="tipw"><div class="tipw-main"><div class="tipw-side" aria-hidden="true">💡</div><div class="tipw-txt">' +
        '<p class="tipw-h">Did you know…</p><p class="tipw-t" aria-live="polite"></p><p class="tipw-n"></p></div></div>' +
        '<div class="tipw-btns"><button type="button" class="app-btn tipw-go" hidden></button><span class="grow"></span>' +
        '<button type="button" class="app-btn tipw-prev">◀ Back</button><button type="button" class="app-btn go tipw-next">Next tip ▶</button></div>' +
        '<label class="tipw-start"><input type="checkbox"> Show tips when PondOS starts</label></div>';
      var t = A.body.querySelector('.tipw-t'), n = A.body.querySelector('.tipw-n'), go = A.body.querySelector('.tipw-go'),
        cb = A.body.querySelector('.tipw-start input');
      cb.checked = tipStore(TIP_START) === '1';
      cb.addEventListener('change', function () { tipStore(TIP_START, cb.checked ? '1' : '0'); });
      var show = function (i) {
        at = (i + TIPS.length) % TIPS.length;
        var tip = TIPS[at];
        t.innerHTML = tip[1]; n.textContent = 'Tip ' + (at + 1) + ' of ' + TIPS.length;
        go.hidden = !tip[3]; go.textContent = tip[2] || '';
        var seen = tipsSeen(); if (seen.indexOf(tip[0]) < 0) { seen.push(tip[0]); tipStore(TIP_SEEN, JSON.stringify(seen)); }
        tipStore(TIP_DAY, String(Date.now())); tipGlow();
      };
      go.addEventListener('click', function () { var f = TIPS[at][3]; if (f) f(); });
      A.body.querySelector('.tipw-prev').addEventListener('click', function () { show(at - 1); });
      A.body.querySelector('.tipw-next').addEventListener('click', function () { var seen = tipsSeen(), j = tipNext(); show(seen.indexOf(TIPS[j][0]) < 0 ? j : at + 1); });
      show(at);
    }, 430);
  }

  // ---------- one pop-up at a time when PondOS starts (owner, 3 Dec 2026) ----------
  // In the first 45 seconds the automatic balloons (mentions, your turn, a fallen throne, new mail, a raid,
  // the push hint) do not pile up: the most important one shows, the rest only light their icons. If a window
  // opened by itself (Welcome, PEPMAS.EXE, tips), no balloon at all. After that everything works as before.
  var BOOT_T = Date.now(), bootQ = [], bootFlushed = false, bootWin = false;
  function autoNotice(prio, fn) {
    if (Date.now() - BOOT_T > 45000) { fn(); return; }
    if (bootWin || bootFlushed) return;
    bootQ.push([prio, fn]);
    if (bootQ.length === 1) setTimeout(function () {
      bootFlushed = true;
      if (bootWin) return;
      bootQ.sort(function (a, b) { return b[0] - a[0]; });
      bootQ[0][1]();
    }, Math.max(1500, BOOT_T + 8000 - Date.now()));
  }

  // ---------- balloon notices ----------
  // notices go on top of everything: into the window that is in the browser's full screen, if one is
  // (nothing outside it can show then), otherwise onto the page above every PondOS window (meme.css z-index)
  function noticeLayer() { return document.fullscreenElement || document.webkitFullscreenElement || document.body; }
  function balloon(title, text, icon) {
    var t = el('div', { class: 'balloon', role: 'status' }, '<img src="' + ico(icon) + '" alt="" width="40" height="40"><div><b>' + title + '</b><span>' + text + '</span></div><button type="button" aria-label="Dismiss">' + ICO.x + '</button>');
    noticeLayer().appendChild(t);
    var bye = function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); };
    t.querySelector('button').addEventListener('click', bye);
    setTimeout(bye, 12000);
    return t;
  }
  // A new stamp, secret or avatar: a Windows 98 dialog that rises from the tray with the stamp being "thumped" in.
  // It stays until it is closed (a balloon fades out and is easy to miss). Several rewards at once queue up.
  var rewardQueue = [], rewardOpen = false;
  function rewardNotice(r) {
    rewardQueue.push(r);
    if (!rewardOpen) nextReward();
  }
  function nextReward() {
    var r = rewardQueue.shift();
    if (!r) { rewardOpen = false; return; }
    rewardOpen = true;
    passportCss();
    var w = el('div', { class: 'reward98', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'reward98-t' });
    w.innerHTML = '<div class="reward98-bar"><img src="' + ico('pep-logo') + '" alt="" width="16" height="16"><b id="reward98-t"></b>' +
      '<button type="button" class="reward98-x" aria-label="Close">' + ICO.x + '</button></div>' +
      '<div class="reward98-body"><div class="reward98-art"></div><div class="reward98-txt"><b></b><span></span></div></div>' +
      '<div class="reward98-row"><button type="button" class="app-btn reward98-go"></button><button type="button" class="app-btn reward98-ok">OK</button></div>';
    w.querySelector('#reward98-t').textContent = r.bar;
    w.querySelector('.reward98-txt b').textContent = r.title;
    w.querySelector('.reward98-txt span').textContent = r.text;
    var art = w.querySelector('.reward98-art');
    if (r.stamp) art.appendChild(ppStamp(r.stamp, true));
    else { var im = el('img', { src: r.img || ico('gif-045-still'), alt: '', width: '64', height: '64' }); art.appendChild(im); }
    var go = w.querySelector('.reward98-go'); go.textContent = r.go || 'Open Fren Passport';
    noticeLayer().appendChild(w);
    var bye = function () { w.classList.add('out'); setTimeout(function () { w.remove(); nextReward(); }, REDUCE ? 0 : 250); };
    w.querySelector('.reward98-x').addEventListener('click', bye);
    w.querySelector('.reward98-ok').addEventListener('click', bye);
    go.addEventListener('click', function () { bye(); (r.open || frenPassport)(); });
    setTimeout(function () { try { w.querySelector('.reward98-ok').focus({ preventScroll: true }); } catch (e) {} }, 50);
  }
  window.PONDOS_REWARD = rewardNotice;   // lets the browser console test it: PONDOS_REWARD({ bar: '…', title: '…', text: '…' })

  // PondOS Security Center: no pop-up on its own any more (it covered game buttons on phones). A shield in the
  // tray opens it when somebody wants it; typing "seed" on the desktop still works too.
  if (mainEl) {
    var tSec = el('button', { type: 'button', class: 'tray-logon tray-sec', title: 'PondOS Security Center' }, '<span aria-hidden="true">🛡️</span><span class="sr">Security Center</span>');
    tSec.addEventListener('click', function () { MAGIC.seed(); });
    var trayEl4 = document.querySelector('.tray'); if (trayEl4) trayEl4.insertBefore(tSec, trayEl4.firstChild);
  }

