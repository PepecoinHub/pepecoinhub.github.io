  // ---------- Fren Passport art (hand-drawn, cut by scripts/build_passport_art.py) ----------
  // passport-assets/stamps.webp is one row of 16 stamp tiles (15 drawn stamps, then the '?' slot);
  // passport-assets/icons.webp is one row of 12 small Win98-style icons. The art is pure decoration:
  // which stamps are earned comes from the server state alone (see A.render).
  var PP_ART = 'passport-assets/', PP_ART_V = '?v=20261106pp1';
  var PP_STAMPS = ['calendar', 'gamepad', 'pickaxe', 'duck', 'magnifier', 'folders', 'computer', 'people',
    'sprout', 'handshake', 'rocket', 'binoculars', 'deerstalker', 'moon', 'joystick', 'locked'];
  var PP_ICONS = ['plane', 'calendar', 'trophy', 'box', 'gamepad', 'star', 'gift', 'tab_home', 'tab_trophy', 'tab_stamp', 'tab_box', 'tab_stats'];
  // The legacy atlas is used only for the uniform locked stamp icon.
  // All earned stamp art must come from the approved V3 atlas or the neutral placeholder.
  function ppSprite(cls, names, name, label) {
    var i = Math.max(0, names.indexOf(name));
    var n = el('span', label ? { class: cls, role: 'img', 'aria-label': label } : { class: cls, 'aria-hidden': 'true' });
    n.style.backgroundPositionX = (i * 100 / (names.length - 1)) + '%';
    return n;
  }
  // Pond Pioneer is its own exclusive v3 asset; no fallback to the former Lily sprite.
  // Keep the former Share Fren tile in this sprite index to preserve every later tile position;
  // Share Fren is now a secret rather than a stamp.
  // the owner-approved v3 stamps (passport-assets/stamps-v3.webp, scripts/build_v3_stamps.py): same order as the script
  var PP_V3 = ['frog_of_the_week', 'moonwalker', 'vox_populi', 'certified_fren', 'old_frog', 'good_parent', 'first_avatar',
    'detective_fren', 'good_game', 'yeet_adept', 'fud_buster', 'long_snake', 'arcade_hopper', 'secret_starter',
    'i_voted', 'checkmate', 'picasso_fren',
    'first_fren', 'sharp_eye', 'community_fren', 'like_it_here', 'nasa_is_hiring', 'rookie_miner',
    'season_champion', 'bug_hunter', 'podium', 'game_night', 'quiz_master', 'frogmas',
    'treasure_hunter', 'interior_designer', 'pep_birthday', 'thanksgiving_fren',
    'welcome_back', 'first_words', 'hey_fren', 'dear_editor', 'junior_editor', 'senior_editor', 'streak_14', 'pepe_guesser', 'week_scout',
    'scout_fren', 'first_hatch', 'little_fren', 'grown_fren', 'share_fren', 'valentine_fren',
    'quiz_first', 'quiz_10', 'quiz_25', 'quiz_50', 'quiz_99',
    'long_live_the_king', 'frogageddon_beta',
    'lord_of_the_lilies', 'master_tactician', 'gold_digger', 'gold_rush', 'pond_sweeper', 'general_fren', 'super_parent',
    'tourist', 'globetrotter', 'moon_frog', 'golden_harvest', 'dear_diary', 'snoop', 'haze_linked', 'haze_first_tip',
    'curling_first_stone', 'curling_skip', 'golf_fore', 'golf_under_par', 'golf_hole_in_one', 'golf_regular', 'pepmas_regular', 'pepmas_marathon', 'raid_leader', 'scrypt_family', 'quiz_streak', 'quiz_professor', 'souvenir_collector', 'souvenir_full_shelf',
    'bali_nye_2027', 'pepmas_legend', 'indie_frog'];
  // the 20 places on the Passport's front page, in order: gold row, silver row, then the first steps
  // owner, 2026-11-12: Pond Pioneer opens the gold row; the rest moved one place on (Secret Starter is in the Stamps tab)
  var PP_FRONT = ['pond_pioneer', 'moonwalker', 'season_champion', 'frog_of_the_week', 'certified_fren',
    'treasure_hunter', 'old_frog', 'vox_populi', 'checkmate', 'detective_fren',
    'like_it_here', 'first_fren', 'first_avatar', 'welcome_back', 'pepe_guesser',
    'sharp_eye', 'good_game', 'rookie_miner', 'dear_editor', 'i_voted'];
  // Only owner-approved art (#257): missing art gets a neutral placeholder, never Lily or another stamp's drawing.
  function ppStamp(x, earned) {
    if (earned && x.id === 'pond_pioneer') return el('span', {class:'pp-art pp-art-stamp is-pioneer',role:'img','aria-label':'Pond Pioneer'});
    if (earned && x.id === 'pond_dominator') return el('span', { class: 'pp-art pp-art-stamp is-dominator', 'aria-hidden': 'true' });
    if (earned && x.id === 'crown_breaker') return el('span', { class: 'pp-art pp-art-stamp is-crown-breaker', 'aria-hidden': 'true' });
    if (earned && PP_V3.indexOf(x.id) >= 0) return ppSprite('pp-art pp-art-stamp is-v3', PP_V3, x.id);
    if (!earned) return ppSprite('pp-art pp-art-stamp', PP_STAMPS, 'locked');
    var pending = el('span', { class: 'pp-art pp-art-stamp is-pending', 'aria-hidden': 'true' });
    pending.textContent = '?';
    return pending;
  }

  function frenPassport(fromCache, other) { openPart('fren-passport', 'frenPassport', arguments); }

