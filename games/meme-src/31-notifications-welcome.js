  // ---------- Notifications (notify.js + sw.js; server: games/supabase/update_push.sql) ----------
  // notify.js loads only when the fren opens Start > Notifications or this device already said yes.
  var notifyLoad = null;
  function notifyEnv() {
    return { openApp: openApp, esc: esc, rpc: chatRpc,
      userId: function () { var s = anySession(); return (s && s.user && s.user.id) || null; } };
  }
  function withNotify(fn) {
    if (!notifyLoad) notifyLoad = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = 'notify.js?v=20261211nolily'; sc.onload = res; sc.onerror = function () { notifyLoad = null; rej(); }; document.head.appendChild(sc);
    });
    return notifyLoad.then(function () { return fn(window.PondNotify, notifyEnv()); });
  }
  // "🔔 Ping me when it's my turn" in a game window: notifications on in one tap; if the phone needs more
  // (iPhone outside the installed app, settings, a server not ready), the Notifications window explains it
  function pingMeOn() {
    withNotify(function (N, env) { return N.quick(env); }).then(function () {
      balloon('Notifications ON 🔔', 'You get a ping when it is your turn, even with PondOS closed. Change it any time in Start > Notifications.', 'alarm-still');
    }, function (e) {
      var why = e && e.message;
      if (why === 'dismissed') return;
      if (why === 'denied') { balloon('Notifications', 'Notifications are blocked for PondOS. Allow them in your phone or browser settings, then try again.', 'alarm-still'); return; }
      notifyApp();
    });
  }
  function notifyApp() { withNotify(function (N, env) { N.open(env); }).catch(function () { balloon('Notifications', 'Could not open Notifications right now.', 'alarm-still'); }); }
  // a tap on a notification: open the right window (LAN Party, a Gazette issue, a challenge, the Pond King)
  // ---------- Welcome: the Windows 95 style "Welcome" dialog for someone new (owner, 2026-12-02) ----------
  // Opens by itself once, on the first visit to the desktop (not when a link opens something, not for frens who were
  // here before: any PondOS setting in this browser counts). The tick at the bottom brings it back on every visit.
  // Start ▸ Welcome opens it any time. Buttons: today's free PEP (in December the Pepmas drop), a game, what PEP is,
  // and the Pond Guide, everything explained. "Next tip" answers the questions people ask in the chat.
  var WEL_KEY = 'pondos-welcome';
  var WEL_TIPS = [
    'Pepecoin (PEP) has its own blockchain. It is not the PEPE token on Ethereum, and it is not any of the 30+ other Pepe tokens.',
    'PEP is mined together with Litecoin and Dogecoin. Same Scrypt work, three chains, more security for all of them.',
    'Log on with Discord? Only if you want. Guests can play and join drops. Discord keeps your passport, stamps, avatars and ranks.',
    'PondOS only ever asks for a PEP address (it starts with P). Never type your seed phrase. Not here, not anywhere. Ever.',
    'Lost? The Pond Guide on the desktop explains (almost) everything, and Start ▸ Find… finds it.',
    'Some icons hide secrets. Curious frogs who find them get stamps in their Fren Passport.',
    'No wallet yet? The Wallets page shows where PEP lives. Haze Wallet works right in your browser.',
    'Right-click the wallpaper. We will say no more.',
    'Icons open with a double-click, like it is 1998. On a phone, one tap is enough.'
  ];
  var PEPMAS_ON = Date.now() >= Date.UTC(2026, 11, 1, 23) && Date.now() < Date.UTC(2026, 11, 31, 23);
  function welcomeApp(plain) {
    if (PEPMAS_ON && !plain) return pepmasApp();
    var pepmas = PEPMAS_ON;
    var tip = Math.floor(Math.random() * WEL_TIPS.length), again = false;
    try { again = localStorage.getItem(WEL_KEY) === 'always'; localStorage.setItem(WEL_KEY, again ? 'always' : 'seen'); } catch (e) {}
    return openApp('welcome', 'Welcome', 'pep-logo', function (A) {
      A.body.innerHTML = '<div class="wel">' +
        '<div class="wel-top"><img src="img/gm-041.webp" alt="Pepe waving hello" width="96" height="64"><p class="wel-h">Welcome to <b>Pond</b>OS<sup>98</sup></p></div>' +
        '<p class="wel-lede">A retro desktop where Pepecoin (PEP) frens hang out, play and chat. Everything here is free, no sign-up. Where to, fren?</p>' +
        '<div class="wel-mid"><div class="wel-tip"><p class="wel-tip-h">💡 Did you know…</p><p class="wel-tip-t" aria-live="polite"></p></div>' +
        '<div class="wel-btns">' +
          (pepmas ? '<button type="button" class="app-btn go" data-w="drop">🪂 Grab free PEP<small>Pepmas Drop, every day</small></button>' : '<button type="button" class="app-btn go" data-w="lan">💬 Say gm<small>LAN Party chat</small></button>') +
          '<button type="button" class="app-btn" data-w="play">🔎 Play a game<small>find Pepe on the map</small></button>' +
          '<button type="button" class="app-btn" data-w="pep">🐸 What is PEP?<small>60 seconds, promise</small></button>' +
          '<button type="button" class="app-btn" data-w="guide">📖 Pond Guide<small>(almost) everything, explained</small></button>' +
          '<button type="button" class="app-btn" data-w="tip">Next tip</button>' +
          '<button type="button" class="app-btn" data-w="x">Close</button>' +
        '</div></div>' +
        '<label class="wel-again"><input type="checkbox"' + (again ? ' checked' : '') + '> Show this Welcome window every time I visit</label></div>';
      var t = A.body.querySelector('.wel-tip-t');
      var showTip = function () { t.textContent = WEL_TIPS[tip % WEL_TIPS.length]; };
      showTip();
      A.body.querySelector('.wel-again input').addEventListener('change', function (e) { try { localStorage.setItem(WEL_KEY, e.target.checked ? 'always' : 'seen'); } catch (err) {} });
      A.body.querySelector('.wel-btns').addEventListener('click', function (e) {
        var b = e.target.closest('[data-w]'); if (!b) return;
        var w = b.getAttribute('data-w');
        if (w === 'tip') { tip++; showTip(); return; }
        if (w === 'guide') { guideApp(); return; }
        A.close();
        if (w === 'drop' || w === 'lan') lanParty();
        else if (w === 'play') wheresPepe();
        else if (w === 'pep') location.href = 'which-pepecoin.html';
      });
    }, 560);
  }
