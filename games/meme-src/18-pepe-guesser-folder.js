  // ---------- Pepe Guesser: a daily guess-the-place game (games/supabase/update_wheres_pepe.sql) ----------
  // The server holds the answers, starts the clock, hands out the picture and the hints, and scores the guess.
  // The page only shows them. The map is Leaflet (games/vendor) with OpenStreetMap tiles.
  var WP_README = [
    "PEPE GUESSER - README.TXT",
    '',
    'A daily guessing game. Pepe is travelling the world and',
    'every day he sends ONE photo from somewhere. Your job:',
    'find the place on the map. Fast and close = more points.',
    '',
    '== HOW TO PLAY ==',
    '1. Open PepeGuesser.exe and press Start.',
    '   No account needed: a quick bot check, and you play',
    '   as a guest (or log on with Discord first).',
    '2. The photo shows up and the 2-minute clock starts.',
    '3. Click the map where you think Pepe is.',
    '4. Press GUESS!  One guess a day, so think first.',
    '5. See how far you were, where Pepe really was,',
    '   your points, and the ranking.',
    '',
    '== TIME: 2 MINUTES ==',
    '0:00 - 1:00   photo only            max 5000 points',
    '1:00 - 1:30   + continent           max 4000 points',
    '1:30 - 2:00   + country flag        max 3000 points',
    '2:00          time is up (no pin = 0 points)',
    'The clock runs on the server: closing the window',
    'does not stop it.',
    '',
    '== POINTS ==',
    'Within 1 km: full points (from 10 Nov;',
    'it used to be 10 km).',
    'Further away: fewer points.',
    'Left the tab? 1st time a warning, then -1000 each time.',
    '',
    '== NEW PEPE ==',
    'Every day at 00:00 UTC.',
    'Play every day to grow your streak (the fire badge).',
    '',
    '== RANKING ==',
    'Today and This week, everyone. Discord players: bold with a frog.',
    'Guests: grey, one per network.',
    'Under it: how many frens played today.',
    'The week runs Monday 00:00 to Sunday 23:59:59 UTC.',
    '',
    '== HALL OF FAME ==',
    'Only Discord players count (guests: no Passport).',
    'Weekly Champion: #1 when the week ends (Frog of the',
    '  Week stamp). A tie at the top = no winner.',
    'Days at #1: every day at 23:59:59 UTC the one player',
    '  leading the week gets +1. A tie = nobody.',
    'Pond Dominator: lead the week alone on all 7 days.',
    'Longest Guessing Streak: most days in a row with a',
    '  guess. It stays when a streak breaks.',
    'Open Hall of Fame in this folder to see them all.',
    '',
    '== PEP FAUCET (free PEP) ==',
    'After your guess, the yellow PEP Faucet box tells you',
    'what you can claim. Leave a PEP address, that is all.',
    '1 PEP for every 50 points.',
    '',
    '             a day     a week    starts',
    'Discord      100 PEP   500 PEP   day 1',
    'Guest         50 PEP   200 PEP   day 2 of your streak',
    '',
    '- Guests: one reward per internet connection a day.',
    '- Guest streaks live in your browser: play on the same',
    '  phone or computer to keep them.',
    '- One PEP address per player.',
    '- The game has a weekly PEP budget. When it is gone,',
    '  rewards come back next week.',
    '- Paid once a week by the host, from the host\'s own wallet.',
    '- Super fast top scores (over 4700 in under 5 seconds)',
    '  are checked by hand before they are paid.',
    '- Cheating (extra accounts, shared answers) = no reward.',
    '',
    'We never ask for a seed phrase or a password.',
    'You only ever leave an address.',
    '',
    '== PHOTOS ==',
    'Free photos from Wikimedia Commons, with Pepe added.',
    'You see the author and the licence after your guess.',
    'Map: OpenStreetMap.',
    '',
    'gl hf, fren'
  ];
  function wpReadme() {
    openApp('wp-readme', 'README.TXT - Notepad', 'wp-folder', function (A) {
      A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
      A.body.querySelector('.notepad').textContent = WP_README.join('\n');
    }, 560);
  }
  function wpFolder() {
    openApp('wp-folder', "C:\\Pond\\Pepe Guesser", 'wp-folder', function (A) {
      var F = [['PepeGuesser.exe', 'wheres-pepe', wheresPepe], ['README.TXT', 'wp-folder', wpReadme], ['Hall of Fame', 'hall-of-fame', wpHallOfFame]];
      A.body.innerHTML = '<ul class="folder">' + F.map(function (f, i) { return '<li><button type="button" data-i="' + i + '"><img src="' + ico(f[1]) + '" alt="" width="40" height="40"><span>' + f[0] + '</span></button></li>'; }).join('') + '</ul>' +
        '<p class="bin-tip">A new photo from Pepe\'s travels every day. Read the README first, then ' + (matchMedia('(hover: hover) and (pointer: fine)').matches ? 'double-click' : 'tap') + ' PepeGuesser.exe.</p>';
      A.body.querySelectorAll('.folder button').forEach(function (b) {
        var go = function () { F[+b.getAttribute('data-i')][2](); };
        b.addEventListener('dblclick', go);
        b.addEventListener('click', function () { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) go(); else { A.body.querySelectorAll('.folder .sel').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); } });
        b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      });
    }, 440);
  }
  // Hall of Fame (games/supabase/update_wheres_pepe_hall_of_fame.sql): settled weeks and the all-time boards.
  // Everything comes from gry_wp_hof(); the page only draws it. A name opens that fren's Passport, read only
  // (the server sends ids only to frens logged on with Discord, and the Passport stays behind its beta flag).
  var HOF_CATS = [['weeks', 'Weeks won', function (n) { return fmt.int(n) + (n === 1 ? ' week' : ' weeks'); }],
    ['days', 'Days at #1', function (n) { return fmt.int(n) + (n === 1 ? ' day' : ' days'); }],
    ['streak', 'Longest streak', function (n) { return fmt.int(n) + (n === 1 ? ' day' : ' days'); }]];
  function wpHallOfFame() {
    openApp('wp-hof', 'Hall of Fame - Pepe Guesser', 'hall-of-fame', function (A) {
      passportCss();   // the Fren avatars use the Passport's layer styles
      A.body.innerHTML = '<div class="hof"><div class="tabs98 hof-tabs" role="tablist" aria-label="Hall of Fame">' +
        '<button type="button" role="tab" aria-selected="true" data-t="weeks">Weekly Champions</button>' +
        '<button type="button" role="tab" aria-selected="false" data-t="legends">All-Time Legends</button></div>' +
        '<div class="hof-pane" role="tabpanel"><p class="bin-tip">Polishing the trophies…</p></div>' +
        '<p class="hof-note"></p></div>';
      var pane = A.body.querySelector('.hof-pane'), note = A.body.querySelector('.hof-note');
      var H = null, opts = null, tab = 'weeks', cat = 'weeks';
      var canOpen = function (c) { return FREN && c && c.id && FREN_ID.test(c.id); };
      var dateShort = function (iso) { var d = new Date(iso + 'T00:00:00Z'); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); };
      var face = function (c) {
        var box = el('span', { class: 'hof-face' }), look = opts && c && avatarLook(opts, c.avatar);
        if (look) box.appendChild(avatarStack(opts, look, 'The Fren of ' + (c.nick || 'this fren')));
        else box.appendChild(el('img', { src: 'img/pep-logo.webp', alt: '', width: '28', height: '28' }));
        return box;
      };
      // the name (and the face) open the Passport when they can; otherwise plain text
      var person = function (c) {
        var wrap = el('span', { class: 'hof-who' });
        if (canOpen(c)) {
          var b = el('button', { type: 'button', class: 'hof-open', title: 'Open the Fren Passport of ' + c.nick });
          b.appendChild(face(c)); b.appendChild(el('span', { class: 'hof-nick' })).textContent = c.nick;
          b.addEventListener('click', function () { frenPassport(false, { id: c.id.toLowerCase(), nick: c.nick }); });
          wrap.appendChild(b);
        } else {
          wrap.appendChild(face(c)); wrap.appendChild(el('span', { class: 'hof-nick' })).textContent = (c && c.nick) || 'fren';
        }
        return wrap;
      };
      var paintWeeks = function () {
        var weeks = (H && H.weeks) || [];
        pane.replaceChildren();
        if (!weeks.length) {
          pane.appendChild(el('p', { class: 'bin-tip' })).textContent = H && H.since
            ? 'No finished week yet. The first Hall of Fame week starts on ' + dateShort(H.since) + ' (Monday, 00:00 UTC). The champion is crowned after Sunday 23:59:59 UTC.'
            : 'No finished week yet.';
          return;
        }
        var ol = el('ol', { class: 'hof-list hof-weeks' });
        weeks.forEach(function (w) {
          var li = el('li', { class: 'hof-row' + (w.winner ? '' : ' is-empty') });
          var when = el('span', { class: 'hof-when' });
          when.appendChild(el('b')).textContent = 'Week ' + w.week + ', ' + w.year;
          when.appendChild(el('small')).textContent = dateShort(w.week_start) + ' – ' + dateShort(w.week_end);
          li.appendChild(when);
          if (w.winner) {
            li.appendChild(person(w.winner));
            var pts = el('span', { class: 'hof-val' }); pts.textContent = fmt.int(w.points) + ' pts';
            if (w.dominator) { var dm = el('small', { class: 'hof-dom', title: 'Led the week alone on all 7 days' }); dm.textContent = 'Pond Dominator'; pts.appendChild(dm); }
            li.appendChild(pts);
          } else {
            li.appendChild(el('span', { class: 'hof-none' })).textContent = w.tied ? 'No Winner - Tie' : 'No Winner - no games';
            li.appendChild(el('span', { class: 'hof-val' })).textContent = w.tied ? fmt.int(w.points) + ' pts' : '';
          }
          ol.appendChild(li);
        });
        pane.appendChild(ol);
      };
      var paintLegends = function () {
        pane.replaceChildren();
        var bar = el('div', { class: 'app-row hof-cats', role: 'group', 'aria-label': 'Category' });
        HOF_CATS.forEach(function (c) {
          var b = el('button', { type: 'button', class: 'app-btn', 'aria-pressed': String(c[0] === cat) }); b.textContent = c[1];
          b.addEventListener('click', function () { cat = c[0]; paintLegends(); });
          bar.appendChild(b);
        });
        pane.appendChild(bar);
        var C = HOF_CATS.filter(function (c) { return c[0] === cat; })[0];
        var rows = (H && H.legends && H.legends[cat]) || [];
        if (!rows.length) { pane.appendChild(el('p', { class: 'bin-tip' })).textContent = 'Nobody here yet. Be the first legend of the pond!'; return; }
        var ol = el('ol', { class: 'hof-list hof-legends' });
        rows.forEach(function (r) {
          var li = el('li', { class: 'hof-row' });
          li.appendChild(el('span', { class: 'hof-rank' })).textContent = '#' + r.rank;
          li.appendChild(person(r));
          li.appendChild(el('span', { class: 'hof-val' })).textContent = C[2](Number(r.value) || 0);
          ol.appendChild(li);
        });
        pane.appendChild(ol);
      };
      var paint = function () {
        A.body.querySelectorAll('.hof-tabs [role=tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-t') === tab)); });
        if (tab === 'weeks') paintWeeks(); else paintLegends();
        var s = sbSession();
        note.textContent = 'Discord players only. Weeks run Monday 00:00 to Sunday 23:59:59 UTC; a tie at the top has no winner. ' +
          (H && H.since ? 'Counted from ' + dateShort(H.since) + ', older weeks are not rebuilt. ' : '') +
          (FREN ? (s && s.discord ? 'Tap a name to open that Fren Passport.' : 'Log on with Discord to open Fren Passports.') : '');
      };
      A.body.querySelectorAll('.hof-tabs [role=tab]').forEach(function (b) { b.addEventListener('click', function () { tab = b.getAttribute('data-t'); paint(); }); });
      Promise.all([wpRpc('gry_wp_hof', { p_limit: 20 }), avatarOptions().catch(function () { return null; })]).then(function (r) {
        H = r[0] || {}; opts = r[1]; paint();
      }, function () { pane.replaceChildren(el('p', { class: 'bin-tip' })); pane.firstChild.textContent = 'The Hall of Fame could not be loaded. Try again later.'; });
    }, 560);
  }
