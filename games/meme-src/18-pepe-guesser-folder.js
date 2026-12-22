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
  function wpHallOfFame() { openPart('hall-of-fame', 'wpHallOfFame', arguments); }
