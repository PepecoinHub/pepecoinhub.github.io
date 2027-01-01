  // ---------- Recycle Bin: the paper-hands files and a note with the easter egg codes ----------
  function paperHands() {
    openApp('bin', 'Recycle Bin', 'recycle-bin', function (A) {
      var FILES = [
        ['📄', 'sold_at_the_bottom.txt', '2 KB', 'Opened 400 times. Still says the same thing.'],
        ['🔑', 'seed_phrase_for_support.txt', '0 KB', 'Empty. Good. Nobody legit asks for a seed phrase, so you never wrote one here.'],
        ['📈', 'wen_moon_prediction.xls', '1 KB', 'Corrupted. The frog does not do price predictions.'],
        ['🐸', 'PEPE_not_PEP.lnk', '1 KB', 'Shortcut to the wrong frog. PEP has its own chain; PEPE is an ERC-20 token.', function () { discoverSecret('wrong_frog'); }],
        ['📸', 'screenshot_of_someone_elses_gains.png', '3 MB', 'Not your keys, not your coins, not your screenshot.'],
        ['💻', 'legendary_laptop_receipt.pdf', '40M PEP', 'Receipt for one laptop, paid in PEP. Double-click to see what it costs today.'],
        ['🧻', 'paper_hands.exe', '∞ KB', 'Runs automatically during every dip.'],
        ['📝', 'notes.txt', '1 KB', 'A crumpled note. Somebody wrote down secrets. Double-click (or tap) to read it.', notes]
      ].concat(mapOn() ? [['🗜️', 'map_piece.zip', '1 KB', 'An old archive. It is locked. Double-click (or tap) to try a password.', mapZip]] : []);
      A.body.innerHTML = '<ul class="bin-list bin-files">' + FILES.map(function (f, i) { return '<li data-i="' + i + '"><span aria-hidden="true">' + f[0] + '</span><span>' + f[1] + '</span><small>' + f[2] + '</small></li>'; }).join('') + '</ul>' +
        '<p class="bin-tip">Click a file to see what is inside.</p><div class="app-row"><span class="grow bin-n"></span><button type="button" class="app-btn bin-empty">Empty Recycle Bin</button></div>';
      var tip = A.body.querySelector('.bin-tip');
      // the desktop icons this fren threw away (04-my-desktop.js) lie on top of the frog's own rubbish
      var ul = el('ul', { class: 'bin-list bin-thrown', 'aria-label': 'Icons you threw away' });
      A.desk = function () {
        var L = md.bin.map(mdItem).filter(Boolean);
        if (L.length) A.body.insertBefore(ul, A.body.firstChild); else ul.remove();
        ul.innerHTML = L.map(function (x) { return '<li><img src="' + mdIco(x[2]) + '" alt="" width="24" height="24"><span>' + esc(x[1]) + '.lnk</span><button type="button" class="app-btn" data-k="' + esc(x[0]) + '" aria-label="Restore ' + esc(x[1]) + '">Restore</button></li>'; }).join('');
        A.body.querySelector('.bin-n').textContent = (FILES.length + L.length) + ' object(s)';
      };
      A.desk();
      ul.addEventListener('click', function (e) {
        var b = e.target.closest('[data-k]'); if (!b) return;
        var x = mdItem(b.getAttribute('data-k')); mdShow(x[0], true); tip.textContent = x[1] + ' is back on the desktop.';
      });
      A.body.querySelectorAll('.bin-files li').forEach(function (li) {
        var f = FILES[+li.getAttribute('data-i')];
        li.addEventListener('click', function () { var was = li.classList.contains('sel'); A.body.querySelectorAll('.bin-files li').forEach(function (x) { x.classList.toggle('sel', x === li); }); tip.textContent = f[3]; if (f[4] && (was || !matchMedia('(hover: hover) and (pointer: fine)').matches)) f[4](); });
        li.addEventListener('dblclick', function () { if (f[4]) f[4](); });
      });
      A.body.querySelector('.bin-empty').addEventListener('click', function () { tip.textContent = 'Cannot empty the Recycle Bin: the paper hands already sold themselves. Diamond hands are in another folder.'; });
    }, 420);
  }

  // notes.txt in the Recycle Bin: every easter egg, written down by a frog who keeps forgetting them
  function notes() {
    var L = [
      'NOTES.TXT - do NOT share (ok maybe with frens)',
      '',
      'keyboard, anywhere on the desktop:',
      '  type  wen      -> ask the eternal question',
      '  type  seed     -> security lesson',
      '  type  moon     -> look for the moon',
      '  type  laptop   -> the legendary 40M PEP laptop',
      '  type  tip      -> about me (and the tip addresses)',
      '  up up down down left right left right B A',
      '',
      'mouse / finger:',
      '  click Start 7 times, fast',
      '  click the PEP price in the tray (bottom right)',
      '  click the clock',
      '  right-click the wallpaper',
      '  Start > Shut down > Touch grass',
      '  do nothing for 2 minutes',
      '  green bar at the very right = show desktop',
      '',
      'with frens (on the desktop): Pond Curling, Pond King,',
      '  PEPaint, board games (chess, checkers, connect four,',
      '  sea battle). no need to be online together',
      '  for curling: shoot, go to bed, watch the replay later.',
      'arcade folder (solo): FROGAGEDDON, YEET THE PEP,',
      '  PEPE SWEEPER, FUD Invaders, PEP Snake, Pepe Miner.',
      'Pond Bulletin = every open challenge and every result.',
      'Pepe Guesser = a new photo every day (and free PEP).',
      'LEADERS = every top 10 in one place.',
      'high score or it did not happen.',
      '',
      'P.S. nobody legit ever asks for your seed phrase.'
    ];
    var A = openApp('notes', 'notes.txt - Notepad', 'recycle-bin', function (A) {
      A.body.innerHTML = '<div class="win-menu notepad-menu"><span>File</span><span>Edit</span><span>Search</span><span>Help</span></div><pre class="notepad"></pre>';
      A.body.querySelector('.notepad').textContent = L.join('\n');
    }, 460);
    return A;
  }


  // ---------- Shop: the official Pepecoin shop, in a new tab ----------
  var SHOP = 'https://shop.pepecoin.com/';

  // ---------- live numbers, for the PEP-TV crawl ----------
  function liveFacts() {
    var items = [];
    var q = window.PepPrices ? window.PepPrices.pepQuote().catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([q, json('ticker.json').catch(function () { return null; }), json('network.json').catch(function () { return null; })]).then(function (r) {
      var pq = r[0], t = r[1], n = r[2];
      var price = pq && pq.usd != null ? pq : (t && t.price);
      if (price && price.usd != null) items.push(['PEP', fmt.usd(price.usd) + (price.change_24h == null ? '' : ' ' + (price.change_24h < 0 ? '▼' : '▲') + fmt.pct(Math.abs(price.change_24h)))]);
      if (t && t.hashrate) items.push(['HASHRATE', fmt.hash(t.hashrate.hs)]);
      var last = n && n.rows && n.rows[n.rows.length - 1];
      if (last) { items.push(['BLOCK', fmt.int(last[1])]); items.push(['SUPPLY', fmt.compact(last[2]) + ' PEP']); }
      if (t && t.tops && t.tops['10'] != null) items.push(['TOP 10', fmt.pct(t.tops['10']) + ' of supply']);
      items.push(['NFA', 'the frog is not a financial advisor']);
      return items;
    });
  }

