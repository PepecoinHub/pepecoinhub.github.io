  // ---------- The Gazette archive: issues #2–#10 live in this file, newer ones come from the Newsroom (Supabase) ----------
  // update_gazette_newsroom.sql: gry_gazette_list (numbers, titles, ads), gry_gazette_issue (one issue).
  var GZ_BUILTIN = [
    { num: 13, title: 'Final day: 4 frens can still win', at: '2026-11-21' },
    { num: 11, title: '13 in a row, 12 secrets, a new game?', at: '2026-11-19' }, { num: 10, title: 'We are live', at: '2026-11-17' }, { num: 9, title: 'Week 1 pays double', at: '2026-11-15' },
    { num: 8, title: 'The week 1 poll', at: '2026-11-14' }, { num: 7, title: 'The Pond goes BETA', at: '2026-11-12' },
    { num: 6, title: 'X unblocked us, the first faucet payout, 1 km', at: '2026-11-09' },
    { num: 5, title: 'The lockout, CoinEx and the first Pond Poll', at: '2026-11-06' }, { num: 4, title: 'The Pepe Guesser leak', at: '2026-11-05' },
    { num: 3, title: 'An internet in your internet', at: '' }, { num: 2, title: 'Pepe Guesser is coming', at: '' }
  ];
  var GZ_STORE = SB_URL + '/storage/v1/object/public/gazette/', GZ_CACHE = 'pondos-gz-index';
  var GZ_LOOKS = ['news', 'tabloid', 'shop', 'travel', 'fight', 'telethon', 'psychic', 'gameshow'];
  var gzRemote = { issues: [], ads: [], t: 0 };
  try { var gzc = JSON.parse(localStorage.getItem(GZ_CACHE) || 'null'); if (gzc && Array.isArray(gzc.issues) && Array.isArray(gzc.ads)) gzRemote = gzc; } catch (e) {}
  // what a Gazette button may open (the Newsroom offers this list; anything else is dropped)
  var GZ_GO = {
    write: ['Letter to the Editor', function () { frogMail('write'); }], lan: ['LAN Party chat', function () { lanParty(); }],
    wpgo: ['Pepe Guesser', function () { wheresPepe(); }], hof: ['Hall of Fame', function () { wpHallOfFame(); }],
    pass: ['Fren Passport', function () { frenPassport(); }], fren: ['Avatar Maker', function () { avatarMaker(); }],
    paint: ['PEPaint', function () { drawGuess(); }], king: ['Pond King', function () { pondKingApp(); }],
    miner: ['Pepe Miner', function () { minerApp(); }],
    yeet: ['YEET THE PEP', function () { yeetApp(); }], frog: ['FROGAGEDDON', function () { pondWarsApp(); }],
    sweep: ['PEPE SWEEPER', function () { pepeSweeperApp(); }], tv: ['PEP-TV Ads folder', function () { adsFolder(); }],
    laptop: ['Laptop Index', function () { laptop(); }], notify: ['Notifications', function () { notifyApp(); }],
    spotted: ['PEP Spotted', function () { pepSpotted(); }], curl: ['Pond Curling', function () { curlingApp(); }], golf: ['Pond Golf', function () { golfApp(); }],
    gochi: ['PepeGochi', function () { pepegochiApp(); }]
  };
  function gzLatest() { return Math.max(MAIL_ISSUE, gzRemote.issues.length ? +gzRemote.issues[0].num || 0 : 0); }
  // Pepmas leaflets (owner, 2026-12-04): daily December flyers next to the Gazette. A leaflet is an issue whose label
  // (edition) says "Pepmas leaflet · …"; it keeps its row number inside, but the regular issues are counted without
  // the leaflets, so the next Gazette is #17 again. Leaflets show "🎄 Day 3" instead of a number.
  function gzIsLeaf(ed) { return /pepmas leaflet/i.test(String(ed || '')); }
  function gzAll() {
    var seen = {}, out = [];
    gzRemote.issues.concat(GZ_BUILTIN).forEach(function (x) { var n = +x.num; if (n >= 2 && !seen[n]) { seen[n] = 1; out.push({ num: n, title: String(x.title || ''), at: String(x.at || '').slice(0, 10), edition: String(x.edition || ''), leaf: gzIsLeaf(x.edition) }); } });
    out.sort(function (a, b) { return a.num - b.num; });
    // leaflets started after #16; a leaflet left as a draft is not in the list, so the issues after #16 are counted one
    // by one (No. 17, 18, ...) instead of subtracting the leaflets we can see (games.push_on_gazette names the same number)
    var regular = 16;
    out.forEach(function (x) {
      if (x.leaf) { x.disp = 0; x.label = '🎄 ' + (x.edition.split('·')[1] || 'Pepmas leaflet').trim(); }
      else { x.disp = x.num <= 16 ? x.num : ++regular; x.label = '#' + x.disp; }
    });
    return out.reverse();
  }
  function gzInfo(num) { return gzAll().filter(function (x) { return x.num === num; })[0] || { num: num, disp: num, label: '#' + num, leaf: false }; }
  function gzLoadIndex(force) {
    if (!force && gzRemote.t && Date.now() - gzRemote.t < 6e5) return Promise.resolve(gzRemote);
    return rpc('gry_gazette_list', {}).then(function (j) {
      if (!j || !Array.isArray(j.issues)) return gzRemote;
      gzRemote = { issues: j.issues.filter(function (x) { return +x.num > 11 && +x.num !== 13; }), ads: Array.isArray(j.ads) ? j.ads : [], t: Date.now() };
      try { localStorage.setItem(GZ_CACHE, JSON.stringify(gzRemote)); } catch (e) {}
      gzAddAds(); paintMail();
      if (apps.mail && apps.mail.paintDial) apps.mail.paintDial();
      return gzRemote;
    }, function () { return gzRemote; });
  }
  if (mainEl) setTimeout(function () { gzLoadIndex(); }, 2500);
  // Gazette #11 poll: at 15 YES the server says the new game (Pepe Gold Hook) is open; remember it and say so once
  if (mainEl) setTimeout(function () {
    rpc('gry_new_game', {}).then(function (r) {
      if (!r || !r.open) return;
      var was = false; try { was = localStorage.getItem('pondos-goldhook-live') === '1'; localStorage.setItem('pondos-goldhook-live', '1'); } catch (e) {}
      if (was || GOLDHOOK) return;
      rewardNotice({ bar: 'PondOS - New game unlocked', title: 'Pepe Gold Hook is open!', text: fmt.int(r.yes) + ' frens voted YES. From your next visit it sits in the games menu, with its own Leaders board. Or grab the hook right now.',
        img: ico('goldhook'), go: 'Play Pepe Gold Hook', open: function () { goldHookApp(); } });
    }, function () {});
  }, 4000);
  // a picture: one of this site's own images, or one the owner uploaded to the "gazette" bucket
  function gzImg(src) {
    src = String(src || '');
    if (/^(?:ico\/|chars\/)?[a-z0-9_-]+\.(?:webp|png|gif|jpg)$/.test(src)) return 'img/' + src;
    if (src.indexOf(GZ_STORE) === 0 && /^[A-Za-z0-9_-]+\.(?:webp|png|gif|jpe?g)$/.test(src.slice(GZ_STORE.length))) return src;
    return '';
  }
  // the Newsroom's small text format: **bold**, *italic*, [words](link); "- " lines make a list, "> " lines a quote
  function gzInline(t) {
    return esc(String(t || '')).replace(/\[([^\]\n]{1,120})\]\(((?:https:\/\/|\.\.\/)?[^\s()<>"]{1,300})\)/g, function (m, a, u) {
      if (!/^(?:https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/|$)|(?:\.\.\/)?[a-z0-9-]+(?:\/[a-z0-9-]+)*\.html(?:#[a-z0-9-]*)?$)/i.test(u)) return a;
      return '<a href="' + u + '"' + (/^https:/.test(u) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + a + '</a>';
    }).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*\n]*)\*/g, '$1<i>$2</i>');
  }
  function gzBody(t, ulClass) {
    var out = [], para = [], list = [], quote = [];
    var flush = function () {
      if (para.length) out.push('<p>' + para.map(gzInline).join('<br>') + '</p>');
      if (list.length) out.push('<ul' + (ulClass ? ' class="' + ulClass + '"' : '') + '>' + list.map(function (x) { return '<li>' + gzInline(x) + '</li>'; }).join('') + '</ul>');
      if (quote.length) out.push('<blockquote class="gz-quote"><p>' + quote.map(gzInline).join('<br>') + '</p></blockquote>');
      para = []; list = []; quote = [];
    };
    String(t || '').replace(/\r/g, '').split('\n').forEach(function (ln) {
      var s = ln.trim(), m;
      if (!s) return flush();
      if ((m = /^(?:-|•)\s+(.*)$/.exec(s))) { if (para.length || quote.length) flush(); list.push(m[1]); }
      else if ((m = /^>\s?(.*)$/.exec(s))) { if (para.length || list.length) flush(); quote.push(m[1]); }
      else { if (list.length || quote.length) flush(); para.push(s); }
    });
    flush();
    return out.join('');
  }
  function gzGoBtn(x, cls) {
    if (!x || !String(x.label || '').trim()) return '';
    var go = String(x.go || ''), lab = esc(String(x.label).trim().slice(0, 60));
    if (go === 'url') {
      var u = String(x.url || '').trim();
      if (!/^(?:https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s"<>]*)?|(?:\.\.\/)?[a-z0-9-]+(?:\/[a-z0-9-]+)*\.html(?:#[a-z0-9-]*)?)$/i.test(u)) return '';
      return '<a class="' + cls + '" href="' + esc(u) + '"' + (/^https:/.test(u) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + lab + '</a>';
    }
    if (!GZ_GO[go] && !/^ad:[a-z0-9][a-z0-9_]{1,40}\.mpg$/.test(go)) return '';
    return '<button type="button" class="' + cls + '" data-go="' + esc(go) + '">' + lab + '</button>';
  }
  function gzRun(go) {
    if (go.indexOf('ad:') === 0) { var i = adByFile(go.slice(3)); if (i >= 0) adPlayer(i); return; }
    if (GZ_GO[go]) GZ_GO[go][1]();
  }
  function gzWire(root) {
    root.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); gzRun(b.getAttribute('data-go')); }); });
  }
  var GZ_STYLE = { story: '', breaking: 'gz-breaking', letters: 'gz-letters', notes: 'gz-board', facts: 'gz-facts', poll: 'gz-pollsec' };
  function gzBlock(b) {
    b = b || {};
    var st = GZ_STYLE.hasOwnProperty(b.style) ? b.style : 'story', src = gzImg(b.img), alt = esc(String(b.alt || '').slice(0, 120));
    var body = gzBody(b.body, st === 'notes' ? 'gz-notes' : ''), main = body;
    if (src && b.imgSize === 'wide') main = '<img class="gz-hero" src="' + esc(src) + '" alt="' + alt + '" loading="lazy">' + body;
    else if (src) main = '<div class="gz-wpbox"><img src="' + esc(src) + '" alt="' + alt + '" width="110" loading="lazy"><div>' + body + '</div></div>';
    if (st === 'poll' && b.poll && /^gz[0-9]{2,4}_[a-z0-9]{3,12}$/.test(b.poll.id)) main += '<div class="gz-poll" data-poll="' + b.poll.id + '" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div>';
    var btns = (Array.isArray(b.btns) ? b.btns : []).slice(0, 3).map(function (x, i) { return gzGoBtn(x, 'app-btn' + (i ? '' : ' go')); }).join('');
    return '<section' + (GZ_STYLE[st] ? ' class="' + GZ_STYLE[st] + '"' : '') + '>' +
      (b.kicker ? '<p class="' + (st === 'breaking' ? 'gz-flash' : 'gz-kick') + '">' + gzInline(String(b.kicker).slice(0, 80)) + '</p>' : '') +
      (b.heading ? '<h4>' + gzInline(String(b.heading).slice(0, 160)) + '</h4>' : '') + main +
      (b.fine ? '<p class="gz-fine">' + gzInline(String(b.fine).slice(0, 300)) + '</p>' : '') +
      (btns ? '<div class="app-row">' + btns + '</div>' : '') + '</section>';
  }
  function gzIssueHtml(is) {
    var ed = String(is.edition || 'Weekly').slice(0, 40), sp = /special/i.test(ed), leaf = gzIsLeaf(ed);   // "Special edition": red ribbon, screenshots shown whole
    if (leaf) return '<article class="gazette gz-leaflet"><header><p class="gz-lights" aria-hidden="true"></p><p class="gz-top"><span>🎄 Pepmas leaflet</span><span>Free, like the PEP</span><span>' + esc((ed.split('·')[1] || '').trim() || 'December') + '</span></p><h3>Happy Pepmas</h3><p class="gz-sub">A little flyer from The Pond Gazette · 2 to 31 December</p></header>' +
      (is.draft ? '<p class="gz-stop">DRAFT · only you can see this until you publish it</p>' : '') +
      (Array.isArray(is.blocks) ? is.blocks : []).map(gzBlock).join('') +
      '<p class="gz-foot">' + gzInline(is.foot || 'Happy Pepmas, frens. 🎄🐸 The Editor') + '</p></article>';
    return '<article class="gazette' + (sp ? ' gz-special' : '') + '"><header><p class="gz-top"><span>Issue #' + (+is.disp || +is.num || '?') + '</span><span>Price: 0 PEP</span><span>' + esc(ed) + '</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      (sp ? '<p class="gz-ribbon">★ Special edition ★</p>' : '') +
      (is.draft ? '<p class="gz-stop">DRAFT · only you can see this until you publish it</p>' : '') +
      (Array.isArray(is.blocks) ? is.blocks : []).map(gzBlock).join('') +
      '<p class="gz-foot">' + gzInline(is.foot || 'See you in the pond. 🐸 The Editor') + '</p></article>';
  }
  // one PEP-TV scene from the Newsroom: kicker, big words (*word* glows), a picture, small print, one button
  function gzScene(s) {
    s = s || {};
    var src = gzImg(s.img), big = String(s.big || '').slice(0, 120);
    return (s.burst ? adBurst(esc(String(s.burst).slice(0, 16)), 'b-tr') : '') +
      (s.kick ? '<p class="ad-kick">' + esc(String(s.kick).slice(0, 120)) + '</p>' : '') +
      (big ? '<h3 class="ad-big">' + esc(big).replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>') + '</h3>' : '') +
      (src ? '<img class="ad-pic" src="' + esc(src) + '" alt="">' : '') +
      (s.sub ? '<p class="ad-sub">' + gzInline(String(s.sub).slice(0, 300)).replace(/\n/g, '<br>') + '</p>' : '') +
      (s.fine ? '<p class="ad-fine">' + esc(String(s.fine).slice(0, 200)) + '</p>' : '') + gzGoBtn(s.btn, 'ad-cta');
  }
  function gzAd(a) {
    return { file: a.id, remote: true, added: String(a.at || '').slice(0, 10), title: String(a.title || a.id).slice(0, 80), ch: esc(String(a.ch || 'CH 7 · PEP-TV').slice(0, 80)),
      look: GZ_LOOKS.indexOf(a.look) >= 0 ? a.look : '', kitsch: !!a.kitsch, iconSrc: gzImg(a.icon) || ico('pep-tv-ads'),
      scenes: (Array.isArray(a.scenes) ? a.scenes : []).slice(0, 10).map(gzScene) };
  }
  // published Newsroom ads join the PEP-TV folder (newest first), with the red "new" dot like the others
  function gzAddAds() {
    if (!ADS) return;
    for (var k = ADS.length - 1; k >= 0; k--) if (ADS[k].remote) ADS.splice(k, 1);
    gzRemote.ads.forEach(function (a) {
      if (!a || !/^[a-z0-9][a-z0-9_]{1,40}\.mpg$/.test(a.id) || adByFile(a.id) >= 0 || !Array.isArray(a.scenes) || !a.scenes.length) return;
      ADS.unshift(gzAd(a));
    });
    adBadges();
  }
  // the owner's Newsroom (games.owners on the server decides; the page only hides the button from everyone else)
  var newsroomLoad = null;
  function newsroom() {
    if (!letterBox) { balloon('Newsroom', 'Only the site owner can open the Newsroom.', 'frog-mail'); return; }
    if (!newsroomLoad) newsroomLoad = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = 'newsroom.js?v=20261119special'; sc.onload = res; sc.onerror = function () { newsroomLoad = null; rej(); }; document.head.appendChild(sc);
    });
    newsroomLoad.then(function () {
      window.PondNewsroom({
        openApp: openApp, esc: esc, rpc: wpRpc, session: freshSession, sbUrl: SB_URL, sbKey: SB_KEY, store: GZ_STORE,
        issueHtml: gzIssueHtml, sceneHtml: gzScene, img: gzImg, wire: function (root) { gzWire(root); root.querySelectorAll('.gz-poll').forEach(paintPoll); },
        go: Object.keys(GZ_GO).map(function (k) { return [k, GZ_GO[k][0]]; }), looks: GZ_LOOKS,
        builtinAds: function () { return ADS.filter(function (a) { return !a.remote; }).map(function (a) { return [a.file, a.title]; }); },
        latest: gzLatest, all: gzAll,
        previewAd: function (a) {
          for (var k = ADS.length - 1; k >= 0; k--) if (ADS[k].preview) ADS.splice(k, 1);
          var ad = gzAd(a); ad.preview = true; ad.added = ''; ADS.push(ad);
          if (apps['ad-' + (ADS.length - 1)]) apps['ad-' + (ADS.length - 1)].close();
          var P = adPlayer(ADS.length - 1), close = P && P.close;
          if (close) P.close = function () { close(); for (var j = ADS.length - 1; j >= 0; j--) if (ADS[j].preview) ADS.splice(j, 1); };
        },
        refresh: function () { return gzLoadIndex(true).then(function () { if (apps.mail && apps.mail.show) apps.mail.show('gz'); }); },
        say: function (t) { balloon('Newsroom', t, 'frog-mail'); }
      });
    }, function () { balloon('Newsroom', 'The Newsroom did not load. Check the connection and try again.', 'frog-mail'); });
  }
  function frogMail(view) {
    try { localStorage.setItem(MAIL_KEY, String(gzLatest())); } catch (e) {}
    paintMail();
    var A = openApp('mail', 'Frog Mail - Inbox', 'frog-mail', function (A) {
      // Letter to the Editor, the owner's desk, then the issue counter: ◀ / ▶ step through the issues,
      // a tap on the number opens the whole archive (a scrolling list, newest first)
      A.body.innerHTML = '<div class="mail"><div class="mail-top"><ul class="mail-list">' +
        '<li><button type="button" data-v="write" title="Ideas, bugs, wishes, notices">✏️ Letter to the Editor</button></li>' +
        '<li class="ml-owner" hidden><button type="button" data-v="box" title="Editor\'s desk: only you can see these" aria-label="Editor\'s desk">📥 <span class="ml-n"></span></button></li>' +
        '<li class="ml-owner" hidden><button type="button" class="ml-news" title="Newsroom: write and publish the Gazette and PEP-TV ads">📰 Newsroom</button></li></ul>' +
        '<div class="gz-dial" role="group" aria-label="The Pond Gazette issues"><button type="button" class="gz-step gz-older" aria-label="Older issue" title="Older issue">◀</button>' +
        '<button type="button" class="gz-odo" aria-expanded="false" aria-controls="gz-arch" title="All issues"><span class="gz-odo-l">No.</span><span class="gz-odo-n" aria-hidden="true"></span><span class="sr gz-odo-sr"></span><span class="gz-odo-t"></span><span class="gz-odo-v" aria-hidden="true">▾</span></button>' +
        '<button type="button" class="gz-step gz-newer" aria-label="Newer issue" title="Newer issue">▶</button></div></div>' +
        '<ol class="gz-arch" id="gz-arch" hidden></ol><div class="mail-pane"></div></div>';
      var pane = A.body.querySelector('.mail-pane'), ct = 0, cur = 0, odoBuilt = 0;
      var arch = A.body.querySelector('.gz-arch'), odo = A.body.querySelector('.gz-odo');
      var paintDial = function () {
        var all = gzAll(), i = -1, k;
        for (k = 0; k < all.length; k++) if (all[k].num === cur) i = k;
        var it0 = gzInfo(cur || gzLatest()), n = A.body.querySelector('.gz-odo-n'), digits = String(it0.leaf ? 0 : it0.disp), w = Math.max(3, digits.length);
        digits = ('000' + digits).slice(-w);
        A.body.querySelector('.gz-dial').classList.toggle('leaf', !!it0.leaf);
        A.body.querySelector('.gz-odo-l').textContent = it0.leaf ? '🎄' : 'No.';
        if (it0.leaf) { odoBuilt = -1; n.innerHTML = '<span class="gz-leaf-tag">' + esc(it0.label.replace('🎄 ', '')) + '</span>'; }
        else if (odoBuilt !== w) { odoBuilt = w; n.innerHTML = digits.split('').map(function () { return '<span class="odo-d"><span class="odo-roll">' + '0123456789'.split('').map(function (d) { return '<i>' + d + '</i>'; }).join('') + '</span></span>'; }).join(''); }
        n.querySelectorAll('.odo-roll').forEach(function (r, j) { r.style.setProperty('--d', digits.charAt(j)); });
        var it = i >= 0 ? all[i] : null;
        A.body.querySelector('.gz-odo-sr').textContent = (it0.leaf ? 'Pepmas leaflet ' + it0.label.replace('🎄 ', '') : 'Issue ' + it0.disp) + (it && it.title ? ': ' + it.title : '') + '. Show all issues';
        A.body.querySelector('.gz-odo-t').textContent = it ? it.title + (cur === gzLatest() ? ' · latest' : '') : '';
        A.body.querySelector('.gz-older').disabled = !cur || i < 0 || i >= all.length - 1;
        A.body.querySelector('.gz-newer').disabled = !cur || i <= 0;
        if (!arch.hidden) paintArch();
      };
      var paintArch = function () {
        arch.innerHTML = gzAll().map(function (x) {
          return '<li' + (x.leaf ? ' class="gz-arch-leaf"' : '') + '><button type="button" data-n="' + x.num + '"' + (x.num === cur ? ' aria-current="true"' : '') + '><b>' + esc(x.leaf ? '🎄' : x.label) + '</b><span>' + esc(x.title) + '</span><small>' +
            (x.at ? new Date(x.at + 'T12:00:00Z').toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) : '') + '</small></button></li>';
        }).join('');
        arch.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { toggleArch(false); show('gz' + b.getAttribute('data-n')); }); });
        var on = arch.querySelector('[aria-current]'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
      };
      var toggleArch = function (open) { arch.hidden = !open; odo.setAttribute('aria-expanded', String(open)); if (open) paintArch(); };
      odo.addEventListener('click', function () { toggleArch(arch.hidden); });
      var step = function (d) {
        var all = gzAll(), i = 0, k; for (k = 0; k < all.length; k++) if (all[k].num === cur) i = k;
        var to = all[i + d]; if (to) show('gz' + to.num);
      };
      A.body.querySelector('.gz-older').addEventListener('click', function () { step(1); });
      A.body.querySelector('.gz-newer').addEventListener('click', function () { step(-1); });
      A.body.querySelector('.gz-dial').addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { e.preventDefault(); step(1); } else if (e.key === 'ArrowRight') { e.preventDefault(); step(-1); } });
      A.body.querySelector('.ml-news').addEventListener('click', function () { newsroom(); });
      A.paintDial = paintDial;
      var stopClock = function () { clearInterval(ct); ct = 0; };
      A.stop = stopClock;
      var paintOwner = function () {
        A.body.querySelectorAll('.ml-owner').forEach(function (li) { li.hidden = !letterBox; });
        if (letterBox) A.body.querySelector('.ml-n').textContent = letterBox.unread ? letterBox.unread + ' new' : '';
      };
      var show = function (v) {
        stopClock();
        A.body.querySelectorAll('.mail-list button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === v); });
        A.body.querySelector('.gz-dial').classList.toggle('on', /^gz/.test(v));
        if (v === 'write' || v === 'box') { toggleArch(false); return v === 'write' ? writeLetter(pane) : letterInbox(pane, paintOwner); }
        var issue = +String(v).replace(/^gz/, '') || gzLatest();
        if (issue < 2) issue = gzLatest();
        cur = issue; paintDial();
        if (issue > MAIL_ISSUE || issue === 12) {   // from the Newsroom (#12 is a Newsroom special between built-in #11 and #13)
          pane.innerHTML = '<article class="gazette"><p class="gz-foot">Fetching issue #' + issue + ' from the printing press…</p></article>';
          rpc('gry_gazette_issue', { p_num: issue }).then(function (is) {
            if (cur !== issue) return;
            // the issue number readers see needs the index (leaflets are not counted); a deep link can beat the index here
            var paint = function () {
              if (cur !== issue) return;
              if (is && is.num) is.disp = gzInfo(issue).disp;
              pane.innerHTML = is && is.num ? gzIssueHtml(is) : '<article class="gazette"><p class="gz-foot">Issue #' + issue + ' is not on the stands (yet).</p></article>';
              wire();
            };
            if (is && is.num && !gzAll().some(function (x) { return x.num === issue; })) gzLoadIndex(true).then(paint, paint); else paint();
          }, function () { if (cur === issue) pane.innerHTML = '<article class="gazette"><p class="gz-foot">The printing press is not answering. Try again in a minute.</p></article>'; });
          return;
        }
        pane.innerHTML = issue === 13 ? gazette13() : issue === 11 ? gazette11() : issue === 10 ? gazette10() : issue === 9 ? gazette9() : issue === 8 ? gazette8() : issue === 7 ? gazette7() : issue === 6 ? gazette6() : issue === 5 ? gazette5() : issue === 4 ? gazette4() : issue === 2 ? '<article class="gazette"><header><p class="gz-top"><span>Issue #2</span><span>Price: 0 PEP</span><span>Weekly, soon</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
        '<p class="gz-stop">🚧 Under construction. The presses are still warming up.</p>' +
        '<section><p class="gz-kick">Front page</p><h4>Hello world!</h4>' +
        '<p>Welcome to the very first Pond Gazette. This pond is being built while you read this: new apps, games and pages land almost every day, and we are just getting started.</p>' +
        '<p><b>Got an idea, a wish or a bug?</b> Write a letter right here in Frog Mail. It goes straight to the editor, every letter is read, and the best ideas get built.</p>' +
        '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write a letter</button><button type="button" class="app-btn gz-lan">Or say it in LAN Party →</button></div></section>' +
        '<section class="gz-wp"><p class="gz-kick">Extra! Extra!</p><h4>Pepe packs his backpack: Pepe Guesser starts soon</h4>' +
        '<div class="gz-wpbox"><img src="img/wp-pepe.webp" alt="Pepe the explorer with binoculars" width="110" height="104"><div>' +
        '<p>Every day Pepe sends one photo from somewhere in the world. You get 2 minutes and one pin on the map. The closer you get, the more points: up to 5000 a day.</p>' +
        '<p><b>And free PEP for everyone!</b> 1 PEP for every 50 points, paid by the host every week. Discord players get up to 100 PEP a day, guests up to 50.</p>' +
        '<p class="gz-count"></p></div></div>' +
        '<div class="app-row"><button type="button" class="app-btn gz-wpgo">Open Pepe Guesser →</button><button type="button" class="app-btn gz-wpad">Watch the PEP-TV ad</button></div></section>' +
        '<section class="gz-lead"><p class="gz-kick">Classifieds</p><h4>HELP WANTED: a frog to run game night</h4>' +
        '<div class="gz-frame ptv"><div class="ptv-top"><span class="ptv-live">LIVE</span><b>PEP-TV</b><span class="ptv-ch">CH 1 · PEPE PICTURES PRIME TIME</span></div><div class="ptv-stage"><div class="ptv-scene on"><h3 class="ad-big">WANTED:<br>a frog to run<br><em>game night!</em></h3></div></div></div>' +
        '<p>Pepe Pictures, the weekly quiz night, needs a host: set the date, pick the pictures, start the rounds and crown the winner. All in the chat.</p>' +
        '<button type="button" class="app-btn gz-tv">More on PEP-TV →</button></section>' +
        '<section class="gz-soon"><p class="gz-kick">Coming in the weekly issues</p><ul><li><b>The week in numbers:</b> price, hashrate, new blocks and supply, with sources.</li><li><b>Pond Picks:</b> the best posts and memes, picked by the community.</li><li><b>Game night winners</b> and the best Pepe Miner runs.</li></ul></section>' +
        '<p class="gz-foot">When a new issue lands, the flag on the mailbox goes up.</p></article>' : '<article class="gazette"><header><p class="gz-top"><span>Issue #3</span><span>Price: 0 PEP</span><span>Weekly</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
          '<section><p class="gz-kick">Front page</p><h4>Yo dawg, we put an internet in your internet</h4>' +
          '<div class="gz-wpbox"><img src="img/laptop.webp" alt="Pepe at a laptop" width="120" height="96"><div>' +
          '<p>The pond is growing up. Not one more crypto dashboard you check once and forget: a small internet inside the internet, a place you actually want to come back to.</p>' +
          '<p><b>Every day:</b> a new Pepe Guesser photo and free PEP for good guesses, games with a Leaders board, the LAN Party chat. <b>Every week:</b> a fresh Gazette with your letters and notices. <b>Every time:</b> weird facts and PEP-TV.</p></div></div>' +
          '<p>You read it, you play it, and from now on you shape it.</p></section>' +
          '<section class="gz-wp"><p class="gz-kick">Extra! Extra!</p><h4>Pepe Guesser is open for everyone</h4>' +
          '<div class="gz-wpbox"><img src="img/wp-pepe.webp" alt="Pepe the explorer with binoculars" width="110" height="104"><div>' +
          '<p>One photo a day, 2 minutes, one pin on the map. Up to 5000 points, and 1 PEP for every 50 points, paid weekly. Call it the pond faucet: you just have to know your geography.</p>' +
          '<p class="gz-count"></p></div></div>' +
          '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s photo →</button></div></section>' +
          '<section class="gz-letters"><p class="gz-kick">New column</p><h4>Letters to the Editor</h4>' +
          '<p>Our editor-in-chief is fully licensed (the licence is a sticky note on the monitor) and reads every single letter. Ideas, bugs, wishes, complaints about the frogs: send it in.</p>' +
          '<p>Tick <b>“OK to print”</b> and the best letters land right here in the next issue.</p>' +
          '<button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button></section>' +
          '<section class="gz-board"><p class="gz-kick">Notice board</p><ul class="gz-notes">' +
          '<li><b>📌 The editor is listening.</b> Frog Mail → Letters to the Editor. Up to 3 letters a day.</li>' +
          '<li class="gz-tvnote"></li>' +
          '<li><b>📌 HELP WANTED:</b> a frog to run game night (Pepe Pictures). <a href="#" class="gz-tv">Details on PEP-TV</a></li>' +
          '<li><b>📌 Your notice here.</b> Selling a meme, looking for a chess rival, starting a Pepe club? Send it as a letter, tick “OK to print”.</li>' +
          '</ul></section>' +
          '<section class="gz-facts"><p class="gz-kick">Did you know?</p><ul>' +
          '<li>PEP has its own blockchain. There was no premine: every coin in existence came from mining.</li>' +
          '<li>Since block 600,000 every block pays a fixed 10,000 PEP. No more halvings.</li>' +
          '<li>The Pond Gazette has exactly one editor and zero fact-checkers. The facts above came with receipts anyway.</li></ul></section>' +
          '<p class="gz-foot">When a new issue lands, the flag on the mailbox goes up.</p></article>';
        wire();
      };
      var wire = function () {
        var on = function (sel, fn) { var x = pane.querySelector(sel); if (x) x.addEventListener('click', function (e) { e.preventDefault(); fn(); }); };
        gzWire(pane);
        gzShare(pane, cur);
        on('.gz-write', function () { show('write'); });
        on('.gz-pass', function () { frenPassport(); });
        on('.gz-fren', function () { avatarMaker(); });
        on('.gz-betaad', function () { adPlayer(Math.max(0, adByFile('pond_beta.mpg'))); });
        on('.gz-lan', function () { lanParty(); });
        on('.gz-paint', function () { drawGuess(); });
        on('.gz-wpgo', wheresPepe);
        on('.gz-king', function () { pondKingApp(); });
        on('.gz-wpgo2', wheresPepe);
        on('.gz-hof', function () { wpHallOfFame(); });
        on('.gz-king2', function () { pondKingApp(); });
        on('.gz-wpad', function () { adPlayer(Math.max(0, adByFile('pepe_guesser.mpg'))); });
        on('.gz-tv', function () { adPlayer(Math.max(0, adByFile('host_wanted.mpg'))); });
        var tvn = pane.querySelector('.gz-tvnote');
        if (tvn) {
          var ai = adByFile('internet_in_your_internet.mpg');
          tvn.innerHTML = ai >= 0 ? '<b>📌 New on PEP-TV:</b> “An internet in your internet”. <a href="#" class="gz-newad">Watch the ad</a>' : '<b>📌 ' + (function () { var at = new Date(Date.parse('2026-11-04T20:00:00+01:00')); return (at.toDateString() === new Date().toDateString() ? 'Today' : 'Tomorrow') + ' at ' + at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); })() + ' on PEP-TV:</b> a new ad about where the pond is heading. Stay tuned.';
          on('.gz-newad', function () { adPlayer(ai); });
        }
        on('.gz-frog', pondWarsApp);
        on('.gz-frogad', function () { adPlayer(Math.max(0, adByFile('frogageddon.mpg'))); });
        on('.gz-miner', minerApp);
        on('.gz-yeet', function () { yeetApp(); });
        pane.querySelectorAll('.gz-poll').forEach(paintPoll);
        var avas = pane.querySelectorAll('.gz-ava');   // Gazette #11: the frens' own Fren avatars
        if (avas.length) avatarOptions().then(function (o) {
          passportCss();
          avas.forEach(function (x) { var look = x.getAttribute('data-ava') === 'king' ? GZ11_KING : GZ11_NAUX; x.replaceChildren(avatarStack(o, look, 'The Fren of ' + x.getAttribute('data-nick'))); });
        }, function () {});
        var ng = pane.querySelector('.gz-ng');   // how far the new-game poll is from 15 YES
        if (ng) rpc('gry_new_game', {}).then(function (r) {
          if (!r || r.yes == null) { ng.remove(); return; }
          ng.innerHTML = r.open ? '🎉 <b>' + fmt.int(r.yes) + ' YES: it is open!</b> Look in the games menu.' : '<b>' + fmt.int(r.yes) + ' / ' + fmt.int(r.need) + ' YES</b> so far.';
        }, function () { ng.remove(); });
        on('.gz-online', function () {
          show('write');
          var lb = pane.querySelector('.lt-body'); if (lb) { lb.value = 'Dear Editor, I want FROGAGEDDON online! '; lb.dispatchEvent(new Event('input')); lb.focus(); }
        });
        var live = pane.querySelector('.gz-live');   // today's real Pepe Guesser count, next to the record
        if (live) rpc('gry_wp_count').then(function (c) { if (c && c.players) live.innerHTML = 'Today so far: <b>' + fmt.int(c.players) + (c.players === 1 ? ' player' : ' players') + '</b> 🐸'; else live.remove(); }, function () { live.remove(); });
        var gp = pane.querySelector('.gz-price');   // the live PEP price, same source as the tray
        if (gp) {
          if (!window.PepPrices) gp.remove();
          else window.PepPrices.pepQuote().then(function (q) {
            if (!q || q.usd == null) { gp.remove(); return; }
            gp.innerHTML = 'PEP now: <b>' + fmt.usd(q.usd) + '</b>' + (q.change_24h == null ? '' : ' (' + (q.change_24h < 0 ? '▼ ' : '▲ ') + fmt.pct(Math.abs(q.change_24h)) + ' in 24 h)');
          }, function () { gp.remove(); });
        }
        var cnt = pane.querySelector('.gz-count:not(.gz-live):not(.gz-price)');
        if (cnt) { var paintCount = function () { cnt.innerHTML = launchText(); }; paintCount(); ct = setInterval(paintCount, 1000); }
      };
      A.body.querySelectorAll('.mail-list button').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-v')); }); });
      A.show = show;
      paintOwner();
      checkLetters().then(paintOwner);
      show('gz');
    }, 760);
    if (view && A && A.show) A.show(view);
  }
  function writeLetter(pane) {
    var me = whoAmI(), nick = ''; try { nick = localStorage.getItem('pepgry-nick') || ''; } catch (e) {}
    pane.innerHTML = '<form class="letter"><p class="lt-head"><b>To:</b> The Editor-in-chief, The Pond Gazette<br><b>From:</b> ' +
      (me && me.discord ? esc(me.name) + ' <span class="hs-ok" title="Verified with Discord">✓</span>'
        : '<input class="ac-in lt-name" maxlength="40" placeholder="Your nickname (optional)" value="' + esc(nick) + '">') + '</p>' +
      '<textarea class="ac-in lt-body" rows="7" maxlength="1500" placeholder="Dear Editor, … An idea, a bug, a game you want, a notice for the board, anything."></textarea>' +
      '<label class="lt-print"><input type="checkbox" class="lt-ok"> OK to print my letter (and name) in the Gazette</label>' +
      '<div class="app-row"><button type="submit" class="app-btn go lt-send">✉️ Send</button><span class="lt-left hs-note"></span></div>' +
      '<p class="hs-note lt-msg">' + (me ? 'Only the editor reads letters. Up to 3 a day.' : 'Sending takes a quick log on: one click as a guest (after a short bot check) or with Discord. Only the editor reads letters. Up to 3 a day.') + '</p></form>';
    var f = pane.querySelector('form'), body = f.querySelector('.lt-body'), left = f.querySelector('.lt-left'), msg = f.querySelector('.lt-msg'), btn = f.querySelector('.lt-send');
    var count = function () { left.textContent = (1500 - body.value.length) + ' left'; };
    var hint = msg.textContent;
    body.addEventListener('input', function () { count(); if (msg.classList.contains('err')) { msg.classList.remove('err'); msg.textContent = hint; } }); count();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = body.value.trim(), nm = f.querySelector('.lt-name');
      if (text.length < 2) { msg.textContent = 'Write a few words first.'; msg.classList.add('err'); body.focus(); return; }
      btn.disabled = true; msg.classList.remove('err'); msg.textContent = 'Sending…';
      freshSession().then(function (s) { return s || (msg.textContent = 'Quick bot check…', guestSignIn()); })
        .then(function () { return chatRpc('gry_letter_send', { p_body: text, p_name: nm ? nm.value.trim() : '', p_page: location.pathname, p_print: !!f.querySelector('.lt-ok').checked }); })
        .then(function () {
          pane.innerHTML = '<div class="tip lt-done"><img src="img/gif-045.webp" alt="" width="96" height="96"><div><b>Letter sent! 🐸</b><p>It landed on the editor\'s desk. If you ticked “OK to print”, watch the next issue of the Gazette.</p><button type="button" class="app-btn lt-again">Write another</button></div></div>';
          pane.querySelector('.lt-again').addEventListener('click', function () { writeLetter(pane); });
        }, function (err) { btn.disabled = false; msg.textContent = err.message || 'The mailbox cannot be reached right now. Try again in a minute.'; msg.classList.add('err'); });
    });
    setTimeout(function () { body.focus(); }, 50);
  }
  function letterInbox(pane, after) {
    pane.innerHTML = '<p class="hs-note">Opening the mailbox…</p>';
    checkLetters().then(function (box) {
      if (after) after();
      if (!box) { pane.innerHTML = '<p class="hs-note">Only the site owner can open this mailbox.</p>'; return; }
      if (!box.letters.length) { pane.innerHTML = '<div class="letters"><p class="hs-note">No letters yet. When someone writes, the flag on the mailbox goes up.</p></div>'; return; }
      // Passport owner tools (only with the Passport beta on, until its migrations run on launch day):
      // the "Printed" mark (Junior Editor 1, Senior Editor 5, Vox Populi 10) and BALI.
      var tools = function (l) {
        if (!FREN) return '';
        var t = '';
        if (l.print) t += '<button type="button" class="app-btn lt-printed" aria-pressed="' + !!l.printed + '" title="Printed in The Pond Gazette. Counts for Junior Editor (1), Senior Editor (5) and Vox Populi (10).">' +
          (l.printed ? '✅ Printed' : '🖨 Mark printed') + '</button>';
        return t;
      };
      var printedNote = function (l) { return l.discord && l.printed_count ? 'Printed letters from this fren: ' + l.printed_count + '. ' : ''; };
      pane.innerHTML = '<div class="letters">' + (FREN ? '<div class="app-row lt-bali"><span class="grow">BALI mythic stamp: <b>' + (box.bali_open ? 'open' : 'closed') + '</b></span>' +
          '<button type="button" class="app-btn lt-bali-btn">' + (box.bali_open ? 'Close BALI' : '🏝 PEP hit $0.01? Open BALI…') + '</button></div>' : '') + box.letters.map(function (l) {
        return '<details class="lt-item' + (l.read ? '' : ' new') + '" data-id="' + l.id + '"><summary><b>' + (l.discord ? esc(l.name) + ' <span class="hs-ok" title="Discord">✓</span>' : esc(l.name) + ' <small>(guest)</small>') + '</b>' +
          '<small>' + esc(new Date(l.at).toLocaleString('en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</small>' +
          (l.print ? '<span class="lt-tag">' + (l.printed ? '✅ Printed' : '🖨 OK to print') + '</span>' : '') + '<span class="lt-peek">' + esc(l.body.slice(0, 70)) + '</span></summary>' +
          '<p class="lt-text">' + esc(l.body) + '</p><p class="hs-note lt-note">' + (l.page ? 'Sent from ' + esc(l.page) + '. ' : '') + esc(printedNote(l)) + '</p>' +
          '<div class="app-row">' + tools(l) + '<button type="button" class="app-btn lt-del">🗑 Delete</button></div></details>';
      }).join('') + '</div>';
      var baliBtn = pane.querySelector('.lt-bali-btn');
      if (baliBtn) baliBtn.addEventListener('click', function () {
        var opening = !box.bali_open;
        // opening hands the mythic stamp to every fren who visits, so it takes a second click
        if (opening && !baliBtn.classList.contains('armed')) {
          baliBtn.classList.add('armed');
          baliBtn.textContent = 'Only if PEP is really at $0.01: click again to give BALI to every fren';
          setTimeout(function () { if (baliBtn.classList.contains('armed')) { baliBtn.classList.remove('armed'); baliBtn.textContent = '🏝 PEP hit $0.01? Open BALI…'; } }, 6000);
          return;
        }
        baliBtn.classList.remove('armed');
        baliBtn.disabled = true;
        rpc('gry_passport_bali', { p_open: opening }).then(function (r) {
          box.bali_open = !!(r && r.bali_open);
          baliBtn.disabled = false;
          baliBtn.textContent = box.bali_open ? 'Close BALI' : '🏝 PEP hit $0.01? Open BALI…';
          baliBtn.previousSibling.innerHTML = 'BALI mythic stamp: <b>' + (box.bali_open ? 'open' : 'closed') + '</b>' + (box.bali_open ? ' · every fren gets it on their next visit' : '');
        }, function (e) { baliBtn.disabled = false; alert(e.message); });
      });
      pane.querySelectorAll('.lt-item').forEach(function (d) {
        var id = +d.getAttribute('data-id');
        d.addEventListener('toggle', function () {
          if (!d.open || !d.classList.contains('new')) return;
          d.classList.remove('new');
          rpc('gry_letter_mark', { p_id: id }).then(function () { if (letterBox && letterBox.unread) letterBox.unread--; paintMail(); if (after) after(); }, function () {});
        });
        var l = box.letters.find(function (x) { return x.id === id; }) || {};
        var pr = d.querySelector('.lt-printed');
        if (pr) pr.addEventListener('click', function () {
          pr.disabled = true;
          rpc('gry_letter_printed', { p_id: id, p_printed: !l.printed }).then(function (r) {
            l.printed = !!(r && r.printed);
            if (r && typeof r.printed_count === 'number') {
              l.printed_count = r.printed_count;
            }
            pr.disabled = false;
            pr.setAttribute('aria-pressed', String(l.printed));
            pr.textContent = l.printed ? '✅ Printed' : '🖨 Mark printed';
            var tag = d.querySelector('.lt-tag'); if (tag) tag.textContent = l.printed ? '✅ Printed' : '🖨 OK to print';
            d.querySelector('.lt-note').textContent = (l.page ? 'Sent from ' + l.page + '. ' : '') + printedNote(l);
          }, function (e) { pr.disabled = false; alert(e.message); });
        });
        d.querySelector('.lt-del').addEventListener('click', function () {
          if (!confirm('Delete this letter for good?')) return;
          rpc('gry_letter_mark', { p_id: id, p_delete: true }).then(function () { d.remove(); }, function (e) { alert(e.message); });
        });
      });
    });
  }

