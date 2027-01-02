  // ---------- desktop icons ----------
  // with a mouse: click selects, double-click opens, drag moves (remembered); on touch a tap opens
  if (mainEl) {
    // two groups, one column each on a wide screen (anchored at the bottom, by the Start button);
    // the numbers and tools live in the "Nerds only" folder, and the Recycle Bin sits in the bottom-right corner
    var NERDS = [['price.html', 'Price.exe', 'charts'], ['rich-list.html', 'Whale watch', 'detective'], ['calculator.html', 'What-if machine', 'p-eyes-still'],
      ['wallets.html', 'Wallets', 'zipper'], ['mining.html', 'Mining', 'pickaxe'], ['#addr', 'AddressCheck.exe', 'pepe-search'], ['#notpep', 'Not PEP (0x)', 'wrongpep'], ['#nerdreadme', 'README_NERD.txt', 'news']];
    // wide screens (byl's layout): two columns from the top-left corner (Log On, LAN Party, the games, PEP-TV Ads);
    // Internet, Pond TV, NERDS ONLY and Find in the bottom-left corner; Official Store, Twitter, r/pepecoin and Discord in a row at the
    // bottom centre; Write a letter and the Recycle Bin in the bottom-right corner. Phones get one grid in the same order.
    var DESKTOP = [
      // games with frens sit right on the desktop; the solo arcade lives in its own folder (owner, 1 Dec 2026);
      // FROGAGEDDON moved into that folder too (owner, 27 Dec 2026);
      // the board games folder is only in Start ▸ Play with frens (owner, 23 Dec 2026)
      ['top', [['#guide', 'Pond Guide', 'guide'], ['#logon', 'Log On', 'pep-logo'], ['#lan', 'LAN Party', 'gif-085-still'], ['#wp', "Pepe Guesser", 'wp-folder'], ['#curling', 'Pond Curling', 'curling'], ['#golf', 'Pond Golf', 'golf'],
        ['#king', 'Pond King', 'pond-king'],
        ['#bulletin', 'Pond Bulletin', 'bulletin'], ['#gazette', 'Pond Gazette', 'newspaper-still'], ['#games', 'Arcade', 'games-folder']].concat(CA_ON ? [['#frenarcade', 'PEPSTATION', 'pep-console']] : [], [['#ads', 'PEP-TV Ads', 'pep-tv-ads']])],
      ['low', [['./', 'Pond HQ', 'internet'], ['#tv', 'Pond TV', 'pond-tv'], ['#nerds', 'NERDS ONLY', 'nerds-folder'], ['#find', 'Find', 'search']]],
      // the community: the official store, PEP on Kraken (a plain link, no referral code: the page says so), the official Pepecoin account (the classic bird), our subreddit and the Discord
      ['mid', [['#spotted', 'PEP Spotted', 'mentioned'], ['#shop', 'Official Store', 'shop-bag'], ['#haze', 'HazeWallet', 'haze-folder'], ['#kraken', 'Kraken', 'kraken-pond']]
        .concat(X_ON ? [['#twitter', 'Twitter', 'twitter-bird']] : [], [['#reddit', 'r/pepecoin', 'reddit'], ['#discord', 'Discord', 'discord']])],
      // the wallpapers (owner, 22 Dec 2026). The guide is the first icon of all (owner, 23 Dec 2026); on a computer PEP-TV Ads
      // leaves the top rows for it: next to the wallpapers, over Internet, or to the corner when the screen is low
      ['corner', [['#walls', 'Personalize', 'walls-folder'], ['#mail', 'Write a letter', 'frog-mail'], ['#bin', 'Recycle Bin', 'recycle-bin']]]
    ];
    var ACT = { '#frenarcade': function () { communityArcade(); }, '#wp': wpFolder, '#frog': function () { pondWarsApp(); }, '#king': function () { pondKingApp(); }, '#lilies': function () { liliesApp(); }, '#curling': function () { curlingApp(); }, '#golf': function () { golfApp(); }, '#bulletin': function () { bulletinApp(); }, '#spotted': function () { pepSpotted(); }, '#addr': addressCheck, '#ads': adsFolder, '#shop': function () { window.open(SHOP, '_blank', 'noopener'); }, '#reddit': function () { window.open('https://www.reddit.com/r/pepecoin/', '_blank', 'noopener'); }, '#kraken': function () { window.open('https://www.kraken.com/prices/pepecoin-network', '_blank', 'noopener'); }, '#twitter': function () { window.open('https://x.com/PepecoinNetwork', '_blank', 'noopener'); }, '#discord': function () { window.open('https://discord.gg/pepecoin', '_blank', 'noopener'); }, '#logon': logOn, '#tv': pondTV, '#lan': lanParty, '#paint': function () { drawGuess(); }, '#games': gamesFolder, '#boards': function () { boardsFolder(); }, '#tip': aboutMe, '#mail': function () { frogMail('write'); }, '#fud': invaders, '#snake': snake, '#bin': paperHands, '#notpep': function () {
      osDialog('Not PEP (0x) - Properties', '<div class="dlg-row"><img src="img/gif-029.webp" alt="" width="96" height="96"><div><h3>Same name, different frogs.</h3><p>These assets share the name. None of them is PEP:</p><ul class="dlg-list"><li><b>PEPE</b>: an ERC-20 token on Ethereum since April 2023. Address starts with 0x.</li><li><b>PEPECOIN</b> (PepeCoin / Memetic): from March 2016, a token on Ethereum since 2023. Address starts with 0x.</li></ul><p><b>PEP</b> has its own blockchain, and its addresses start with P.</p></div></div>',
        [{ label: 'Full side-by-side…', go: true, href: 'which-pepecoin.html#compare' }, { label: 'OK' }], 'wrongpep');
    } };
    // HazeWallet folder: a thank-you to Haze and lewisbong, plus the plain truth about who holds what
    var HAZE_SITE = 'https://hazewallet.com/';
    var HAZE = [['#hazereadme', 'README.TXT', 'news'], ['#hazesite', 'hazewallet.com', 'haze']];
    ACT['#hazesite'] = function () { window.open(HAZE_SITE, '_blank', 'noopener'); };
    ACT['#hazereadme'] = function () {
      openApp('hazereadme', 'README.TXT - Notepad', 'haze-folder', function (A) {
        A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
        A.body.querySelector('.notepad').textContent = ['HAZE WALLET - README.TXT', '',
          // one line per point (no hard breaks), so the text reflows on a phone
          'Big thanks to Haze Wallet and lewisbong for building this with the pond. PEP tips in the LAN Party chat and Haze payouts in PondOS run on Haze. Frens helping frens.', ''].concat(HAZE_HOWTO, ['',
          '== WHO HOLDS WHAT (read this one) ==',
          '- PondOS never sees your seed phrase, password or private keys. Never. Anyone asking for them "from PondOS" is a scammer.',
          '- Your wallet, your keys and every payment you confirm live on the Haze side. Haze Wallet is a separate project with its own rules. Sending, receiving and wallet security are handled by Haze, not by this site.',
          '- PondOS is a fan-made community site. It only shows addresses and opens Haze, where YOU confirm the payment.',
          '- Problem with your wallet or a payment? Ask Haze: hazewallet.com', '',
          '== STAY SAFE, FREN ==',
          '- Seed phrase on paper. Never type it into a site, a chat or a DM.',
          '- Don\'t keep more in a hot wallet than you can afford to lose. Bigger bags belong on a hardware wallet.',
          '- Check the address before you send (PEP starts with P).',
          '- Crypto is risky. Nothing here is financial advice.', '',
          'Ribbit responsibly.']).join('\n');
      }, 460);
    };
    ACT['#haze'] = function () {
      openApp('haze', 'C:\\Pond\\HazeWallet', 'haze-folder', function (A) {
        A.body.innerHTML = '<ul class="folder">' + HAZE.map(function (d, i) { return '<li><button type="button" data-i="' + i + '"><img src="' + ico(d[2]) + '" alt="" width="40" height="40"><span>' + d[1] + '</span></button></li>'; }).join('') + '</ul>' +
          '<p class="bin-tip">The wallet behind PEP tips in the pond. Read the README before you use it.</p>';
        A.body.querySelectorAll('.folder button').forEach(function (b) {
          var d = HAZE[+b.getAttribute('data-i')], go = function () { ACT[d[0]](); };
          b.addEventListener('dblclick', go);
          b.addEventListener('click', function () { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) go(); else { A.body.querySelectorAll('.folder .sel').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); } });
          b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        });
      }, 440);
    };
    ACT['#nerds'] = function () {
      openApp('nerds', 'C:\\Pond\\NERDS ONLY', 'nerds-folder', function (A) {
        A.body.innerHTML = '<ul class="folder">' + NERDS.map(function (d, i) { return '<li><button type="button" data-i="' + i + '"><img src="' + ico(d[2]) + '" alt="" width="40" height="40"><span>' + d[1] + '</span></button></li>'; }).join('') + '</ul>' +
          '<p class="bin-tip">Charts, whales, math and receipts. Glasses recommended, pocket protector optional.</p>';
        A.body.querySelectorAll('.folder button').forEach(function (b) {
          var d = NERDS[+b.getAttribute('data-i')], go = function () { if (ACT[d[0]]) ACT[d[0]](); else location.href = d[0]; };
          b.addEventListener('dblclick', go);
          b.addEventListener('click', function () { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) go(); else { A.body.querySelectorAll('.folder .sel').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); } });
          b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        });
      }, 520);
    };
    // README_NERD.txt: reading the fine print in NERDS ONLY finds the secret "Nerds Only" (the Nerd avatar)
    ACT['#nerdreadme'] = function () {
      openApp('nerdreadme', 'README_NERD.txt - Notepad', 'nerds-folder', function (A) {
        A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
        A.body.querySelector('.notepad').textContent = ['README_NERD.TXT', '', 'You opened the folder AND the readme.', 'Respect, fren. Nobody reads the readme.', '',
          'Facts for the road:', '  PEP is its own proof-of-work chain (Scrypt, merge-mined with LTC and DOGE).', '  The supply schedule is in the code, not in a promise.',
          '  Every number in this folder comes from the chain or a public API.', '', 'Glasses on. Pocket protector optional.'].join('\n');
      }, 440);
      discoverSecret('nerd_alert');
    };
    ACT['#find'] = function () { finder(); };
    ACT['#guide'] = function () { guideApp(); };
    ACT['#gazette'] = function () { frogMail('gz'); };   // the newest issue (owner, 27 Dec 2026)
    ACT['#walls'] = function () { wallsApp(); };
    DESK_ACT = ACT;
    var desk = el('nav', { class: 'desk', 'aria-label': 'Desktop' });
    desk.innerHTML = '<div class="icon-groups">' + DESKTOP.map(function (g) {
      return '<div class="icon-group g-' + g[0] + '"><ul class="icons">' + g[1].map(function (d) { return '<li' + (d[0] === '#bin' ? ' class="bin-li"' : '') + '><a href="' + d[0] + '" data-id="' + esc(d[1]) + '"><img src="' + ico(d[2]) + '" alt="" width="40" height="40"><span>' + d[1] + '</span></a></li>'; }).join('') + '</ul></div>';
    }).join('') + '</div>';
    document.body.insertBefore(desk, mainEl);
    // on a wide screen the bottom rows leave the left strip: the community row to the bottom centre,
    // Write a letter + the Recycle Bin to the bottom-right corner, above the clock
    if (window.innerWidth > 1100) ['#walls', '#ads'].forEach(function (h) {
      var to = desk.querySelector(window.innerHeight >= 740 ? '.g-low .icons' : '.g-corner .icons'); to.insertBefore(desk.querySelector('a[href="' + h + '"]').parentNode, to.firstChild);
    });
    // "NEW?" on the guide until it is opened once on this device
    var gNew = true; try { gNew = !localStorage.getItem('pondos-guide-open'); } catch (e) {}
    if (gNew) desk.querySelector('a[href="#guide"]').insertAdjacentHTML('beforeend', '<span class="guide-badge">NEW?</span>');
    // NEW on the Gazette while the newest issue is unread; paintMail keeps it in step with the mailbox in the tray
    desk.querySelector('a[href="#gazette"]').insertAdjacentHTML('beforeend', '<span class="guide-badge gz-new" hidden>NEW</span>');
    if (window.innerWidth > 1100) [['mid', 'Community'], ['corner', 'Mail and Recycle Bin']].forEach(function (g) {
      var grp = desk.querySelector('.g-' + g[0]); if (!grp) return;
      var dock = el('ul', { class: 'icons desk-corner desk-' + g[0], 'aria-label': g[1] });
      grp.querySelectorAll('.icons > li').forEach(function (li) { dock.appendChild(li); });
      grp.remove(); document.body.appendChild(dock);
    });
    // every icon and the row it belongs to (04-my-desktop.js moves them from here on)
    document.querySelectorAll('.desk .icons > li, .desk-corner > li').forEach(function (li) { mdAddBase(li, li.parentNode); });
    var lanIcon = desk.querySelector('a[href="#lan"]');
    if (lanIcon) lanIcon.insertAdjacentHTML('beforeend', '<span class="lan-badge icon-badge" hidden><span class="lan-dot" aria-hidden="true"></span><span class="lan-n"></span></span>');
    var FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
    var iconPos = {}; try { iconPos = JSON.parse(localStorage.getItem('pondos-icons5') || '{}'); } catch (e) {}
    var openIcon = function (a) { var h = a.getAttribute('href'), k = a.getAttribute('data-key'); if (k) openAny(k); else if (ACT[h]) ACT[h](); else location.href = a.href; };
    // a dragged icon lands in the nearest free square, like with Windows' "Align icons to grid" (owner, 2 Jan 2027). The squares start at
    // the first icon and cover the whole wallpaper; where another icon stands, the next free square is taken.
    var gridSpot = function (a, x, y) {
      var ul = desk.querySelector('.g-top .icons'), one = ul && ul.querySelector('li:not([hidden])'), o = (one ? ul : desk).getBoundingClientRect(), me = a.getBoundingClientRect();
      var w = (one ? one.offsetWidth : 92) + 2, h = (one ? one.offsetHeight : 72) + 2, best = null, far = Infinity, taken = [];
      document.querySelectorAll('.icons a[data-id]').forEach(function (b) { if (b === a) return; var r = b.getBoundingClientRect(); if (r.width) taken.push(r); });
      var x0 = o.left - Math.floor(o.left / w) * w, y0 = o.top - Math.floor(o.top / h) * h;
      for (var l = x0; l + me.width <= window.innerWidth - 2; l += w) for (var t = y0; t + me.height <= window.innerHeight - 42; t += h) {
        var d = (l - x) * (l - x) + (t - y) * (t - y); if (d >= far) continue;
        if (taken.some(function (r) { return l < r.right - 4 && r.left < l + me.width - 4 && t < r.bottom - 4 && r.top < t + me.height - 4; })) continue;
        best = [l, t]; far = d;
      }
      return best || [x, y];
    };
    var bindDeskIcon = function (a) {
      var id = a.getAttribute('data-id'), p = iconPos[id];
      if (p && FINE && window.innerWidth > 1100) a.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
      var moved = false;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (moved) { moved = false; return; }
        if (!FINE) { openIcon(a); return; }
        document.querySelectorAll('.desk .sel, .desk-corner .sel').forEach(function (x) { x.classList.remove('sel'); }); a.classList.add('sel');
      });
      a.addEventListener('dblclick', function (e) { e.preventDefault(); openIcon(a); });
      a.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); openIcon(a); } });
      if (!FINE) return;
      // no native link/image dragging: it would steal the pointer (a ghost picture, then the icon stops following)
      a.setAttribute('draggable', 'false'); a.querySelector('img').setAttribute('draggable', 'false');
      a.addEventListener('dragstart', function (e) { e.preventDefault(); });
      a.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 || window.innerWidth <= 1100 || a.parentNode.classList.contains('bin-li')) return;
        e.preventDefault();   // no text selection while dragging
        var sx = e.clientX, sy = e.clientY, base = iconPos[id] || [0, 0], cur = base;
        var r0 = a.getBoundingClientRect(), x0 = r0.left - base[0], y0 = r0.top - base[1];
        // every icon may stand anywhere on the wallpaper, above the taskbar (under a window? Show desktop, or Line up icons)
        var left = 0, right = window.innerWidth - r0.width, top = 0, bottom = window.innerHeight - 44 - r0.height;
        try { a.setPointerCapture(e.pointerId); } catch (err) {}
        var bin = document.querySelector('a[href="#bin"]'), key = mdKey(a), canBin = bin && MD_STAY.indexOf(key) < 0, overBin = false, at = null, after = false;
        var mark = function (t) { document.querySelectorAll('.ins-l, .ins-r').forEach(function (x) { x.classList.remove('ins-l', 'ins-r'); }); if (t) t.querySelector('a').classList.add(after ? 'ins-r' : 'ins-l'); };
        var mv = function (ev) {
          var dx = ev.clientX - sx, dy = ev.clientY - sy;
          if (!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
          moved = true; a.classList.add('dragging'); root.classList.add('icon-drag');
          var br = canBin && bin.getBoundingClientRect(); overBin = !!br && ev.clientX > br.left - 6 && ev.clientX < br.right + 6 && ev.clientY > br.top - 6 && ev.clientY < br.bottom + 6;
          if (canBin) bin.classList.toggle('bin-over', overBin);
          // on top of another icon: a yellow line shows where it goes
          at = overBin ? null : mdUnder(ev.clientX, ev.clientY, a.parentNode); if (at && at.querySelector('a').style.transform) at = null; if (at) { var tr = at.getBoundingClientRect(); after = ev.clientX > tr.left + tr.width / 2; } mark(at);
          // the icon follows the mouse all the way (to the Recycle Bin, for one); let go anywhere else and it lands inside its own area
          a.style.transform = 'translate(' + (base[0] + dx) + 'px,' + (base[1] + dy) + 'px)';
          cur = [Math.round(Math.max(left - x0, Math.min(base[0] + dx, right - x0))),
            Math.round(Math.max(top - y0, Math.min(base[1] + dy, bottom - y0)))];
        };
        var up = function () {
          a.removeEventListener('pointermove', mv); a.removeEventListener('pointerup', up); a.removeEventListener('pointercancel', up);
          a.classList.remove('dragging'); root.classList.remove('icon-drag'); if (bin) bin.classList.remove('bin-over'); mark(null);
          if (moved && overBin) { a.style.transform = ''; delete iconPos[id]; try { localStorage.setItem('pondos-icons5', JSON.stringify(iconPos)); } catch (err) {} mdThrow(key); return; }
          if (moved && at) { a.style.transform = ''; delete iconPos[id]; try { localStorage.setItem('pondos-icons5', JSON.stringify(iconPos)); } catch (err) {} mdPlaceAt(a.parentNode, at, after); a.focus({ preventScroll: true }); return; }
          if (moved) { var g = gridSpot(a, x0 + cur[0], y0 + cur[1]); cur = [Math.round(g[0] - x0), Math.round(g[1] - y0)]; if (Math.abs(cur[0]) + Math.abs(cur[1]) < 3) { a.style.transform = ''; delete iconPos[id]; } else { a.style.transform = 'translate(' + cur[0] + 'px,' + cur[1] + 'px)'; iconPos[id] = cur; } try { localStorage.setItem('pondos-icons5', JSON.stringify(iconPos)); } catch (err) {} a.focus({ preventScroll: true }); }
        };
        a.addEventListener('pointermove', mv); a.addEventListener('pointerup', up); a.addEventListener('pointercancel', up);
      });
    };
    document.querySelectorAll('.desk .icons a, .desk-corner a').forEach(bindDeskIcon);
    // the fren's own choice of icons goes on now; an icon that was dragged somewhere keeps its place when others come and go
    mdBind = bindDeskIcon;
    mdLineUp = function (dry) { iconPos = {}; if (!dry) try { localStorage.removeItem('pondos-icons5'); } catch (e) {} document.querySelectorAll('.icons a').forEach(function (a) { a.style.transform = ''; }); };
    mdPlaces = function (v) {   // where the dragged icons stand: read it, or put it back
      if (v === undefined) return JSON.stringify(iconPos);
      iconPos = JSON.parse(v);
      try { if (v === '{}') localStorage.removeItem('pondos-icons5'); else localStorage.setItem('pondos-icons5', v); } catch (e) {}
      document.querySelectorAll('.icons a[data-id]').forEach(function (a) { var p = FINE && window.innerWidth > 1100 && iconPos[a.getAttribute('data-id')]; a.style.transform = p ? 'translate(' + p[0] + 'px,' + p[1] + 'px)' : ''; });
    };
    mdMove = function (fn) {
      var was = [];
      document.querySelectorAll('.icons a[data-id]').forEach(function (a) { if (a.style.transform && a.offsetParent) { var r = a.getBoundingClientRect(); was.push([a, r.left, r.top]); } });
      fn();
      was.forEach(function (w) {
        var id = w[0].getAttribute('data-id'), p = iconPos[id]; if (!p || !w[0].isConnected || !w[0].getClientRects().length) return;
        var r = w[0].getBoundingClientRect(); p = iconPos[id] = [Math.round(p[0] + w[1] - r.left), Math.round(p[1] + w[2] - r.top)];
        w[0].style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
      });
      if (was.length) try { localStorage.setItem('pondos-icons5', JSON.stringify(iconPos)); } catch (e) {}
    };
    mdReady = true; mdLay();
    // a place saved on a bigger screen can lie outside this one: that icon goes back to its row
    var iconsInside = function () {
      document.querySelectorAll('.icons a[data-id]').forEach(function (a) {
        if (!a.style.transform || !a.getClientRects().length) return;
        var r = a.getBoundingClientRect();
        if (r.left < -8 || r.top < -8 || r.right > window.innerWidth + 8 || r.bottom > window.innerHeight - 30) { a.style.transform = ''; return; }
        // another window size moves the rows at the bottom, and a place saved before the grid is a bit off: back into the squares
        var p = iconPos[a.getAttribute('data-id')], g = p && gridSpot(a, r.left, r.top), m = p && new DOMMatrix(getComputedStyle(a).transform);
        if (g && Math.abs(g[0] - r.left) + Math.abs(g[1] - r.top) > 2) a.style.transform = 'translate(' + Math.round(m.e + g[0] - r.left) + 'px,' + Math.round(m.f + g[1] - r.top) + 'px)';
      });
    };
    iconsInside(); addEventListener('load', iconsInside);
    var mdSize = 0; addEventListener('resize', function () { clearTimeout(mdSize); mdSize = setTimeout(function () { mdLay(); mdPlaces(JSON.stringify(iconPos)); iconsInside(); }, 200); });
    mdHold('.desk .icons a, .desk-corner a', mdMenu);
    mdHold('.startmenu [data-sc]', mdStartMenu);
    // PEP Boy 98 (owner, 2026-12-20): the icon comes after the present under the PepeGochi tree is opened by the Discord
    // account signed in here (on any device), and for everyone, guests too, from ICON_ALL_AT. Both switches live in
    // docs/pepboy/present/release.mjs. Adding the icon never refreshes the page or interrupts a game in a window.
    var pbRel = null, pbAsked = '', stationAlarm;
    var pbAsk = function () {   // once per account and page: was the present opened on another device?
      var s = sbSession();
      if (!s || !s.discord || !s.userId || pbAsked === s.userId || !pbRel.giftOn()) return;
      pbAsked = s.userId;
      rpc('gry_pepboy_gift_state', {}).then(function (r) { if (r && r.any) { pbRel.rememberOpened(s.userId); showStation(); } }, function () {});
    };
    var showStation = function () {
      clearTimeout(stationAlarm);
      if (!pbRel) return;
      var s = sbSession();
      if (!pbRel.iconForAll() && !(s && pbRel.openedBy(s.userId))) {
        var wait = Date.parse(pbRel.ICON_ALL_AT) - Date.now();
        if (wait > 0) stationAlarm = setTimeout(showStation, Math.min(wait, 2147483647));
        pbAsk();
        return;
      }
      var list = desk.querySelector('.g-top .icons');
      if (!list || list.querySelector('[data-id="PEP Boy"]')) return;
      var li = el('li'), a = el('a', { href: '/pepboy/', 'data-id': 'PEP Boy', title: 'PEP Boy 98' });
      a.appendChild(el('img', { src: ico('pepstation'), alt: '', width: '40', height: '40' }));
      a.appendChild(el('span', {}, 'PEP Boy'));
      li.appendChild(a); list.appendChild(li);
      ACT['/pepboy/'] = pepstationApp;
      bindDeskIcon(a); mdAddBase(li, list); mdLay();
      window.removeEventListener('pageshow', showStation);
      document.removeEventListener('visibilitychange', showStation);
    };
    pepboyRefresh = showStation;
    window.addEventListener('pageshow', showStation);
    document.addEventListener('visibilitychange', showStation);
    pepboyRelease.then(function (m) { pbRel = m; showStation(); }, function () {});
    document.addEventListener('click', function (e) { if (!e.target.closest('.desk, .desk-corner')) document.querySelectorAll('.desk .sel, .desk-corner .sel').forEach(function (x) { x.classList.remove('sel'); }); });
  }

  // ---------- tray: price, hashrate, clock ----------
  var clock = document.querySelector('.tray-clock');
  if (clock) {
    var tick = function () { var d = new Date(); clock.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); clock.setAttribute('datetime', d.toISOString()); };
    tick(); setInterval(tick, 20000);
  }
  var trayPrice = document.querySelector('.tray-price'), trayHash = document.querySelector('.tray-hash'), gochiQuote = null;
  if (trayPrice && window.PepPrices) window.PepPrices.subscribeQuote(function () {
    return window.PepPrices.pepQuote().then(function (q) {
      if (!q || q.usd == null) return;
      gochiQuote = q;
      trayPrice.innerHTML = 'PEP ' + fmt.usd(q.usd) + (q.change_24h == null ? '' : ' <span class="' + (q.change_24h < 0 ? 'dn">▼' : 'up">▲') + fmt.pct(Math.abs(q.change_24h)) + '</span>');
      trayPrice.title = 'PEP price, ' + window.PepPrices.describe(q, 'en-US') + '. Click for the Laptop Index.';
      trayPrice.hidden = false;
    }).catch(function () {});
  });
  if (trayPrice) { trayPrice.setAttribute('role', 'button'); trayPrice.setAttribute('tabindex', '0'); trayPrice.addEventListener('click', function () { laptop(); }); trayPrice.addEventListener('keydown', function (e) { if (e.key === 'Enter') laptop(); }); }
  if (trayHash) json('ticker.json').then(function (t) { if (t.hashrate) { trayHash.textContent = fmt.hash(t.hashrate.hs); trayHash.title = 'Network hashrate'; trayHash.hidden = false; } }).catch(function () {});

  // ---------- right-click on the desktop ----------
  // only on the wallpaper itself; inside windows the browser's own menu stays
  var ctx = null;
  function closeCtx() { if (ctx) { ctx.remove(); ctx = null; } }
  // items: [label, what it does], null = a line, false = skip it; nothing to do = a grey line of text. over: above the open Start menu
  function showCtx(items, x, y, over) {
    closeCtx();
    ctx = el('div', { class: 'ctx' + (over ? ' over' : ''), role: 'menu' });
    items.forEach(function (it) {
      if (it === false) return;
      if (!it) { ctx.appendChild(el('hr')); return; }
      var b = el('button', { type: 'button', role: 'menuitem' }, it[0]);
      if (it[1]) b.addEventListener('click', function () { closeCtx(); it[1](); }); else b.disabled = true;
      ctx.appendChild(b);
    });
    document.body.appendChild(ctx);
    ctx.style.left = Math.max(4, Math.min(x, window.innerWidth - ctx.offsetWidth - 4)) + 'px';
    ctx.style.top = Math.max(4, Math.min(y, window.innerHeight - ctx.offsetHeight - 50)) + 'px';
    ctx.querySelector('button').focus({ preventScroll: true });
  }
  // a click on the empty wallpaper minimizes the open windows (with a mouse; on a touch screen a tap
  // next to a window while scrolling would hide it by accident). The taskbar brings them back.
  var wallTipShown = false;
  document.addEventListener('click', function (e) {
    if (!mainEl || e.button || !matchMedia('(hover: hover) and (pointer: fine)').matches || window.innerWidth < 761) return;
    if (!e.target.isConnected) return;   // a button that took itself off the page is not the wallpaper
    if (e.target.closest('.win, .desk, header.top, dialog, a, button, input, select, textarea, label, .ctx, .balloon, .boot, .os-dlg, .saver, .safe-off, [role=menu]')) return;
    var sel = window.getSelection && String(window.getSelection()); if (sel) return;
    var open = wins.filter(function (w) { return w.state === 'open' && !w.host.closest('[hidden]'); });
    if (!open.length) return;
    open.forEach(function (w) { setState(w, 'min'); });
    if (!wallTipShown) { wallTipShown = true; balloon('Windows minimized', 'You clicked the wallpaper. Your windows wait on the taskbar: click one to bring it back.', 'pep-logo'); }
  });
  document.addEventListener('contextmenu', function (e) {
    if (e.target.closest('.ctx')) { e.preventDefault(); return; }   // a menu has no menu of its own
    if (!mainEl || e.target.closest('.win, .desk a, .desk button, header.top, dialog, a, button, input')) return;
    e.preventDefault(); closeMenus();
    showCtx([['Arrange windows', arrangeAll], ['Refresh', function () { location.reload(); }], null,
      ['Wallpaper… (' + wallName(WALLS.mode()).toLowerCase() + ')', function () { wallsApp(); }],
      sky && ['Watch the sun set', function () { sky.demo(); }],
      ['Screensaver preview', function () { saver(true); }], ['Line up icons', function () { mdLineUp(); }], ['Change the order of icons…', mdArrange], ['Colours…', function () { wallsApp('colours'); }], ['Add or remove icons…', function () { wallsApp('icons'); }],
      null, ["Pepe Guesser (today's photo)", function () { wheresPepe(); }], ['FROGAGEDDON', function () { pondWarsApp(); }], ['POND BULLETIN', function () { bulletinApp(); }], ['POND KING', function () { pondKingApp(); }], ['YEET THE PEP', function () { yeetApp(); }], ['Pepe Miner', function () { minerApp(); }], null, ['LEADERS', function () { highScores(); }], ['Pond Guide', function () { guideApp(); }], ['Properties…', aboutOS]], e.clientX, e.clientY);
  });
  document.addEventListener('click', closeCtx);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCtx(); });
  window.addEventListener('scroll', closeCtx, { passive: true });

  // ---------- the clock opens a small date window with chain facts ----------
  if (clock) {
    clock.setAttribute('tabindex', '0'); clock.setAttribute('role', 'button'); clock.setAttribute('title', 'Date and time');
    var openClock = function () {
      var now = new Date(), born = Date.UTC(2024, 0, 30), days = Math.floor((now - born) / 86400000);
      osDialog('Date and Time Properties', '<div class="dlg-row"><img src="img/gif-075.webp" alt="" width="96" height="68"><div><h3>' + now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) + '</h3>' +
        '<p>Your clock says ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '. The Pepecoin chain keeps its own time: it aims for one block every 60 seconds.</p>' +
        '<p>Pepecoin launched on January 30, 2024, <b>' + fmt.int(days) + ' days</b> ago.</p><p class="src">Launch date: <a href="https://pepecoin.com/mica-whitepaper.xhtml">MiCA whitepaper</a></p></div></div>', [{ label: 'OK', go: true }]);
    };
    clock.addEventListener('click', openClock);
    clock.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openClock(); } });
  }

