/* PondOS, loaded only when it is opened: the Fren Passport window.
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['fren-passport'] = function (OS) {
  function ppIcon(name) { return OS.ppSprite('pp-art pp-art-icon', OS.PP_ICONS, name); }
  // other: { id, nick } opens another fren's passport, read only (one window per fren); without it, your own
  function frenPassport(fromCache, other) {
    var mine = OS.sbSession();
    if (other && (!OS.FREN_ID.test(other.id || '') || (mine && mine.userId === other.id))) other = null;   // your own name opens your own
    var who = other ? other.nick || 'this fren' : '';
    var A = OS.openApp(other ? 'passport:' + other.id.toLowerCase() : 'passport', other ? (other.nick ? 'Fren Passport - ' + other.nick : 'Fren Passport') : 'Fren Passport - Properties', 'pep-logo', function (A) {
      OS.passportCss();
      A.host.classList.add('fren-win');
      A.body.innerHTML = '<div class="passport"><p class="passport-muted" role="status">' + (other ? 'Loading the Fren Passport of ' + OS.esc(who) + '…' : 'Loading your Fren Passport…') + '</p></div>';
      function notice(message, needsLogin) {
        var box = A.body.querySelector('.passport');
        if (!box) return;
        box.replaceChildren();
        var p = OS.el('p', {class:'passport-note',role:'status'}); p.textContent = message; box.appendChild(p);
        if (needsLogin) {
          var row = OS.el('div', {class:'app-row'});
          var b = OS.el('button', {type:'button',class:'app-btn'}); b.textContent = 'Log on with Discord';
          b.addEventListener('click', OS.logOn); row.appendChild(b);
          var t = OS.el('button', {type:'button',class:'app-btn'}); t.textContent = 'Try the Avatar Maker';
          t.addEventListener('click', function () { OS.avatarMaker(); }); row.appendChild(t);
          box.appendChild(row);
        }
      }
      // The Passport is the hand-drawn open booklet inside the PondOS window chrome. The page art has
      // every sample value erased; the live layer on top fills in only real server data:
      //  - left page: the saved avatar shows through the photo window; Fren ID / nickname / member since / status
      //  - right page: the earned stamps (server earned_at only), then '?' slots; the BALI stamp is printed
      //    on the page and stays locked (future server-verified $0.01 condition, never awarded or priced here)
      //  - My Fren Journey and Next Milestone: factual counters only; no XP, levels or invented ranks
      // Tabs (Overview, Stamps, Collection, Stats) show the same data in list form.
      var tab = 0;
      A.render = function () {
        var d = other ? A.view : OS.passportMine(), box = A.body.querySelector('.passport');
        if (!d || !box) return;
        var state=d.state, catalog=d.catalog;
        var earnedBadges = Array.isArray(state.achievements) ? state.achievements : [];
        var discovered = Array.isArray(state.secrets) ? state.secrets : [];
        var owned = Array.isArray(state.items) ? state.items : [];
        var find = function(list,id) { return list.find(function(x){return x.id===id;}); };
        var badges = catalog && Array.isArray(catalog.achievements) ? catalog.achievements : earnedBadges;
        var secrets = catalog && Array.isArray(catalog.secrets) ? catalog.secrets : discovered;
        var items = catalog && Array.isArray(catalog.items) ? catalog.items : owned;
        // honest earned test: present in server state with a real earned_at timestamp
        var earnedOf = function(id){ var e=find(earnedBadges,id); return e && e.earned_at ? e : null; };
        var MYTHIC_ID = 'bali';
        // Only what can be earned today is listed, plus the few catalog 'teaser' entries shown as '???' so
        // players know more is coming. Everything else that is planned stays out of sight until it goes live.
        var listed = function(x, got){ return x.status==='live' || x.teaser || !!got; };
        var regular = badges.filter(function(x){ return x.id!==MYTHIC_ID && (x.tier!=='mythic') && listed(x, earnedOf(x.id)); });
        var goal = regular.filter(function(x){ return x.status==='live' || !!earnedOf(x.id); }).length;
        secrets = secrets.filter(function(x){ var s = find(discovered, x.id); return listed(x, s && s.discovered_at); });
        items = items.filter(function(x){ return listed(x, find(owned, x.id)); });
        var secretsGoal = secrets.filter(function(x){ return x.status==='live'; }).length;
        var itemsGoal = items.filter(function(x){ return x.status==='live'; }).length;
        var earnedList = regular.filter(function(x){ return !!earnedOf(x.id); })
          .sort(function(a,b){ return String(earnedOf(b.id).earned_at).localeCompare(String(earnedOf(a.id).earned_at)); });
        var earnedCount = earnedList.length;
        var secretsCount = discovered.filter(function(s){ return !!s.discovered_at; }).length;
        var itemsCount = owned.length;
        // account age in whole days. This is NOT an activity counter (see the badge decisions doc).
        var days = state.member_since ? Math.max(0, Math.floor((Date.now() - new Date(state.member_since).getTime()) / 86400000)) : null;
        // games.yeet_records.best is stored in tenths of a metre (0..60000 = 0..6000 m), like the YEET high scores
        var yeetBest = typeof state.yeet_best === 'number' && isFinite(state.yeet_best) && state.yeet_best > 0 ? state.yeet_best / 10 : null;
        var metres = function(v){ return OS.fmt.dec(v, 1) + ' m'; };
        function piece(tag,cls,value) { var n=OS.el(tag,{class:cls}); n.textContent=value; return n; }
        function stampTitle(x, e) { return (x.title||x.id) + (e ? ' - earned ' + OS.fmt.date(e.earned_at) : ' - locked'); }
        // stamps that cannot be earned yet keep their name to themselves: '???' and "Coming soon"
        function shown(x, e) { return e || x.status==='live' || x.id===MYTHIC_ID; }
        function nameOf(x, e) { return shown(x, e) ? (x.title||x.id) : '???'; }
        function shut(x) { return !!x.limited || !!x.closes && Date.now() > Date.parse(x.closes); }   // a one-time stamp whose day is over
        function stateOf(x) { return x.status!=='live' ? 'Coming soon' : shut(x) ? 'Closed' : 'Locked'; }
        // the server's own counters (gry_passport_state.progress) for the stamps that have a count:
        // [now, goal, what is still missing]. Letters and chat have no counter on purpose, so nobody is
        // nudged to spam the editor or the lobby; those stamps can still be earned.
        var P = state.progress || {};
        var WPS = state.wp_stats || null;   // Pepe Guesser records (gry_wp_stats), when the server has them
        var wpDays = function(v){ var n = typeof v === 'number' && isFinite(v) ? v : 0; return OS.fmt.int(n) + (n === 1 ? ' day' : ' days'); };
        var num = function(v){ return typeof v === 'number' && isFinite(v) ? v : 0; };
        var more = function(n, one, many){ return OS.fmt.int(n) + ' more ' + (n === 1 ? one : many); };
        var PROG = {
          moonwalker: [yeetBest || 0, 6000, function(n){ return OS.fmt.int(Math.ceil(n)) + ' m to go'; }],
          nasa_is_hiring: [num(P.yeet_5k_flights), 3, function(n){ return more(n, 'flight over 5000 m', 'flights over 5000 m'); }],
          detective_fren: [num(P.wp_perfect_days), 5, function(n){ return more(n, 'perfect 5000', 'perfect 5000s'); }],
          week_scout: [num(P.wp_streak), 7, function(n){ return more(n, 'day in a row', 'days in a row'); }],
          scout_fren: [num(P.wp_streak), 14, function(n){ return more(n, 'day in a row', 'days in a row'); }],
          streak_14: [num(P.login_streak), 14, function(n){ return more(n, 'day in a row', 'days in a row'); }],
          like_it_here: [num(P.login_streak), 30, function(n){ return more(n, 'day in a row', 'days in a row'); }]
        };
        // never suggested as the next goal: closed stamps, one-day chances, and anything that could invite spam
        var NOT_NEXT = { pond_pioneer: 1, bali_nye_2027: 1, welcome_back: 1, first_words: 1, hey_fren: 1, community_fren: 1, dear_editor: 1, junior_editor: 1, senior_editor: 1 };
        function openMaker() { OS.avatarMaker(); }
        box.replaceChildren();

        // ---------- the booklet ----------
        var book = OS.el('div', {class:'pp-book'});
        var left = OS.el('section', {class:'pp-page pp-left','aria-label':'Fren identity'});
        var look = d.opts && OS.avatarLook(d.opts, state.avatar);
        var photo = OS.el('button', {type:'button',class:'pp-photo',title: other ? 'The Fren of ' + who : d.opts ? (look ? 'Edit your Fren' : 'Create your Fren') : 'Your Fren'});
        if (look) photo.appendChild(OS.avatarStack(d.opts, look, (other ? 'The Fren of ' + who + ': ' : 'Your Fren: ') + OS.avatarSay(d.opts, look)));
        else photo.appendChild(OS.el('img',{src:'img/pep-logo.webp',alt:'PepecoinHub frog emblem',width:'64',height:'64'}));
        if (d.opts && !other) photo.addEventListener('click', openMaker); else photo.disabled = true;
        left.appendChild(photo);
        left.appendChild(OS.el('img', {class:'pp-page-art',src:OS.PP_ART+'page-left.webp'+OS.PP_ART_V,alt:'',width:'360',height:'528',draggable:'false'}));
        var idcard = OS.el('dl', {class:'pp-idcard'});
        function idrow(k,v,cls){ var r=OS.el('div',{class:'pp-idrow'+(cls?' '+cls:'')}); r.appendChild(piece('dt','',k)); r.appendChild(piece('dd','',v)); idcard.appendChild(r); }
        idrow('Fren ID:', d.userId ? ('#'+String(d.userId).replace(/-/g,'').slice(0,8).toUpperCase()) : '—', 'is-id');
        idrow('Nickname:', state.nickname || 'Discord fren', 'is-nick');
        idrow('Member since:', state.member_since ? OS.fmt.date(state.member_since) : 'unknown');
        idrow('Status:', state.preview ? 'Test preview' : 'Discord verified', 'is-status');
        left.appendChild(idcard);
        book.appendChild(left);

        var right = OS.el('section', {class:'pp-page pp-right','aria-label':'Achievement stamps'});
        right.appendChild(OS.el('img', {class:'pp-page-art',src:OS.PP_ART+'page-right.webp'+OS.PP_ART_V,alt:'',width:'360',height:'528',draggable:'false'}));
        right.appendChild(piece('p','sr','Achievement stamps: ' + earnedCount + ' of ' + goal + ' collected.'));
        // the front page is a showcase with a fixed place for each of the 20 key stamps (owner, 2026-11-09):
        // row 1 gold, row 2 silver, rows 3-4 first steps. Every other stamp lives in the Stamps tab.
        var grid = OS.el('div', {class:'pp-grid'});
        OS.PP_FRONT.forEach(function (fid, gi) {
          var gx = find(badges, fid) || { id: fid, title: fid };
          var ge = earnedOf(fid), tier = gi < 5 ? 'gold' : gi < 10 ? 'silver' : 'plain';
          var tip = ge ? stampTitle(gx, ge) : gx.title + ' (' + (tier === 'plain' ? '' : tier + ', ') + 'not yet): ' + (gx.description || '');
          var gc = OS.el('div', {class:'pp-slot is-' + tier + (ge ? ' is-earned' : ' is-locked'), title: tip});
          gc.appendChild(OS.ppStamp(gx, !!ge));
          gc.appendChild(piece('span','sr', tip));
          grid.appendChild(gc);
        });
        right.appendChild(grid);
        var baliE = earnedOf(MYTHIC_ID);
        var baliBtn = baliE
          ? OS.el('button', {type:'button',class:'pp-bali is-earned','aria-label':'BALI: $0.01 - BALI. Mythic stamp, earned ' + OS.fmt.date(baliE.earned_at) + '.',
              title:'BALI - earned ' + OS.fmt.date(baliE.earned_at)})
          : OS.el('button', {type:'button',class:'pp-bali','aria-label':'BALI: $0.01 - BALI. Reserved mythic stamp for every fren when Pepecoin reaches $0.01 USD. Locked.',
              title:'Reserved mythic stamp - every fren gets it when Pepecoin reaches $0.01 USD'});
        if (baliE) baliBtn.appendChild(baliMark(baliE));
        baliBtn.addEventListener('click', function(){ baliTouch(!!baliE, other); });
        right.appendChild(baliBtn);
        book.appendChild(right);

        // ---------- side panels: My Fren Journey + Next Milestone ----------
        var side = OS.el('aside', {class:'pp-side'});
        var journey = OS.el('section', {class:'pp-panel'});
        var jh = OS.el('h3', {class:'pp-panel-h'}); jh.appendChild(ppIcon('plane')); jh.appendChild(document.createTextNode(other ? 'Fren Journey' : 'My Fren Journey')); journey.appendChild(jh);
        var jl = OS.el('dl', {class:'pp-jlist'});
        [
          ['calendar', 'Days registered:', days==null?'—':OS.fmt.int(days)],
          ['trophy', 'Stamps:', earnedCount+' / '+goal],
          ['box', 'Items collected:', itemsGoal ? itemsCount+' / '+itemsGoal : OS.fmt.int(itemsCount)],
          ['star', 'Secrets found:', secretsCount+' / '+secretsGoal],
          ['gamepad', 'YEET best:', yeetBest==null?'—':metres(yeetBest)]
        ].concat(WPS ? [
          ['trophy', 'Days at #1:', OS.fmt.int(num(WPS.days_at_1))],
          ['calendar', 'Longest Guessing Streak:', wpDays(WPS.longest_streak)]
        ] : []).forEach(function(v){
          var r = OS.el('div', {class:'pp-jrow'}); r.appendChild(ppIcon(v[0])); r.appendChild(piece('dt','',v[1])); r.appendChild(piece('dd','',v[2])); jl.appendChild(r);
        });
        journey.appendChild(jl);
        side.appendChild(journey);

        // Next Milestone: the unearned LIVE stamp the player is closest to (catalog order breaks ties);
        // a progress bar only where the server state gives a true measure (PROG above).
        var near = function(x){ var p = PROG[x.id]; return p ? Math.min(p[0] / p[1], 0.999) : 0; };
        var next = regular.filter(function(x){ return x.status==='live' && !shut(x) && !NOT_NEXT[x.id] && !earnedOf(x.id); })
          .reduce(function(best, x){ return !best || near(x) > near(best) ? x : best; }, null);
        var soon = !next;
        var mile = OS.el('section', {class:'pp-panel pp-mile'});
        mile.appendChild(piece('h3','pp-panel-h is-blue','Next Milestone'));
        var mb = OS.el('div', {class:'pp-mile-body'});
        if (next) {
          mb.appendChild(ppIcon('gift'));
          var mt = OS.el('div', {class:'pp-mile-text'});
          var head = OS.el('p', {class:'pp-mile-title'}); head.appendChild(piece('strong','',next.title||next.id));
          var pg = PROG[next.id], prog = pg && pg[1] > 1 ? [Math.min(pg[0], pg[1]), pg[1], pg[2]] : null;
          if (prog) head.appendChild(piece('span','pp-mile-n', prog[2](prog[1] - prog[0])));
          mt.appendChild(head);
          mt.appendChild(piece('p','pp-mile-desc', next.description || 'A server-verified stamp.'));
          mb.appendChild(mt);
          mile.appendChild(mb);
          if (prog) {
            var bar = OS.el('div', {class:'pp-bar',role:'progressbar','aria-valuemin':'0','aria-valuemax':String(prog[1]),'aria-valuenow':String(prog[0]),'aria-label':(next.title||next.id)+' progress'});
            var fill = OS.el('span'); fill.style.width = (prog[0] / prog[1] * 100).toFixed(1) + '%'; bar.appendChild(fill); mile.appendChild(bar);
          }
        } else {
          mb.appendChild(piece('p','pp-mile-desc', soon && regular.some(function(x){ return x.status!=='live'; })
            ? 'Every stamp you can earn today is yours. More are coming soon.' : 'Every stamp collected. Legend.'));
          mile.appendChild(mb);
        }
        // another fren's passport: no Next Milestone (the server does not send their counters) and no editing
        if (!other) side.appendChild(mile);
        if (other && OS.GOCHI && OS.FREN_ID.test(d.userId || other.id || '')) {
          // Frog Post (owner, 13 Dec 2026): a small passport page that says plainly it is a tip, not a big grey button
          var tipName = state.nickname || who;
          var postBox = OS.el('section', {class:'pp-panel pp-postbox'});
          postBox.appendChild(piece('h3','pp-panel-h is-blue','💚 Tip this fren'));
          postBox.appendChild(piece('p','pp-postbox-t','Send ' + tipName + ' a little PEP from your Haze wallet. Your PepeGochi delivers it as a parcel.'));
          var post = OS.el('button', {type:'button',class:'app-btn pp-post',title:'Your PepeGochi carries native PEP to ' + tipName + ' (Haze)'});
          post.textContent = '🐸 Send PEP';
          post.addEventListener('click', function () { frogPost(d.userId || other.id, tipName); });
          postBox.appendChild(post);
          side.appendChild(postBox);
        }
        if (d.opts && !other) {
          var make = OS.el('button', {type:'button',class:'app-btn pp-make'});
          make.textContent = look ? 'Edit your Fren' : 'Create your Fren';
          make.addEventListener('click', openMaker);
          side.appendChild(make);
        }

        // ---------- tabs ----------
        var TABS = [['Overview','tab_home'],['Stamps','tab_stamp'],['Avatars','tab_trophy'],['Collection','tab_box'],['Stats','tab_stats']];
        var bar98 = OS.el('div', {class:'tabs98 pp-tabs',role:'tablist','aria-label':'Passport sections'});
        var panes = [];
        TABS.forEach(function(t, i){
          var b = OS.el('button', {type:'button',role:'tab',id:'pp-tab-'+i,'aria-controls':'pp-pane-'+i,'aria-selected':String(i===tab),tabindex:i===tab?'0':'-1'});
          b.appendChild(ppIcon(t[1])); b.appendChild(piece('span','',t[0]));
          b.addEventListener('click', function(){ pick(i); });
          b.addEventListener('keydown', function(ev){
            var k = ev.key==='ArrowRight' ? 1 : ev.key==='ArrowLeft' ? -1 : 0; if (!k) return;
            ev.preventDefault(); var j = (i + k + TABS.length) % TABS.length; pick(j); bar98.children[j].focus();
          });
          bar98.appendChild(b);
          panes.push(OS.el('div', {class:'tabpane pp-pane',role:'tabpanel',id:'pp-pane-'+i,'aria-labelledby':'pp-tab-'+i}));
        });
        function pick(i) {
          tab = i;
          [].forEach.call(bar98.children, function(b, j){ b.setAttribute('aria-selected', String(j===i)); b.tabIndex = j===i ? 0 : -1; });
          panes.forEach(function(p, j){ p.hidden = j!==i; });
        }

        // Overview: the booklet, the side panels, and the most recent real stamps
        var over = OS.el('div', {class:'pp-over'}); over.appendChild(book); over.appendChild(side);
        panes[0].appendChild(over);
        var recent = OS.el('section', {class:'pp-panel pp-recent'});
        recent.appendChild(piece('h3','pp-panel-h','Recent Stamps'));
        var rl = OS.el('ul', {class:'pp-recent-list'});
        for (var ri = 0; ri < 4; ri++) {   // the last 4, big enough to see (owner, 2026-11-12)
          var rx = earnedList[ri], li = OS.el('li', {class: rx ? 'is-earned' : 'is-locked'});
          li.appendChild(OS.ppStamp(rx || {}, !!rx));
          li.appendChild(piece('b','', rx ? (rx.title||rx.id) : '???'));
          if (rx) li.appendChild(piece('small','', OS.fmt.date(earnedOf(rx.id).earned_at)));
          rl.appendChild(li);
        }
        recent.appendChild(rl);
        panes[0].appendChild(recent);

        // PepeGochi: the frog's card (read-only gry_pepegochi_state, once per Passport window). Only on your OWN
        // Passport: the state RPC answers for the viewer, so on a fren's Passport it showed the viewer's frog.
        if (other) {
          // another fren's Passport: no PepeGochi panel at all until the game is public
        } else if (OS.GOCHI) {
          var gc = OS.el('section', {class:'pp-panel pp-gochi'});
          gc.appendChild(piece('h3','pp-panel-h','PepeGochi'));
          var gs = A.gochi;
          if (gs === undefined) {
            A.gochi = null;
            OS.rpc('gry_pepegochi_state', {}).then(function (r) { A.gochi = r || false; if (A.render) A.render(); },
              function () { A.gochi = false; if (A.render) A.render(); });
            gc.appendChild(piece('p','pp-muted','Looking for your frog…'));
          } else if (!gs) {
            gc.appendChild(piece('p','pp-muted','Your frog could not be loaded right now.'));
          } else {
            var gp = gs.pet, gsum = gs.summary || {};
            if (!gp) gc.appendChild(piece('p','', 'No frog yet. Adopt an egg in PEPEGOCHI.EXE: its first care hatches it (First Hatch).'));
            else if (gp.status === 'departed') gc.appendChild(piece('p','', gp.name + ' moved out. GOODBYE.TXT is waiting for you in PEPEGOCHI.EXE.'));
            else {
              gc.appendChild(piece('p','pp-gochi-name', gp.name + ' · ' + gp.stage + ' · day ' + gp.life_day + (gp.generation > 1 ? ' · fren #' + gp.generation : '')));
              var gmood = { healthy:'Doing fine.', neglected:'Misses you: something is overdue.', packing:'Packing a tiny suitcase. Go now!', recovering:'Still upset. Come back on another day.' };
              gc.appendChild(piece('p', gp.status === 'packing' ? 'pp-gochi-warn' : '', gmood[gp.status] || gp.status));
              gc.appendChild(piece('p','pp-muted','Care days: ' + gp.care_days + ' · Good care days: ' + gp.good_days + ' / ' + (gp.good_days_goal || 30) + ' for Good Parent'));
            }
            if (gsum.former_frens) gc.appendChild(piece('p','pp-muted','Former frens: ' + gsum.former_frens + ' · Longest friendship: ' + gsum.longest_friendship_days + ' days'));
          }
          var go = OS.el('button', {type:'button',class:'app-btn'}); go.textContent = 'Open PEPEGOCHI.EXE';
          go.addEventListener('click', function () { OS.pepegochiApp(); });
          gc.appendChild(go);
          panes[0].appendChild(gc);
        } else {
          // PepeGochi comes after the Passport (owner, 2026-11-09): its place in the Passport is kept
          var gw = OS.el('section', {class:'pp-panel pp-gochi is-soon'});
          gw.appendChild(piece('h3','pp-panel-h','PepeGochi'));
          var gr = OS.el('div', {class:'pp-gochi-soon'});
          gr.appendChild(OS.el('img', {src: OS.BASE + 'games/img/pepegochi/pepegochi_egg_idle.png', alt: '', width: '48', height: '48'}));
          gr.appendChild(piece('p','', 'Coming soon: your own frog to hatch and look after. Its stamps will be in this Passport.'));
          gw.appendChild(gr);
          panes[0].appendChild(gw);
        }

        // Stamps: the album on passport paper. Tap a stamp to read how it is earned (no hover on phones).
        var sheet = OS.el('div', {class:'pp-sheet'});
        sheet.appendChild(piece('h3','pp-sheet-h','Achievement Stamps'));
        sheet.appendChild(piece('p','pp-sheet-count', earnedCount+' of '+goal+' stamps earned'));
        var album = OS.el('div', {class:'pp-album'});
        var info = OS.el('p', {class:'pp-sheet-info','aria-live':'polite'});
        info.textContent = 'Tap a stamp to see how to earn it.';
        regular.forEach(function(x){
          var e = earnedOf(x.id);
          var c = OS.el('button', {type:'button',class:'pp-stamp'+(e?' is-earned':' is-locked'), title: shown(x, e) ? x.description || '' : 'Coming soon'});
          c.appendChild(OS.ppStamp(x, !!e));
          c.appendChild(piece('b','pp-stamp-name', nameOf(x, e)));
          // Frog of the Week can be won again: the server counts the wins (times)
          c.appendChild(piece('small','pp-stamp-sub', e ? (e.times > 1 ? '×' + e.times + ' · ' : '') + OS.fmt.date(e.earned_at) : stateOf(x)));
          c.addEventListener('click', function(){
            [].forEach.call(album.children, function(n){ n.classList.toggle('is-picked', n===c); });
            info.textContent = nameOf(x, e) + ': ' + (shown(x, e) ? x.description || '' : 'A new stamp is on its way.');
          });
          album.appendChild(c);
        });
        sheet.appendChild(album);
        sheet.appendChild(info);
        var mythic = OS.el('div', {class:'pp-mythic ' + (baliE ? 'is-earned' : 'is-locked'), role:'button', tabindex:'0',
          title: baliE ? 'BALI - earned ' + OS.fmt.date(baliE.earned_at) : 'Reserved mythic stamp - every fren gets it when Pepecoin reaches $0.01 USD'});
        mythic.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); baliTouch(!!baliE); } });
        var ticket = OS.el('div', {class:'pp-mythic-ticket'});
        ticket.appendChild(OS.el('img', {src:OS.PP_ART+'bali-ticket.webp'+OS.PP_ART_V, alt: baliE ? 'BALI, $0.01 - BALI. Earned.' : 'BALI, $0.01 - BALI. Locked.', width:'310', height:'114', draggable:'false'}));
        if (baliE) ticket.appendChild(baliMark(baliE));
        mythic.appendChild(ticket);
        mythic.appendChild(piece('small','', baliE ? 'Pepecoin reached $0.01. Welcome to Bali, fren. Stamped ' + OS.fmt.date(baliE.earned_at) + '.'
          : 'Reserved for every fren when Pepecoin reaches $0.01 USD. Locked until then.'));
        mythic.addEventListener('click', function(){ baliTouch(!!baliE); });
        sheet.appendChild(mythic);
        panes[1].appendChild(sheet);

        // Avatars: the special avatars of Create Your Fren, and what opens each one
        if (d.opts) {
          var ownsAv = function (u) { return !!(OS.FREN_TEST && state.test_all_unlocked) || !!earnedOf(u) || discovered.some(function (x) { return x.id === u && x.discovered_at; }); };
          var avs = (d.opts.options.special || []).filter(function (p) { return p.id !== OS.AV_PLAIN; });
          var avOpen = avs.filter(function (p) { return !p.unlock || ownsAv(p.unlock); }).length;
          var avSec = OS.el('section', {class:'pp-panel pp-avatars'});
          avSec.appendChild(piece('h3','pp-panel-h','Special Avatars  ' + avOpen + ' / ' + avs.length));
          var avGrid = OS.el('ul', {class:'pp-av-grid'});
          avs.forEach(function (p) {
            var open = !p.unlock || ownsAv(p.unlock), worn = look && look.special === p.id;
            var li = OS.el('li', {class:'pp-av' + (open ? ' is-open' : ' is-locked') + (worn ? ' is-worn' : '')});
            var pic = OS.el('span', {class:'pp-av-pic'});
            pic.appendChild(OS.el('img', {src: d.opts.paths.layer_template.replace('{id}', p.id), alt:'', loading:'lazy', width:'96', height:'96', draggable:'false'}));
            if (!open) pic.appendChild(piece('i','pp-av-lock','🔒'));
            li.appendChild(pic);
            li.appendChild(piece('b','', avName(p)));
            li.appendChild(piece('small','', open ? (worn ? 'Wearing it now' : 'Unlocked') : OS.avHow(p.unlock)));
            if (open && !other) {   // another fren's passport: look only, the buttons would open your own maker
              var wear = OS.el('button', {type:'button',class:'app-btn pp-av-btn'});
              wear.textContent = worn ? 'Edit your Fren' : 'Wear it';
              wear.addEventListener('click', function () { OS.avatarMaker(); });
              li.appendChild(wear);
            }
            avGrid.appendChild(li);
          });
          avSec.appendChild(avGrid);
          avSec.appendChild(piece('p','pp-muted', other ? 'The special avatars ' + who + ' has opened. Each fren picks theirs in Create Your Fren.'
            : 'A special avatar covers your Fren\'s parts (not the background). Pick one in Create Your Fren, under Special.'));
          panes[2].appendChild(avSec);
        } else {
          panes[2].appendChild(piece('p','pp-muted','The avatar list did not load. Close the Passport and open it again.'));
        }

        // Collection: items and secrets, as the server lists them
        function collect(title, list, has, sub) {
          var sec = OS.el('section', {class:'pp-panel'});
          sec.appendChild(piece('h3','pp-panel-h', title));
          var ul = OS.el('ul', {class:'pp-list'});
          list.forEach(function(x){
            var got = has(x), li = OS.el('li', {class:'pp-row'+(got?' is-earned':'')});
            li.appendChild(got && x.id === 'pond_archivist' ? OS.el('img', { class: 'pp-secret-art', src: 'passport-assets/pond-archivist.webp', alt: '', width: '46', height: '50' }) : ppIcon(got ? 'box' : 'gift'));
            var tx = OS.el('div'); tx.appendChild(piece('b','', got || x.status==='live' && x.hint ? (x.title||x.id) : '???'));
            tx.appendChild(piece('small','', got ? (x.description||'') : (x.hint || x.description || '')));
            li.appendChild(tx);
            li.appendChild(piece('span','pp-tag'+(got?' is-on':''), got ? sub(got) : (x.status==='live' ? 'Not found yet' : 'Coming soon')));
            ul.appendChild(li);
          });
          sec.appendChild(ul);
          return sec;
        }
        var cgrid = OS.el('div', {class:'pp-cols'});
        cgrid.appendChild(collect('Items  ' + (itemsGoal ? itemsCount + ' / ' + itemsGoal : itemsCount), items, function(x){ return find(owned, x.id); }, function(){ return 'Owned'; }));
        cgrid.appendChild(collect('Secrets  ' + secretsCount + ' / ' + secretsGoal, secrets,
          function(x){ var s = find(discovered, x.id); return s && s.discovered_at ? s : null; }, function(s){ return 'Found ' + OS.fmt.date(s.discovered_at); }));
        panes[3].appendChild(cgrid);

        // Stats: factual numbers from the server snapshot
        var stSec = OS.el('section', {class:'pp-panel pp-statsheet'});
        stSec.appendChild(piece('h3','pp-panel-h','Fren Stats'));
        var st = OS.el('dl', {class:'pp-stats'});
        [
          ['Member since', state.member_since ? OS.fmt.date(state.member_since) : 'unknown'],
          ['Days registered (account age)', days==null?'—':OS.fmt.int(days)],
          ['Stamps earned', earnedCount+' / '+goal],
          ['Secrets found', secretsCount+' / '+secretsGoal],
          ['Items collected', itemsGoal ? itemsCount+' / '+itemsGoal : OS.fmt.int(itemsCount)],
          ['Best YEET flight', yeetBest==null?'—':metres(yeetBest)],
          ['Avatar saved', look ? 'Yes' : 'Not yet']
        ].concat(WPS ? [
          ['Days at #1 (Pepe Guesser)', OS.fmt.int(num(WPS.days_at_1))],
          ['Longest Guessing Streak', wpDays(WPS.longest_streak)]
        ] : []).forEach(function(v){ var r=OS.el('div'); r.appendChild(piece('dt','',v[0])); r.appendChild(piece('dd','',v[1])); st.appendChild(r); });
        stSec.appendChild(st);
        stSec.appendChild(piece('p','pp-muted','Days registered counts calendar days since ' + (other ? 'this fren' : 'you') + ' joined; it is not an activity counter.'));
        panes[4].appendChild(stSec);

        box.appendChild(bar98);
        panes.forEach(function(p){ box.appendChild(p); });
        pick(tab);
        if (state.preview) {
          var pv = OS.el('p', { class: 'passport-note fren-preview', role: 'note' });
          pv.textContent = OS.FREN_TEST
            ? 'OWNER SANDBOX (?beta=fren-test): simulated stamps, secrets and avatar looks exist only in this browser. No real rewards are awarded.'
            : 'TEST PREVIEW (?beta=fren): kept in this browser only. Nothing is saved on the server and no stamp here is real.';
          box.insertBefore(pv, box.firstChild);
        }
        if (OS.FREN_TEST && !other && state.preview && d.opts && catalog) {
          var sandbox = OS.el('section', { class: 'pp-test-tools', 'aria-label': 'Owner test sandbox' });
          sandbox.appendChild(piece('h3', 'pp-test-heading', 'Owner test sandbox'));
          sandbox.appendChild(piece('p', 'pp-test-info', 'Simulate unlocks to inspect every avatar and stamp. Stored in this browser only; no Supabase writes.'));
          var status = piece('p', 'pp-test-status', '');
          function runTest(action, id, button) {
            button.disabled = true;
            OS.frenTestChange(action, id).catch(function (err) {
              if (status.isConnected) status.textContent = (err && err.message) || 'Could not update the local test sandbox.';
            }).then(function () { button.disabled = false; });
          }
          function testRow(title, values, buttonText, action) {
            var row = OS.el('div', { class: 'pp-test-row' });
            var sel = OS.el('select', { class: 'pp-test-select', 'aria-label': title });
            values.forEach(function (v) {
              var option = OS.el('option', { value: v.id });
              option.textContent = v.label || v.title || v.id;
              sel.appendChild(option);
            });
            var button = OS.el('button', { type: 'button', class: 'app-btn' });
            button.textContent = buttonText;
            button.disabled = !values.length;
            button.addEventListener('click', function () { runTest(action, sel.value, button); });
            row.appendChild(sel); row.appendChild(button); sandbox.appendChild(row);
          }
          testRow('Special avatar', (d.opts.options.special || []).filter(function (x) { return x.unlock; }),
            'Unlock avatar', 'avatar');
          testRow('Stamp', (catalog.achievements || []).filter(function (x) { return x.id !== 'bali'; }),
            'Simulate stamp', 'stamp');
          testRow('Secret or event', catalog.secrets || [], 'Simulate secret', 'secret');
          var actions = OS.el('div', { class: 'pp-test-row' });
          var all = OS.el('button', { type: 'button', class: 'app-btn' });
          all.textContent = state.test_all_unlocked ? 'Disable all-unlocked preview' : 'Preview all avatars unlocked';
          all.addEventListener('click', function () { runTest('all', '', all); });
          var reset = OS.el('button', { type: 'button', class: 'app-btn' });
          reset.textContent = 'Reset sandbox';
          reset.addEventListener('click', function () {
            if (window.confirm('Reset only the local owner test sandbox? Real achievements will not change.'))
              runTest('reset', '', reset);
          });
          actions.appendChild(all); actions.appendChild(reset);
          sandbox.appendChild(actions); sandbox.appendChild(status);
          box.insertBefore(sandbox, box.firstChild);
        }
        if (other) {
          var ro = OS.el('p', { class: 'passport-note pp-other', role: 'note' });
          ro.textContent = 'The Fren Passport of ' + who + ', as the server has it. Only they can change it.';
          box.insertBefore(ro, box.firstChild);
        }
      };
      var session = OS.sbSession();
      if (other) {
        if (!session || !session.discord) { notice('Log on with Discord to look at the Fren Passports of other frens.', true); return; }
        OS.passportOf(other.id).then(function (v) {
          if (!v.state.signed_in) { notice('Your Discord session expired. Please log on again.', true); return; }
          if (!v.state.found) { notice(who + ' has no Fren Passport. Only frens logged on with Discord have one.', false); return; }
          if (!other.nick && (v.state.nick || v.state.nickname)) {   // opened from a link: the name comes from the server
            who = v.state.nick || v.state.nickname;
            var wt = A.host.querySelector('.win-t'); if (wt) wt.textContent = 'Fren Passport - ' + who;
            A.host.setAttribute('aria-label', 'Fren Passport - ' + who);
          }
          A.view = v; A.render();
        }).catch(function (err) {
          notice(OS.frenMissing(err) ? 'Looking at the Fren Passports of other frens is waiting for its database update.'
            : 'Could not load this Fren Passport. Please try again later.', false);
        });
        return;
      }
      if (!OS.FREN_BETA && (!session || !session.discord)) {
        notice('Log on with Discord to see your private passport. Guest scores do not create a permanent collection.', true);
        return;
      }
      // back from the Avatar Maker: the snapshot it just updated is enough
      if (fromCache === true && OS.passportMine()) { A.render(); return; }
      OS.passportLoad(session).then(function (state) {
        if (!state || !state.signed_in) { notice('Your Discord session expired. Please log on again.', true); return; }
        A.render();
      }).catch(function(err){
        notice(/PGRST202|could not find the function|does not exist/i.test(err.message||'')
          ? 'Fren Passport is waiting for its database update.'
          : OS.FREN_TEST ? (err.message || 'Owner sandbox access denied.') : 'Could not load your profile. Please try again later.',false);
      });
    }, 1000);
    return A;
  }
  function avName(p) { return String(p.label || p.id).replace(/\s*\([^)]*\)\s*$/, ''); }
  // touching the locked BALI stamp: not yet, but it finds the secret "Bali Dreamer" (the straw-hat avatar)
  function baliTouch(earned, other) {
    if (earned) OS.balloon('BALI!', other ? 'Pepecoin reached $0.01 and this fren was here for it.' : 'Pepecoin reached $0.01 and you were here for it. Straw hat on, fren.', 'gif-045-still');
    else OS.balloon('Not yet, fren', 'BALI opens when Pepecoin reaches $0.01. Pack the straw hat anyway.', 'gif-045-still');
    OS.discoverSecret('bali_dreamer');
  }
  // the postmark over the BALI ticket once it is earned
  function baliMark(e) {
    var m = OS.el('span', {class:'pp-bali-mark','aria-hidden':'true'});
    m.appendChild(OS.el('b')).textContent = 'ARRIVED';
    m.appendChild(OS.el('i')).textContent = 'BALI';
    m.appendChild(OS.el('small')).textContent = new Date(e.earned_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();
    return m;
  }
  function frogPost(userId, nick) {
    if (!OS.GOCHI) return;
    (OS.postTips || (OS.postTips = import(OS.BASE + 'games/js/haze-tips.mjs?v=20270102gone').then(function (m) {
      return m.createHazeTips({ rpc: OS.chatRpc, session: OS.anySession, login: OS.logOn, invoke: OS.hazeInvoke, messageTips: false, frogPost: true, withGroups: false,
        notify: function (text) {
          OS.rewardNotice({ bar: 'Frog Post', title: text, text: 'Thank you for keeping the pond generous.',
            img: OS.BASE + 'games/img/pepegochi/taskbar/tb_adult_wave.png?v=20261228face1', go: 'Open LAN Party', open: OS.lanParty });
        } });
    }, function () { OS.postTips = null; return null; }))).then(function (t) { if (t) t.tipUser(userId, nick); });
  }
    return { frenPassport: frenPassport };
  };
})();
