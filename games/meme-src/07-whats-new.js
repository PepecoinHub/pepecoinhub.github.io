  // ---------- What's new in the pond + where to start (owner, 28 Dec 2026) ----------
  // The first Pond Vote: "I don't know where to start or what's new" was the top complaint. So one panel is now the first thing on
  // the home screen: three steps for somebody new, today's things for everybody else, and under them the news: titles only, one tap
  // unfolds a story, another folds it back. The same list with filters is a window (Start > Pond life, #news). PEPMAS.EXE and
  // Welcome no longer jump up by themselves on the first visit: the panel says it shorter.
  // The news come from gry_pond_news (update_pond_news.sql). Without it: the Gazette and PEP-TV, from what the page already knows.
  // Official (owner, 30 Dec 2026) = only what the Pepecoin team itself says; Socials = posts on X or Reddit the owner picked. Both are
  // written by hand from his screenshots (rows 'announcement' and 'social' in games.pond_news). PEP Spotted is the frens' own list.
  // An official one stays on top for its first 48 hours, so an issue of the Gazette does not push it down.
  var NEWS_KIND = { announcement: ['📣', 'Official'], social: ['💬', 'Socials'], gazette: ['📰', 'Gazette'], tv: ['📺', 'PEP-TV'], update: ['🔧', 'Updates'], other: ['🐸', 'Other'] };
  var NEWS_NONE = { announcement: 'Nothing official right now. When the Pepecoin team has news, you will find it here.', social: 'Nothing here yet. Good posts about PEP from X and Reddit land here.' };
  function newsPin(x) { return x.kind === 'announcement' && Date.now() + newsNow - Date.parse(x.at) < 48 * 36e5; }
  function newsTabs(f, l, paint) {   // the buttons over a list: Official and Socials are always there, the rest when there is something in it
    var has = { announcement: 1, social: 1 }; l.forEach(function (x) { has[x.kind] = 1; });
    f.innerHTML = '<button type="button" class="app-btn" data-k="" aria-pressed="true">All</button>' + Object.keys(NEWS_KIND).filter(function (k) { return has[k]; }).map(function (k) { return '<button type="button" class="app-btn" data-k="' + k + '" aria-pressed="false">' + NEWS_KIND[k][0] + ' ' + NEWS_KIND[k][1] + '</button>'; }).join('');
    f.onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; f.querySelectorAll('[data-k]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); paint(b.getAttribute('data-k')); };
  }
  function newsPaint(ul, l, kind, max, openId) {
    var L = l.filter(function (x) { return !kind || x.kind === kind; }); newsRows(ul, max ? L.slice(0, max) : L, openId); ul.scrollTop = openId ? ul.scrollTop : 0;
    if (!L.length) ul.innerHTML = '<li class="nws-w">' + (NEWS_NONE[kind] || 'Nothing here lately. Even frogs sleep sometimes.') + '</li>';
  }
  var newsJob = null, newsNow = 0;   // newsNow: how far the server's clock is from this device's
  var PNOW = null, pnowSt = {}, newsSeen = '';
  try { pnowSt = JSON.parse(localStorage.getItem('pondos-now') || '{}') || {}; newsSeen = sessionStorage.getItem('pondos-news-seen') || localStorage.getItem('pondos-news-seen') || ''; } catch (e) {}
  function pnowSave() { try { localStorage.setItem('pondos-now', JSON.stringify(pnowSt)); } catch (e) {} }
  function newsAds() {   // the ads that are part of the site have a day, not an hour
    return ADS.filter(function (a) { return a.added && !a.remote && (!a.until || Date.parse(a.until) > Date.now()) && (!a.from || a.from <= Date.now()); })
      .map(function (a) { return { id: 'tv-' + a.file.replace(/\.mpg$/, '').replace(/_/g, '-'), kind: 'tv', title: a.title, body: 'A new one on PEP-TV.', go: 'ad:' + a.file, label: 'Watch it', at: a.added + 'T00:00:00Z', day: true }; });
  }
  function newsLoad() {
    if (newsJob) return newsJob;
    newsJob = rpc('gry_pond_news', { p_limit: 60 }).then(function (r) {
      if (!r || !Array.isArray(r.items)) throw new Error('no list');
      if (r.now) newsNow = Date.parse(r.now) - Date.now();
      return r.items;
    }).catch(function () {
      return gzLoadIndex().then(function (g) { return g.issues.map(function (x) { return { id: 'gazette-' + x.num, kind: 'gazette', title: x.title, body: '', go: 'gz' + x.num, label: 'Read it', at: x.at }; }); });
    }).then(function (l) {
      var seen = {};
      return l.concat(newsAds()).filter(function (x) { var ok = x && NEWS_KIND[x.kind] && x.title && !isNaN(Date.parse(x.at)) && !seen[x.id]; if (ok) seen[x.id] = 1; return ok; })
        .sort(function (a, b) { return newsPin(b) - newsPin(a) || Date.parse(b.at) - Date.parse(a.at); });
    });
    setTimeout(function () { newsJob = null; }, 3e5);
    return newsJob;
  }
  function newsAgo(x) {
    var m = Math.max(0, Math.round((Date.now() + newsNow - Date.parse(x.at)) / 6e4)), h = Math.floor(m / 60), d = Math.floor(h / 24);
    if (x.day) return d < 1 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? d + 'd ago' : fmt.date(Date.parse(x.at));
    return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : h < 24 ? h + 'h ago' : d < 14 ? d + 'd ago' : fmt.date(Date.parse(x.at));
  }
  function newsFresh(x) { return !!newsSeen && Date.parse(x.at) > Date.parse(newsSeen); }
  function newsGo(x) {
    if (x.url && !x.go) return window.open(x.url, '_blank', 'noopener');
    if (/^gz\d+$/.test(x.go)) frogMail(x.go); else if (x.go.indexOf('ad:') === 0) gzRun(x.go); else openAny(x.go);
  }
  function newsShare(x, say) {
    var url = 'https://pepecoinhub.com/meme/#news=' + x.id, text = x.title + ' 🐸';
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: x.title, text: text, url: url }).catch(function () {}); return; }
    var all = text + ' ' + url, done = function () { say('Link copied ✓'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(done, function () { say(all); }); else say(all);
  }
  // rows of news in a list: only one story is unfolded at a time
  function newsRows(ul, items, openId) {
    ul.innerHTML = items.map(function (x) {
      var k = NEWS_KIND[x.kind];
      return '<li class="nw nw-' + x.kind + (newsFresh(x) ? ' is-new' : '') + (newsPin(x) ? ' is-pin' : '') + '" data-id="' + esc(x.id) + '"><button type="button" class="nw-h" aria-expanded="false"><span class="nw-i" aria-hidden="true">' + k[0] + '</span><span class="nw-t"><b>' + esc(x.title) + '</b><small><i class="nw-k">' + k[1] + '</i> · ' + (x.src ? esc(x.src) + ' · ' : '') + newsAgo(x) + (newsPin(x) ? ' · 📌' : '') + '</small></span><i class="nw-a" aria-hidden="true">▾</i></button></li>';
    }).join('');
    var by = {}; items.forEach(function (x) { by[x.id] = x; });
    var fold = function (li) { var b = li.querySelector('.nw-b'); if (b) b.remove(); li.classList.remove('is-open'); li.querySelector('.nw-h').setAttribute('aria-expanded', 'false'); };
    var unfold = function (li) {
      ul.querySelectorAll('.is-open').forEach(fold);
      var x = by[li.getAttribute('data-id')], b = el('div', { class: 'nw-b' }, gzBody(x.body) +
        '<div class="app-row">' + (x.go || x.url ? '<button type="button" class="app-btn go nw-go">' + esc(x.label || 'Open') + ' →</button>' : '') + '<button type="button" class="app-btn nw-sh">🔗 Share</button><button type="button" class="app-btn nw-x">▴ Fold</button></div>');
      li.appendChild(b); li.classList.add('is-open'); li.classList.remove('is-new'); li.querySelector('.nw-h').setAttribute('aria-expanded', 'true');
      if (b.querySelector('.nw-go')) b.querySelector('.nw-go').addEventListener('click', function () { newsGo(x); });
      b.querySelector('.nw-sh').addEventListener('click', function (e) { var t = e.currentTarget; newsShare(x, function (s) { t.textContent = s; }); });
      b.querySelector('.nw-x').addEventListener('click', function () { fold(li); li.querySelector('.nw-h').focus(); });
      if (ul.scrollHeight > ul.clientHeight + 2) ul.scrollTop = li.offsetTop - ul.offsetTop - 2;
    };
    ul.onclick = function (e) { var h = e.target.closest('.nw-h'); if (!h) return; var li = h.parentNode; if (li.classList.contains('is-open')) fold(li); else unfold(li); };
    if (openId) ul.querySelectorAll('.nw').forEach(function (li) { if (li.getAttribute('data-id') === openId) unfold(li); });
  }
  function pondNewsApp(openId) {
    if (typeof openId !== 'string') openId = '';
    var A = openApp('news', 'What’s new in the pond', 'news', function (A) {
      A.body.innerHTML = '<div class="nws"><div class="nws-f" role="group" aria-label="Show only"></div><ul class="nws-l"><li class="nws-w">Asking around the pond…</li></ul></div>';
      var f = A.body.querySelector('.nws-f'), ul = A.body.querySelector('.nws-l'), all = [], on = '';
      A.paint = function (id) { newsPaint(ul, all, on, 0, id); };
      newsLoad().then(function (l) {
        all = l; newsTabs(f, l, function (k) { on = k; A.paint(); });
        A.paint(openId);
      }, function () { ul.innerHTML = '<li class="nws-w">The news did not load. Check your connection and open it again.</li>'; });
    }, 560);
    if (openId && A.paint) A.paint(openId);
    return A;
  }
  // ---- the panel on the home screen ----
  if (mainEl && PAGE === 'index') (function () {
    var fresh = !localStorageKnown(), session = false;
    try { session = !sessionStorage.getItem('pondos-now'); sessionStorage.setItem('pondos-now', '1'); } catch (e) {}
    if (!('n' in pnowSt)) { pnowSt.n = 0; if (fresh) pnowSt.fresh = 1; }
    if (session) pnowSt.n++;
    pnowSave();
    var starter = pnowSt.fresh && pnowSt.n <= 3;   // the first three visits, or until "I know my way"
    var P = PNOW = el('section', { class: 'pnow win active', 'aria-label': 'What’s new in the pond' },
      '<div class="win-bar"><img src="' + ico('news') + '" alt="" width="16" height="16"><span class="win-t">Today in the pond</span><span class="pnow-n" hidden></span><span class="win-ctl"><button type="button" class="pnow-min" aria-label="Fold the panel" aria-expanded="true">' + ICO.min + '</button></span></div>' +
      '<div class="pnow-body"><div class="pnow-l"></div><div class="pnow-r"><p class="pnow-h">📣 What’s new</p><div class="nws-f" role="group" aria-label="Show only"></div><ul class="nws-l"><li class="nws-w">Asking around the pond…</li></ul><button type="button" class="app-btn pnow-all">All news in a window →</button></div></div>');
    var L = P.querySelector('.pnow-l'), badge = P.querySelector('.pnow-n'), min = P.querySelector('.pnow-min');
    var act = function (h) { return function () { h(); }; };
    var row = function (n, icon, t, s, fn, cls) { var b = el('button', { type: 'button', class: 'pnow-b' + (cls ? ' ' + cls : '') }, (n ? '<i class="pnow-no">' + n + '</i>' : '') + '<img src="' + ico(icon) + '" alt="" width="36" height="36"><span><b>' + t + '</b><small>' + s + '</small></span>'); b.addEventListener('click', act(fn)); return b; };
    var paintLeft = function () {
      L.textContent = ''; P.classList.toggle('is-starter', !!starter);
      L.appendChild(el('p', { class: 'pnow-h' }, starter ? '👋 New here? Start with these three' : '🐸 Today'));
      var box = L.appendChild(el('div', { class: 'pnow-bs' }));
      var drop = Date.now() < Date.UTC(2027, 0, 1, 11);
      var gm = row(starter ? 1 : 0, 'gif-085-still', starter ? 'Say gm in the chat' : 'LAN Party', starter ? 'No sign-up. Frens answer.' : 'The chat is open', lanParty);
      var gift = drop ? row(starter ? 2 : 0, 'pep-logo', starter ? 'Take today’s free PEP' : 'Today’s free PEP', 'Paste a PEP address, press Join', lanParty) : row(starter ? 2 : 0, 'pep-logo', 'What is PEP?', 'Its own blockchain, two minutes to read', function () { location.href = 'which-pepecoin.html'; });
      var photo = row(starter ? 3 : 0, 'wheres-pepe', starter ? 'Find Pepe on the map' : 'Photo of the day', 'One photo a day, two minutes', wheresPepe);
      [gm, gift, photo].forEach(function (b) { box.appendChild(b); });
      if (starter) {
        var f = el('p', { class: 'pnow-f' }, '<button type="button" class="pnow-g">📖 Explain everything</button><button type="button" class="pnow-k">I know my way ✕</button>');
        f.querySelector('.pnow-g').addEventListener('click', function () { guideApp(); });
        f.querySelector('.pnow-k').addEventListener('click', function () { pnowSt.fresh = 0; starter = false; pnowSave(); paintLeft(); });
        L.appendChild(f);
      } else box.appendChild(row(0, 'golf', 'Pond Golf', '3 new holes today', golfApp));
      if (drop) setTimeout(function () { wpRpc('gry_gdrop_state').then(function (st) { var d = st && st.drop, left = d && Date.parse(d.closes_at) - Date.now(); if (d && left > 0) gift.querySelector('small').textContent = dropPep(d.pool) + ' PEP · ' + d.entries + ' in · ' + dropLeft(left) + ' left'; }, function () {}); }, 0);
      setTimeout(function () { rpc('gry_wp_count').then(function (c) { if (c && c.players) photo.querySelector('small').textContent = c.players + (c.players === 1 ? ' fren' : ' frens') + ' played today'; }, function () {}); }, 0);
    };
    paintLeft();
    var fold = function (on) { P.classList.toggle('is-min', on); min.setAttribute('aria-expanded', String(!on)); min.setAttribute('aria-label', on ? 'Unfold the panel' : 'Fold the panel'); min.innerHTML = on ? ICO.max : ICO.min; };
    fold(!!pnowSt.min);
    P.querySelector('.win-bar').addEventListener('click', function (e) { if (!e.target.closest('.pnow-min') && !P.classList.contains('is-min')) return; pnowSt.min = P.classList.contains('is-min') ? 0 : 1; pnowSave(); fold(!!pnowSt.min); });
    P.querySelector('.pnow-all').addEventListener('click', function () { pondNewsApp(); });
    // on a computer the news live in Pond HQ (07-today-home.js), without a window of their own
    var put = function () { var hq = window.innerWidth > 1100 && document.querySelector('.hq-news'); P.classList.toggle('in-hq', !!hq);
      if (hq) { hq.appendChild(P); hq.querySelector('.hq-h').appendChild(badge); return; } P.querySelector('.win-bar').insertBefore(badge, P.querySelector('.win-ctl'));
      if (window.innerWidth > 1100) mainEl.insertBefore(P, mainEl.firstChild); else { var d = document.querySelector('nav.desk'); d.parentNode.insertBefore(P, d); } };
    put(); var tm = 0; addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { if ((window.innerWidth > 1100) !== (P.parentNode === mainEl || P.classList.contains('in-hq'))) put(); }, 200); });
    var loadNews = P.again = function () {
      newsLoad().then(function (l) {
        var n = l.filter(newsFresh).length;
        var ul = P.querySelector('.nws-l'), paint = function (k) { newsPaint(ul, l, k, 12); };
        newsTabs(P.querySelector('.nws-f'), l, paint); paint('');
        badge.hidden = !n; badge.textContent = n + ' new'; badge.title = 'Since your last visit';
        // from now on "new" means newer than this; this visit keeps its marks until the tab is closed
        try { if (!sessionStorage.getItem('pondos-news-seen')) sessionStorage.setItem('pondos-news-seen', newsSeen || new Date().toISOString()); localStorage.setItem('pondos-news-seen', new Date(Date.now() + newsNow).toISOString()); } catch (e) {}
      }, function () { P.querySelector('.nws-l').innerHTML = '<li class="nws-w">The news did not load. Try again in a minute.</li>'; });
    };
    setTimeout(loadNews, 0);
  })();
  function newsAgain() { newsJob = null; if (PNOW && PNOW.again) PNOW.again(); }   // the owner changed the news (PEP Spotted): ask the server again
  function localStorageKnown() {   // was this browser here before? Any setting of PondOS counts
    try { for (var i = 0; i < localStorage.length; i++) if (/^(pondos-|pepgry|phw-|pk-|wp-|sp-)/.test(localStorage.key(i) || '') && localStorage.key(i) !== 'pondos-now') return true; } catch (e) {}
    return false;
  }
  var nwh = mainEl && /^#news(?:=([a-z0-9-]{2,60}))?$/.exec(location.hash);   // a shared story: #news=<id>
  if (nwh) setTimeout(function () { pondNewsApp(nwh[1] || ''); }, 0);
