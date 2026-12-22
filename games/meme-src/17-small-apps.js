  // ---------- counter.exe: a tiny 90s visitor counter. One number from the server (people counted once a day,
  // no cookie, no IP; the same data as the owner's statistics). Hidden if the server does not answer.
  if (mainEl) (function () {
    fetch(SB_URL + '/rest/v1/rpc/gry_counter', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j || !(j.frogs > 0)) return;
        var n = String(j.frogs); while (n.length < 6) n = '0' + n;
        var since = j.since ? new Date(j.since + 'T12:00:00').toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
        var b = el('button', { type: 'button', class: 'hitc', title: 'Visitor counter: ' + j.frogs + ' frogs so far' },
          '<span class="hitc-d">' + n.split('').map(function (c) { return '<i>' + c + '</i>'; }).join('') + '</span><span class="hitc-l">frogs visited</span>');
        b.addEventListener('click', function () {
          osDialog('counter.exe', '<div class="dlg-row"><img src="img/peek.webp" alt="" width="96" height="96"><div><h3>' + fmt.int(j.frogs) + ' frogs and counting</h3>' +
            '<p>Every visitor counts once a day' + (since ? ', since ' + esc(since) : '') + '. No cookies, no IP address, no tracking pixels: just a frog with a tally sheet.</p>' +
            '<p>Best viewed in 800×600. Sign the guestbook in <b>Frog Mail</b>.</p></div></div>', [{ label: 'Write a letter', fn: function () { frogMail('write'); } }, { label: 'OK' }], 'pep-logo');
        });
        // on a computer it sits in the taskbar tray (instead of WEN MOON), so it never covers a window's buttons;
        // on a phone a copy sits in the page flow right under the desktop icons, so it never covers an icon
        // (FROGAGEDDON) or a window's close button
        var tr = document.querySelector('.tray'), mo = tr && tr.querySelector('.tray-moon');
        if (tr) { b.classList.add('hitc-tray'); if (mo) tr.insertBefore(b, mo); else tr.appendChild(b); }
        var b2 = b.cloneNode(true); b2.classList.remove('hitc-tray'); b2.classList.add('hitc-page');
        b2.addEventListener('click', function () { b.click(); });
        var dk = document.querySelector('nav.desk');
        if (dk && dk.parentNode) dk.parentNode.insertBefore(b2, dk.nextSibling); else document.body.appendChild(b2);
      }, function () {});
  })();

  // ---------- About me: who builds the pond, the support addresses (same as the footer) and a small task ----------
  var SHARE_TEXT = 'Pepecoin $PEP: a frog with its own proof-of-work blockchain. No premine, no token on someone else\'s chain. 🐸 #Pepecoin';
  function aboutMe() {
    openApp('about', 'About me.txt', 'night-shift', function (A) {
      var ADDR = [['Pepecoin (PEP)', 'PiwzfZU1t37hCvKboCNN49YT8CPN2nXa3t'], ['Litecoin (LTC)', 'ltc1qs05pfynke7ekd66cywkh235rvnykdqrnn4r58j'], ['Dogecoin (DOGE)', 'DHLfH7Zk4nRLc41KpuDQNazY3qyNnjnT9v'], ['Bitcoin (BTC)', 'bc1q4uxmuqrpg4znmmj3ccnt0ezf9mx6augrxuet5p']];
      var url = 'https://pepecoinhub.com/meme/';
      A.body.innerHTML = '<div class="tip about"><img src="img/night-shift.webp" alt="Pepe at the computer late at night" width="120" height="84"><div><b>Byl.</b>' +
        '<p>Just a regular anon from the internet with way too much free time and years of shitposting experience.</p><p>That\'s the whole bio. Nothing interesting here…</p></div></div>' +
        '<p class="about-q">Like what you see? The site, the work, the effort? Got too much money and no idea what to do with it? <b>Good lord.</b> Then you can support me:</p>' +
        '<ul class="tip-list">' + ADDR.map(function (a) { return '<li><span>' + a[0] + '</span><code>' + a[1] + '</code><button type="button" class="app-btn" data-a="' + a[1] + '">Copy</button></li>'; }).join('') + '</ul>' +
        '<p class="bin-tip tip-msg">Tips go one way only. This site never asks for a seed phrase or a password.</p>' +
        '<div class="tip about-task"><img src="img/unclesam.webp" alt="Pepe pointing at you" width="96" height="96"><div>' +
        '<p>Answered <b>"no"</b> to any of those? Then you have a task: post about Pepecoin on X or Reddit, or tell a friend. <b>Today. Now.</b></p>' +
        '<div class="app-row"><a class="app-btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(SHARE_TEXT + '\n' + url) + '">Post on X</a>' +
        '<a class="app-btn" target="_blank" rel="noopener" href="https://www.reddit.com/submit?url=' + encodeURIComponent(url) + '&title=' + encodeURIComponent('Pepecoin $PEP: a frog with its own PoW chain') + '">Reddit</a>' +
        '<button type="button" class="app-btn about-mail">✏️ Write to me</button></div></div></div>';
      var m = A.body.querySelector('.tip-msg');
      A.body.querySelector('.about-mail').addEventListener('click', function () { frogMail('write'); });
      A.body.querySelectorAll('[data-a]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = b.getAttribute('data-a');
          var ok = function () { m.textContent = 'Copied. The frog thanks you. Double-check the first and last characters after pasting.'; discoverSecret('why_tho'); };
          if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, function () { m.textContent = 'Copy blocked by the browser. Select the address and copy it by hand.'; });
          else m.textContent = 'Select the address and copy it by hand.';
        });
      });
    }, 580);
  }
  var tipJar = aboutMe;   // old links and the "tip" easter egg open About me now

  // ---------- AddressCheck.exe: is this really a PEP address? Format and checksum only, in this browser ----------
  // PEP: version byte 56 (starts with P) for normal addresses, 22 (starts with 9 or A) for script/multisig addresses.
  // Checked against the addresses of the daily rich list snapshot.
  var B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  function b58decode(s) {
    var n = BigInt(0), i;
    for (i = 0; i < s.length; i++) { var k = B58.indexOf(s[i]); if (k < 0) return null; n = n * BigInt(58) + BigInt(k); }
    var bytes = [];
    while (n > BigInt(0)) { bytes.unshift(Number(n % BigInt(256))); n = n / BigInt(256); }
    for (i = 0; i < s.length && s[i] === '1'; i++) bytes.unshift(0);
    return new Uint8Array(bytes);
  }
  function addrVerdict(a) {
    if (!a) return Promise.resolve(null);
    if (/^0x[0-9a-fA-F]{40}$/.test(a)) return Promise.resolve(['bad', 'This is an Ethereum-style 0x address. Not PEP.', 'PEPE and other ERC-20 tokens use these. Sending PEP here is impossible, and sending an Ethereum token to a PEP address loses it.']);
    if (/^(bc1|ltc1|tb1)[0-9a-z]{8,87}$/i.test(a)) return Promise.resolve(['bad', 'This is a ' + (/^ltc1/i.test(a) ? 'Litecoin' : 'Bitcoin') + ' SegWit address. Not PEP.', 'PEP addresses start with P.']);
    if (a.length < 26 || a.length > 36) return Promise.resolve(['bad', 'Wrong length for a PEP address.', 'A PEP address is 34 characters long and starts with P. Check that you copied all of it.']);
    var b = b58decode(a);
    if (!b) return Promise.resolve(['bad', 'This contains characters a PEP address never has.', 'Addresses use no 0 (zero), O, I or l. Copy and paste the address instead of typing it.']);
    if (b.length !== 25 || !(window.crypto && crypto.subtle)) return Promise.resolve(['bad', 'This is not a valid address.', 'The length after decoding is wrong. Check that you copied all of it.']);
    var body = b.slice(0, 21);
    return crypto.subtle.digest('SHA-256', body).then(function (h) { return crypto.subtle.digest('SHA-256', h); }).then(function (h2) {
      var c = new Uint8Array(h2), ok = c[0] === b[21] && c[1] === b[22] && c[2] === b[23] && c[3] === b[24];
      if (!ok) return ['bad', 'Checksum failed: one or more characters are wrong.', 'This is how a typo or a changed character shows up. Do not send anything to it. Copy the address again from the wallet.'];
      var v = b[0];
      if (v === 56) return ['ok', 'Valid PEP address.', 'Format and checksum are correct (version 56, starts with P). This says nothing about who owns it: check the first and last characters with the person you are paying.'];
      if (v === 22) return ['warn', 'Valid script (multisig) address format.', 'PEP uses this format (starting with 9 or A) for script addresses, and so does Dogecoin. Make sure the person meant PEP.'];
      if (v === 30) return ['bad', 'This is a Dogecoin address (starts with D). Not PEP.', 'Same family of coins, different chain. Send DOGE here, not PEP.'];
      if (v === 48 || v === 50) return ['bad', 'This is a Litecoin address. Not PEP.', 'PEP addresses start with P.'];
      if (v === 0 || v === 5) return ['bad', 'This is a Bitcoin address. Not PEP.', 'PEP addresses start with P.'];
      return ['bad', 'Valid checksum, but not a PEP address (version ' + v + ').', 'PEP addresses start with P.'];
    });
  }
  function addressCheck() {
    openApp('addr', 'AddressCheck.exe', 'pepe-search', function (A) {
      A.body.innerHTML = '<p class="bin-tip">Paste an address before you send PEP to it. AddressCheck checks the format and the checksum, right here in your browser.</p>' +
        '<form class="app-row ac-form"><input class="ac-in" name="a" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Address to check" placeholder="P…"><button type="submit" class="app-btn">Check</button></form>' +
        '<div class="ac-out" role="status" aria-live="polite"></div>' +
        '<p class="bin-tip">It cannot see balances or owners. Big amount? Send a small test first.</p>';
      var f = A.body.querySelector('.ac-form'), inp = f.querySelector('.ac-in'), out = A.body.querySelector('.ac-out');
      var run = function () {
        var a = inp.value.replace(/\s+/g, '');
        addrVerdict(a).then(function (r) {
          if (!r) { out.innerHTML = ''; return; }
          if (r[0] === 'ok') discoverSecret('address_check');   // checked a real PEP address before using it
          out.innerHTML = '<div class="sc-verdict sc-' + r[0] + '"><b>' + (r[0] === 'ok' ? '✓ ' : r[0] === 'warn' ? '! ' : '✗ ') + r[1] + '</b><p>' + r[2] + '</p>' +
            (r[0] === 'ok' ? '<p class="ac-more"><a href="' + BASE + 'rich-list.html#addr=' + a + '">Is it on the rich list? Check its rank →</a></p>' : '') + '</div>';
        });
      };
      f.addEventListener('submit', function (e) { e.preventDefault(); run(); });
      inp.addEventListener('input', function () { if (inp.value.replace(/\s+/g, '').length >= 26) run(); else out.innerHTML = ''; });
    }, 520);
  }

