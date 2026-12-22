  // ---------- Create Your Fren: the Avatar Maker of the Fren Passport ----------
  // The player's own hand-drawn Fren, stacked from aligned 512×512 hand-drawn WebP layers in avatar-assets/layers/
  // (listed in avatar-options.json, schema_version 2). Every layer shares one 0 0 512 512 canvas with the
  // same head/eye/mouth/shoulder geometry, so the parts stack with no per-part offsets. The editable slots
  // are bg, clothing, mouth, eyes, hat and accessory; base (defaults.base) is an implied constant layer that
  // is always painted between bg and clothing and is never a choice. Options carrying an 'unlock' key are
  // reward parts: they open once the server state holds that stamp; until then the maker shows them with a lock
  // (not pickable), and the save RPC checks the stamp again on its own.
  // Picking parts and Randomize only change this preview, with no server traffic. Save Look is the one write
  // (gry_passport_avatar_save, six ids bg/clothing/mouth/eyes/hat/accessory): only its answer counts as saved,
  // and the server alone awards Fresh Fren (first_avatar) for the first look it saves.
  var AV_SLOTS = [['bg', 'Background'], ['clothing', 'Clothing'], ['mouth', 'Mouth'], ['eyes', 'Eyes'], ['hat', 'Hat'], ['accessory', 'Accessory'], ['special', 'Special']];
  // Special avatars: a whole character drawn by Lily for a big milestone. When one is picked it covers every
  // part layer except the background; the parts stay saved underneath.
  var AV_PLAIN = 'special_none';
  function avatarSpecial(look) { return !!look && !!look.special && look.special !== AV_PLAIN; }
  var avOpts = null;
  function avatarOptions() {
    if (!avOpts) {
      avOpts = fetch('avatar-options.json?v=20261219wave').then(function (r) { if (!r.ok) throw new Error('avatar options'); return r.json(); });
      avOpts.catch(function () { avOpts = null; });
    }
    return avOpts;
  }
  // the offerable (selectable) options for a slot: the free parts, plus reward parts whose stamp the player has
  // (owns(stampId) reads the server state). The save RPC rejects a reward part without its stamp anyway.
  function avatarPicks(o, k, owns) { return (o.options[k] || []).filter(function (p) { return !p.unlock || (owns && owns(p.unlock)); }); }
  // a clean copy of a look, or null unless every slot holds a known part
  function avatarLook(o, x) {
    if (!o || !o.options || !x || typeof x !== 'object') return null;
    var look = {};
    for (var i = 0; i < AV_SLOTS.length; i++) {
      var k = AV_SLOTS[i][0], id = x[k];
      if (k === 'special' && id == null) id = AV_PLAIN;   // looks saved before special avatars existed
      if (!(o.options[k] || []).some(function (p) { return p.id === id; })) return null;
      look[k] = id;
    }
    return look;
  }
  function avatarSame(a, b) { return !!a && !!b && AV_SLOTS.every(function (s) { return a[s[0]] === b[s[0]]; }); }
  // base is the one constant layer (defaults.base); every editable layer resolves to its chosen id
  function avatarSrc(o, layer, look) {
    if (layer === 'base') return o.paths.base || o.paths.layer_template.replace('{id}', o.defaults.base);
    return o.paths.layer_template.replace('{id}', look[layer]);
  }
  function avatarStack(o, look, label) {
    var cls = 'fa-stack' + (avatarSpecial(look) ? ' is-special' : '');
    var s = el('span', label ? { class: cls, role: 'img', 'aria-label': label } : { class: cls, 'aria-hidden': 'true' });
    o.layers_order.forEach(function (layer) { s.appendChild(el('img', { src: avatarSrc(o, layer, look), alt: '', 'data-layer': layer, draggable: 'false' })); });
    avatarFit(o, s, look);
    return s;
  }
  // a cigarette or pipe (option with in_mouth) goes under the mouth layer and moves to that mouth's corner,
  // so every mouth holds it; any other accessory stays on top at its own place
  function avatarFit(o, stack, look) {
    var pick = function (k) { return (o.options[k] || []).filter(function (p) { return p.id === look[k]; })[0] || {}; };
    var acc = stack.querySelector('img[data-layer="accessory"]'), mouth = stack.querySelector('img[data-layer="mouth"]');
    if (!acc || !mouth) return;
    var a = pick('accessory').in_mouth, c = pick('mouth').corner;
    if (a && c) {
      acc.style.translate = ((c[0] - a[0]) / 5.12) + '% ' + ((c[1] - a[1]) / 5.12) + '%';   // 'translate', not 'transform': the maker frame already centres its layers with a transform
      if (acc.nextSibling !== mouth) stack.insertBefore(acc, mouth);
    } else {
      acc.style.translate = '';
      var after = stack.querySelector('img[data-layer="hat"]');
      if (after && after.nextSibling !== acc) stack.insertBefore(acc, after.nextSibling);
    }
  }
  function avatarSay(o, look) {
    var name = function (k) { var p = o.options[k].filter(function (x) { return x.id === look[k]; })[0]; return p ? p.label : look[k]; };
    if (avatarSpecial(look)) return name('special') + ', ' + name('bg');
    return AV_SLOTS.filter(function (s) { return s[0] !== 'special'; }).map(function (s) { var p = o.options[s[0]].filter(function (x) { return x.id === look[s[0]]; })[0]; return p ? p.label : look[s[0]]; }).join(', ');
  }
  // the maker window art (scripts/build_maker_art.py) and its icon row: one 48px cell per icon
  var FA_V = '?v=20261106mk1';
  var FA_ICONS = ['mouth', 'eyes', 'hat', 'clothing', 'accessory', 'dice', 'floppy', 'check', 'passport'];
  function faIcon(name) {
    var n = el('span', { class: 'fa-ico', 'aria-hidden': 'true' });
    n.style.backgroundPositionX = (Math.max(0, FA_ICONS.indexOf(name)) * 100 / (FA_ICONS.length - 1)) + '%';
    return n;
  }
  // rows in the mockup's order (slot, label, icon); the background row comes last
  var FA_ROWS = [['mouth', 'Mouth', 'mouth'], ['eyes', 'Eyes', 'eyes'], ['hat', 'Hat', 'hat'], ['clothing', 'Clothing', 'clothing'],
    ['accessory', 'Accessory', 'accessory'], ['bg', 'Background', null], ['special', 'Special', null]];
  // which stamp opens a reserved part (catalog titles)
  // (only stamps that can be earned today are named; the others stay "a future stamp", like '???' in the Passport)
  var FA_UNLOCK = { detective_fren: 'Detective Fren', rookie_miner: 'Happy Mining!', scout_fren: 'Scout Fren', good_game: 'Good Game',
    yeet_adept: 'Adept', arcade_hopper: 'Arcade Hopper', secret_starter: 'Secret Starter', dear_editor: 'Dear Editor',
    senior_editor: 'Senior Editor', frogmas: 'Pepmas 2026', old_frog: 'Old Frog', welcome_back: 'Welcome Back',
    streak_14: '14-day streak', like_it_here: 'I Like It Here', certified_fren: 'Certified Fren', nasa_is_hiring: 'NASA Is Hiring', fud_buster: 'FUD Buster',
    long_live_the_king: 'Long Live the King', crown_breaker: 'Crown Breaker' };
  // event days: open to every fren who visits PondOS on that day (the check-in gives them)
  var FA_EVENT = { pep_birthday: 'visit PondOS on 30 January, Pepecoin\'s birthday', thanksgiving_fren: 'visit PondOS on Thanksgiving weekend',
    valentine_fren: 'visit PondOS on 14 February, Valentine\'s Day' };
  // how a locked special avatar opens, in a few words (secrets keep their hiding place to themselves)
  // two backgrounds open with a legendary souvenir from a PepeGochi trip (owner, 2026-12-19)
  var FA_SOUV = { souv_dragon_scale: 'Opens when your PepeGochi brings the dragon scale home from Kraków.',
    souv_moon_dust: 'Opens when your PepeGochi brings moon dust home from the Moon.' };
  function avHow(u) {
    if (FA_SOUV[u]) return FA_SOUV[u];
    if (FA_EVENT[u]) return 'Opens when you ' + FA_EVENT[u] + '.';
    if (FA_SECRET[u]) return 'Hidden behind a secret somewhere in PondOS.';
    if (u === 'frogmas') return 'Earn the Pepmas 2026 stamp: log on with Discord during Pepmas (2–31 December).';
    return 'Earn the ' + (FA_UNLOCK[u] || 'matching') + ' stamp.';
  }
  function avName(p) { return String(p.label || p.id).replace(/\s*\([^)]*\)\s*$/, ''); }
  // special avatars hidden behind a secret: the lock says only that (no hint where)
  var FA_SECRET = { why_tho: 1, midnight_fren: 1, happy_fren: 1, nerd_alert: 1, born_to_fren: 1, bali_dreamer: 1, find_fren: 1, address_check: 1, share_fren: 1 };
  function avatarMaker() {
    return openApp('avatar', 'Create Your Fren - Avatar Maker', 'pep-logo', function (A) {
      passportCss();
      A.host.classList.add('fren-win');
      A.body.innerHTML = '<div class="fa-load"><p class="passport-muted" role="status">Loading the Avatar Maker…</p></div>';
      var session = sbSession(), signed = FREN_BETA || !!(session && session.discord && session.userId);
      // opened from the Passport: its snapshot already has the saved look; otherwise read it once
      var loading = FREN_TEST
        ? frenTestAuthorize().then(function () { return Promise.all([avatarOptions(), passportLoad(session)]); })
        : Promise.all([avatarOptions(), signed && !passportMine() ? passportLoad(session).catch(function () { return null; }) : null,
            // the PepeGochi souvenirs open two backgrounds (the save RPC checks them again)
            signed ? rpc('gry_pepegochi_life', {}).catch(function () { return null; }) : null]);
      loading.then(function (r) {
        if (signed && r[1] && !r[1].signed_in) signed = false;
        build(r[0], signed, r[2] && Array.isArray(r[2].souvenirs) ? r[2].souvenirs : []);
      }, function (err) {
        var box = A.body.querySelector('.fa-load');
        if (box) box.replaceChildren(piece('p', 'passport-note', FREN_TEST ? (err.message || 'Owner verification failed.') : 'Could not load the Fren parts. Please try again later.'));
      });
      function build(o, signed, souvenirs) {
        var d = signed ? passportMine() : null;
        var souv = (souvenirs || []).map(function (x) { return x && x.id; });
        // a stamp the server says this player has earned (reward parts open with it)
        var owns = function (id) {
          if (FA_SOUV[id]) return !!(FREN_TEST && d && d.state.test_all_unlocked) || souv.indexOf(id) >= 0;
          var l = d && Array.isArray(d.state.achievements) ? d.state.achievements : [], s = d && Array.isArray(d.state.secrets) ? d.state.secrets : [];
          return !!(FREN_TEST && d && d.state.test_all_unlocked) ||
            l.some(function (b) { return b.id === id && !!b.earned_at; }) || s.some(function (x) { return x.id === id && !!x.discovered_at; });
        };
        var saved = d ? avatarLook(o, d.state.avatar) : null;
        var start = saved || avatarLook(o, o.defaults);
        var look = Object.assign({}, start), pending = false, msg = '', strips = [];
        // Layout of the owner's mockup: title band, the Fren in a taped photo frame on the left, one row
        // per part on the right (arrows scroll the row), then Randomize / Save Look / Use in Passport.
        // Each row shows the part itself; the player picks every part on their own.
        var wrap = el('div', { class: 'fa' });
        var head = el('img', { class: 'fa-head', src: 'avatar-assets/maker/header.webp' + FA_V, width: '880', height: '104',
          alt: 'Fren Passport, PepecoinHub. Avatar Maker: create your custom Pepe for your Fren Passport.' });
        var main = el('div', { class: 'fa-main' }), side = el('div', { class: 'fa-side' }), frame = el('div', { class: 'fa-frame' });
        var big = avatarStack(o, look, 'Preview');
        frame.appendChild(big);
        frame.appendChild(el('img', { class: 'fa-frame-art', src: 'avatar-assets/maker/frame.webp' + FA_V, alt: '', width: '296', height: '364', draggable: 'false' }));
        side.appendChild(frame);
        var who = el('p', { class: 'fa-who' }); who.textContent = d && d.state.nickname ? d.state.nickname : signed ? 'Discord fren' : 'Guest preview';
        var said = el('p', { class: 'fa-state', role: 'status' });
        side.appendChild(who); side.appendChild(said);
        if (FREN_TEST && d && d.preview) {
          // Put the test unlock on the Maker itself; on phones the Passport may be minimized behind it.
          // Owner authorization and all test awards remain in the existing isolated QA engine.
          var qaTag = el('p', { class: 'fa-owner-tag' });
          qaTag.textContent = 'OWNER SANDBOX · Local test only';
          side.appendChild(qaTag);
          var qaUnlock = el('button', { type: 'button', class: 'app-btn fa-owner-unlock' });
          qaUnlock.textContent = d.state.test_all_unlocked ? 'Relock test rewards' : 'Unlock all (test only)';
          qaUnlock.addEventListener('click', function () {
            if (pending) return;
            qaUnlock.disabled = true;
            frenTestChange('all', '').then(function () {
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
        var parts = el('div', { class: 'fa-parts' });
        FA_ROWS.forEach(function (row) {
          var k = row[0];
          var fs = el('fieldset', { class: 'fa-group' }), lg = el('legend', { class: 'fa-legend' }), strip = el('div', { class: 'fa-opts' });
          lg.appendChild(!row[2] ? el('img', { class: 'fa-rowicon is-bg', src: o.paths.thumb_template.replace('{id}', k === 'bg' ? o.defaults.bg : 'special_explorer'), alt: '' }) : faIcon(row[2]));
          lg.appendChild(document.createTextNode(row[1] + ':'));
          fs.appendChild(lg);
          // the arrows are a mouse/touch shortcut; keyboard users move through a row with the arrow keys
          // (the focused part scrolls into view), and Tab goes to the next row
          var prev = el('button', { type: 'button', class: 'fa-arr is-prev', tabindex: '-1', 'aria-hidden': 'true' });
          var next = el('button', { type: 'button', class: 'fa-arr is-next', tabindex: '-1', 'aria-hidden': 'true' });
          // a reward part already on the saved look is not locked (the server agrees)
          (o.options[k] || []).forEach(function (p) {
            var locked = !!p.unlock && !owns(p.unlock) && !(saved && saved[k] === p.id), stamp = locked && FA_UNLOCK[p.unlock] || 'a future stamp';
            var lab = el('label', { class: 'fa-opt' + (locked ? ' is-locked' : ''), title: locked ? (FA_SECRET[p.unlock] || FA_EVENT[p.unlock] || FA_SOUV[p.unlock] ? p.label + ' - locked: ' + avHow(p.unlock) : p.label + ' - locked: earn the ' + stamp + ' stamp') : p.label });
            var inp = el('input', { type: 'radio', name: 'fa-' + k, value: p.id });
            // reserved parts are shown with a lock and cannot be picked; the save RPC rejects them too
            if (locked) inp.disabled = true;
            inp.checked = look[k] === p.id;
            inp.addEventListener('change', function () {
              if (!inp.checked || locked) return;
              look[k] = p.id;
              // picking a part shows the parts again (a special avatar would hide it)
              if (k !== 'bg' && k !== 'special') look.special = AV_PLAIN;
              msg = ''; paint();
            });
            var t = el('span', { class: 'fa-thumb' + (k === 'bg' ? ' is-bg' : '') });
            t.appendChild(el('img', { src: o.paths.thumb_template.replace('{id}', p.id), alt: '', draggable: 'false', loading: 'lazy' }));
            var name = el('span', { class: 'fa-lab' }); name.textContent = p.label + (locked ? ' (locked: ' + stamp + ' stamp)' : '');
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
        var foot = el('div', { class: 'fa-foot' });
        var note = el('p', { class: 'fa-note' });
        note.appendChild(faIcon('passport'));
        note.appendChild(el('span', {}, signed ? 'This avatar is used in your <b>Fren Passport</b>. Every part is free; changes stay here until you press Save Look.'
          : 'Every part is free. Try any look as a guest; log on with Discord to save it to your <b>Fren Passport</b>.'));
        var bar = el('div', { class: 'app-row fa-actions' });
        var btn = function (cls, icon, text) {
          var b = el('button', { type: 'button', class: 'app-btn ' + cls }); b.appendChild(faIcon(icon));
          var tx = el('span', { class: 'fa-btn-t' }); tx.textContent = text; b.appendChild(tx); return b;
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
          big.querySelectorAll('img').forEach(function (img) { setSrc(img, avatarSrc(o, img.getAttribute('data-layer'), look)); });
          avatarFit(o, big, look);
          big.setAttribute('aria-label', 'Preview: ' + avatarSay(o, look));
          big.classList.toggle('is-special', avatarSpecial(look));
          parts.querySelectorAll('input').forEach(function (inp) { inp.checked = look[inp.name.slice(3)] === inp.value; });
          status();
        }
        function status() {
          var dirty = !avatarSame(look, saved);
          said.textContent = pending ? 'Saving…' : msg ? msg : !signed ? 'Preview only. Log on with Discord to save.'
            : !saved ? (avatarSame(look, start) ? 'Not saved yet.' : 'Unsaved changes') : dirty ? 'Unsaved changes'
              : FREN_TEST ? 'Saved locally in owner sandbox (not a real reward).' : d && d.preview ? 'Saved in this browser (test preview).' : 'Saved in your Fren Passport.';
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
          var sent = Object.assign({}, look), awardOwner = sbSession();
          pending = true; msg = ''; setBtn(saveB, 'Saving…'); status();
          return frenRpc('gry_passport_avatar_save', { p_bg: sent.bg, p_clothing: sent.clothing, p_mouth: sent.mouth, p_eyes: sent.eyes, p_hat: sent.hat, p_accessory: sent.accessory, p_special: sent.special }).then(function (r) {
            var conf = r && avatarLook(o, r.avatar);
            if (!conf) throw new Error('The server did not confirm the save.');
            pending = false; setBtn(saveB, 'Save Look');
            saved = conf;
            if (avatarSame(look, sent)) look = Object.assign({}, conf);
            var pc = passportMine();
            if (pc) {
              pc.state.avatar = Object.assign({ schema_version: r.avatar.schema_version }, conf);
              if (r.badge && r.badge.earned_at) {
                var list = Array.isArray(pc.state.achievements) ? pc.state.achievements : (pc.state.achievements = []);
                var hit = list.filter(function (b) { return b.id === 'first_avatar'; })[0];
                if (hit) hit.earned_at = r.badge.earned_at; else list.push({ id: 'first_avatar', title: 'Fresh Fren', earned_at: r.badge.earned_at });
              }
              if (apps.passport && apps.passport.render) apps.passport.render();
            }
            paint();
            // the Save button is disabled now; keep keyboard users in the window
            if (!document.activeElement || document.activeElement === document.body) useB.focus();
            if (r.badge && r.badge.new) {
              balloon('Fresh Fren unlocked!', 'You saved your first Fren. The achievement is in your Fren Passport now.', 'fresh-fren');
              if (!r.preview && r.badge.new === true && awardOwner && awardOwner.discord && r.badge.id === 'first_avatar') notifyGochi('stamp', awardOwner.userId, [r.badge.id]);
            }
            return conf;
          }, function (err) {
            pending = false; setBtn(saveB, 'Save Look');
            msg = failText(err); status();
            throw err;
          });
        }
        function toPassport() { A.close(); frenPassport(true); }
        rnd.addEventListener('click', function () {
          var next;
          do {
            next = {};
            AV_SLOTS.forEach(function (s) { var l = avatarPicks(o, s[0], owns); next[s[0]] = l[Math.floor(Math.random() * l.length)].id; });
            next.special = AV_PLAIN;   // Randomize mixes parts; a special avatar is picked on purpose
          } while (avatarSame(next, look));
          look = next; msg = ''; paint(); showPicked();
        });
        saveB.addEventListener('click', function () { if (!signed) logOn(); else save().catch(function () {}); });
        useB.addEventListener('click', function () {
          if (!signed || pending) return;
          if (saved && avatarSame(look, saved)) { toPassport(); return; }
          osDialog('Create Your Fren', '<div class="dlg-row"><div class="fa-dlg-face">' + avatarStack(o, look).outerHTML + '</div><div><h3>Save this look first?</h3><p>' +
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

  // Only cosmetic, low-stakes discoveries are claimable by a browser.
  // This is intentionally NOT the pathway for YEET Moon Rock or care-day badges.
  // touching the locked BALI stamp: not yet, but it finds the secret "Bali Dreamer" (the straw-hat avatar)
  function baliTouch(earned, other) {
    if (earned) balloon('BALI!', other ? 'Pepecoin reached $0.01 and this fren was here for it.' : 'Pepecoin reached $0.01 and you were here for it. Straw hat on, fren.', 'gif-045-still');
    else balloon('Not yet, fren', 'BALI opens when Pepecoin reaches $0.01. Pack the straw hat anyway.', 'gif-045-still');
    discoverSecret('bali_dreamer');
  }
  // the postmark over the BALI ticket once it is earned
  function baliMark(e) {
    var m = el('span', {class:'pp-bali-mark','aria-hidden':'true'});
    m.appendChild(el('b')).textContent = 'ARRIVED';
    m.appendChild(el('i')).textContent = 'BALI';
    m.appendChild(el('small')).textContent = new Date(e.earned_at).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();
    return m;
  }
