/* PondOS, loaded only when it is opened: the built-in issues of The Pond Gazette (#2 to #11 and #13).
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['gazette-archive'] = function (OS) {
  function gazette13() {
    var wk = [['Lemon', 29996], ['PepeChad', 29820], ['Grandma_Toad', 28751], ['cHaY', 27735], ['Maatsu', 24557]];
    var gap = function (x) { return x[1] === wk[0][1] ? 'leads' : OS.fmt.int(wk[0][1] - x[1]) + ' behind'; };
    var ks = OS.GZ13_KS.nick ? '<section class="gz-wp"><p class="gz-kick">Pond King</p><h4>🗡️ The first Crown Breaker</h4>' +
      '<div class="gz-wpbox"><img src="passport-assets/crown-breaker.webp" alt="The Crown Breaker stamp" width="110" height="110"><div>' +
      '<p>Remember the reign record from issue #11? Dissection\'s 13 lasted two days. Then the editor himself sat on the throne for <b>13 hours</b> and beat back <b>18 challengers</b>. Embarrassing, frankly. Somebody had to do something.</p>' +
      '<p>On Saturday at 05:19 UTC somebody did: ' + OS.who(OS.GZ13_KS.nick, true, OS.GZ13_KS.id) + ' took the crown, logged in with Discord this time, and became the <b>first frog ever to earn the Crown Breaker stamp</b>' +
      (OS.GZ13_KS.avatar ? ', and the <b>Crown Breaker Knight</b> avatar is already on.' : '. The <b>Crown Breaker Knight</b> avatar is waiting in the Avatar Maker.') + ' The editor salutes you. Through gritted teeth.</p>' +
      '<p>And he is not done: tomorrow he chases Lemon for the Pepe Guesser title, <b>176 points</b> behind. A crown on Saturday, a trophy on Sunday?</p></div></div>' +
      '<p class="gz-avarow"><img src="avatar-assets/thumbs/special_crown_breaker.webp" alt="The Crown Breaker Knight avatar" width="72" height="72"><span>The Crown Breaker Knight: wanted, one brave fren. Found!</span></p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-king">Challenge the Pond King →</button><button type="button" class="app-btn gz-pass">Open your Fren Passport</button></div></section>' : '';
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #13</span><span>Price: 0 PEP</span><span>Weekend edition</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">Final day</p><h4>Tomorrow decides it: 4 frens can still win week 1</h4>' +
      '<p>Pepe Guesser week 1 ends when <b>Sunday 22 November</b> ends, at <b>23:59 UTC</b>. One photo left, up to <b>5,000 points</b>, and <b>5,000 PEP</b> for the Weekly Champion.</p>' +
      '<p>The board as the presses rolled on Saturday evening (UTC):</p>' +
      '<ol class="gz-top5">' + wk.map(function (x) { return '<li><b>' + OS.esc(x[0]) + '</b><span>' + OS.fmt.int(x[1]) + ' · ' + gap(x) + '</span></li>'; }).join('') + '</ol>' +
      '<p><b>Lemon</b> leads by just 176 points. <b>PepeChad</b> needs one good pin, <b>Grandma_Toad</b> one great pin, and <b>cHaY</b> a near-perfect day and a little luck. Maatsu is more than one photo away, so it is a four-frog race.</p>' +
      '<p>And remember: <b>a tie at the top means no winner</b>. Every point counts. Today\'s photo still counts too, so if you have not played it yet, go.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s photo →</button><button type="button" class="app-btn gz-hof">Hall of Fame</button></div></section>' +
      ks +
      '<section class="gz-small"><p class="gz-kick">Classifieds</p><h4>Small ads</h4>' +
      '<p>Lost: one fly, answers to Gary. Last seen near the reeds. Reward: a slightly smaller fly.</p>' +
      '<p>In search of a hat that fits a frog head. Not a bucket. I have tried the bucket.</p>' +
      '<p>Leaf for rent, quiet neighbours, view of the water. No toads, the landlord had a bad experience.</p>' +
      '<p>Yeet coach available. 3000 m guaranteed or your gravity back.</p>' +
      '<p>Pickaxe, barely used. The miner found Pepe Miner and never went outside again.</p>' +
      '<p>Anyone seen my seed phrase? Joking. Never share it. This ad was a test and you passed.</p>' +
      '<p>Diamond hands, two pairs, never sold. Not for sale. Obviously.</p></section>' +
      '<section class="gz-pollsec"><p class="gz-kick">Pond Poll</p><h4>Light or dark? Settle it.</h4>' +
      '<p>PondOS has both: the classic grey Windows 98 look and a dark mode for night owls. The editor wants to know which one you actually use, so he knows which one to polish first.</p>' +
      '<div class="gz-poll" data-poll="gz13_theme" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div>' +
      '<p class="gz-fine">One vote per account; guests one per network. The poll closes on Sunday 29 November, 00:00 UTC.</p></section>' +
      '<p class="gz-foot">Good luck tomorrow, frens. See you in the pond. 🐸 The Editor</p></article>';
  }
  function gazette11() {
    var ava = function (k, nick) { return '<span class="gz-ava" data-ava="' + k + '" data-nick="' + OS.esc(nick) + '"></span>'; };
    var wk = [['Lemon', 14996], ['cHaY', 14985], ['PepeChad', 14954], ['Grandma_Toad', 13973], ['Maatsu', 13276]];
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #11</span><span>Price: 0 PEP</span><span>Thursday edition</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">New record</p><h4>👑 13 in a row! The longest reign the pond has ever seen</h4>' +
      '<div class="gz-wpbox gz-who-box">' + ava('king', 'Dissection') + '<div>' +
      '<p>' + OS.who('Dissection', true, '14eb7cf5-3b89-4a6f-aa51-86d7dd1bef81') + ' sat on the Pond King throne for about <b>12 and a half hours</b> on Wednesday and beat back <b>13 challengers in a row</b>. Thirteen!</p>' +
      '<p>Honestly, the editor is amazed. When we made Long Live the King for 10 defenses, we thought it would take weeks. It took one day. The king even got his own crown-wearing <b>King Fren</b> avatar for it, and he wears it well.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-king">Challenge the Pond King →</button></div></section>' +
      '<section class="gz-wp"><p class="gz-kick">The kingslayer</p><h4>Who took the crown? A guest!</h4>' +
      '<div class="gz-wpbox"><img src="passport-assets/crown-breaker.webp" alt="The Crown Breaker stamp" width="110" height="110"><div>' +
      '<p>At 21:19 UTC the reign ended. The frog who did it was <b>ContractileProteins</b>, and we checked twice: a <b>guest</b>, no Discord, no Passport. What a pity. A deed like that deserves a stamp.</p>' +
      '<p>So it inspired a brand new one: 🗡️ <b>Crown Breaker</b>. End the reign of a king with <b>13 or more defenses</b> while logged in with Discord, and the stamp plus the <b>Crown Breaker Knight</b> avatar are yours. Only for frens with a Passport. Guests, you know what to do.</p></div></div>' +
      '<p class="gz-avarow"><img src="avatar-assets/thumbs/special_crown_breaker.webp" alt="The Crown Breaker Knight avatar" width="72" height="72"><span>The Crown Breaker Knight: wanted, one brave fren.</span></p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-pass">Open your Fren Passport →</button><button type="button" class="app-btn gz-king2">Pond King</button></div></section>' +
      '<section class="gz-cover"><p class="gz-kick">Secret hunters</p><h4>All 12 secrets: Naux did it first</h4>' +
      '<div class="gz-wpbox gz-who-box">' + ava('naux', 'Naux') + '<div>' +
      '<p>' + OS.who('Naux', true, '009cb648-7f07-4632-a147-0b6206e5065d') + ' is the first fren to find <b>all 12 secrets</b> hidden in PondOS. Lemon is a couple of hours behind and will probably join him any minute now.</p>' +
      '<p><b>Congratulations!</b> Especially for you two, and for every other puzzle fan: something special is on the way. A few more brain teasers. Better keep your eyes open.</p></div></div>' +
      '<figure class="gz-letter"><p class="gz-letter-from"><b>Jack</b> ✓ <span class="gz-letter-ok">🖨️ OK to print</span></p>' +
      '<blockquote>you rock Fren! Secrets are really hard to find for a non tech-fren!</blockquote><figcaption>18 November, 11:00</figcaption></figure>' +
      '<p><b>The editor replies:</b> Thank you, Jack! Hard is the point. But a secret nobody finds is no fun either, so the next ones will not all need a tech degree. 🐸</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button></div></section>' +
      '<section class="gz-pollsec"><p class="gz-kick">Pond Poll</p><h4>Do you want a new game?</h4>' +
      '<p>Something new is waiting in the back room. <b>15 YES votes and it opens for everyone, automatically.</b> No waiting for the editor: the 15th YES unlocks it.</p>' +
      '<p class="gz-ng"></p>' +
      '<div class="gz-poll" data-poll="gz11_new_game" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div>' +
      '<p class="gz-fine">One vote per account; guests one per network. The poll closes on Thursday 26 November, 00:00 UTC.</p></section>' +
      '<section class="gz-market"><p class="gz-kick">Pepe Guesser, week 1</p><h4>11 points. That is the gap at the top.</h4>' +
      '<p>Three days of seven are done (Wednesday night, UTC) and the race is tight:</p>' +
      '<ol class="gz-top5">' + wk.map(function (x) { return '<li><b>' + OS.esc(x[0]) + '</b><span>' + OS.fmt.int(x[1]) + '</span></li>'; }).join('') + '</ol>' +
      '<p>Remember what is on the line: <b>5,000 PEP for the Weekly Champion.</b> A tie at the top has no winner, so every point counts.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s photo →</button><button type="button" class="app-btn gz-hof">Hall of Fame</button></div></section>' +
      '<p class="gz-foot">See you in the pond. 🐸 The Editor</p></article>';
  }
  // Issue #10 (Tuesday 17 Nov 2026): the official start, 10 secrets already found, a hooked reader with QR cards,
  // Pond Dominator gone for week 1 on day 2, and the new duels (Pond King loved, Three Lilies underrated)
  function gazette10() {
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #10</span><span>Price: 0 PEP</span><span>Day 2 edition</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">It\'s official</p><h4>🐸 We are LIVE!</h4>' +
      '<div class="gz-wpbox"><img src="img/happy.webp" alt="A happy Pepe" width="110" height="110"><div>' +
      '<p>The beta is over. Stamps count, the Pepe Guesser season is running and the Hall of Fame has opened its books. From now on, everything you do in the pond goes on the record.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-pass">Open your Fren Passport →</button><button type="button" class="app-btn gz-wpgo">Play today\'s Pepe Guesser</button></div></section>' +
      '<section class="gz-wp"><p class="gz-kick">Rumour mill</p><h4>10 secrets found already?!</h4>' +
      '<div class="gz-wpbox"><img src="img/pepe-search.webp" alt="Pepe with a magnifying glass" width="110" height="96"><div>' +
      '<p>Word in the pond is that some lunatics have already dug up <b>10 of the secrets</b> hidden in PondOS. On day two.</p>' +
      '<p>The editorial office is in despair: at this pace we will have to invent more of them. More secrets, that is. We have enough lunatics.</p></div></div>' +
      '<p class="gz-fine">Still no list, still no hints. Poke at things. Read the fine print. Stay up late.</p></section>' +
      '<section class="gz-letters"><p class="gz-kick">Heard in LAN Party</p><h4>“I\'m hooked on one of your games”</h4>' +
      '<figure class="gz-reddit gz-discord"><p class="gz-rd-top"><b>LAN Party</b> · #pond</p>' +
      '<p class="gz-rd-title"><b>Slightly Stoopid</b> ✓: @Byl I\'m hooked on one of your games</p>' +
      '<p class="gz-rd-title"><b>Slightly Stoopid</b> ✓: I want to make a few cards that say something like are you bored and need some time to fly by? And add a QR code to the game channel. I could leave them in the waiting rooms where I work</p>' +
      '<figcaption>16 November, 20:16</figcaption></figure>' +
      '<p>We are glad to have real game addicts among us. And let\'s be clear: there is nothing wrong with it, <b>as long as the games come from PepecoinHub.</b></p>' +
      '<p>QR cards in waiting rooms? That is the most frog thing we have heard all week. Bored patients of the world, welcome to the pond.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-lan">Join LAN Party →</button><button type="button" class="app-btn gz-write">✏️ Confess to the Editor</button></div></section>' +
      '<section class="gz-market"><p class="gz-kick">Pepe Guesser, week 1</p><h4>Pond Dominator: over before it began</h4>' +
      '<div class="gz-wpbox"><img src="img/tired.webp" alt="A tired Pepe" width="110" height="94"><div>' +
      '<p>Pond Dominator goes to whoever leads the week alone on all 7 days. It is only day 2, and already <b>nobody can win it this week.</b> The pond is simply too crowded at the top.</p>' +
      '<p>Next week, maybe? Weekly Champion, Days at #1 and the double prize are still very much up for grabs.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo2">Play today\'s photo →</button><button type="button" class="app-btn gz-hof">Hall of Fame</button></div></section>' +
      '<section class="gz-cover"><p class="gz-kick">Games desk</p><h4>Pond King: the throne barely stays warm</h4>' +
      '<p>We are happy to see you like the new games. <b>Pond King</b> caught on better than anyone expected: the throne barely stays warm.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-king">Challenge the Pond King →</button></div></section>' +
      '<p class="gz-foot">See you in the pond. 🐸 The Editor</p></article>';
  }
  // Issue #4 (5 Nov 2026): the third issue this week, hence "Almost weekly"
  function gazette4() {
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #4</span><span>Price: 0 PEP</span><span>Almost weekly*</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">🚨 Breaking news 🚨</p><h4>LEAKED: the right answer to Pepe Guesser!</h4>' +
      '<figure class="gz-reddit"><p class="gz-rd-top"><b>r/pepecoin</b> · u/drivingyou17</p><p class="gz-rd-title">I like this game! 🐸👍</p>' +
      '<p class="gz-rd-shot">Pepe was at <b>Statue of Liberty</b>, United States 🇺🇸<br><span>4,539</span> / 5000 points · 155 km away</p>' +
      '<figcaption>“Nice daily challenge before going to sleep 😴💤”</figcaption></figure>' +
      '<p>A player posted their result on r/pepecoin, answer and all. The pond did what ponds do: everybody came to look. The result is a new record, <b>32 players in one day</b>, and the count can still go up.</p>' +
      '<p class="gz-count gz-live"></p>' +
      '<p>Our investigative desk has looked into the leak and calls it harmless: at 00:00 UTC Pepe packs his backpack and goes somewhere new. Keep posting your scores, we love it.</p>' +
      '<p><b>PS: the game has a new name.</b> Where\'s Pepe? is now <b>Pepe Guesser</b>. Same photo, same map, same free PEP.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s Pepe Guesser →</button></div></section>' +
      '<section class="gz-letters"><p class="gz-kick">Letters to the Editor</p><h4>The first honest confessions</h4>' +
      '<p>The mailbox has started to fill with letters from poor, addicted players. We print the first one with permission and without edits:</p>' +
      '<blockquote class="gz-quote"><p>“Im a lemom and I have a pepeminer addiction”</p><cite>Lemon 🍋 Ᵽ <span class="hs-ok" title="Verified with Discord">✓</span>, 4 Nov</cite></blockquote>' +
      '<p><i>The Editor replies:</i> Dear Lemon, the first step is admitting it. The second step is the next pickaxe upgrade. Stay strong.</p>' +
      '<p>Hooked too? Write in, tick <b>“OK to print”</b> and your confession could be in the next issue.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Confess to the Editor</button><button type="button" class="app-btn gz-miner">Open Pepe Miner (no cure included)</button></div></section>' +
      '<section class="gz-market"><p class="gz-kick">Markets</p><h4>The price dips as CoinEx sells. Good.</h4>' +
      '<p>PEP slipped after CoinEx started selling. The editor\'s view: let them sell. Once they are done, it gets easier for us to grow.</p>' +
      '<p class="gz-count gz-price"></p>' +
      '<p class="gz-fine">Not financial advice. The frog does not know wen moon.</p></section>' +
      '<section class="gz-cover"><p class="gz-kick">Cover story</p><h4>FROGAGEDDON: Zord\'s foot, explosions and plot twists</h4>' +
      '<img class="gz-hero" src="../../games/img/pondwars/title.jpg" alt="FROGAGEDDON title screen" loading="lazy">' +
      '<p>Turn-based frog artillery on a pond you can blow to pieces. Four maps (Pond Island, Split Decision, Croak Canyon and Last Lily), nine weapons and one very famous foot.</p>' +
      '<p>The star of the show is Zord\'s <b>Golden Foot</b>: throw it, wait three seconds and it bursts into five exploding golden toes. Add bazookas, land mines, a grapple rope, a jetpack and a teleport, and no match ends the way it started.</p>' +
      '<p>Play the CPU or a fren on one device, with a mouse or the new touch controls.</p>' +
      '<p class="gz-ask"><b>Test it and tell us: do you want online mode?</b> Write to the Editor or say it in LAN Party. Your answers decide what we build next.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-frog">Play FROGAGEDDON →</button><button type="button" class="app-btn gz-online">✉️ I want online mode!</button><button type="button" class="app-btn gz-lan">Tell LAN Party</button><button type="button" class="app-btn gz-frogad">Watch the PEP-TV ad</button></div></section>' +
      '<section class="gz-soon"><p class="gz-kick">Coming up</p><h4>More big changes are on the way</h4>' +
      '<p>This was just the warm-up. Big changes are coming to the pond soon. Keep an eye on the flag on the mailbox.</p></section>' +
      '<p class="gz-foot">*Almost weekly: this is the third issue this week. We are still working on the “weekly” part.</p></article>';
  }
  // Issue #5 (Friday 6 Nov 2026): the outage confession, CoinEx, and the first Pond Poll
  function gazette5() {
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #5</span><span>Price: 0 PEP</span><span>Almost weekend*</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">🚨 Disaster 🚨</p><h4>A frog tried to improve the site and locked the games out</h4>' +
      '<div class="gz-wpbox"><img src="img/gz5-oops.webp" alt="Pepe crying at his computer" width="110" height="110"><div>' +
      '<p>This week the editor fitted the pond with a shiny new security lock. Great idea, bad aim. First the Pepe Guesser map went blank, then Pond TV and the guest log-on, and in the end every game window opened empty: YEET THE PEP, PEPE SWEEPER, Pepe Miner, FROGAGEDDON and Draw &amp; Guess.</p>' +
      '<p><b>It is all fixed now</b> and everything should work again. If something still looks broken, write to the Editor and it gets fixed.</p></div></div>' +
      '<p>Sorry for the beta bumps. We will make it up to you somehow. Chill. 🐸</p>' +
      '<p class="gz-ask">New house rule, pinned above the editor\'s desk: <b>if it works, don\'t touch it.</b></p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play Pepe Guesser →</button><button type="button" class="app-btn gz-yeet">YEET THE PEP</button><button type="button" class="app-btn gz-write">🐛 Something still broken?</button></div></section>' +
      '<section class="gz-market"><p class="gz-kick">Markets</p><h4>Did CoinEx just dump everything it had?</h4>' +
      '<figure class="gz-reddit gz-discord"><p class="gz-rd-top"><b>Pepecoin Discord</b> · Zordiak ✓</p><p class="gz-rd-title">Wow we\'re recovering nicely</p>' +
      '<p class="gz-rd-title">I spoke to Coinex, they\'re done selling on Kraken</p><figcaption>🔥 10 · 💚 6 · 🧢 5 · 🗑️ 4</figcaption></figure>' +
      '<p>Word in the pond: CoinEx has finished selling its PEP on Kraken. A lot of fear, not much pain? We will see.</p>' +
      '<p class="gz-count gz-price"></p>' +
      '<p class="gz-fine">Heard on Discord, not confirmed by CoinEx. Not financial advice. The frog still does not know wen moon.</p></section>' +
      '<section class="gz-pollsec"><p class="gz-flash gz-new">New! Pond Poll</p><h4>Do you like polls?</h4>' +
      '<div class="gz-poll" data-poll="like_polls" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div>' +
      '<p class="gz-fine">Yes, this is a test poll. It is open for 2 days. Everyone can vote, Discord players and guests: one vote each, and a vote is final. You see the results after you vote; everyone sees them when the poll closes.</p></section>' +
      '<p class="gz-foot">*Almost weekend: issue #5 lands on a Friday. The next one comes when it is ready.</p></article>';
  }
  // Issue #6 (Monday 9 Nov 2026): X unblocks the site, the first faucet payout, 1 km from tomorrow, the poll result
  function gazette6() {
    var xText = '🐸 Pepe Guesser: one photo a day, 2 minutes, one pin. Find the frog, get some free PEP.\nhttps://pepecoinhub.com/meme/';
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #6</span><span>Price: 0 PEP</span><span>Almost weekly*</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">Breaking</p><h4>Twitter unblocked PepecoinHub!</h4>' +
      '<div class="gz-wpbox"><img src="img/wow.webp" alt="Pepe with his mouth wide open" width="110" height="110"><div>' +
      '<p>For weeks X would not take a single link to this site. Today the wall came down: links to pepecoinhub.com go through again.</p>' +
      '<p><b>So the button works now.</b> Finish today\'s Pepe Guesser and hit <b>Post on X</b>: your distance, your points and your streak, ready to post. Show the timeline who knows their geography.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s photo →</button><a class="app-btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(xText) + '">Post on X</a></div></section>' +
      '<section class="gz-wp"><p class="gz-kick">The pond faucet</p><h4>The first weekly payout is done</h4>' +
      '<div class="gz-wpbox"><img src="img/rich.webp" alt="Pepe reading How to be rich" width="110" height="110"><div>' +
      '<p>Today the host paid out the first full week of Pepe Guesser rewards: <b>4,704 PEP to 24 addresses</b>, for 76 good guesses. Real coins, sent straight to your wallets. Check yours.</p>' +
      '<p>The weekly pot is fresh again: it now resets every Monday, so a new week means a new 5,000 PEP to play for.</p></div></div></section>' +
      '<section class="gz-market"><p class="gz-kick">Heads up 👀</p><h4>From tomorrow, the frog hides better</h4>' +
      '<p>Up to now, a pin within 10 km of Pepe got the full 5,000 points. <b>From tomorrow\'s photo it has to be within 1 km.</b> Close is no longer close enough: zoom in, read the street signs, find the exact spot.</p>' +
      '<p class="gz-fine">Points still fall off gently further away, so a good guess still pays almost as much. The perfect 5,000 is what gets hard.</p></section>' +
      '<section class="gz-soon"><p class="gz-kick">From the editor</p><h4>Big changes are on the horizon</h4>' +
      '<div class="gz-wpbox"><img src="img/hardhat.webp" alt="Pepe in a hard hat with a hammer" width="110" height="110"><div>' +
      '<p>PepecoinHub is at the very start of the road, and you can help build it: post your scores on X, bring a fren to the pond, and write to the Editor when something breaks or when you have an idea. Every letter is read.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button></div></section>' +
      '<section class="gz-pollsec"><p class="gz-kick">Pond Poll results</p><h4>Do you like polls?</h4>' +
      '<p>Thank you to all <b>5 of you</b> (yes, five) who voted. Now we know at least someone reads the Gazette to the very end.</p>' +
      '<div class="gz-poll" data-poll="like_polls" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div></section>' +
      '<section class="gz-letters"><p class="gz-kick">Fact of the day, from a loyal reader</p>' +
      '<figure class="gz-letter"><p class="gz-letter-from"><b>Smolpepewithaquestion</b> (guest) <span class="gz-letter-ok">🖨️ OK to print</span></p>' +
      '<blockquote>Hello have you heard of Pepecoin? Is gud.</blockquote><figcaption>Sent from /meme/.</figcaption></figure>' +
      '<p class="gz-fine">The editor checked. It is gud.</p></section>' +
      '<p class="gz-foot">*Almost weekly: three days after issue #5. Close enough.</p></article>';
  }
  // Issue #7 (12 Nov 2026): the Fren Passport public beta, Thursday to Sunday; the season starts Monday 16 XI
  function gazette7() {
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #7</span><span>Price: 0 PEP</span><span>Special edition</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking"><p class="gz-flash">Breaking</p><h4>🐸 The Pond goes BETA</h4>' +
      '<div class="gz-wpbox"><img src="img/wow.webp" alt="Pepe with his mouth wide open" width="110" height="110"><div>' +
      '<p>Frens, it\'s here. Passports, stamps, avatars, all of it, live in the Pond right now.</p>' +
      '<p>But hold your lily pads: <b>this is a BETA until Sunday night.</b> Poke around, click everything, try to break it. That\'s literally the job this weekend.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-pass">Open your Fren Passport →</button><button type="button" class="app-btn gz-fren">Create Your Fren</button></div></section>' +
      '<section class="gz-market"><p class="gz-kick">About the Avatar Maker</p><h4>Yes, it\'s ugly. On purpose.</h4>' +
      '<p>Those basic avatars are just the starting point. The good stuff has to be earned. Want a better face in the Pond? Go unlock one.</p></section>' +
      '<section class="gz-wp"><p class="gz-kick">The rules</p><h4>Nothing counts yet</h4>' +
      '<p>Stamps, secrets, avatars to unlock, Pepe Guesser records: all of it starts from zero on Monday. Everyone lines up at the same starting line. No head starts, no early grinders, old records included.</p>' +
      '<p><b>Except one thing.</b> 🏅 <b>Pond Pioneer</b> is the only stamp you can grab this weekend. Already logged in with Discord? It\'s yours. Not yet? Log in with Discord before <b>Sunday 23:59 CET</b>. After that it\'s gone. Forever. No second chances, no "I was busy".</p></section>' +
      '<section class="gz-soon"><p class="gz-kick">Found a bug?</p><h4>Tell us anywhere. We\'ll find you. 👀</h4>' +
      '<div class="gz-wpbox"><img src="img/hardhat.webp" alt="Pepe in a hard hat with a hammer" width="110" height="110"><div>' +
      '<p>Something broke, looks weird, or just feels off? Shout it in the LAN Party chat, write a letter to the Gazette, or ping us on Discord. Every bug you find now is one less bug ruining Monday.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button><button type="button" class="app-btn gz-lan">LAN Party →</button></div></section>' +
      '<section class="gz-letters"><p class="gz-kick">Monday 16 November</p><h4>The games begin</h4>' +
      '<p>Stamps unlock. Pepe Guesser Season 1 kicks off, with Days at #1, the Weekly Champion, Pond Dominator and the Hall of Fame. The first Weekly Champion is crowned on Monday 23 November. A tie at the top? No winner. Play to win.</p>' +
      '<div class="app-row"><button type="button" class="app-btn gz-betaad">Watch the PEP-TV ad</button></div></section>' +
      '<p class="gz-foot">See you in the Pond. 🐸 The Editor</p></article>';
  }
  // Issue #8 (14 Nov 2026): the poll goes on the FRONT page (at the end almost nobody reads it).
  // 10 YES votes = week 1 of Pepe Guesser gets a 10,000 PEP faucet pot and 5,000 PEP for the Weekly Champion
  // (games/supabase/update_poll_week1_prize.sql; the poll closes when the week starts, Monday 16 XI 00:00 UTC).
  // Issue #9 (15 Nov 2026): the poll passed, week 1 pays double from tomorrow, and the first PEPaint night
  function gazette9() {
    var xText = '🐸 The pond voted YES: week 1 of Pepe Guesser pays double. A 10,000 PEP faucet and 5,000 PEP for the Weekly Champion. Stamps, secrets and the Hall of Fame start Monday 16 November, 00:00 UTC.\nhttps://pepecoinhub.com/meme/';
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #9</span><span>Price: 0 PEP</span><span>Season opener</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking gz-pollsec"><p class="gz-flash">Goal reached</p><h4>You did it: week 1 pays double!</h4>' +
      '<div class="gz-wpbox"><img src="img/rich.webp" alt="Pepe reading How to be rich" width="110" height="110"><div>' +
      '<p>We needed <b>10 YES votes</b>. You gave us more. So the first official Pepe Guesser week, starting <b>tomorrow</b>, gets:</p>' +
      '<ul><li>💧 <b>a 10,000 PEP faucet</b> for the week, double the usual 5,000</li><li>🏆 <b>5,000 PEP for the Weekly Champion</b>, on top of the gold Frog of the Week stamp</li></ul>' +
      '<p>Thank you to every frog who voted. The pond asked, the pond answered.</p></div></div>' +
      '<div class="gz-poll" data-poll="week1_prize" aria-live="polite"><p class="gz-poll-msg">Counting the votes…</p></div>' +
      '<p class="gz-fine">The week runs Monday 16 November, 00:00 UTC, to Sunday 22 November, 23:59 UTC. The champion is whoever ends the week alone at #1, with Discord: a tie at the top has no winner. Prizes are paid by the host, like the faucet.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Open Pepe Guesser →</button><a class="app-btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(xText) + '">Tell your frens on X</a></div></section>' +
      '<section class="gz-wp"><p class="gz-kick">Last night in the party room</p><h4>The first PEPaint night</h4>' +
      '<div class="gz-wpbox"><img src="img/hug.webp" alt="Two frogs hugging" width="110" height="110"><div>' +
      '<p>Yesterday the first PEPaint test night took place: frogs drew, frogs guessed, and some drawings will haunt us for a long time. <b>Thank you to everyone who joined!</b> Every round showed us something to fix, and the fixes are already in.</p>' +
      '<p>New since then: on a phone the chat sits right under the canvas, open tables show up in the Pond Bulletin, and the host can let <b>whoever volunteers</b> draw next.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-paint">Open PEPaint →</button><button type="button" class="app-btn gz-lan">Find frens in LAN Party →</button></div></section>' +
      '<section class="gz-soon"><p class="gz-kick">Monday 16 November, 00:00 UTC</p><h4>Tomorrow, everything starts</h4>' +
      '<p>This is it. The bell rings at midnight UTC and the whole pond goes live at once:</p>' +
      '<ul><li>🛂 <b>Stamps start counting</b>, for everyone from zero. 52 achievements to collect in your Fren Passport.</li>' +
      '<li>🔍 <b>19 secrets</b> hidden around the pond. No list, no hints. Poke at things. Read the fine print. Stay up late.</li>' +
      '<li>🖼️ <b>Pepe Guesser week 1</b>: one photo a day, 2 minutes, one pin, and the double prize above.</li>' +
      '<li>👑 <b>Days at #1, Pond Dominator and the Hall of Fame</b> open their books.</li>' +
      '<li>⚔️ <b>Pond King</b>: the longest reigns and the best streaks go on the record.</li></ul>' +
      '<p>Last call for 🏅 <b>Pond Pioneer</b>: log in with Discord before <b>tonight, 23:59 CET</b>. After that, it is gone for good.</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-pass">Open your Fren Passport →</button><a class="app-btn" target="_blank" rel="noopener" href="https://discord.gg/pepecoin">Join the Discord</a></div></section>' +
      '<p class="gz-foot">Sleep well tonight. Tomorrow we play. 🐸 The Editor</p></article>';
  }
  function gazette8() {
    var xText = '🐸 PondOS: a little internet for frogs. Daily Pepe Guesser, a Fren Passport full of stamps, games and free PEP. The first Frog of the Week is crowned 23 November.\nhttps://pepecoinhub.com/meme/';
    return '<article class="gazette"><header><p class="gz-top"><span>Issue #8</span><span>Price: 0 PEP</span><span>Weekend edition</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
      '<section class="gz-breaking gz-pollsec"><p class="gz-flash">Pond Poll · vote now</p><h4>10 frens say YES and week 1 pays double</h4>' +
      '<div class="gz-wpbox"><img src="img/rich.webp" alt="Pepe reading How to be rich" width="110" height="110"><div>' +
      '<p>On Monday the first official Pepe Guesser week begins. If <b>10 frens vote YES</b> before it starts, week 1 gets:</p>' +
      '<ul><li>💧 <b>a 10,000 PEP faucet</b> for the week, double the usual 5,000</li><li>🏆 <b>5,000 PEP for the Weekly Champion</b>, on top of the gold Frog of the Week stamp</li></ul>' +
      '<p>Fewer than 10? Then week 1 runs like any other week: the usual faucet and the stamp. Your vote is the difference.</p></div></div>' +
      '<div class="gz-poll" data-poll="week1_prize" aria-live="polite"><p class="gz-poll-msg">Opening the ballot box…</p></div>' +
      '<p class="gz-fine">One vote per account; guests one per network. The poll closes when the week starts: Monday 16 November, 00:00 UTC. The champion is whoever ends the week (Monday to Sunday, UTC) alone at #1, with Discord: a tie at the top has no winner. Prizes are paid by the host, like the faucet.</p></section>' +
      '<section class="gz-letters"><p class="gz-kick">Letters to the Editor</p><h4>“I really like it!”</h4>' +
      '<figure class="gz-letter"><p class="gz-letter-from"><b>Jack</b> ✓ <span class="gz-letter-ok">🖨️ OK to print</span></p>' +
      '<blockquote>Hey Fren, The passport update is amazing! I really like it!</blockquote><figcaption>12 November, 15:18.</figcaption></figure>' +
      '<p><b>The editor replies:</b> Thank you, Jack. Letters like this one are why the lights in the pond stay on after midnight. Now go fill that passport. 🐸</p>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button></div></section>' +
      '<section class="gz-soon"><p class="gz-kick">From the editor</p><h4>I build this for you</h4>' +
      '<div class="gz-wpbox"><img src="img/night-shift.webp" alt="Pepe at the computer late at night" width="120" height="84"><div>' +
      '<p>No ads, no token, no seed phrase, nothing to buy. The pond is made at night, after work, for you.</p>' +
      '<p>I only ask two things back. <b>From Monday, collect stamps.</b> And <b>tell your frens about this site.</b> A pond is only as fun as the frogs in it.</p></div></div>' +
      '<div class="app-row"><button type="button" class="app-btn go gz-pass">Open your Fren Passport →</button><a class="app-btn" target="_blank" rel="noopener" href="https://x.com/intent/post?text=' + encodeURIComponent(xText) + '">Tell your frens on X</a></div></section>' +
      '<section class="gz-wp"><p class="gz-kick">Monday 16 November, 00:00 UTC</p><h4>The bell rings</h4>' +
      '<p>Stamps start counting, for everyone from zero. Pepe Guesser week 1 opens: one photo a day, 2 minutes, one pin. Days at #1, Pond Dominator and the Hall of Fame all begin. Last call for 🏅 <b>Pond Pioneer</b>: log in with Discord before <b>Sunday 23:59 CET</b>.</p>' +
      '<div class="app-row"><button type="button" class="app-btn gz-wpgo">Open Pepe Guesser →</button></div></section>' +
      '<p class="gz-foot">See you in the Pond on Monday. 🐸 The Editor</p></article>';
  }
  // The page of one built-in issue; #3 is the fallback, as it always was.
  function builtIn(issue) {
    return issue === 13 ? gazette13() : issue === 11 ? gazette11() : issue === 10 ? gazette10() : issue === 9 ? gazette9() : issue === 8 ? gazette8() : issue === 7 ? gazette7() : issue === 6 ? gazette6() : issue === 5 ? gazette5() : issue === 4 ? gazette4() : issue === 2 ? '<article class="gazette"><header><p class="gz-top"><span>Issue #2</span><span>Price: 0 PEP</span><span>Weekly, soon</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
        '<p class="gz-stop">🚧 Under construction. The presses are still warming up.</p>' +
        '<section><p class="gz-kick">Front page</p><h4>Hello world!</h4>' +
        '<p>Welcome to the very first Pond Gazette. This pond is being built while you read this: new apps, games and pages land almost every day, and we are just getting started.</p>' +
        '<p><b>Got an idea, a wish or a bug?</b> Write a letter right here in Frog Mail. It goes straight to the editor, every letter is read, and the best ideas get built.</p>' +
        '<div class="app-row"><button type="button" class="app-btn go gz-write">✏️ Write a letter</button><button type="button" class="app-btn gz-lan">Or say it in LAN Party →</button></div></section>' +
        '<section class="gz-wp"><p class="gz-kick">Extra! Extra!</p><h4>Pepe packs his backpack: Pepe Guesser starts soon</h4>' +
        '<div class="gz-wpbox"><img src="img/wp-pepe.webp" alt="Pepe the explorer with binoculars" width="110" height="104"><div>' +
        '<p>Every day Pepe sends one photo from somewhere in the world. You get 2 minutes and one pin on the map. The closer you get, the more points: up to 5000 a day.</p>' +
        '<p><b>And free PEP for everyone!</b> 1 PEP for every 50 points, paid by the host every week. Discord players get up to 100 PEP a day, guests up to 50.</p>' +
        '<p class="gz-count"></p></div></div>' +
        '<div class="app-row"><button type="button" class="app-btn gz-wpgo">Open Pepe Guesser →</button><button type="button" class="app-btn gz-wpad">Watch the PEP-TV ad</button></div></section>' +
        '<section class="gz-lead"><p class="gz-kick">Classifieds</p><h4>HELP WANTED: a frog to run game night</h4>' +
        '<div class="gz-frame ptv"><div class="ptv-top"><span class="ptv-live">LIVE</span><b>PEP-TV</b><span class="ptv-ch">CH 1 · PEPE PICTURES PRIME TIME</span></div><div class="ptv-stage"><div class="ptv-scene on"><h3 class="ad-big">WANTED:<br>a frog to run<br><em>game night!</em></h3></div></div></div>' +
        '<p>Pepe Pictures, the weekly quiz night, needs a host: set the date, pick the pictures, start the rounds and crown the winner. All in the chat.</p>' +
        '<button type="button" class="app-btn gz-tv">More on PEP-TV →</button></section>' +
        '<section class="gz-soon"><p class="gz-kick">Coming in the weekly issues</p><ul><li><b>The week in numbers:</b> price, hashrate, new blocks and supply, with sources.</li><li><b>Pond Picks:</b> the best posts and memes, picked by the community.</li><li><b>Game night winners</b> and the best Pepe Miner runs.</li></ul></section>' +
        '<p class="gz-foot">When a new issue lands, the flag on the mailbox goes up.</p></article>' : '<article class="gazette"><header><p class="gz-top"><span>Issue #3</span><span>Price: 0 PEP</span><span>Weekly</span></p><h3>The Pond Gazette</h3><p class="gz-sub">All the news that fits in a pond</p></header>' +
          '<section><p class="gz-kick">Front page</p><h4>Yo dawg, we put an internet in your internet</h4>' +
          '<div class="gz-wpbox"><img src="img/laptop.webp" alt="Pepe at a laptop" width="120" height="96"><div>' +
          '<p>The pond is growing up. Not one more crypto dashboard you check once and forget: a small internet inside the internet, a place you actually want to come back to.</p>' +
          '<p><b>Every day:</b> a new Pepe Guesser photo and free PEP for good guesses, games with a Leaders board, the LAN Party chat. <b>Every week:</b> a fresh Gazette with your letters and notices. <b>Every time:</b> weird facts and PEP-TV.</p></div></div>' +
          '<p>You read it, you play it, and from now on you shape it.</p></section>' +
          '<section class="gz-wp"><p class="gz-kick">Extra! Extra!</p><h4>Pepe Guesser is open for everyone</h4>' +
          '<div class="gz-wpbox"><img src="img/wp-pepe.webp" alt="Pepe the explorer with binoculars" width="110" height="104"><div>' +
          '<p>One photo a day, 2 minutes, one pin on the map. Up to 5000 points, and 1 PEP for every 50 points, paid weekly. Call it the pond faucet: you just have to know your geography.</p>' +
          '<p class="gz-count"></p></div></div>' +
          '<div class="app-row"><button type="button" class="app-btn go gz-wpgo">Play today\'s photo →</button></div></section>' +
          '<section class="gz-letters"><p class="gz-kick">New column</p><h4>Letters to the Editor</h4>' +
          '<p>Our editor-in-chief is fully licensed (the licence is a sticky note on the monitor) and reads every single letter. Ideas, bugs, wishes, complaints about the frogs: send it in.</p>' +
          '<p>Tick <b>“OK to print”</b> and the best letters land right here in the next issue.</p>' +
          '<button type="button" class="app-btn go gz-write">✏️ Write to the Editor</button></section>' +
          '<section class="gz-board"><p class="gz-kick">Notice board</p><ul class="gz-notes">' +
          '<li><b>📌 The editor is listening.</b> Frog Mail → Letters to the Editor. Up to 3 letters a day.</li>' +
          '<li class="gz-tvnote"></li>' +
          '<li><b>📌 HELP WANTED:</b> a frog to run game night (Pepe Pictures). <a href="#" class="gz-tv">Details on PEP-TV</a></li>' +
          '<li><b>📌 Your notice here.</b> Selling a meme, looking for a chess rival, starting a Pepe club? Send it as a letter, tick “OK to print”.</li>' +
          '</ul></section>' +
          '<section class="gz-facts"><p class="gz-kick">Did you know?</p><ul>' +
          '<li>PEP has its own blockchain. There was no premine: every coin in existence came from mining.</li>' +
          '<li>Since block 600,000 every block pays a fixed 10,000 PEP. No more halvings.</li>' +
          '<li>The Pond Gazette has exactly one editor and zero fact-checkers. The facts above came with receipts anyway.</li></ul></section>' +
          '<p class="gz-foot">When a new issue lands, the flag on the mailbox goes up.</p></article>';
  }
    return { builtIn: builtIn };
  };
})();
