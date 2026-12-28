/* PondOS, loaded only when it is opened: Create Your Fren, the Avatar Maker window.
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['avatar-maker'] = function (OS) {
  // the offerable (selectable) options for a slot: the free parts, plus reward parts whose stamp the player has
  // (owns(stampId) reads the server state). The save RPC rejects a reward part without its stamp anyway.
  function avatarPicks(o, k, owns) { return (o.options[k] || []).filter(function (p) { return !p.unlock || (owns && owns(p.unlock)); }); }
  function avatarSame(a, b) { return !!a && !!b && OS.AV_SLOTS.every(function (s) { return a[s[0]] === b[s[0]]; }); }
  function faIcon(name) {
    var n = OS.el('span', { class: 'fa-ico', 'aria-hidden': 'true' });
    n.style.backgroundPositionX = (Math.max(0, OS.FA_ICONS.indexOf(name)) * 100 / (OS.FA_ICONS.length - 1)) + '%';
    return n;
  }
  function avatarMaker() {
    return OS.openApp('avatar', 'Create Your Fren - Avatar Maker', 'pep-logo', function (A) {
      OS.passportCss();
      A.host.classList.add('fren-win');
      A.body.innerHTML = '<div class="fa-load"><p class="passport-muted" role="status">Loading the Avatar Maker…</p></div>';
      var session = OS.sbSession(), signed = OS.FREN_BETA || !!(session && session.discord && session.userId);
      // opened from the Passport: its snapshot already has the saved look; otherwise read it once
      var loading = OS.FREN_TEST
        ? OS.frenTestAuthorize().then(function () { return Promise.all([OS.avatarOptions(), OS.passportLoad(session)]); })
        : Promise.all([OS.avatarOptions(), signed && !OS.passportMine() ? OS.passportLoad(session).catch(function () { return null; }) : null,
            // the PepeGochi souvenirs open two backgrounds (the save RPC checks them again)
            signed ? OS.rpc('gry_pepegochi_life', {}).catch(function () { return null; }) : null]);
      loading.then(function (r) {
        if (signed && r[1] && !r[1].signed_in) signed = false;
        build(r[0], signed, r[2] && Array.isArray(r[2].souvenirs) ? r[2].souvenirs : []);
      }, function (err) {
        var box = A.body.querySelector('.fa-load');
        if (box) box.replaceChildren(piece('p', 'passport-note', OS.FREN_TEST ? (err.message || 'Owner verification failed.') : 'Could not load the Fren parts. Please try again later.'));
      });
      function build(o, signed, souvenirs) {
        var d = signed ? OS.passportMine() : null;
        var souv = (souvenirs || []).map(function (x) { return x && x.id; });
        // a stamp the server says this player has earned (reward parts open with it)
        var owns = function (id) {
          if (OS.FA_SOUV[id]) return !!(OS.FREN_TEST && d && d.state.test_all_unlocked) || souv.indexOf(id) >= 0;
          var l = d && Array.isArray(d.state.achievements) ? d.state.achievements : [], s = d && Array.isArray(d.state.secrets) ? d.state.secrets : [];
          return !!(OS.FREN_TEST && d && d.state.test_all_unlocked) ||
            l.some(function (b) { return b.id === id && !!b.earned_at; }) || s.some(function (x) { return x.id === id && !!x.discovered_at; });
        };
        var saved = d ? OS.avatarLook(o, d.state.avatar) : null;
        var start = saved || OS.avatarLook(o, o.defaults);
        var look = Object.assign({}, start), pending = false, msg = '', strips = [];
        // Layout of the owner's mockup: title band, the Fren in a taped photo frame on the left, one row
        // per part on the right (arrows scroll the row), then Randomize / Save Look / Use in Passport.
        // Each row shows the part itself; the player picks every part on their own.
        var wrap = OS.el('div', { class: 'fa' });
        var head = OS.el('img', { class: 'fa-head', src: 'avatar-assets/maker/header.webp' + OS.FA_V, width: '880', height: '104',
          alt: 'Fren Passport, PepecoinHub. Avatar Maker: create your custom Pepe for your Fren Passport.' });
        var main = OS.el('div', { class: 'fa-main' }), side = OS.el('div', { class: 'fa-side' }), frame = OS.el('div', { class: 'fa-frame' });
        var big = OS.avatarStack(o, look, 'Preview');
        frame.appendChild(big);
        frame.appendChild(OS.el('img', { class: 'fa-frame-art', src: 'avatar-assets/maker/frame.webp' + OS.FA_V, alt: '', width: '296', height: '364', draggable: 'false' }));
        side.appendChild(frame);
        var who = OS.el('p', { class: 'fa-who' }); who.textContent = d && d.state.nickname ? d.state.nickname : signed ? 'Discord fren' : 'Guest preview';
        var said = OS.el('p', { class: 'fa-state', role: 'status' });
        side.appendChild(who); side.appendChild(said);
        if (OS.FREN_TEST && d && d.preview) {
          // Put the test unlock on the Maker itself; on phones the Passport may be minimized behind it.
          // Owner authorization and all test awards remain in the existing isolated QA engine.
          var qaTag = OS.el('p', { class: 'fa-owner-tag' });
          qaTag.textContent = 'OWNER SANDBOX · Local test only';
          side.appendChild(qaTag);
          var qaUnlock = OS.el('button', { type: 'button', class: 'app-btn fa-owner-unlock' });
          qaUnlock.textContent = d.state.test_all_unlocked ? 'Relock test rewards' : 'Unlock all (test only)';
          qaUnlock.addEventListener('click', function () {
            if (pending) return;
            qaUnlock.disabled = true;
            OS.frenTestChange('all', '').then(function () {
              // Rebuild the radio options: each option's locked state and change handler
              // is created once. Reopening uses the saved local avatar and fresh QA flags.
              A.close();
              avatarMaker();
            }, function (err) {
              msg = (err && err.message) || 'Could not change test unlocks.';
              qaUnlock.disabled = false;
              status();
            });
          });
          side.appendChild(qaUnlock);
        }
        main.appendChild(side);
        var parts = OS.el('div', { class: 'fa-parts' });
        OS.FA_ROWS.forEach(function (row) {
          var k = row[0];
          var fs = OS.el('fieldset', { class: 'fa-group' }), lg = OS.el('legend', { class: 'fa-legend' }), strip = OS.el('div', { class: 'fa-opts' });
          lg.appendChild(!row[2] ? OS.el('img', { class: 'fa-rowicon is-bg', src: o.paths.thumb_template.replace('{id}', k === 'bg' ? o.defaults.bg : 'special_explorer'), alt: '' }) : faIcon(row[2]));
          lg.appendChild(document.createTextNode(row[1] + ':'));
          fs.appendChild(lg);
          // the arrows are a mouse/touch shortcut; keyboard users move through a row with the arrow keys
          // (the focused part scrolls into view), and Tab goes to the next row
          var prev = OS.el('button', { type: 'button', class: 'fa-arr is-prev', tabindex: '-1', 'aria-hidden': 'true' });
          var next = OS.el('button', { type: 'button', class: 'fa-arr is-next', tabindex: '-1', 'aria-hidden': 'true' });
          // a reward part already on the saved look is not locked (the server agrees)
          (o.options[k] || []).forEach(function (p) {
            var locked = !!p.unlock && !owns(p.unlock) && !(saved && saved[k] === p.id), stamp = locked && OS.FA_UNLOCK[p.unlock] || 'a future stamp';
            var lab = OS.el('label', { class: 'fa-opt' + (locked ? ' is-locked' : ''), title: locked ? (OS.FA_SECRET[p.unlock] || OS.FA_EVENT[p.unlock] || OS.FA_SOUV[p.unlock] ? p.label + ' - locked: ' + OS.avHow(p.unlock) : p.label + ' - locked: earn the ' + stamp + ' stamp') : p.label });
            var inp = OS.el('input', { type: 'radio', name: 'fa-' + k, value: p.id });
            // reserved parts are shown with a lock and cannot be picked; the save RPC rejects them too
            if (locked) inp.disabled = true;
            inp.checked = look[k] === p.id;
            inp.addEventListener('change', function () {
              if (!inp.checked || locked) return;
              look[k] = p.id;
              // picking a part shows the parts again (a special avatar would hide it)
              if (k !== 'bg' && k !== 'special') look.special = OS.AV_PLAIN;
              msg = ''; paint();
            });
            var t = OS.el('span', { class: 'fa-thumb' + (k === 'bg' ? ' is-bg' : '') });
            t.appendChild(OS.el('img', { src: o.paths.thumb_template.replace('{id}', p.id), alt: '', draggable: 'false', loading: 'lazy' }));
            var name = OS.el('span', { class: 'fa-lab' }); name.textContent = p.label + (locked ? ' (locked: ' + stamp + ' stamp)' : '');
            lab.appendChild(inp); lab.appendChild(t); lab.appendChild(name); strip.appendChild(lab);
          });
          var ends = function () {
            prev.disabled = strip.scrollLeft <= 1;
            next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
          };
          prev.addEventListener('click', function () { strip.scrollBy({ left: -strip.clientWidth * 0.8, behavior: 'smooth' }); });
          next.addEventListener('click', function () { strip.scrollBy({ left: strip.clientWidth * 0.8, behavior: 'smooth' }); });
          strip.addEventListener('scroll', ends, { passive: true });
          fs.appendChild(prev); fs.appendChild(strip); fs.appendChild(next);
          parts.appendChild(fs);
          setTimeout(ends, 0);
          strips.push({ strip: strip, ends: ends, k: k });
        });
        main.appendChild(parts);
        var foot = OS.el('div', { class: 'fa-foot' });
        var note = OS.el('p', { class: 'fa-note' });
        note.appendChild(faIcon('passport'));
        note.appendChild(OS.el('span', {}, signed ? 'This avatar is used in your <b>Fren Passport</b>. Every part is free; changes stay here until you press Save Look.'
          : 'Every part is free. Try any look as a guest; log on with Discord to save it to your <b>Fren Passport</b>.'));
        var bar = OS.el('div', { class: 'app-row fa-actions' });
        var btn = function (cls, icon, text) {
          var b = OS.el('button', { type: 'button', class: 'app-btn ' + cls }); b.appendChild(faIcon(icon));
          var tx = OS.el('span', { class: 'fa-btn-t' }); tx.textContent = text; b.appendChild(tx); return b;
        };
        var rnd = btn('fa-random', 'dice', 'Randomize');
        var saveB = btn('fa-save', 'floppy', signed ? 'Save Look' : 'Log on to save');
        var useB = btn('fa-use', 'check', 'Use in Passport');
        var setBtn = function (b, text) { b.querySelector('.fa-btn-t').textContent = text; };
        bar.appendChild(rnd); bar.appendChild(saveB); bar.appendChild(useB);
        foot.appendChild(note); foot.appendChild(bar);
        wrap.appendChild(head); wrap.appendChild(main); wrap.appendChild(foot);
        A.body.replaceChildren(wrap);
        // keep the chosen part in view in its row
        function showPicked() {
          strips.forEach(function (s) {
            var on = s.strip.querySelector('input:checked');
            if (on) { var l = on.parentNode, r = l.offsetLeft - s.strip.offsetLeft; if (r < s.strip.scrollLeft || r + l.offsetWidth > s.strip.scrollLeft + s.strip.clientWidth) s.strip.scrollLeft = r - 8; }
            s.ends();
          });
        }
        var setSrc = function (img, src) { if (img.getAttribute('src') !== src) img.setAttribute('src', src); };
        function paint() {
          big.querySelectorAll('img').forEach(function (img) { setSrc(img, OS.avatarSrc(o, img.getAttribute('data-layer'), look)); });
          OS.avatarFit(o, big, look);
          big.setAttribute('aria-label', 'Preview: ' + OS.avatarSay(o, look));
          big.classList.toggle('is-special', OS.avatarSpecial(look));
          parts.querySelectorAll('input').forEach(function (inp) { inp.checked = look[inp.name.slice(3)] === inp.value; });
          status();
        }
        function status() {
          var dirty = !avatarSame(look, saved);
          said.textContent = pending ? 'Saving…' : msg ? msg : !signed ? 'Preview only. Log on with Discord to save.'
            : !saved ? (avatarSame(look, start) ? 'Not saved yet.' : 'Unsaved changes') : dirty ? 'Unsaved changes'
              : OS.FREN_TEST ? 'Saved locally in owner sandbox (not a real reward).' : d && d.preview ? 'Saved in this browser (test preview).' : 'Saved in your Fren Passport.';
          said.classList.toggle('is-dirty', !pending && (!!msg || said.textContent === 'Unsaved changes'));
          saveB.disabled = pending || (signed && !!saved && !dirty);
          useB.disabled = !signed || pending;
          rnd.disabled = pending;
        }
        function failText(err) {
          var m = (err && err.message) || '';
          if (/PGRST202|could not find the function|does not exist/i.test(m)) return 'Saving is waiting for its database update. Your look was not saved.';
          if (/Log on with Discord|JWT/i.test(m)) return 'Your Discord session expired. Log on again to save.';
          if (/^(Saving too fast|Daily save limit)/.test(m)) return m;
          if (/Unknown avatar option/.test(m)) return 'One of those parts is not available. Reload the page and try again.';
          if (/That part is locked/.test(m)) return 'One of those parts is still locked: earn its stamp first. Your look was not saved.';
          return 'Could not save. Check your connection and try again. Your look was not saved.';
        }
        // Save Look: one RPC; the look counts as saved only when the server confirms it
        function save() {
          if (pending || !signed) return Promise.reject(new Error('not now'));
          var sent = Object.assign({}, look), awardOwner = OS.sbSession();
          pending = true; msg = ''; setBtn(saveB, 'Saving…'); status();
          return OS.frenRpc('gry_passport_avatar_save', { p_bg: sent.bg, p_clothing: sent.clothing, p_mouth: sent.mouth, p_eyes: sent.eyes, p_hat: sent.hat, p_accessory: sent.accessory, p_special: sent.special }).then(function (r) {
            var conf = r && OS.avatarLook(o, r.avatar);
            if (!conf) throw new Error('The server did not confirm the save.');
            pending = false; setBtn(saveB, 'Save Look');
            saved = conf;
            if (avatarSame(look, sent)) look = Object.assign({}, conf);
            var pc = OS.passportMine();
            if (pc) {
              pc.state.avatar = Object.assign({ schema_version: r.avatar.schema_version }, conf);
              if (r.badge && r.badge.earned_at) {
                var list = Array.isArray(pc.state.achievements) ? pc.state.achievements : (pc.state.achievements = []);
                var hit = list.filter(function (b) { return b.id === 'first_avatar'; })[0];
                if (hit) hit.earned_at = r.badge.earned_at; else list.push({ id: 'first_avatar', title: 'Fresh Fren', earned_at: r.badge.earned_at });
              }
              if (OS.apps.passport && OS.apps.passport.render) OS.apps.passport.render();
            }
            paint();
            // the Save button is disabled now; keep keyboard users in the window
            if (!document.activeElement || document.activeElement === document.body) useB.focus();
            if (r.badge && r.badge.new) {
              OS.balloon('Fresh Fren unlocked!', 'You saved your first Fren. The achievement is in your Fren Passport now.', 'fresh-fren');
              if (!r.preview && r.badge.new === true && awardOwner && awardOwner.discord && r.badge.id === 'first_avatar') OS.notifyGochi('stamp', awardOwner.userId, [r.badge.id]);
            }
            return conf;
          }, function (err) {
            pending = false; setBtn(saveB, 'Save Look');
            msg = failText(err); status();
            throw err;
          });
        }
        function toPassport() { A.close(); OS.frenPassport(true); }
        rnd.addEventListener('click', function () {
          var next;
          do {
            next = {};
            OS.AV_SLOTS.forEach(function (s) { var l = avatarPicks(o, s[0], owns); next[s[0]] = l[Math.floor(Math.random() * l.length)].id; });
            next.special = OS.AV_PLAIN;   // Randomize mixes parts; a special avatar is picked on purpose
          } while (avatarSame(next, look));
          look = next; msg = ''; paint(); showPicked();
        });
        saveB.addEventListener('click', function () { if (!signed) OS.logOn(); else save().catch(function () {}); });
        useB.addEventListener('click', function () {
          if (!signed || pending) return;
          if (saved && avatarSame(look, saved)) { toPassport(); return; }
          OS.osDialog('Create Your Fren', '<div class="dlg-row"><div class="fa-dlg-face">' + OS.avatarStack(o, look).outerHTML + '</div><div><h3>Save this look first?</h3><p>' +
            (saved ? 'Your Fren Passport shows the last look you saved.' : 'You have not saved a Fren yet, so your Passport still shows the logo.') + '</p></div></div>', [
            { label: 'Save', go: true, fn: function () { save().then(toPassport, function () {}); } },
            { label: 'Discard', fn: function () { look = Object.assign({}, saved || start); msg = ''; paint(); toPassport(); } },
            { label: 'Cancel' }
          ], 'pep-logo');
        });
        paint();
        setTimeout(showPicked, 0);
      }
    }, 900);
  }
    return { avatarMaker: avatarMaker };
  };
})();
