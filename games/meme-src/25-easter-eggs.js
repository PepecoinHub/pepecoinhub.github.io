  // ---------- easter eggs ----------
  function coinRain(n) {
    if (REDUCE) return;
    for (var i = 0; i < (n || 24); i++) (function (i) {
      setTimeout(function () { var im = el('img', { class: 'coin-rain', src: 'img/pep-logo.webp', alt: '' }); im.style.left = Math.random() * 96 + 'vw'; im.style.animationDuration = (1.8 + Math.random() * 1.6) + 's'; document.body.appendChild(im); setTimeout(function () { im.remove(); }, 3800); }, i * 70);
    })(i);
  }
  // The desktop words from notes.txt. Typing one while signed in with Discord finds the secret "The Magic Word".
  // Find runs them too, so phones (no desktop keyboard) can use them.
  var MAGIC = {
    wen: function () { osDialog('wen.exe', '<div class="dlg-row"><img src="img/gif-064.webp" alt="" width="96" height="70"><div><h3>wen.exe has performed a legal operation.</h3><p>No price predictions are installed on this system. For arithmetic, open WhatIf.exe.</p></div></div>', [{ label: 'OK', go: true }, { label: 'Open WhatIf.exe', href: 'calculator.html' }], 'gif-064-still'); },
    seed: function () { osDialog('Security Center', '<div class="dlg-row"><img src="img/gif-085.webp" alt="" width="96" height="96"><div><h3>Seed phrase? Never here.</h3><p>PondOS will never ask for it. Not support, not admins, not frogs. If anything asks you to type it, close it.</p></div></div>', [{ label: 'Understood', go: true }], 'gif-085-still'); },
    tip: function () { aboutMe(); },
    laptop: function () { laptop(); },
    moon: function () { coinRain(8); balloon('Moon not found', 'The frog checked. There is no moon in chainparams.cpp.', 'gif-084-still'); }
  };
  function magicWord(w) { if (!MAGIC[w]) return false; MAGIC[w](); discoverSecret('magic_word'); return true; }
  // Blue Screen of Fren: "format c:" in Find (or typed on the desktop). Any key or click brings PondOS back.
  function bsod() {
    if (document.querySelector('.bsod')) return;
    var d = document.createElement('div');
    d.className = 'bsod'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', 'Blue Screen of Fren'); d.tabIndex = -1;
    d.innerHTML = '<div class="bsod-in"><p class="bsod-h">&nbsp;PondOS&nbsp;</p>' +
      '<p>A fatal exception 0E has occurred at 0028:C0FFEE69 in VXD FROG(01) + 00000420. The current application will be terminated.</p>' +
      '<p>The frog tried to format drive C: and found only memes, one lily pad and a wallet backup it refuses to touch.</p>' +
      '<p>*&nbsp; Never type commands a stranger sends you. Not in PondOS, not in your wallet.<br>*&nbsp; Press any key (or tap) to return to the pond.</p>' +
      '<p class="bsod-c">Press any key to continue <span class="bsod-cur">_</span></p></div>';
    var close = function () { document.removeEventListener('keydown', close, true); d.remove(); };
    d.addEventListener('click', close);
    document.addEventListener('keydown', close, true);
    document.body.appendChild(d); d.focus();
    discoverSecret('bsod_fren');
  }
  var typed = '', KONAMI = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a', kseq = [];
  document.addEventListener('keydown', function (e) {
    if (!mainEl || (e.target.closest && e.target.closest('input, textarea, select'))) return;
    kseq.push(e.key); kseq = kseq.slice(-10);
    if (kseq.join(' ') === KONAMI) { coinRain(30); balloon('Cheat code accepted', '+0 PEP. Nice try, fren. Coins come from mining, not from cheat codes.', 'pep-logo'); kseq = []; return; }
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-12);
    var hit = /(wen|seed|tip|laptop|moon)$/.exec(typed);
    if (/format c:$/.test(typed)) { typed = ''; bsod(); }
    else if (hit) { typed = ''; magicWord(hit[1]); }
  });
  var startClicks = 0, startT = null, startBtn = document.querySelector('.start');
  if (startBtn) startBtn.addEventListener('click', function () {
    startClicks++; clearTimeout(startT); startT = setTimeout(function () { startClicks = 0; }, 1500);
    if (startClicks === 7) { startClicks = 0; balloon('Start harder?', 'No need. A new block starts itself about every 60 seconds.', 'gif-047-still'); }
  });
  function touchGrass() {
    var s = el('div', { class: 'safe-off', role: 'button', tabindex: '0' }, '<div>It’s now safe to touch grass.<small>click anywhere to come back</small><b class="grass-sec" hidden></b></div>');
    document.body.appendChild(s); s.focus();
    var timer = null, awake = null;
    var back = function () { clearInterval(timer); if (awake) awake.release().catch(function () {}); s.remove(); };
    // the Pond Map: players who may open the painting see the seconds; the server keeps its own clock (69 s)
    mapState().then(function (st) {
      if (!st || !st.allowed || !document.body.contains(s)) return;
      rpc('gry_map_grass', { p_end: false }).then(function () {
        if (!document.body.contains(s)) return;
        var sec = s.querySelector('.grass-sec'), t0 = Date.now(), asked = false;
        sec.hidden = false; sec.textContent = '0 s';
        // a phone would switch its screen off before the time is up
        if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { if (document.body.contains(s)) awake = w; else w.release(); }).catch(function () {});
        timer = setInterval(function () {
          var n = Math.floor((Date.now() - t0) / 1000);
          if (!asked) sec.textContent = n + ' s';
          if (n >= 69 && !asked) {
            asked = true; clearInterval(timer);
            rpc('gry_map_grass', { p_end: true }).then(function (r) {
              if (r && r.ok && r.word) sec.innerHTML = '69 s. Nice. The grass whispers a word: <em>' + esc(r.word) + '</em>';
            }, function () {});
          }
        }, 250);
      }, function () {});
    });
    s.addEventListener('click', back); s.addEventListener('keydown', back);
  }
  function shutDown() {
    osDialog('Shut Down PondOS', '<div class="dlg-row"><img src="img/gif-071.webp" alt="" width="96" height="79"><div><h3>What do you want the frog to do?</h3><p>Note: the Pepecoin network does not shut down. It keeps aiming for one block every 60 seconds, with or without you.</p></div></div>',
      [{ label: 'Touch grass', go: true, fn: function () { setTimeout(touchGrass, 50); } }, { label: 'Restart', fn: function () { try { sessionStorage.setItem('pondos-boot', 'restart'); } catch (e) {} location.reload(); } }, { label: 'Cancel' }]);
  }

