  // ---------- PEP-TV Ads: a folder of fake late-night infomercials, played in a TV window ----------
  // Every claim in them is a fact from this site; the "offers" are jokes, and every ad says so.
  // New ads: give them "added" (YYYY-MM-DD). For 21 days an ad nobody has played here yet gets a red dot,
  // on the PEP-TV Ads desktop icon and on the ad in the folder (like a Win98 "new" mark). Playing it clears the dot.
  // a Fren from the Avatar Maker's own layers, for the ads (same paint order as avatar-options.json:
  // layers_order [bg, base, clothing, mouth, eyes, hat, accessory]). Reward parts appear only to show what a stamp opens.
  function adFren(c, m, e, h, a) {
    return '<span class="ad-fren" aria-hidden="true">' + ['bg_forest', 'base_frog', c, m, e, h, a].map(function (id) { return '<img src="avatar-assets/layers/' + id + '.webp" alt="">'; }).join('') + '</span>';
  }
  // one stamp from the Passport's own v3 sheet (passport-assets/stamps-v3.webp), by its id
  function adStamp(id, cls) {
    var k = Math.max(0, PP_V3.indexOf(id));
    return '<span class="ad-stamp' + (cls ? ' ' + cls : '') + '" style="background-position-x:' + (k * 100 / (PP_V3.length - 1)).toFixed(4) + '%" aria-hidden="true"></span>';
  }
  // the cheap stuff late-night TV was made of: starburst stickers, glitter, a blinking phone number, a "real customer"
  function adBurst(text, pos, color) { return '<span class="ad-burst ' + pos + (color ? ' ' + color : '') + '" aria-hidden="true">' + text + '</span>'; }
  function adGlitter() { return '<span class="ad-glitter" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✶</i><i>✧</i><i>✦</i><i>✶</i><i>✧</i></span>'; }
  function adPhone(text) { return '<p class="ad-phone">' + text + '</p>'; }
  function adTesti(face, quote, who) { return '<div class="ad-testi"><span class="ad-testi-pic">' + face + '<small>REAL FROG*</small></span><div><p class="ad-testi-q">“' + quote + '”</p><p class="ad-testi-who">' + who + '</p></div></div>'; }
  // the pond duels' own pixel art (docs/games/img/pond/), scaled up in whole steps, never smoothed
  function adGochi(name, cls) { return '<img class="ad-px' + (cls ? ' ' + cls : '') + '" src="../games/img/pepegochi/' + name + '.png?v=20261228face1" alt="">'; }
  function adPx(name, cls) { return '<img class="ad-px' + (cls ? ' ' + cls : '') + '" src="../games/img/pond/' + name + '.png" alt="">'; }
  function adLiliesUnused() { return '<span class="ad-lilies" aria-hidden="true">' + ['a', 'b', 'c'].map(function (k) { return '<span>' + adPx('lily-pad-' + k) + '<i>?</i></span>'; }).join('') + '</span>'; }
  // a special avatar (one picture over a background), as the online list shows it
  function adSpecial(bg, id) { return '<span class="ad-fren" aria-hidden="true"><img src="avatar-assets/layers/' + bg + '.webp" alt=""><img src="avatar-assets/layers/' + id + '.webp" alt=""></span>'; }
  // LAN Party's "Frens online" list in miniature: a face (an avatar) or a plain green dot, a name, the ✓
  function adOnline(rows, more) {
    return '<div class="ad-online" aria-hidden="true"><p class="ad-online-h">▾ Frens online (' + rows.length + ')</p>' + rows.map(function (r) {
      return '<p class="ad-online-r' + (r[2] ? ' is-you' : '') + '">' + (r[0] ? '<span class="ad-online-av">' + r[0] + '</span>' : '<span class="ad-online-dot"></span>') + '<b>' + r[1] + '</b><i>✓</i></p>';
    }).join('') + (more ? '<p class="ad-online-more">' + more + '</p>' : '') + '</div>';
  }
  var ADS = [
    // The first Pond Vote (owner, 27 December 2026): election night on late-night TV. Real: the question, the goal, the PEP and
    // the closing time. Airs with the letter and ends with it.
    { file: 'decision_night.mpg', added: '2026-12-27', until: '2026-12-30T23:00:00Z', look: 'telethon', ms: 5000, title: 'Decision Night in the Pond', nfa: 'A real vote. The news team is drawn.', ch: 'CH 200 · LILY PAD NEWS, LIVE', icon: 'frog-mail', scenes: [
      adBurst('LIVE!', 'b-tr', 'b-red') + '<p class="ad-kick ad-blink">We interrupt this swamp</p><h3 class="ad-big">The pond<br><em>is voting!</em></h3><p class="ad-sub">One letter in every Frog Mail. One question. Zero yard signs.</p>',
      '<p class="ad-kick">The question everybody is croaking about</p><h3 class="ad-big ad-mid">What keeps you from hanging out in the pond <em>more?</em></h3><p class="ad-sub">Pick up to three answers. Be honest. Your frog will not be told.</p>',
      '<p class="ad-kick">Our map wall says it all</p><div class="ad-tote"><span>2</span><span>0</span><span>0</span></div><h3 class="ad-big">frens vote =<br><em>+100,000 PEP</em></h3><p class="ad-sub">Added to the New Year\u2019s Eve PEP Drop, on top of the 71,600 already in it.</p>',
      adTesti(adFren('clothing_suit', 'mouth_smirk', 'eyes_classic', 'hat_detective', 'accessory_none'), 'With zero percent of ponds reporting, I can already say this: I have no idea. Back to you, Croakington.', 'Our senior lily pad analyst*') + '<p class="ad-fine">*A drawing. Nobody sees the result before the end, him included.</p>',
      '<p class="ad-kick ad-blink">The box closes 30 December, 23:00 UTC</p><h3 class="ad-big">Vote first.<br><em>Argue later.</em></h3><p class="ad-fine">For Discord frens and guests with 3 PEP Drops behind them. One fren, one vote.</p><button type="button" class="ad-cta" data-any="pondvote">Open my letter →</button>'
    ] },
    // The Great Book of Pond Awareness (owner, 23 December 2026: "as if it were the wisest document in the world, a little over
    // the top"). An encyclopaedia commercial from the leather-armchair hour. True: the guide, its size, the search, the price.
    { file: 'the_great_book.mpg', added: '2026-12-23', look: 'book', ms: 5200, title: 'The Great Book of Pond Awareness', nfa: 'A real guide. The professors are drawn.', ch: 'CH XCVIII \u00b7 SCHOLARS', icon: 'guide', scenes: [
      '<p class="ad-kick">Since the dawn of time, mankind had questions</p><h3 class="ad-big">Then a frog<br><em>wrote it all down.</em></h3><p class="ad-sub">Please sit up straight. Put on your monocle. This is an educational programme.</p>',
      '<p class="ad-kick">Presenting the complete works</p><div class="ad-shelf" aria-label="Four volumes: what you should know, what you may want to know, what you never thought you would want to know, and one that is locked"><span><i>I</i><b>What you should know</b></span><span><i>II</i><b>What you may want to know</b></span><span><i>III</i><b>What you never thought you would want to know</b></span><span class="is-lock"><i>IV</i><b>What you really should not know</b></span></div><h3 class="ad-big ad-mid">The Great Book of <em>Pond Awareness</em></h3>',
      '<div class="ad-row"><img class="ad-tome" src="img/ico/guide.webp" alt=""><div><p class="ad-kick">Other encyclopaedias need a shelf</p><h3 class="ad-big">Over 80 pages.<br><em>0 kilograms.</em></h3><p class="ad-sub">No ladder. No butler. No salesman with his foot in your door. Double-click, and you are an intellectual.</p></div></div>',
      adTesti(adFren('clothing_suit', 'mouth_smirk', 'eyes_sleepy', 'hat_none', 'accessory_none'), 'I hold three doctorates. I typed \u201cgolf\u201d. It told me about golf. I wept, quietly, into my cravat.', 'Prof. em. Sir Ribbit Croaksworth III, Lily Pad University*') + '<p class="ad-fine">*A drawing. The university is a puddle.</p>',
      '<p class="ad-kick">It answers the great questions of our age</p><ul class="ad-wise"><li>Can paper beat a king?</li><li>When exactly does the free PEP arrive?</li><li>Why is my frog packing a suitcase?</li><li>Where are the secrets?*</li></ul><p class="ad-fine">*It knows. It will not say. We asked twice, and it blushed.</p>',
      '<p class="ad-kick">Critics are speechless</p><div class="ad-laurels"><span>Winner<b>of nothing</b></span><span>Read by<b>some frogs</b></span><span>Best book<b>in this window</b></span></div><h3 class="ad-big ad-mid">12 easy payments of <em>0 PEP</em></h3><p class="ad-sub">Order in the next 400 years and get the entire A\u2013Z, absolutely free. It was free anyway.</p>',
      '<p class="ad-kick">Knowledge is power</p><h3 class="ad-big">Power is<br><em>a double-click.</em></h3><div class="ad-ctas"><button type="button" class="ad-cta" data-any="#guide">Open the Great Book</button><button type="button" class="ad-cta is-quiet" data-any="#find">I have a question</button></div><p class="ad-fine">Not a real academy. No trees, monocles or professors were harmed. Nothing to buy, ever.</p>'
    ] },
    // Wallpapers and the Pond Guide (22 December 2026): a home makeover show. Real: the folder, the wallpaper kept in
    // your browser, the guide's search. The makeover team is not.
    { file: 'extreme_desktop_makeover.mpg', added: '2026-12-22', look: 'shop', kitsch: true, ms: 4600, title: 'Extreme Desktop Makeover', ch: 'CH 68k \u00b7 POND HOME & GARDEN', icon: 'walls-folder', scenes: [
      adBurst('NEW!!', 'b-br', 'b-pink') + '<p class="ad-kick ad-blink">Still staring at the same wall?</p><h3 class="ad-big ad-3d">Extreme Desktop<br><em>Makeover!</em></h3><p class="ad-sub">One frog. One folder. One click. The neighbours will talk.</p>',
      '<img class="ad-pic" src="img/wall/t-day.webp" alt="Pepe behind the green hill"><h3 class="ad-big ad-3d">Pick your <em>Pepe!</em></h3><p class="ad-sub">Summer Pepe. Night Pepe. Pepe with the northern lights. Click one and it is on your wall.</p>',
      adTesti(adFren('clothing_shirt_tie', 'mouth_laugh', 'eyes_hearts', 'hat_beanie', 'accessory_none'), 'I closed PondOS. I came back. My wallpaper was STILL THERE. I had to sit down.', 'Gary, 41, no Discord, no regrets') + '<p class="ad-fine">*A drawing. It really does stay, guests too, in the same browser.</p>',
      adBurst('PLUS!', 'b-br') + '<div class="ad-row"><img class="ad-px" src="img/ico/guide.webp" alt=""><div><p class="ad-kick">But wait, there is a book!</p><h3 class="ad-big ad-3d">The Pond <em>Guide</em></h3><p class="ad-sub">Also known as the Great Book of Pond Awareness. (Almost) everything, explained. Type \u201cgolf\u201d and it tells you about golf. Type \u201csecrets\u201d and it gets shy.</p></div></div>',
      adGlitter() + '<div class="ad-price"><s>9999 PEP</s><b>0 PEP!</b></div>' + adPhone('\u260e NO PHONE \u00b7 TWO NEW ICONS ON THE DESKTOP') + '<p class="ad-fine">Not a real show. No walls were harmed. Nothing to buy.</p><div class="ad-ctas"><button type="button" class="ad-cta" data-any="#walls">Open Wallpapers \u2192</button><button type="button" class="ad-cta" data-any="#guide">Open the Guide \u2192</button></div>'
    ] },
    // PEPSTATION and its contest (owner, January 2027): on the air from 1 to 26 January by itself, dressed like the console
    // (look "pepst", owner, 28 Dec 2026). Real facts only, the rules are on /pepstation/.
    { file: 'press_start_fren.mpg', added: '2027-01-01', from: '2027-01-01T00:00:00Z', until: '2027-01-27T00:00:00Z', look: 'pepst', ms: 5400, title: 'The console that waits for YOUR game', nfa: 'A real contest. The attic is drawn.', ch: 'CH 32 · SIGNAL FOUND', icon: 'pep-console', scenes: [
      '<div class="ps-ad ps-ad-boot"><img src="img/ico/pep-console.png" alt="" width="132" height="132"><h3 class="ad-big">PEPSTATION</h3><p class="ad-kick">It was in the attic. It was still on.</p></div>',
      '<div class="ps-ad"><p class="ad-kick">Reading shelf</p><h3 class="ad-big">0 games found</h3><img class="ps-ad-shelf" src="img/pepst-shelf.webp" alt="An empty shelf"><p class="ad-sub">No discs. One very confused moth.</p></div>',
      '<div class="ps-ad ps-ad-two"><img class="ps-ad-case" src="img/pepst-case.webp" alt="A game case that says YOUR GAME"><div><p class="ad-kick">Slot 1</p><h3 class="ad-big">Made a browser game?</h3><p class="ad-sub">Put it on the shelf. It stays on your server, frens play it in PondOS, your name is on it. Old, new or made with AI, it only needs some Pepe in it.</p></div></div>',
      '<div class="ps-ad"><p class="ad-kick">January contest</p><h3 class="ad-big ps-ad-num">400,000 <small>PEP</small></h3><ul class="ps-ad-menu"><li><b>Jury Pick</b><span>up to 300,000</span></li><li><b>Community Choice</b><span>up to 100,000</span></li></ul><p class="ad-sub">The better the winner, the bigger the prize.</p></div>',
      '<div class="ps-ad"><ul class="ps-ad-menu"><li><b>Send your game</b><span>1 to 26 January</span></li><li><b>Frens vote</b><span>27 to 29 January</span></li><li><b>Winners</b><span>30 January</span></li></ul><p class="ad-sub">Free to enter. Moth not included.</p><div class="ps-ad-keys"><button type="button" class="ad-cta" data-any="#frenarcade"><i>A</i>Turn it on</button><a class="ad-cta" href="../pepstation/" target="_blank" rel="noopener"><i>B</i>The rules</a></div></div>'
    ] },
    // Scrypt Family Giveaway (owner + chromatic, December 2026): 16 free ebooks of "Dogecoin Tricks", 2 for every Scrypt
    // community, entries until 25 Dec 8 PM PT on pepecoinhub.com/scrypt. Real facts only; the draw comes from a PEP block hash.
    { file: 'free_book_for_frens.mpg', added: '2026-12-18', until: '2026-12-26T04:00:00Z', ms: 4600, title: 'Free books for the whole Scrypt family', ch: 'CH 101 · THE MIDNIGHT BOOK CLUB', iconSrc: 'img/dogecoin-tricks.jpg', scenes: [
      adBurst('FREE!', 'b-tr', 'b-red') + '<p class="ad-kick ad-blink">Calling all Scrypt frens!</p><img class="ad-pic" src="img/dogecoin-tricks.jpg" alt=""><h3 class="ad-big">16 free<br><em>ebooks!</em></h3>',
      '<p class="ad-kick">Written by chromatic, a Dogecoin Core dev</p><h3 class="ad-big">Dogecoin<br><em>Tricks!</em></h3><p class="ad-sub">101 short, practical tricks: run your own node, keep your wallet safe, tip, build, even make art. Most of them work on every Scrypt coin.</p>',
      '<p class="ad-kick">LTC? DOGE? PEP? BELLS? You too!</p><h3 class="ad-big">2 copies for<br><em>every community!</em></h3><p class="ad-coins"><img src="../assets/coins/ltc.png" alt=""><img src="../assets/coins/doge.png" alt=""><img src="img/pep-logo.webp" alt=""><img src="../assets/coins/bells.png" alt=""><img src="../assets/coins/lky.png" alt=""><img src="../assets/coins/jkc.png" alt=""><img src="../assets/coins/dingo.png" alt=""><img src="../assets/coins/shic.png" alt=""></p><p class="ad-sub">Pick your coin and watch the leaderboard: which family shows up the most?</p>',
      '<p class="ad-kick">How hard is it?</p><h3 class="ad-big">One question.<br><em>30 seconds.</em></h3><p class="ad-sub">Your favorite Scrypt coin and why. Then share your own link: every fren who enters through it gives you +1 ticket, up to +5.</p>',
      '<p class="ad-kick ad-blink">Entries open now, until 25 December</p><h3 class="ad-big">A PEP block<br><em>picks the winners!</em></h3><p class="ad-fine">Free. No wallet, no purchase. Entries close 25 December, 8 PM PT; then Pepecoin block #1,351,100 picks the winners, and anyone can check it. Pepmas drop frens: tick the box in the drop for 1 extra book.</p><a class="ad-cta" href="../scrypt/" target="_blank" rel="noopener">Enter the giveaway →</a>'
    ] },
    // 13 December (owner): FROGAGEDDON goes online. A recruitment spot in the spirit of 80s action films and artillery
    // classics: camo, stencil letters, orders in steps. Real facts only: rooms, invite link, record, match stats, bug reports.
    { file: 'frogageddon_online.mpg', added: '2026-12-13', from: '2026-12-13T19:00:00+01:00', look: 'army', kitsch: true, ms: 5000, title: 'FROGAGEDDON ONLINE: the pond needs YOU', ch: 'CH 1988 · FREN SOFTWARE WAR ROOM', icon: 'pondwars', scenes: [
      adBurst('NOW<br>ONLINE!', 'b-tr', 'b-red') + '<p class="ad-kick ad-blink">Attention, frog!</p><img class="ad-hero" src="../games/img/pondwars/title.jpg" alt=""><h3 class="ad-big">FROGAGEDDON<br><em>goes online!</em></h3><p class="ad-sub">Your phone. Your fren\'s laptop. One pond. Two armies.</p>',
      '<p class="ad-kick">Order no. 1: recruit</p><h3 class="ad-big">Find a fren.<br><em>Any fren!</em></h3><p class="ad-sub">Your cousin. Your coworker. That frog in LAN Party who says he is "pretty good at artillery games". Open FROGAGEDDON → MULTIPLAYER → ONLINE, create a room, send the link.</p>',
      '<p class="ad-kick">Order no. 2: deploy</p><h3 class="ad-big">Two devices.<br><em>One war.</em></h3><p class="ad-sub">Bazookas. Grenades. Land mines. A grapple rope. A jetpack. The Golden Foot. Turns go back and forth live, and you both watch every blast.</p>',
      '<p class="ad-kick">Order no. 3: glory</p><h3 class="ad-big">Every win goes<br><em>on your record.</em></h3><ul class="ad-tape"><li><b>W</b>wins</li><li><b>L</b>losses</li><li><b>🔥</b>win streak</li><li><b>📋</b>match stats</li></ul><p class="ad-sub">After every war: a full battle report. Damage, knockouts, the best shot and the score in your room.</p>',
      adBurst('BUG?<br>TELL US!', 'b-br', 'b-red') + '<p class="ad-kick"><span class="ad-classified">FIELD TEST</span></p><h3 class="ad-big">Found a bug?<br><em>Report it, soldier!</em></h3><p class="ad-sub">Frog stuck in a wall? Fren vanished mid-turn? Write it in LAN Party or on the Pepecoin Discord. Every report makes the pond stronger.</p>',
      '<p class="ad-kick ad-blink">The pond needs YOU</p><h3 class="ad-big">Grab a fren.<br><em>Go to war!</em></h3><p class="ad-fine">Free. No PEP, no stakes, no prizes: only glory and your win/loss record. Log on as a guest or with Discord. Single player vs the CPU and two players on one device still work too.</p><button type="button" class="ad-cta ad-frogbtn">Play FROGAGEDDON →</button>'
    ] },
    // 7 December (owner): faces in LAN Party's online list. Set your avatar in the Fren Passport and it stands next to
    // your name; during Pepmas every fren who logs on gets Santa Fren, and the daily Pepmas PEP drop runs in LAN Party.
    // A Christmas look (owner: not pink), Santa Fren by the second scene. Names in the list are made up.
    { file: 'faces_not_dots.mpg', added: '2026-12-07', look: 'pepmas', ms: 4800, title: 'Faces, not dots: show the pond who you are', ch: 'CH 25 · PEPMAS SPECIAL', icon: 'fresh-fren', scenes: [
      '<div class="ad-row">' + adOnline([[adFren('clothing_shirt_tie', 'mouth_smile', 'eyes_happy', 'hat_crown', 'accessory_shades'), 'SirCroaksALot'], [null, 'frog_4417'], [adSpecial('bg_snow', 'special_santa'), 'RibbitRose'], [null, 'guest_frog'], [adFren('clothing_camo', 'mouth_smirk', 'eyes_side', 'hat_explorer', 'accessory_none'), 'LilyPadLarry']], '+ 6 frens reading quietly') + '<div><p class="ad-kick">Peek at LAN Party\'s online list…</p><h3 class="ad-big">Some frogs have<br><em>faces.</em></h3><p class="ad-sub">Others are just a little green dot. Which one would you say gm to?</p></div></div>',
      adBurst('FREE<br>GIFT!', 'b-br', 'b-red') + '<div class="ad-row">' + adSpecial('bg_snow', 'special_santa') + '<div><p class="ad-kick">Happy Pepmas special!</p><h3 class="ad-big">Santa Fren,<br><em>on the house!</em></h3><p class="ad-sub">Log on with Discord any day of Pepmas (2–31 December) and you get the Pepmas 2026 stamp. It opens the Santa Fren avatar. Cocoa included.</p></div></div>',
      '<p class="ad-kick">Your look, your vibe, your frog</p><h3 class="ad-big">Express<br><em>yourself!</em></h3><div class="ad-frens">' + adSpecial('bg_snow', 'special_santa') + adFren('clothing_black_hoodie', 'mouth_tongue', 'eyes_3d', 'hat_beanie', 'accessory_headphones') + adFren('clothing_purple_hoodie', 'mouth_teeth', 'eyes_hypno', 'hat_pep_cap', 'accessory_round') + '</div><p class="ad-sub">Santa hat, crown, camo, 3D glasses… Thousands of free looks. The one you save stands next to your name in the chat.</p>',
      '<p class="ad-kick">Step 1. Open your Fren Passport</p><h3 class="ad-big">Pick a look.<br><em>Hit save.</em></h3><p class="ad-sub">In your Passport, open your avatar and dress your frog up. Stamps open rarer looks: Batman, a vampire, a knight, a king…</p><p class="ad-sub">From then on your face shows in LAN Party\'s online list, on your fren card and in your Passport.</p>',
      adTesti(adFren('clothing_suit', 'mouth_laugh', 'eyes_happy', 'hat_detective', 'accessory_round'), 'For weeks I was a green dot. Then I put on a detective hat. Now frens ask me to solve their bugs.', 'A former dot, illustrated') + '<p class="ad-fine">*A drawing. The hat is real.</p>',
      adBurst('GET A<br>FACE!', 'b-tr') + '<p class="ad-kick ad-blink">Dots! Lurkers! Frogs!</p><h3 class="ad-big">Show the pond<br><em>who you are!</em></h3><p class="ad-drop">🎁 While you are in LAN Party: the <b>Pepmas Drop</b>. Free PEP every day until New Year, 1,000,000 PEP in all. Join with your PEP address.</p><p class="ad-fine">Free. No NFTs, no rarity, nothing to buy. Log on with Discord to save a look; guests can try every look and stay a dot.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-frenbtn">Make my avatar →</button><button type="button" class="ad-cta ad-lanbtn">Join the drop →</button></div>'
    ] },
    // 1 December: POND CURLING opens on the PondOS desktop. A big-fight style sports promo for the first Cup.
    { file: 'pond_curling.mpg', added: '2026-12-01', look: 'fight', kitsch: true, ms: 4800, title: 'Pond Curling Cup: tonight, live from the lily pad', ch: 'CH 5 · POND SPORTS, LIVE', icon: 'curling', scenes: [
      adBurst('NEW<br>SPORT!', 'b-tr', 'b-pink') + '<p class="ad-kick">Live from the lily pad stadium…</p><div class="ad-row"><img class="ad-px ad-px-xl ad-shine" src="../games/img/curling.svg" alt=""><h3 class="ad-big">The POND<br><em>CURLING CUP!</em></h3></div><p class="ad-sub">A brand-new duel on your PondOS desktop. Slide a frog at the lily pad. Your rival slides at the very same moment.</p>',
      '<div class="ad-row"><img class="ad-px ad-px-xl" src="../games/img/curling.svg" alt=""><div><p class="ad-kick">Rule number one: aim in secret</p><h3 class="ad-big">Pull back.<br><em>Let go!</em></h3><p class="ad-sub">Drag back like a slingshot, pick a spin, slide. Nobody sees your shot until both frogs are in. Then BOTH frogs hit the water at once.</p></div></div>',
      adBurst('BONK!', 'b-br', 'b-red') + '<p class="ad-kick">Three rounds. Every frog stays on the water.</p><h3 class="ad-big">Knock them off.<br><em>Curl around!</em></h3><p class="ad-sub">Bump their frog off the pad. Curl past a blocker with spin. Nudge your own into the pink middle: 5 points, and +2 for the frog closest to it.</p>',
      '<p class="ad-kick">The sport for busy frogs</p><h3 class="ad-big">No need to be<br><em>online together!</em></h3><p class="ad-sub">Shoot and go to bed. Next time you open PondOS you watch the replay of both shots first, then aim the next round. 48 hours per round.</p>',
      adTesti(adFren('clothing_shirt_tie', 'mouth_teeth', 'eyes_happy', 'hat_none', 'accessory_none'), 'I curled my frog around TWO blockers into the pink. My rival watched the replay four times. Then asked for a rematch.', 'Pond Curling Cup contender, illustrated') + '<p class="ad-fine">*A drawing. The replays are real.</p>',
      adBurst('SLIDE<br>NOW!', 'b-tr') + '<p class="ad-kick ad-blink">Frogs, take your stones!</p><h3 class="ad-big">Come on,<br><em>slide!</em></h3>' + adPhone('☎ NO PHONE · IT\'S ON YOUR DESKTOP') + '<p class="ad-fine">Free. No PEP, no stakes: only glory, a scoreboard and your name on the Pond Bulletin. Discord frogs and guests welcome.</p><button type="button" class="ad-cta ad-curlbtn">Play Pond Curling →</button>'
    ] },
    // 30 November, PepeGochi day: PEPEGOCHI.EXE opens for everyone. A 90s toy commercial, with the frog's own art.
    { file: 'pepegochi.mpg', added: '2026-11-30', look: 'toy', kitsch: true, ms: 4800, title: 'PepeGochi: a frog of your own', ch: 'CH 98 · SATURDAY MORNING TOYS', icon: 'pep-logo', scenes: [
      adBurst('NEW!', 'b-tr', 'b-pink') + '<div class="ad-row">' + adGochi('pepegochi_egg_idle', 'ad-px-xl ad-wobble') + '<div><p class="ad-kick">Tired of frogs that never need you?</p><h3 class="ad-big">Meet your<br><em>PepeGochi!</em></h3><p class="ad-sub">A real frog egg on your PondOS desktop. One per Discord fren. It is waiting for you right now.</p></div></div>',
      '<p class="ad-kick">Collect all four stages!*</p><div class="ad-gochi-stages">' + adGochi('pepegochi_egg_idle') + '<b>→</b>' + adGochi('pepegochi_tadpole_idle') + '<b>→</b>' + adGochi('pepegochi_froglet_idle') + '<b>→</b>' + adGochi('pepegochi_adult_idle') + '</div><h3 class="ad-big">It hatches. It grows.<br><em>It judges you.</em></h3><p class="ad-sub">Feed it, clean it, play with it, let it sleep. Your very first care hatches the egg.</p><p class="ad-fine">*You get one frog. The stages come with good care, not with your wallet.</p>',
      '<div class="ad-row"><img class="ad-gochi-card" src="' + '../games/img/pepegochi/a12/postcard_moon.png?v=20261228face1" alt=""><div><p class="ad-kick">What does it do while you are away?</p><h3 class="ad-big">It has a<br><em>life of its own!</em></h3><p class="ad-sub">It keeps a diary. It goes on trips and sends postcards. It paints, it knocks on your screen, it hides in the Recycle Bin. Keep an eye on your taskbar.</p></div></div>',
      adBurst('CAUTION!', 'b-br', 'b-red') + '<div class="ad-row">' + adGochi('pepegochi_adult_packing', 'ad-px-xl') + '<div><p class="ad-kick">Warning: batteries not included. Feelings are.</p><h3 class="ad-big">Forget it too long and…<br><em>it packs a suitcase.</em></h3><p class="ad-sub">How long is too long? Nobody will tell you. Your frog will. In a letter.</p></div></div>',
      adTesti(adFren('clothing_shirt_tie', 'mouth_flat', 'eyes_bloodshot', 'hat_beanie', 'accessory_none'), 'I went to my cousin\'s wedding for a few days. My frog wrote about it in his diary. It was not kind.', 'A forgetful parent, illustrated') + '<p class="ad-fine">*A drawing. The diary is real.</p>',
      adGlitter() + '<div class="ad-row"><img class="ad-gochi-stamp ad-shine" src="' + '../games/img/pepegochi/a12/stamp_tourist.png" alt=""><div><p class="ad-kick">And that is not all, folks!</p><h3 class="ad-big">17 new stamps<br>for your <em>Passport!</em></h3><p class="ad-sub">First Hatch, Good Parent, Tourist, Golden Harvest… plus a question from your frog every day, with a ranking. 99 right answers make you Keeper of the Pond.</p></div></div>',
      adBurst('ADOPT<br>NOW!', 'b-tr') + '<p class="ad-kick ad-blink">Kids! Grown-ups! Frogs!</p><h3 class="ad-big">Get yours<br><em>today!</em></h3>' + adPhone('☎ NO PHONE · IT\'S IN THE GAMES MENU') + '<p class="ad-fine">Free. No PEP, nothing to buy, nothing to win but stamps. Log on with Discord to adopt. Your frog will never ask for your seed phrase, and neither will anyone honest.</p><button type="button" class="ad-cta ad-gochibtn">Adopt an egg →</button>'
    ] },
    // 28 November: PEP SPOTTED.EXE, frens pin PEP mentions and tip the finder. A wildlife documentary, filmed in the reeds.
    { file: 'pep_spotted.mpg', added: '2026-11-28', look: 'nature', kitsch: false, ms: 4800, title: 'PEP Spotted: in the wild', ch: 'CH 12 · THE POND WILDLIFE CHANNEL', icon: 'mentioned', scenes: [
      '<p class="ad-kick">Shhh… we are filming in the wild</p><h3 class="ad-big">A rare sight:<br><em>PEP, spotted!</em></h3><p class="ad-sub">Somewhere on X, a post about Pepecoin. It blends into the feed. Most frogs scroll right past it.</p>',
      '<div class="ad-row"><img class="ad-spot-ico" src="img/ico/mentioned.webp" alt=""><div><p class="ad-kick">Not this frog. Watch closely.</p><h3 class="ad-big">PEP<br><em>Spotted</em></h3><p class="ad-sub">A new app on your desktop. Seen PEP on X, Reddit, YouTube or in an article? Paste the link, add a few words, pin it.</p></div></div>',
      '<p class="ad-kick">Nature rewards the patient</p><h3 class="ad-big">Good finds<br>get <em>tips!</em></h3><p class="ad-sub">Every find also lands in LAN Party. For 24 hours, frens can tip the finder real PEP with Haze Wallet. 💚</p><p class="ad-fine">Tips are real PEP from real frens. You approve every tip yourself, in Haze. Nobody will ever ask for your seed phrase.</p>',
      adTesti(adFren('clothing_camo', 'mouth_smirk', 'eyes_happy', 'hat_explorer', 'accessory_round'), 'I waited three days in the reeds for one tweet about PEP. I pinned it. Two frens tipped me. Worth every mosquito.', 'A patient frog watcher, illustrated') + '<p class="ad-fine">*A drawing. The tips are real.</p>',
      '<p class="ad-kick ad-blink">● REC · Your turn, explorer</p><h3 class="ad-big">Go<br><em>spotting!</em></h3>' + adPhone('☎ NO PHONE · IT\'S ON YOUR DESKTOP') + '<p class="ad-fine">Up to 3 finds a day. Log on with Discord to pin. Everyone can read and open the links. A link from a fren is not advice: never connect your wallet because a page asks you to.</p><button type="button" class="ad-cta ad-spotbtn">Open PEP Spotted →</button>'
    ] },
    // Gazette #11 poll: Pepe Gold Hook, the honest miner. Shown only once Gold Hook is open (15 YES votes or the beta flag).
    { file: 'gold_hook.mpg', added: '2026-11-19', goldhook: true, look: 'fight', kitsch: false, ms: 4800, title: 'Pepe Gold Hook: a REAL miner simulator', ch: 'CH 6 · THE MINING CHANNEL', icon: 'goldhook', scenes: [
      adBurst('NEW<br>GAME!', 'b-tr') + '<p class="ad-kick">Mining games that play themselves?</p><img class="ad-gh-logo" src="../games/img/gold-hook/ui/pm-logo-goldhook.png" alt="Pepe Gold Hook"><h3 class="ad-big">A <em>REAL</em><br>miner simulator.</h3><p class="ad-sub">No idle clicking. No offline progress. One frog, one hook and a whole lot of dirt.</p>',
      '<div class="ad-row"><img class="ad-gh-miner" src="../games/img/gold-hook/ad/miner-strain.png" alt=""><div><p class="ad-kick">Warning: honest work ahead</p><h3 class="ad-big">Swing. Drop.<br><em>Pray.</em></h3><p class="ad-sub">The hook swings by itself, you pick the moment. Gold comes up fast. Rocks come up slow. Your pride comes up last.</p></div></div>',
      adBurst('OUCH!', 'b-br', 'b-red') + '<div class="ad-row"><img class="ad-gh-miner" src="../games/img/gold-hook/ad/miner-sad.png" alt=""><div><p class="ad-kick">Let\'s be honest: it is NOT easy</p><h3 class="ad-big">Miss the goal.<br><em>Run over.</em></h3><p class="ad-sub">20 levels, and every level has a PEP goal. Miss one and the whole run ends. Our test frog cried on level 3. Twice.</p></div></div>',
      adBurst('WAIT!<br>THERE\'S<br>MORE!', 'b-tr') + '<div class="ad-row"><img class="ad-gh-miner" src="../games/img/gold-hook/ad/miner-boom.png" alt=""><div><p class="ad-kick">Pulled up a giant rock?</p><h3 class="ad-big">Bad catch?<br><em>Blow it up!</em></h3><p class="ad-sub">Press D while reeling in. Up to 3 sticks. Between levels the shop sells faster reels, stronger arms and a bigger clock.</p></div></div>',
      adTesti(adFren('clothing_blue', 'mouth_shout', 'eyes_bloodshot', 'hat_hardhat', 'accessory_none'), 'I thought gold mining would be relaxing. Then a rock took forever to come up. I aged. My frens beat my score.', 'A humbled miner, illustrated') + '<p class="ad-fine">*A drawing. The rock was real (in the game).</p>',
      adGlitter() + '<div class="ad-row"><img class="ad-gh-miner" src="../games/img/gold-hook/ad/miner-cheer.png" alt=""><div><p class="ad-kick ad-blink">Think you can do better?</p><h3 class="ad-big">Check your<br><em>frens\' scores!</em></h3><p class="ad-sub">The server replays every run, so the Leaders board does not lie. Find out who in the pond can actually dig.</p></div></div>' + adPhone('☎ NO PHONE · IT\'S IN THE GAMES MENU') + '<p class="ad-fine">Free. Game PEP are points, never real coins.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-ghbtn">Grab the hook →</button><button type="button" class="ad-cta ad-ghlead">Frens\' scores</button></div>'
    ] },
    // 14 November: POND DUELS (Pond King; Three Lilies retired 2026-12-11) open on the PondOS desktop
    { file: 'pond_duels.mpg', added: '2026-11-14', look: 'gameshow', kitsch: true, ms: 4800, title: 'POND DUELS: the game show', ch: 'CH 3 · POND DUELS, THE GAME SHOW', icon: 'pond-king', scenes: [
      adBurst('NEW<br>SHOW!', 'b-tr', 'b-pink') + '<p class="ad-kick">The only game show where nobody has to be online at the same time!</p><div class="ad-vs">' + adPx('king-stamp') + '<b>VS</b>' + adPx('king-stamp') + '</div><h3 class="ad-big">It\'s time for<br><em>POND DUELS!</em></h3><p class="ad-sub">Duels sitting right on your PondOS desktop. Play now. Your rival plays whenever.</p>',
      '<div class="ad-row">' + adPx('king-stamp', 'ad-px-xl ad-shine') + '<div><p class="ad-kick">Round one: POND KING</p><h3 class="ad-big">Rock. Paper. Scissors.<br><em>For the THRONE!</em></h3><p class="ad-sub">The king hides a pattern of three moves. Guess it round by round. Win more rounds and the crown is yours. A tie keeps the king.</p></div></div>',
      adBurst('OUCH!', 'b-br', 'b-red') + '<div class="ad-row"><span class="ad-anim" aria-hidden="true"></span><div><p class="ad-kick">The rules are brutal, folks</p><h3 class="ad-big">One duel<br>every <em>4 hours!</em></h3><p class="ad-sub">Lose and your frog is bruised: rest, come back in 4 hours. Then try again, or send a fren with the moves you saw.</p></div></div>',
      adTesti(adFren('clothing_shirt_tie', 'mouth_shout', 'eyes_bloodshot', 'hat_crown', 'accessory_none'), 'I held the throne for THREE DAYS. Then Kevin threw scissors. I don\'t talk to Kevin anymore.', 'Former Pond King, still bruised') + '<p class="ad-fine">*A drawing. The bruises are a figure of speech.</p>',
      adGlitter() + '<div class="ad-row">' + adPx('king-stamp', 'ad-px-xl ad-shine') + '<div><p class="ad-kick">And our grand prize…</p><h3 class="ad-big">Long Live<br>the <em>King!</em></h3><p class="ad-sub">Defend the throne 10 times in a row and this stamp lands in your Fren Passport (Discord players). The pond keeps score: Longest on the throne, the Hall of flies, your win streaks.</p></div></div>',
      adBurst('PLAY<br>NOW!', 'b-tr') + '<p class="ad-kick ad-blink">Contestants, take your places!</p><h3 class="ad-big">Come on<br><em>down!</em></h3>' + adPhone('☎ NO PHONE · IT\'S ON YOUR DESKTOP') + '<p class="ad-fine">Not a real game show. No PEP, no prizes, no stakes: only glory and a cosmetic stamp. Nobody sees your moves or flies before the duel.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-kingbtn">Challenge the King →</button><button type="button" class="ad-cta ad-curlbtn">Pond Curling →</button></div>'
    ] },
    // Monday 16 November: the first Pepe Guesser week for the Frog of the Week stamp. Hidden until then
    // (open /meme/?adpreview to see them early). Each ad has its own "look": a different late-90s TV format.
    { file: 'frog_of_the_week.mpg', added: '2026-11-16', from: '2026-11-16T00:00:00Z', look: 'fight', kitsch: true, ms: 4800, title: 'Pepe Guesser: Frog of the Week', ch: 'CH 1 · PAY-PER-PEPE LIVE', icon: 'ad-belt', scenes: [
      adBurst('LIVE!!', 'b-tr') + '<p class="ad-kick ad-blink">MONDAY! MONDAY! MONDAY!</p><h3 class="ad-big ad-3d">Let\'s get ready<br>to <em>RIBBIIIIT!</em></h3><p class="ad-sub">The first ever Pepe Guesser title fight. From Monday 16 November, 00:00 UTC. Seven days. Seven photos. Only ONE frog walks out with the gold.</p>',
      adGlitter() + adBurst('100%<br>GOLD*', 'b-tl', 'b-pink') + '<div class="ad-row">' + adStamp('frog_of_the_week', 'ad-stamp-xl ad-shine') + '<div><p class="ad-kick">The prize, folks:</p><h3 class="ad-big ad-3d">Frog of<br>the <em>WEEK!!!</em></h3><p class="ad-sub">A gold stamp in your Fren Passport for the frog who ends the week alone at #1. Win again and it counts up: ×2, ×3…</p></div></div><p class="ad-fine">*Gold-coloured pixels.</p>',
      '<p class="ad-kick">Tale of the tape</p><ul class="ad-tape"><li><b>1</b> guess a day</li><li><b>2:00</b> on the clock</li><li><b>5000</b> points max</li><li><b>00:00</b> UTC new photo</li></ul><h3 class="ad-big ad-3d">A tie at the top?<br><em>NOBODY WINS!</em></h3><p class="ad-sub">Points add up Monday to Sunday 23:59:59 UTC. No mercy. No rematch. Next week, next title.</p>' + adBurst('NO<br>MERCY!', 'b-br', 'b-red'),
      adTesti(adFren('clothing_camo', 'mouth_shout', 'eyes_bloodshot', 'hat_bucket', 'accessory_none'), 'I tied for first. NOBODY won. I still cry in the shower.', 'Kevin, 34, lily pad 7') + '<p class="ad-fine">*Kevin is a drawing. Ties really do have no winner, though.</p>',
      adGlitter() + '<div class="ad-row"><img class="ad-stampimg ad-shine" src="passport-assets/pond-dominator.webp" alt=""><div><p class="ad-kick">But wait, there\'s MORE!</p><h3 class="ad-big ad-3d">Lead all <em>7 days</em><br>alone?!</h3><p class="ad-sub">Then you are a POND DOMINATOR. Very rare. Every day at 23:59:59 UTC the leader also gets +1 Day at #1.</p></div></div>',
      adBurst('BE<br>THERE!', 'b-tr', 'b-pink') + '<p class="ad-kick">Champion crowned Monday 23 November</p><h3 class="ad-big ad-3d">Step into<br>the <em>ring!</em></h3>' + adPhone('☎ NO PHONE NEEDED · JUST CLICK!') + '<p class="ad-fine">Not a real fight. No frogs were harmed. The Hall of Fame counts Discord players: a guest has no Passport for the gold. The title pays no PEP: a gold stamp, a line in the Hall of Fame and bragging rights. The PEP Faucet works as always.</p><button type="button" class="ad-cta ad-wpbtn">Enter the ring: Pepe Guesser →</button>'
    ] },
    { file: 'tell_your_frens.mpg', added: '2026-11-16', from: '2026-11-16T00:00:00Z', look: 'telethon', ms: 4600, title: 'The Pond Telethon', ch: 'CH 33 · THE POND TELETHON (LIVE, ALL NIGHT)', icon: 'ad-telethon', scenes: [
      '<p class="ad-kick">Live from the pond: the telethon nobody asked for</p><h3 class="ad-big">This pond costs you<br><em>0 PEP.</em></h3><p class="ad-sub">No ads. No token. No seed phrase. One fren builds it at night, after work, for you.</p>',
      '<div class="ad-tote"><span>0</span><span>0</span><span>0</span><span>0</span><span>0</span><span>0</span></div><p class="ad-kick">Frens who shared tonight</p><h3 class="ad-big">Help us break<br><em>ZERO!</em></h3><p class="ad-sub">Finished today\'s Pepe Guesser? Hit share and post your score on X, Reddit or Discord. Brag. Whine. Both work.</p>',
      '<div class="ad-row">' + adStamp('share_fren', 'ad-stamp-xl') + '<div><p class="ad-kick">Your thank-you gift</p><h3 class="ad-big">A secret<br><em>stamp!</em></h3><p class="ad-sub">Copy or share a finished Pepe Guesser result and Share Fren lands in your Fren Passport (Discord players).</p></div></div>',
      '<p class="ad-kick ad-blink">☎ Our lines are open</p><h3 class="ad-big">Tell a<br><em>fren!</em></h3><p class="ad-sub">Every share brings one more frog to the pond. More frogs, fiercer weeks, a Hall of Fame worth bragging about.</p><p class="ad-fine">Not a charity. Nobody collects money here and nobody ever will ask for it in a chat. The tip jar in About me is optional, forever.</p><a class="ad-cta" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent('Playing Pepe Guesser on PondOS: a new photo every day, find Pepe on the map. First Frog of the Week title this week. 🐸 #Pepecoin $PEP\nhttps://pepecoinhub.com/meme/?ref=tv#wp') + '">Share on X →</a>'
    ] },
    { file: 'madame_froggo.mpg', added: '2026-11-16', from: '2026-11-16T00:00:00Z', look: 'psychic', kitsch: true, ms: 4800, title: 'Madame Froggo Sees All', ch: 'CH 900 · MADAME FROGGO\'S PSYCHIC HOTLINE', icon: 'ad-psychic', scenes: [
      adGlitter() + '<span class="ad-ball" aria-hidden="true">🔮</span><p class="ad-kick">Madame Froggo sees all…</p><h3 class="ad-big">Call<br><em>NOW!!</em></h3>' + adPhone('☎ 1-900-FROGGO · $0.00/min') + '<p class="ad-sub">The cards are open, fren. The crystal ball is warm.</p>' + adBurst('FIRST 3 MIN<br>FREE!*', 'b-br', 'b-pink'),
      '<div class="ad-tarot"><span><i>🐸</i>The Frog</span><span><i>🗺️</i>The Map</span><span><i>💬</i>The Comment</span></div><h3 class="ad-big">I see… you have <em>not</em><br>commented yet.</h3><p class="ad-fine">*All the minutes are free. There is no phone.</p>',
      adTesti(adFren('clothing_purple_hoodie', 'mouth_open', 'eyes_hypno', 'hat_none', 'accessory_round'), 'She KNEW I had not commented. How?! I commented right away. Spooky!', 'Linda, 52, a pond in Ohio') + adGlitter(),
      '<p class="ad-kick">The spirits want to know:</p><p class="ad-sub">What should the pond build next? Which photo was too hard? Which bug made you scream at your screen?</p><h3 class="ad-big">Speak,<br><em>fren!</em></h3><p class="ad-sub">Comment under the posts on r/pepecoin and X, say it in the LAN Party chat, or write a letter to the Gazette. Every word gets read.</p>',
      adBurst('FROGS<br>ON THE<br>LINE!', 'b-tr') + '<p class="ad-kick">Your future, revealed:</p><h3 class="ad-big">A better pond.<br><em>Built by you.</em></h3><p class="ad-fine">For entertainment only. Madame Froggo cannot predict prices. Nobody can, and anyone who says so in your DMs is a scammer.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-mailbtn">Write to the Gazette →</button><a class="ad-cta" target="_blank" rel="noopener" href="https://www.reddit.com/r/pepecoin">r/pepecoin →</a></div>'
    ] },
    { file: 'pond_beta.mpg', fren: true, added: '2026-11-12', look: 'news', ms: 4400, title: 'The Pond Goes BETA', ch: 'CH 0 · PNN · POND NEWS NETWORK', icon: 'ad-news', scenes: [
      '<div class="ad-row">' + adFren('clothing_suit', 'mouth_open', 'eyes_classic', 'hat_none', 'accessory_none') + '<div><h3 class="ad-big">This just<br><em>in!</em></h3><p class="ad-sub">Good evening. Our top story tonight: frogs have been seen carrying passports.</p></div></div><p class="ad-lower"><b>BREAKING</b><span>Fren Passport, stamps and Create Your Fren are live in the Pond</span></p>',
      '<div class="ad-row">' + adFren('clothing_none', 'mouth_flat', 'eyes_classic', 'hat_bucket', 'accessory_none') + '<div><p class="ad-kick">We go live to our reporter, standing in a pond</p><h3 class="ad-big">“Ugly avatars?<br><em>Yes. On purpose.</em>”</h3><p class="ad-sub">“The good parts? You earn those.”</p></div></div><p class="ad-lower"><b>EYEWITNESS FROG</b><span>Reporting live, knee-deep</span></p>',
      '<div class="ad-row"><img class="ad-stampimg" src="passport-assets/pond-pioneer-v3.webp" alt=""><div><p class="ad-kick">⚠ Rare stamp warning</p><h3 class="ad-big">Pond<br><em>Pioneer</em></h3><p class="ad-sub">One stamp moves through the Pond this weekend only. Log in with Discord before Sunday 15 November, 23:59 CET. After that it is gone. Forever.</p></div></div><p class="ad-lower"><b>WEATHER</b><span>Scattered stamps, heavy bugs, 100% chance of frogs</span></p>',
      '<p class="ad-kick">Developing story</p><h3 class="ad-big">Monday,<br>the <em>games begin.</em></h3><p class="ad-sub">Stamps, Pepe Guesser Season 1 and the Hall of Fame all start from zero. First Weekly Champion: 23 November. Found a bug? LAN Party, the Gazette or Discord.</p><p class="ad-fine">Not a real news channel. Stamps are cosmetic: no PEP, no points, nothing to sell. The bugs are real, though.</p><button type="button" class="ad-cta ad-passbtn">Open your Fren Passport →</button>'
    ] },
    { file: 'whose_passport.mpg', fren: true, added: '2026-11-08', look: 'tabloid', ms: 4400, title: 'Whose Passport Is That?', ch: 'CH 7 · POND GOSSIP TONIGHT', icon: 'ad-tabloid', scenes: [
      '<span class="ad-sticker">EXCLUSIVE!</span><p class="ad-kick">Your fren says they flew the full 6000 m in YEET THE PEP…</p><h3 class="ad-big">Shocking<br><em>claim!</em></h3><p class="ad-sub">Is it true? Tonight our cameras investigate.</p>',
      '<div class="ad-row"><span class="ad-blur">' + adFren('clothing_camo', 'mouth_smirk', 'eyes_side', 'hat_bucket', 'accessory_round') + '<small>PHOTO: ANONYMOUS FROG</small></span><div><h3 class="ad-big">We have<br>the <em>receipts!</em></h3><p class="ad-sub">Click a name with a ✓ in the LAN Party chat and their Fren Passport opens: their Fren, their stamps with dates, their secrets and their best YEET flight. Read only.</p></div></div>',
      '<span class="ad-sticker ad-sticker-2">WHO\'S WATCHING?!</span><h3 class="ad-big">Only frens<br>with a <em>✓</em></h3><p class="ad-sub">Log on with Discord to open other frens\' passports. Guests have no passport, so their names stay plain. Streaks, letters and chat counts never show.</p>',
      '<p class="ad-kick">And the twist nobody saw coming…</p><h3 class="ad-big">They can see<br><em>yours</em> too!</h3><p class="ad-sub">Every Fren Passport is open to every fren logged on with Discord. Better collect some stamps.</p><p class="ad-fine">Gossip, not news. Stamps are cosmetic: no PEP, no points, nothing to sell. Only what the server records counts.</p><button type="button" class="ad-cta ad-lanbtn">Open the LAN Party →</button>'
    ] },
    { file: 'pond_stamps.mpg', fren: true, added: '2026-11-06', look: 'shop', kitsch: true, ms: 4600, title: 'Stamps That Check Out', ch: 'CH 19 · POND SHOPPING NETWORK', icon: 'ad-shop', scenes: [
      adGlitter() + adBurst('NEW!!', 'b-bl') + '<div class="ad-row"><span class="ad-turntable">' + adStamp('sharp_eye', 'ad-stamp-xl') + '</span><div><p class="ad-kick">✨ Today\'s special value ✨</p><h3 class="ad-big ad-3d">Stamps that<br><em>check out!</em></h3><p class="ad-sub">21 stamps your Fren Passport can collect today, each one from something the pond\'s own server saw you do.</p></div></div>',
      adBurst('COLLECT<br>ALL 21!', 'b-br', 'b-pink') + '<div class="ad-thump">' + ['pepe_guesser', 'first_words', 'dear_editor', 'rookie_miner', 'moonwalker', 'streak_14'].map(function (id) { return adStamp(id); }).join('') + '</div><h3 class="ad-big ad-3d">Collect them <em>ALL!</em></h3><p class="ad-sub">Pepe Guesser, the LAN Party chat, letters to the editor, Pepe Miner, YEET THE PEP, 14 or 30 days in a row. Counting from Monday 16 November, for everyone from zero.</p>',
      adTesti(adFren('clothing_shirt_tie', 'mouth_teeth', 'eyes_happy', 'hat_none', 'accessory_none'), 'Before, my Passport was EMPTY. Now I have three stamps and a whole new attitude!', 'Brenda, 52, owns a lily pad') + '<p class="ad-fine">*Results not typical. Some frogs have four.</p>',
      adBurst('FREE<br>HAT!', 'b-br') + '<div class="ad-row">' + adStamp('detective_fren', 'ad-stamp-xl') + adFren('clothing_suit', 'mouth_smirk', 'eyes_classic', 'hat_detective', 'accessory_none') + '</div><p class="ad-kick">Five perfect 5000s in Pepe Guesser?</p><h3 class="ad-big ad-3d">PLUS the detective <em>outfit!</em></h3><p class="ad-sub">Detective Fren opens the hat and the suit. Miner Fren opens the hard hat. 14 days of Pepe Guesser opens Lily\'s Explorer Pepe.</p>',
      adGlitter() + '<div class="ad-price"><s>9999 PEP</s><s>999 PEP</s><b>0 PEP!</b></div><p class="ad-kick">3 easy payments of 0 PEP!</p>' + adPhone('☎ CALL 1-800-RIBBIT NOW!') + '<p class="ad-sub">Not a real number. Log on with Discord instead.</p><p class="ad-fine">Not a real offer. Stamps are cosmetic: no PEP, no points, nothing to sell. Only what the server records counts. Pond Pioneer was a beta-only stamp, until Sunday 15 November.</p><button type="button" class="ad-cta ad-passbtn">Open my Fren Passport →</button>'
    ] },
    { file: 'fren_passport.mpg', fren: true, added: '2026-11-06', look: 'travel', kitsch: true, ms: 4600, title: 'The Fren Passport', ch: 'CH 98 · LILY PAD TRAVEL & TIMESHARE', icon: 'ad-travel', scenes: [
      adGlitter() + '<span class="ad-dolphins" aria-hidden="true">🐬🌈🐬</span><p class="ad-kick">Tired of profiles that look like a spreadsheet?</p><h3 class="ad-big ad-wordart">Get a real <em>passport!</em></h3><p class="ad-sub">A hand-drawn paper booklet, with your Fren clipped in as the photo. 🌴 Palm trees not included.</p>' + adBurst('WIN A DREAM<br>VACATION*', 'b-tr', 'b-pink'),
      '<div class="ad-row"><span class="ad-postcard"><img src="passport-assets/page-left.webp?v=20261106pp1" alt=""><small>Greetings from the Pond!</small></span><div><p class="ad-kick">Fren ID. Nickname. Member since.</p><h3 class="ad-big ad-wordart">No fake numbers. <em>Just you.</em></h3><p class="ad-sub">All filled in from your Discord log-on.</p></div></div><p class="ad-fine">*There is no vacation.</p>',
      adTesti(adFren('clothing_blue', 'mouth_laugh', 'eyes_happy', 'hat_explorer', 'accessory_shades'), 'We went to Bali with the Fren Passport! Well, we LOOKED at the Bali stamp. Same thing.', 'The Hendersons, a family of frogs') + '<span class="ad-dolphins ad-dolphins-2" aria-hidden="true">🌴🐬🌴</span>',
      adBurst('48<br>STAMPS!', 'b-tr') + '<div class="ad-row"><span class="ad-postcard ad-postcard-2"><img src="passport-assets/page-right.webp?v=20261106pp1" alt=""><small>Wish you were here!</small></span><div><p class="ad-kick">48 stamps on the itinerary</p><h3 class="ad-big ad-wordart">Collect <em>stamps!</em></h3><p class="ad-sub">21 can be earned today. The rest say "coming soon" until they really work.</p></div></div>' + adPhone('☎ OUR TRAVEL FROGS ARE STANDING BY'),
      adGlitter() + '<img class="ad-ticket" src="passport-assets/bali-ticket.webp" alt=""><p class="ad-kick">But wait, there\'s more!</p><h3 class="ad-big ad-wordart">One stamp says <em>$0.01 - BALI</em></h3><p class="ad-sub">Locked for every fren until Pepecoin reaches one cent. Then everybody gets it. Same day, same stamp.</p><p class="ad-fine">Not a real offer. No trip, no prize, no price prediction, no financial advice. No timeshare presentation either. The frogs are not standing by.</p><button type="button" class="ad-cta ad-passbtn">Open my Fren Passport →</button>'
    ] },
    { file: 'create_your_fren.mpg', fren: true, added: '2026-11-05', title: 'Create Your Fren', ch: 'CH 64 · POND MAKEOVER HOUR', icon: 'fresh-fren', scenes: [
      '<p class="ad-kick">Is your Fren Passport photo just a logo?</p><h3 class="ad-big">Your pond needs<br>a <em>face!</em></h3>',
      '<div class="ad-ba"><figure class="ad-before"><b>Before</b><img src="img/pep-logo.webp" alt=""><figcaption>“My Passport photo was a logo.”</figcaption></figure><figure class="ad-after"><b>After</b>' + adFren('clothing_purple_hoodie', 'mouth_teeth', 'eyes_hypno', 'hat_crown', 'accessory_shades') + '<figcaption>A Fren in a crown!</figcaption></figure></div>',
      '<p class="ad-kick">5 backgrounds. 5 outfits. 6 mouths. 6 eyes. 6 hats. 6 extras.</p><h3 class="ad-big"><em>32,400</em> looks.<br>Zero PEP.</h3><div class="ad-frens">' + adFren('clothing_shirt_tie', 'mouth_tongue', 'eyes_3d', 'hat_pep_cap', 'accessory_pipe') + adFren('clothing_camo', 'mouth_open', 'eyes_bloodshot', 'hat_bucket', 'accessory_none') + adFren('clothing_black_hoodie', 'mouth_smile', 'eyes_sleepy', 'hat_beanie', 'accessory_shades') + '</div><p class="ad-sub">Every part is free. Hit Randomize until it feels like you.</p>',
      '<p class="ad-kick">But wait, there\'s more!</p><h3 class="ad-big">Save it once.<br>Get <em>Fresh Fren!</em></h3><p class="ad-sub">Your first saved look unlocks the Fresh Fren achievement in your Fren Passport. One per frog.</p><p class="ad-fine">Log on with Discord to save; guests can try every look. No NFTs, no rarity, no purchase, no spendable points. It\'s just a hat.</p><button type="button" class="ad-cta ad-frenbtn">Create Your Fren →</button>'
    ] },
    { file: 'frogageddon.mpg', added: '2026-11-05', title: 'FROGAGEDDON: frog artillery', ch: 'CH 2000 · FREN SOFTWARE LATE NIGHT', icon: 'pondwars', scenes: [
      '<img class="ad-hero" src="../games/img/pondwars/title.jpg" alt=""><p class="ad-kick">Small frogs. Big grudges. Questionable footwear.</p><h3 class="ad-big">FROG<em>AGEDDON</em><br>is here!</h3>',
      '<p class="ad-kick">Turn-based frog artillery on a destructible pond.</p><h3 class="ad-big">Nine weapons.<br><em>Exploding toes.</em></h3><p class="ad-sub">Bazooka, grenades, land mines, a grapple rope and a jetpack. Pick your team, pick your map, then flatten the other frogs.</p>',
      '<p class="ad-kick">Now even better on your phone.</p><h3 class="ad-big">Tap to aim.<br><em>Hold to fire.</em></h3><p class="ad-sub">Fresh touch controls, a bigger power meter and frogs that pop when they lose. Play the CPU or a fren on one device.</p>',
      '<p class="ad-kick">But wait, there\'s more!</p><h3 class="ad-big">We need<br><em>testers!</em></h3><p class="ad-sub">Online play is coming. Help us field-test the beta so we can switch it on: play a few matches, then tell us what broke in the LAN Party chat or on the Pepecoin Discord.</p><p class="ad-fine">Beta field test. Local and vs-CPU play work now; online multiplayer is being built. No PEP prizes, just pond glory and our thanks.</p><button type="button" class="ad-cta ad-frogbtn">Play FROGAGEDDON →</button>'
    ] },
    { file: 'internet_in_your_internet.mpg', added: '2026-11-04', from: '2026-11-04T20:00:00+01:00', title: 'An internet in your internet', ch: 'CH 1 · POND PRIME TIME', icon: 'laptop', scenes: [
      '<p class="ad-kick">47 tabs open. 46 of them are bad news.</p><h3 class="ad-big">What if the pond<br>was <em>the internet?</em></h3>',
      '<img class="ad-pic" src="img/laptop.webp" alt=""><h3 class="ad-big">Yo dawg, we put an <em>internet</em><br>in your internet.</h3>',
      '<p class="ad-kick">Games. Weird facts. A daily faucet. A chat. A notice board.</p><h3 class="ad-big">One pond.<br>Come back <em>every day.</em></h3><p class="ad-sub">A new Pepe Guesser photo at 00:00 UTC, free PEP for good guesses, the Gazette every week.</p>',
      '<p class="ad-fine">Got an idea for the pond? Write to the editor. The best letters get printed.</p><button type="button" class="ad-cta ad-mailbtn">Write to the Editor →</button>'
    ] },
    { file: 'at_mention.mpg', added: '2026-11-03', title: '@mentions in the chat', ch: 'CH 2 · POND TALK RADIO', icon: 'gif-080-still', scenes: [
      '<p class="ad-kick">Your fren is in the LAN Party chat…</p><h3 class="ad-big">…but you are<br><em>not looking!</em></h3>',
      '<h3 class="ad-big">Now they can<br><em>@mention</em> you.</h3><p class="ad-sub">Type @ and pick a verified fren. They get a highlight, a ping and a pop-up if they allowed it.</p>',
      '<p class="ad-kick">Away from the pond?</p><h3 class="ad-big">The mention <em>waits</em><br>for you.</h3><p class="ad-sub">For 24 hours. Too many pings? One click turns them off.</p>',
      '<p class="ad-fine">Verified (Discord) players only. Guests can still read and say gm.</p><button type="button" class="ad-cta ad-lanbtn">Open the LAN Party →</button>'
    ] },
    { file: 'pepe_sweeper.mpg', added: '2026-11-03', title: 'PEPE SWEEPER', ch: 'CH 9 · POND SAFETY HOUR', icon: 'pepesweeper', scenes: [
      '<p class="ad-kick">Are you sure that frog is the right frog?</p><h3 class="ad-big">The <em>WRONG PEPE</em><br>is hiding in the pond!</h3>',
      '<img class="ad-pic" src="../assets/coins/pepe.png" alt=""><p class="ad-sub">PEPE on Ethereum sneaked under the lily pads. The numbers tell you how many are close.</p>',
      '<h3 class="ad-big">Plant a <em>flag</em>.<br>Clear the pond.</h3><p class="ad-sub">Three levels: Tadpole, Pond Regular, Diamond Hands. Beat your best time.</p>',
      '<p class="ad-fine">No PEP prizes. Just you, the lily pads and your nerves.</p><button type="button" class="ad-cta ad-sweepbtn">Play PEPE SWEEPER →</button>'
    ] },
    { file: 'yeet_the_pep.mpg', added: '2026-11-02', title: 'YEET THE PEP', ch: 'CH 404 · THE UNOFFICIAL SPACE PROGRAM', icon: 'yeet', scenes: [
      '<p class="ad-kick">Pepe wanted to go to the moon.</p><h3 class="ad-big">Nobody gave him<br>a <em>rocket.</em></h3>',
      '<h3 class="ad-big">So we gave him<br>a <em>catapult!</em></h3><img class="ad-pic" src="../games/img/yeet/pilot.webp" alt="">',
      '<p class="ad-kick">Hold to charge. Release to yeet. Three panic flaps.</p><h3 class="ad-big"><em>PUMP</em> candles launch you.<br>The <em>SELL WALL</em> stops you.</h3><p class="ad-sub">The track changes every round.</p>',
      '<p class="ad-fine">Helmet included. Aerospace qualifications not included. No PEP prizes: just the Hall of Fren top 10.</p><button type="button" class="ad-cta ad-yeetbtn">Play YEET THE PEP →</button>'
    ] },
    { file: 'pepe_guesser.mpg', title: "Pepe Guesser: a new photo every day", ch: 'CH 5000 · THE POND TRAVEL CHANNEL', icon: 'wheres-pepe', scenes: [
      '<p class="ad-kick">Pepe packed a backpack, a map and a camera…</p><h3 class="ad-big">…and now he is<br><em>LOST!</em></h3>',
      '<img class="ad-pic" src="img/wp-pepe.webp" alt=""><p class="ad-sub">Every day he sends one photo from somewhere in the world. Find him on the map!</p>',
      '<h3 class="ad-big">2 minutes.<br>1 pin.<br><em>5000 points!</em></h3><p class="ad-sub">The faster and the closer, the better. Hints show up as the clock runs down.</p>',
      '<p class="ad-kick">But wait, there\'s more!</p><h3 class="ad-big"><em>FREE PEP!*</em></h3><p class="ad-sub ad-launch"></p>',
      '<p class="ad-fine">*1 PEP per 50 points: up to 100 PEP a day with Discord, up to 50 as a guest (from day 2 of a streak). Weekly budget, paid weekly by the host. No purchase, no seed phrase, no catch.</p><button type="button" class="ad-cta ad-wpbtn">Open Pepe Guesser →</button>'
    ] },
    { file: 'host_wanted.mpg', title: 'Wanted: a frog to run game night', ch: 'CH 1 · PEPE PICTURES PRIME TIME', icon: 'unclesam', scenes: [
      '<p class="ad-kick">Always the one who organises the group chat?</p><h3 class="ad-big">WANTED:<br>a frog to run<br><em>game night!</em></h3>',
      '<img class="ad-pic" src="../games/img/host-wanted.webp" alt=""><p class="ad-sub">Pepe Pictures is our weekly quiz night. A picture starts as a few giant pixels and gets sharper. The first three correct guesses score 3, 2 and 1 points.</p>',
      '<p class="ad-kick">The job, in full:</p><p class="ad-sub">• set the date of the night<br>• pick the pictures<br>• start the rounds<br>• keep the chat friendly<br>• crown the winner of the night</p><h3 class="ad-big">Eternal <em>pond fame!</em></h3>',
      '<p class="ad-fine">Volunteer job. Pay: zero PEP and a lot of “gg”. All in the chat: no voice, no camera. Real frogs only, no bots.</p><a class="ad-cta" href="https://discord.gg/pepecoin" target="_blank" rel="noopener">Apply on the Pepecoin Discord →</a>'
    ] },
    { file: 'better_frog.mpg', title: 'There has to be a better frog!', ch: 'CH 42 · THE FROG SHOPPING HOUR', icon: 'wrongpep', scenes: [
      '<p class="ad-kick">Are you tired of frogs that turn out to be tokens?</p><h3 class="ad-big">There has to be<br>a <em>better frog!</em></h3>',
      '<div class="ad-ba"><figure class="ad-before"><b>Before</b><img src="img/wrongpep.webp" alt=""><figcaption>“I bought a frog on Ethereum by mistake.”</figcaption></figure><figure class="ad-after"><b>After</b><img src="img/pep-logo.webp" alt=""><figcaption>Pepecoin (PEP). The frog with its own blockchain!</figcaption></figure></div>',
      '<p class="ad-kick">Not a token. Not on Ethereum.</p><h3 class="ad-big">Its own chain.<br><em>0% premine!</em></h3><p class="ad-sub">Proof-of-work. Mined, not minted. Merge-mined with Litecoin and Dogecoin.</p>',
      '<h3 class="ad-big">Operators are<br><em>NOT</em> standing by.</h3><p class="ad-sub">Read the guide. Check the ticker. Then decide for yourself.</p><a class="ad-cta" href="buy.html">How to get PEP →</a>'
    ] },
    { file: 'but_wait_theres_more.mpg', title: 'But wait, there’s more!', ch: 'CH 7 · MINER’S MIDNIGHT MARKET', icon: 'pickaxe', scenes: [
      '<p class="ad-kick">Already mining Litecoin or Dogecoin?</p><h3 class="ad-big">Your Scrypt rig<br>is <em>bored.</em></h3>',
      '<h3 class="ad-big">But wait,<br><em>there’s more!</em></h3><p class="ad-sub">Pepecoin uses the same Scrypt algorithm and can be merge-mined alongside them.</p>',
      '<h3 class="ad-big">One hash.<br><em>Three chains.*</em></h3><img class="ad-pic" src="img/triple-mine.png" alt="">',
      '<p class="ad-fine">*Only on pools that merge-mine PEP. Electricity, hardware and patience not included.</p><a class="ad-cta" href="mining.html">See the mining guide →</a>'
    ] },
    { file: 'seed_phrase_hotline.mpg', title: 'The Seed Phrase Hotline', ch: 'CH 911 · PUBLIC SERVICE FROG', icon: 'gif-085-still', scenes: [
      '<p class="ad-kick">Got a seed phrase?</p><h3 class="ad-big">Call now!<br><em>0-800-NOBODY</em></h3>',
      '<h3 class="ad-big"><em>Just kidding.</em></h3><p class="ad-sub">Nobody legit will ever ask for it. Not support, not admins, not frogs.</p>',
      '<img class="ad-pic" src="img/gif-085.webp" alt=""><p class="ad-sub">“Support” in your DMs? That is a scammer, fren.</p>',
      '<h3 class="ad-big">Keep it <em>offline.</em></h3><p class="ad-sub">This has been a public service frog.</p><a class="ad-cta" href="wallets.html">Wallet safety →</a>'
    ] },
    { file: 'legendary_laptop.mpg', title: 'The Legendary Laptop', ch: 'CH 40M · LEGENDS AT LATE NIGHT', icon: 'laptop', scenes: [
      '<p class="ad-kick">As the pond tells it…</p><h3 class="ad-big">The Legendary<br><em>Laptop!</em></h3><img class="ad-pic" src="img/laptop.webp" alt="">',
      '<h3 class="ad-big">Only<br><em>40,000,000 PEP!</em></h3><p class="ad-sub">A fren once paid that for one laptop. The pond has never forgotten.</p>',
      '<p class="ad-kick">What would it cost today?</p><h3 class="ad-big"><em class="ad-lap">…</em></h3><p class="ad-sub">40M PEP × today’s hourly price snapshot.</p>',
      '<p class="ad-fine">Laptop not included. Not an offer. Not financial advice.</p><button type="button" class="ad-cta ad-lapbtn">Open the Laptop Index →</button>'
    ] },
    { file: 'frog_doctor.mpg', title: 'Ask the Frog Doctor', ch: 'CH 0x · THE TICKER CLINIC', icon: 'pepe-search', scenes: [
      '<p class="ad-kick">Does your wallet say PEPE when you meant PEP?</p><h3 class="ad-big">You may suffer from<br><em>Ticker Confusion!</em></h3>',
      '<p class="ad-kick">Symptoms include:</p><p class="ad-sub">• an address that starts with 0x<br>• a frog that lives on Ethereum<br>• “it said Pepe, so I clicked buy”</p><img class="ad-pic" src="img/pepe-search.webp" alt="">',
      '<h3 class="ad-big">Ask the<br><em>Frog Doctor!</em></h3><p class="ad-sub">PEP has its own chain, and its addresses start with a capital P. PEPE is an ERC-20 token. PEPECOIN (2016) is another project again.</p>',
      '<p class="ad-fine">Side effects of reading the comparison may include checking the ticker twice. Not medical advice. Not financial advice either.</p><a class="ad-cta" href="which-pepecoin.html">See the side-by-side →</a>'
    ] },
    { file: 'sixty_second_frog.mpg', title: 'The 60-Second Frog', ch: 'CH 60 · BLOCKS AROUND THE CLOCK', icon: 'alarm-still', scenes: [
      '<p class="ad-kick">Tired of waiting ten minutes for the next block?</p><h3 class="ad-big">Meet the<br><em>60-Second Frog!</em></h3>',
      '<img class="ad-pic" src="img/alarm.webp" alt=""><p class="ad-sub">Pepecoin aims for one new block about every 60 seconds. Bitcoin aims for one every ten minutes.</p>',
      '<h3 class="ad-big">Same pace<br>as <em>Dogecoin!</em></h3><p class="ad-sub">Both chains target a 60-second block, and both can be merge-mined with Litecoin.</p>',
      '<p class="ad-fine">Block times vary: “about 60 seconds” is the target, not a promise. Frog not included.</p><a class="ad-cta" href="network.html">Watch the live network →</a>'
    ] }
  ];
  // Santa is coming to PondOS (owner, 2026-12-19): shown only once the Pepmas Eve poll reaches its 100 votes (peAddAd puts it
  // first in the folder, with the red dot). Real facts only: the 24 Dec drop pool, the book draw's deadline.
  var PE_AD = { file: 'santa_came.mpg', added: '2026-12-19', look: 'pepmas', ms: 4800, title: 'Ho ho ho! Santa is coming to PondOS', ch: 'CH 24 · PEPMAS EVE SPECIAL', iconSrc: 'img/santa-pepe.webp', scenes: [
    adBurst('HO HO<br>HO!', 'b-tr', 'b-red') + '<p class="ad-kick ad-blink">Breaking news from the pond</p><img class="ad-santa" src="img/santa-pepe.webp" alt="Pepe as Santa Claus"><h3 class="ad-big">Santa is coming<br><em>to PondOS!</em></h3><p class="ad-sub">100 frens voted in LAN Party. He heard you.</p>',
    '<p class="ad-kick">Mark your calendar: 24 December</p><h3 class="ad-big">Pepmas Eve will be<br><em>exciting!</em></h3><p class="ad-sub">Two things are waiting under the tree. Here they come…</p>',
    adBurst('LAST<br>CALL!', 'b-br', 'b-red') + '<p class="ad-kick">First: bookworms, listen up</p><img class="ad-pic" src="img/dogecoin-tricks.jpg" alt=""><h3 class="ad-big">Free ebook draw:<br><em>the final stretch!</em></h3><p class="ad-sub">chromatic\u2019s <b>Dogecoin Tricks</b>. Entries close 25 December, 8 PM PT, on pepecoinhub.com/scrypt.</p>',
    adBurst('MERRY<br>PEPMAS!', 'b-tr', 'b-red') + '<p class="ad-kick ad-blink">And then: the gift. Ho ho ho!</p><h3 class="ad-big">250,000 PEP<br><em>in the Pepmas pool!</em></h3><p class="ad-sub">The Pepmas Drop of 24 December in LAN Party. Paste your PEP address, press Join, the pool is shared equally between every fren in.</p><p class="ad-fine">A gift from the community, frog to frog. Guests can join too. Never type a seed phrase.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-lanbtn">Join the drop →</button><a class="ad-cta" href="/scrypt/">Win a book →</a></div>'
  ] };
  if (peReached()) ADS.unshift(PE_AD);
  // The premium Pepmas Eve broadcast (owner, 2026-12-22): the Gazette's Eve leaflet as a luxury commercial. It goes on air by
  // itself at midnight in Warsaw with the 250,000 PEP drop, the leaflet and PEP Boy for everyone, also on a page left open.
  // Facts: the 24 Dec pool and hours, PEP Boy's one cartridge with 9999 games, the book draw's 16 ebooks and deadline (/scrypt).
  function adReel(digits) {   // a jackpot counter: every digit is a strip that rolls down to its number
    return '<p class="gala-reel" role="img" aria-label="' + digits + ' PEP">' + digits.split('').map(function (d, i) {
      return d === ',' ? '<i class="gala-comma">,</i>' : '<span style="--n:' + (20 + +d) + ';--d:' + (i * .05).toFixed(2) + 's"><i>' + '0123456789'.repeat(3).split('').join('<br>') + '</i></span>';
    }).join('') + '</p>';
  }
  var EVE_AT = '2026-12-24T00:00:00+01:00';
  var EVE_AD = { file: 'pepmas_eve_premium.mpg', added: '2026-12-24', from: EVE_AT, look: 'gala', ms: 3500, times: [2500],   // owner: the opening is shorter than the rest
    title: 'Pepmas Eve: the premium broadcast', nfa: 'Real gifts, drawn frogs. Not financial advice.', ch: 'CH 24K \u00b7 PREMIUM', iconSrc: 'img/pepboy-98.webp?v=20261228face1', scenes: [
    '<p class="ad-kick">The Pond Gazette presents</p><h3 class="ad-big">Pepmas<br><em>Eve</em></h3><p class="ad-sub">One night. One pond. One tree.</p>',
    '<p class="ad-kick">The gift</p>' + adReel('250,000') + '<h3 class="ad-big gala-mid"><em>PEP</em> for the whole pond</h3><p class="ad-sub">Split equally. Guests too.<br>Until 24 December, 23:00 UTC.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-lanbtn">Join the drop</button></div>',
    '<div class="gala-row"><div><p class="ad-kick">Unwrapped for everyone</p><h3 class="ad-big">PEP Boy<br><em>98</em></h3><p class="ad-sub">One cartridge. <b>9999 games in 1.</b><br>No logon needed.</p><div class="ad-ctas"><button type="button" class="ad-cta" data-go="pepboy">Press start</button></div></div><span class="gala-pack"><img src="img/pepboy-98.webp?v=20261228face1" alt="The PEP Boy 98 console"></span></div>',
    '<div class="gala-row"><div><p class="ad-kick">Last call</p><h3 class="ad-big gala-book">101 tricks.<br><em>16 free ebooks.</em></h3><p class="ad-sub"><b>Dogecoin Tricks</b> by chromatic.<br>Closes 26 December, 04:00 UTC.</p><div class="ad-ctas"><a class="ad-cta" href="/scrypt/">Enter the draw</a></div></div><span class="gala-pack is-book"><img src="img/dogecoin-tricks.jpg" alt="The cover of Dogecoin Tricks"></span></div>',
    '<div class="gala-frens">' + adFren('clothing_suit', 'mouth_smirk', 'eyes_sleepy', 'hat_none', 'accessory_shades') + adFren('clothing_blue', 'mouth_smile', 'eyes_happy', 'hat_beanie', 'accessory_none') + adFren('clothing_shirt_tie', 'mouth_laugh', 'eyes_classic', 'hat_crown', 'accessory_none') + adFren('clothing_purple_hoodie', 'mouth_tongue', 'eyes_side', 'hat_bucket', 'accessory_none') + adFren('clothing_camo', 'mouth_open', 'eyes_hearts', 'hat_explorer', 'accessory_none') + '</div><p class="ad-kick">The guest list is open</p><h3 class="ad-big">Bring<br><em>your frens.</em></h3><p class="ad-sub">All they need is a PEP address.</p><div class="ad-ctas"><button type="button" class="ad-cta ad-invite">Copy the invitation</button><button type="button" class="ad-cta is-quiet ad-lanbtn">See you inside</button></div><p class="ad-fine">Nobody here ever asks for a seed phrase.</p>'
  ] };
  if (Date.now() >= Date.UTC(2026, 11, 26, 4)) EVE_AD.scenes = EVE_AD.scenes.filter(function (s) { return s.indexOf('gala-book') < 0; });   // the book draw is closed
  ADS.unshift(EVE_AD);
  var adSeen = function () { try { return JSON.parse(localStorage.getItem('pondos-ads-seen') || '[]'); } catch (e) { return []; } };
  // /meme/?adpreview shows ads that are scheduled for later (for the editor; nothing is stored)
  var AD_PREVIEW = /[?&]adpreview\b/.test(location.search);
  ADS = ADS.filter(function (ad) { return (!ad.from || AD_PREVIEW || Date.now() >= Date.parse(ad.from)) && (!ad.until || Date.now() < Date.parse(ad.until)) && (FREN || !ad.fren) && (GOLDHOOK || !ad.goldhook); });
  (function airEve() {   // a page left open over midnight gets the ad (and its red dot) without a refresh
    var wait = Date.parse(EVE_AT) - Date.now();
    if (ADS.indexOf(EVE_AD) >= 0) return;
    if (wait <= 0) { ADS.unshift(EVE_AD); adBadges(); } else setTimeout(airEve, Math.min(wait + 500, 2147483647));
  })();
  function adByFile(f) { for (var k = 0; k < ADS.length; k++) if (ADS[k].file === f) return k; return -1; }
  var adNew = function (ad) { return !!ad.added && Date.now() - Date.parse(ad.added + 'T00:00:00Z') < 21 * 864e5 && adSeen().indexOf(ad.file) < 0; };
  var ADS_SHOWN = 7;
  // only the 7 newest ads in the main folder can be "new"; the Archive never shows a red dot (owner, 2026-11-21)
  function adBadges() {
    var shown = adOrder().slice(0, ADS_SHOWN);
    var n = shown.filter(function (i) { return adNew(ADS[i]); }).length;
    document.querySelectorAll('.icons a[href="#ads"]').forEach(function (a) {
      var b = a.querySelector('.ads-new');
      if (!b) { b = el('span', { class: 'ads-new mail-badge', title: 'New ads' }); a.appendChild(b); }
      b.textContent = n; b.hidden = !n;
    });
    document.querySelectorAll('.ads-folder button[data-i]').forEach(function (b) { var i = +b.getAttribute('data-i'); b.classList.toggle('is-new', shown.indexOf(i) >= 0 && adNew(ADS[i])); });
  }
  gzAddAds();   // the Newsroom's ads from the last visit (refreshed a moment after start)
  // the Pepmas Eve poll may have reached its goal since the last visit: Santa's ad joins the folder (until 26 Dec)
  if (Date.now() < Date.UTC(2026, 11, 26)) setTimeout(function () { peLoad(); }, 5000);
  setTimeout(adBadges, 0);
  // The Pond Map: one archived broadcast is not what it used to be (only once the map is on for this player)
  function adScenes(ad) {
    if (ad.file !== 'better_frog.mpg' || !mapOn()) return ad.scenes;
    var odd = '<div class="ad-lost"><img src="img/signal-lost.webp" alt="A frog in a blue shirt with a red blanket and a cup, looking at you" width="300" height="298">' +
      '<div><p class="ad-kick">— SIGNAL INTERRUPTED —</p><h3 class="ad-big">Lost?<br><em>Looking for a secret?</em></h3><p class="ad-sub">Do you know someone with this avatar?</p></div></div>';
    return ad.scenes.slice(0, 2).concat([odd], ad.scenes.slice(2));
  }
  function adPlayer(i) {
    var ad = ADS[i];
    if (adNew(ad)) { try { localStorage.setItem('pondos-ads-seen', JSON.stringify(adSeen().concat(ad.file).slice(-50))); } catch (e) {} adBadges(); }
    var A = openApp('ad-' + i, ad.file + ' - Pond Media Player', 'pond-tv', function (A) {
      A.body.innerHTML = '<div class="ptv' + (ad.look ? ' look-' + ad.look : '') + (ad.kitsch ? ' kitsch' : '') + '"><div class="ptv-top"><span class="ptv-live">LIVE</span><b>PEP-TV</b><span class="ptv-ch">' + ad.ch + '</span></div>' +
        '<div class="ptv-stage">' + (ad.times ? '<div class="ptv-steps" aria-hidden="true">' + ad.scenes.map(function () { return '<i><b></b></i>'; }).join('') + '</div><span class="ptv-edge" aria-hidden="true">‹</span><span class="ptv-edge is-next" aria-hidden="true">›</span>' : '') + adScenes(ad).map(function (h, k) { return '<div class="ptv-scene' + (k ? '' : ' on') + '">' + h + '</div>'; }).join('') + '</div>' +
        '<div class="ptv-crawl"><b>PEP NOW</b><span class="ptv-run"></span></div></div>' +
        '<div class="app-row"><button type="button" class="app-btn ptv-prev">◀◀</button><button type="button" class="app-btn ptv-play" aria-pressed="true">❚❚</button><button type="button" class="app-btn ptv-next">▶▶</button><span class="grow ptv-pos"></span><span class="ptv-nfa">' + (ad.nfa || 'Not a real offer. Not financial advice.') + '</span></div>' +
        '<div class="app-row ptv-ads"><button type="button" class="app-btn ptv-ad-prev" title="Previous ad">⏮ Previous ad</button><span class="grow ptv-adpos">Ad ' + (i + 1) + ' of ' + ADS.length + '</span><button type="button" class="app-btn ptv-ad-next" title="Next ad">Next ad ⏭</button></div>';
      var sc = A.body.querySelectorAll('.ptv-scene'), cur = 0, playing = true, t = null, pos = A.body.querySelector('.ptv-pos');
      // "times": how long single scenes stay (by number), "ms" for the rest; gold bars on top show how much is still to come
      var stay = function () { return REDUCE ? 6000 : (ad.times && ad.times[cur]) || ad.ms || 3800; }, steps = A.body.querySelectorAll('.ptv-steps i');
      var show = function (k) { cur = (k + sc.length) % sc.length; steps.forEach(function (x, j) { x.className = j < cur ? 'done' : ''; if (j === cur) { void x.offsetWidth; x.className = 'on'; x.style.setProperty('--t', stay() + 'ms'); } }); sc.forEach(function (x, j) { x.classList.toggle('on', j === cur); }); pos.textContent = 'Scene ' + (cur + 1) + ' of ' + sc.length; };
      var loop = function () { clearTimeout(t); if (playing && document.body.contains(A.host)) t = setTimeout(function () { show(cur + 1); loop(); }, stay()); };
      show(0); loop();
      // like stories: click the left third of the picture to go back, the rest to go on (buttons and links keep working)
      if (ad.times) A.body.querySelector('.ptv-stage').addEventListener('click', function (e) {
        if (e.target.closest('button, a')) return;
        var r = this.getBoundingClientRect(), back = e.clientX - r.left < r.width / 3;
        show(back ? Math.max(0, cur - 1) : cur + 1); loop();
      });
      A.body.querySelector('.ptv-next').addEventListener('click', function () { show(cur + 1); loop(); });
      A.body.querySelector('.ptv-prev').addEventListener('click', function () { show(cur - 1); loop(); });
      // another ad: this window closes and the other one opens in the same spot (and stays full screen if this one was)
      var swap = function (d) {
        var j = (i + d + ADS.length) % ADS.length, st = A.host.style, max = A.host.classList.contains('is-max');
        var keep = { top: st.top, left: st.left, transform: st.transform, at: st.getPropertyValue('--app-top') };
        A.close();
        var B = adPlayer(j);
        if (B && B.host) { B.host.style.top = keep.top; B.host.style.left = keep.left; B.host.style.transform = keep.transform; if (keep.at) B.host.style.setProperty('--app-top', keep.at); if (max) B.host.classList.add('is-max'); }
      };
      A.body.querySelector('.ptv-ad-prev').addEventListener('click', function () { swap(-1); });
      A.body.querySelector('.ptv-ad-next').addEventListener('click', function () { swap(1); });
      var pb = A.body.querySelector('.ptv-play');
      pb.addEventListener('click', function () { playing = !playing; pb.setAttribute('aria-pressed', String(playing)); pb.textContent = playing ? '❚❚' : '▶'; A.body.querySelector('.ptv').classList.toggle('is-paused', !playing); if (playing) show(cur); loop(); });
      var lap = A.body.querySelector('.ad-lap');
      if (lap && window.PepPrices) window.PepPrices.pepQuote().then(function (q) { if (q && q.usd != null) lap.textContent = fmt.usd(40e6 * q.usd); }).catch(function () {});
      var lb = A.body.querySelector('.ad-lapbtn'); if (lb) lb.addEventListener('click', function () { laptop(); });
      var wb = A.body.querySelector('.ad-wpbtn'); if (wb) wb.addEventListener('click', function () { wheresPepe(); });
      var yb = A.body.querySelector('.ad-yeetbtn'); if (yb) yb.addEventListener('click', function () { yeetApp(); });
      var lnb = A.body.querySelector('.ad-lanbtn'); if (lnb) lnb.addEventListener('click', function () { lanParty(); });
      A.body.querySelectorAll('[data-any]').forEach(function (b) { b.addEventListener('click', function () { openAny(b.getAttribute('data-any')); }); });
      var gcb = A.body.querySelector('.ad-gochibtn'); if (gcb) gcb.addEventListener('click', function () { pepegochiApp(); });
      var spb = A.body.querySelector('.ad-spotbtn'); if (spb) spb.addEventListener('click', function () { pepSpotted(); });
      var mlb = A.body.querySelector('.ad-mailbtn'); if (mlb) mlb.addEventListener('click', function () { frogMail('write'); });
      var sb = A.body.querySelector('.ad-sweepbtn'); if (sb) sb.addEventListener('click', function () { pepeSweeperApp(); });
      var fb2 = A.body.querySelector('.ad-frogbtn'); if (fb2) fb2.addEventListener('click', function () { pondWarsApp(); });
      var frb = A.body.querySelector('.ad-frenbtn'); if (frb) frb.addEventListener('click', function () { avatarMaker(); });
      var ppb = A.body.querySelector('.ad-passbtn'); if (ppb) ppb.addEventListener('click', function () { frenPassport(); });
      var ghb = A.body.querySelector('.ad-ghbtn'); if (ghb) ghb.addEventListener('click', function () { goldHookApp(); });
      var ghl = A.body.querySelector('.ad-ghlead'); if (ghl) ghl.addEventListener('click', function () { highScores('goldhook'); });
      var kgb = A.body.querySelector('.ad-kingbtn'); if (kgb) kgb.addEventListener('click', function () { pondKingApp(); });
      var cub = A.body.querySelector('.ad-curlbtn'); if (cub) cub.addEventListener('click', function () { curlingApp(); });
      var inv = A.body.querySelector('.ad-invite');
      if (inv) inv.addEventListener('click', function () {
        var link = 'https://pepecoinhub.com/pepmas', done = function () { inv.textContent = 'Copied! Now paste it to a fren'; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function () { inv.textContent = link; }); else inv.textContent = link;
      });
      gzWire(A.body);
      var wl = A.body.querySelector('.ad-launch'); if (wl) { wl.innerHTML = launchText(); var wlt = setInterval(function () { if (!document.body.contains(wl)) clearInterval(wlt); else wl.innerHTML = launchText(); }, 1000); }
      liveFacts().then(function (items) { var txt = items.map(function (x) { return x[0] + ' ' + x[1]; }).join('  •  ') + '  •  '; A.body.querySelector('.ptv-run').textContent = txt + txt; });
    }, 720);
    return A;
  }
  // PEP-TV Ads shows the 7 newest ads (by "added"; a Newsroom ad by its publish date; undated ones count as oldest).
  // Everything older sits in the Archive subfolder (owner, 2026-11-21), without red dots.
  function adOrder() {
    return ADS.map(function (ad, i) { return i; }).sort(function (a, b) {
      var x = ADS[a].added || '', y = ADS[b].added || '';
      return x < y ? 1 : x > y ? -1 : a - b;
    });
  }
  function adIcons(list) {
    return list.map(function (i) { var ad = ADS[i]; return '<li><button type="button" data-i="' + i + '"><img src="' + (ad.iconSrc || ico(ad.icon)) + '" alt="" width="40" height="40"><span>' + ad.file + '</span></button></li>'; }).join('');
  }
  function adFolderWire(A) {
    adBadges();
    A.body.querySelectorAll('.folder button').forEach(function (b) {
      var go = function () { if (b.hasAttribute('data-arch')) adsArchive(); else adPlayer(+b.getAttribute('data-i')); };
      b.addEventListener('dblclick', go);
      b.addEventListener('click', function () { if (!matchMedia('(hover: hover) and (pointer: fine)').matches) go(); else { A.body.querySelectorAll('.folder .sel').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); } });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    });
  }
  function adsFolder() {
    openApp('ads', 'C:\\Pond\\PEP-TV Ads', 'pep-tv-ads', function (A) {
      var order = adOrder(), old = order.slice(ADS_SHOWN);
      A.body.innerHTML = '<ul class="folder ads-folder">' + adIcons(order.slice(0, ADS_SHOWN)) +
        (old.length ? '<li><button type="button" data-arch="1" class="ads-arch"><img src="img/ico/nerds-folder.webp" alt="" width="40" height="40"><span>Archive (' + old.length + ')</span></button></li>' : '') + '</ul>' +
        '<p class="bin-tip">Late-night PEP-TV infomercials, recovered from an old VHS. Double-click one to play. The facts are real; the offers are not. A red dot marks a new one. Older tapes are in Archive.</p>';
      adFolderWire(A);
    }, 520);
  }
  function adsArchive() {
    openApp('ads-arch', 'C:\\Pond\\PEP-TV Ads\\Archive', 'pep-tv-ads', function (A) {
      var old = adOrder().slice(ADS_SHOWN);
      A.body.innerHTML = '<ul class="folder ads-folder">' + adIcons(old) + '</ul><p class="bin-tip">' + (old.length ? 'Older PEP-TV tapes, newest first. Double-click one to play.' : 'The archive is empty.') + '</p>';
      adFolderWire(A);
    }, 520);
  }

