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
  // special avatars hidden behind a secret: the lock says only that (no hint where)
  var FA_SECRET = { why_tho: 1, midnight_fren: 1, happy_fren: 1, nerd_alert: 1, born_to_fren: 1, bali_dreamer: 1, find_fren: 1, address_check: 1, share_fren: 1 };
  function avatarMaker() { openPart('avatar-maker', 'avatarMaker', arguments); }
  // Only cosmetic, low-stakes discoveries are claimable by a browser.
  // This is intentionally NOT the pathway for YEET Moon Rock or care-day badges.

