  // ---------- windows loaded on demand: docs/meme/part-*.js, fetched the first time somebody opens one ----------
  // Pepe Guesser, the Fren Passport, the Avatar Maker, PEP Spotted, the Hall of Fame, Snake, FUD Invaders, the Pond Guide,
  // the Wallpapers folder and the old
  // Gazette issues (owner, 22 Dec 2026): the desktop starts lighter, and a broken game no longer stops the chat or the drop.
  // They sit next to meme.js on purpose: import() counts relative paths from the file it is in.
  // A part gets everything it needs from this file as OS.name (PARTS_API below). The ?v= is the one meme.js itself has.
  var PART_SRC = (document.currentScript && document.currentScript.src) || new URL('meme.js', location.href).href;
  var partJobs = {};
  function loadPart(name) {
    if (!partJobs[name]) partJobs[name] = new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = PART_SRC.replace(/meme\.js/, 'part-' + name + '.js');
      sc.onload = function () { var make = (window.PondParts || {})[name]; if (make) res(make(PARTS_API)); else sc.onerror(); };
      sc.onerror = function () { partJobs[name] = null; sc.remove(); rej(new Error('Part not loaded: ' + name)); };   // the next click tries again
      document.head.appendChild(sc);
    });
    return partJobs[name];
  }
  function partUrl(file) { return PART_SRC.replace(/meme\.js/, file); }   // a file next to meme.js, same version
  function openPart(name, fn, args) {
    var slowNet = setTimeout(function () { root.style.cursor = 'progress'; }, 250);
    var done = function () { clearTimeout(slowNet); root.style.cursor = ''; };
    loadPart(name).then(function (part) { done(); part[fn].apply(null, args); },
      function () { done(); balloon('That window did not load', 'Check your connection and click it again. If it keeps happening, refresh the page.', 'pep-logo'); });
  }
  // read when used, never copied: these names can change while the page is open
  var PARTS_API = {
    get AV_PLAIN() { return AV_PLAIN; }, get AV_SLOTS() { return AV_SLOTS; }, get BASE() { return BASE; }, get CA_ON() { return CA_ON; }, get X_ON() { return X_ON; }, get FA_EVENT() { return FA_EVENT; },
    get FA_ICONS() { return FA_ICONS; }, get FA_ROWS() { return FA_ROWS; }, get FA_SECRET() { return FA_SECRET; }, get FA_SOUV() { return FA_SOUV; },
    get FA_UNLOCK() { return FA_UNLOCK; }, get FA_V() { return FA_V; }, get FREN() { return FREN; }, get FREN_BETA() { return FREN_BETA; },
    get FREN_ID() { return FREN_ID; }, get FREN_TEST() { return FREN_TEST; }, get GAME_NAME() { return GAME_NAME; }, get GOCHI() { return GOCHI; },
    get GZ13_KS() { return GZ13_KS; }, get HELP_STARTER() { return HELP_STARTER; }, get HELP_VOTES() { return HELP_VOTES; },
    get HOF_CATS() { return HOF_CATS; }, get PP_ART() { return PP_ART; }, get PP_ART_V() { return PP_ART_V; }, get PP_FRONT() { return PP_FRONT; },
    get PP_ICONS() { return PP_ICONS; }, get REF() { return REF; }, get SB_KEY() { return SB_KEY; }, get SB_URL() { return SB_URL; }, get SPOT_SRC() { return SPOT_SRC; },
    get WP_PAYOUT_TEMPLATE() { return WP_PAYOUT_TEMPLATE; }, get activeApp() { return activeApp; }, get addrVerdict() { return addrVerdict; },
    get anySession() { return anySession; }, get apps() { return apps; }, get avHow() { return avHow; }, get avatarFit() { return avatarFit; },
    get avatarLook() { return avatarLook; }, get avatarMaker() { return avatarMaker; }, get avatarOptions() { return avatarOptions; },
    get avatarSay() { return avatarSay; }, get avatarSpecial() { return avatarSpecial; }, get avatarSrc() { return avatarSrc; },
    get avatarStack() { return avatarStack; }, get ballotMark() { return ballotMark; }, get ballots() { return ballots; }, get ballotsReload() { return ballotsReload; },
    get balloon() { return balloon; }, get communityArcade() { return communityArcade; }, get chatRpc() { return chatRpc; },
    get countOpen() { return countOpen; }, get discoverSecret() { return discoverSecret; }, get el() { return el; }, get esc() { return esc; },
    get fmt() { return fmt; }, get frenMissing() { return frenMissing; }, get frenPassport() { return frenPassport; },
    get frenRpc() { return frenRpc; }, get frenTestAuthorize() { return frenTestAuthorize; }, get frenTestChange() { return frenTestChange; },
    get freshSession() { return freshSession; }, get frogMail() { return frogMail; }, get guestSignIn() { return guestSignIn; }, get hazeInvoke() { return hazeInvoke; },
    get helpBadge() { return helpBadge; }, get helpGet() { return helpGet; },
    get helpServer() { return helpServer; }, set helpServer(v) { helpServer = v; }, get highScores() { return highScores; },
    get hostHidden() { return hostHidden; }, get ico() { return ico; }, get lanHaze() { return lanHaze; }, get lanParty() { return lanParty; },
    get lanPendingReview() { return lanPendingReview; }, set lanPendingReview(v) { lanPendingReview = v; },
    get leafletReady() { return leafletReady; }, set leafletReady(v) { leafletReady = v; }, get logOn() { return logOn; },
    get notifyGochi() { return notifyGochi; }, get notifyGochiSecret() { return notifyGochiSecret; }, get openApp() { return openApp; },
    get osDialog() { return osDialog; }, get passportCache() { return passportCache; }, set passportCache(v) { passportCache = v; },
    get passportCss() { return passportCss; }, get passportLoad() { return passportLoad; }, get passportMine() { return passportMine; },
    get passportOf() { return passportOf; }, get pepegochiApp() { return pepegochiApp; },
    get postTips() { return postTips; }, set postTips(v) { postTips = v; }, get ppSprite() { return ppSprite; }, get ppStamp() { return ppStamp; },
    get rewardNotice() { return rewardNotice; }, get rpc() { return rpc; }, get sbSession() { return sbSession; }, get utcDay() { return utcDay; },
    get who() { return who; }, get whoAmI() { return whoAmI; }, get whoLegend() { return whoLegend; }, get wireLegend() { return wireLegend; },
    get WALLS() { return WALLS; }, get SKY_NAMES() { return SKY_NAMES; }, get setWallMode() { return setWallMode; }, get setPaint() { return setPaint; },
    get DESK() { return DESK; }, get openAny() { return openAny; }, get newsAgain() { return newsAgain; }, get partUrl() { return partUrl; },
    get wpPayoutLines() { return wpPayoutLines; }, get wpReadme() { return wpReadme; }, get wpRpc() { return wpRpc; }
  };
