/* PondOS, loaded only when it is opened: the Pond Guide, everything in PondOS in one book (owner, 22 Dec 2026).
   meme.js (games/meme-src/01-on-demand.js) loads this file; OS.name is something that lives in meme.js.
   Find reads the same entries for its picture-and-one-line card, so a fact is written once, here.

   A new app or feature? Add an entry: { id, n: name, i: icon, c: topic, s: one good line, t: [paragraphs], f: [[fact, value]],
   k: 'more words people type', go: [[button, where]], see: [ids], on: show it only when this is true }.
   where = a desktop icon ('#golf'), a name from OPENERS in games/meme-src/13-find-tv-logon.js, 'page:price' or a web address.
   {id|words} in a text links to another entry, {#icon|words} or {opener!|words} opens the thing itself. No spoilers: secrets get a nudge, never an answer. */
(function () {
  'use strict';
  (window.PondParts = window.PondParts || {})['guide'] = function (OS) {
  var TOPICS = [['start', 'Start here'], ['now', 'Events and holidays'], ['frens', 'Play with frens'], ['solo', 'Arcade (solo)'], ['you', 'You and your frog'], ['pond', 'Pond life'], ['pep', 'PEP: facts and tools'], ['desk', 'Desktop and settings']];
  // What is on right now. Everything below comes and goes by itself; nobody has to switch anything on the day.
  var NOW = new Date(), MD = NOW.getMonth() * 100 + NOW.getDate();
  var PEPMAS = +NOW < Date.UTC(2027, 0, 1, 11), LONG = +NOW >= Date.UTC(2026, 11, 30, 23), EVE = +NOW >= Date.UTC(2026, 11, 23, 23) && +NOW < Date.UTC(2026, 11, 24, 23);
  var NYE = document.documentElement.classList.contains('season-nye') || MD >= 1127 || MD === 1;   // by the visitor's calendar, like the wallpaper
  var NYCARTS = NYE || +NOW >= new Date(2026, 11, 27).getTime();   // the New Year cartridges come out on 27 December and stay
  // PEP Boy is out (the present, 21 Dec); its icon stands on this desktop once the present is opened, on everyone's from Pepmas Eve
  var BOYOUT = !!document.querySelector('[data-id="PEP Boy"]') || +NOW >= Date.UTC(2026, 11, 23, 23);
  // the Community Arcade opens on 1 January 2027 (CA_ON in games/meme-src/01-base.js); its contest ends with the results on the 30th
  var ARCADE = !!OS.CA_ON, CONTEST = +NOW < Date.UTC(2027, 0, 31);
  var DISCORD = 'Log on with Discord', ANYONE = 'Everyone, guests too';
  // "How do I...?": the table on that page, and answers your frog and Find give one at a time. [question, answer, only when true, more words, its page].
  // No fourth part: the answer is just a door to another page, so the frog uses that page instead.
  var HOW = [
    ['Change my wallpaper', '{walls|Personalize} on the desktop. Click a picture, done.', true, 'background tapeta zmienic tlo', 'walls'],
    ['Change the colours of the windows', '{colours!|Personalize → Colours}. Purple, terminal green and more, light or dark. {paint|More}.', true, 'color colors theme scheme purple kolory kolor okien', 'paint'],
    ['Put my own icons on the desktop', 'Right-click it in the Start menu (hold it on a phone) → Send to desktop. {mydesk|More}.', true, 'icon shortcut add remove delete ikony skrot dodac usunac', 'mydesk'],
    ['See what is new', 'The panel at the top of the home screen, or {news!|the whole list}.', true, 'news', 'news'],
    ['Make PondOS lighter on a slow phone', '{comfort!|Personalize → Comfort} → Calm mode.', true, 'calm lag laggy animations battery wolno tnie', 'comfort'],
    ['Get a ping when it is my turn', '{notify!|Notifications} → Turn notifications ON.', true, 'notification notifications notify alert powiadomienia', 'notify'],
    ['Join a PEP drop', '{#lan|LAN Party} → today’s drop on top → paste your address → Join.', PEPMAS, 'airdrop dolaczyc', 'drop'],
    ['Link my Haze wallet', '{logon|Discord} first, then LAN Party → ◇ Haze → Link. {hazelink|Step by step}.', true, 'connect podlaczyc polaczyc portfel', 'hazelink'],
    ['Tip a fren', 'Tap their name in LAN Party → 💚 Tip. {tips|More}.', true, 'send someone wyslac napiwek', 'tips'],
    ['Challenge a fren', 'Tap their name → ⚔ Challenge. Or ⚔️ next to the message box for everybody. {challenge|More}.', true, 'duel invite play against friend wyzwac', 'challenge'],
    ['Change how I look', '{avatar!|Avatar Maker}, with Discord.', true, 'avatar face hat wyglad zmienic', 'avatar'],
    ['See my stamps', 'Start → {passport!|Fren Passport}.', true, 'achievements stemple', 'stamps'],
    ['Draw with frens', '{#paint|PEPaint} → new party room → send them the code.', true, 'paint rysowac', 'pepaint'],
    ['Put PondOS on my phone or PC', '{install|Three short lines here}.'],
    ['Switch light and dark', '🌙 / ☀️ in the taskbar.', true, 'dark mode theme night ciemny tryb', 'dark'],
    ['Mute the chat', 'LAN Party → Alerts, click until it says Muted.', true, 'silence quiet sound wyciszyc', 'lan'],
    ['Report a bug', '{bug|Two ways}, both land with me.'],
    ['Log off', '{#logon|Log On} → Log off.', true, 'logout sign out wylogowac', 'logon']
  ];
  // a: what your frog says when somebody asks about this page (without it: s). ag: its own buttons (without them: go).
  var E = [
    // ------------------------------------------------------------------ start here
    // the welcome, in the owner's words (22 Dec 2026)
    // the first page of the book: the owner's own welcome (22 Dec 2026), drawn by home() below
    { id: 'new', a: 'Three things, fren. Say gm in LAN Party. Guess today’s photo in Pepe Guesser. Come back tomorrow. That is how everybody here got stuck.', ag: [['Show me around', 'tour'], ['Say gm', '#lan']], n: 'First time here?', i: 'gm-041-still', c: 'start', home: true, s: 'You are in the right place.', k: 'where do i start here what can i do here help welcome new here first begin beginner what is pondos how start begin tutorial newbie manual guide pomoc jak zaczac co to jest pierwszy raz',
      t: ['I collected everything here: what you should know, what you may want to know, what you never thought you would want to know, and what you really should not know.',
        '<b>PondOS</b> is simply a layer on top of today’s internet. A place for the community, and <b>you are the ones who make it</b>. By coming back. By dropping into {#lan|LAN Party} to say gm. By playing {guesser!|Pepe Guesser}, beating {#king|<span class="pgd-king">the Pond King</span>} at rock, paper, scissors, or sliding a frog in {#curling|Pond Curling}.',
        'There is a lot more to do. Type what you want to know into the search box, or find it in the list of contents. You can also {install|install PondOS} on your phone and your computer, like an app.',
        'And you can always send me a letter. I read every one.'] },
    { id: 'tour', a: 'Follow me. Five stops, no stairs.', n: 'Welcome tour', i: 'pep-logo', pic: 'img/tour/wave.webp', c: 'start', s: 'A frog in a hoodie shows you around. About a minute.', k: 'tour welcome show me around introduction intro tutorial onboarding walkthrough oprowadz przewodnik wycieczka po stawie samouczek',
      t: ['The first time you open PondOS, a {gochi|PepeGochi} says hello, walks onto the desktop and shows you the five things that matter: {lan|the chat}, {gazette|the newspaper}, ' + (ARCADE && CONTEST ? '{frenarcade|the game contest}' : '{guesser|the photo of the day}') + ', {walls|your own colours} and this book. At the end there is the Pepecoin Discord, and an egg with your name on it.', 'Close it whenever you like. It never comes back by itself, only when you press the button here.'], f: [['Who', ANYONE], ['Takes', 'about a minute']], go: [['Show me around', 'tour']], see: ['new', 'gochi', 'howto'] },
    { id: 'daily', a: 'A new photo, 3 golf holes and one question from me. Every day. Open challenges are on the Pond Bulletin.', ag: [['See the news', 'news'], ['Open the board', '#bulletin']], n: 'Every day in the pond', i: 'alarm-still', c: 'start', s: 'What is new each day, when it resets, and what is worth a visit.', k: 'daily today reset routine schedule time when midnight new every day streak codziennie kiedy',
      t: ['The short round, about ten minutes. Times are UTC.',
        '<table class="pgd-tab"><tr><th>{guesser|Pepe Guesser}</th><td>A new photo at 00:00. One guess a day.</td></tr><tr><th>{golf|Pond Golf}</th><td>3 new holes at midnight in Warsaw (23:00 in winter, 22:00 in summer). Your first round is the ranked one.</td></tr><tr><th>{quiz|Pond Quiz}</th><td>One new question from your frog.</td></tr><tr><th>{gochi|PepeGochi}</th><td>It gets hungry, dirty, bored and sleepy. Look in.</td></tr><tr><th>{king|Pond King}</th><td>One duel every 4 hours.</td></tr><tr><th>{curling|Pond Curling}</th><td>Your move? You have 48 hours a round.</td></tr>' + (BOYOUT ? '<tr><th>{pepboy|PEP Boy}</th><td>The PondOS challenge: one new game at midnight in Warsaw.</td></tr>' : '') + '<tr><th>{spotted|PEP Spotted}</th><td>Fresh raids, and the daily votes reset at 00:00.</td></tr>' + (PEPMAS ? '<tr><th>{drop|Pepmas Drop}</th><td>' + (LONG ? 'The last one, open until 1 January, 11:00 UTC.' : 'A new drop at 23:00, until 31 December.') + '</td></tr>' : '') + '</table>',
        'With Discord, opening PondOS already counts as a visit: 14 and 30 days in a row each earn a {stamps|stamp}.'],
      go: [['See what is waiting', '#bulletin']], see: ['bulletin', 'notify', 'stamps'] },
    { id: 'howto', n: 'How do I…?', i: 'math', c: 'start', s: 'Quick answers. Two seconds each.', k: 'how do i how to faq question answer help jak zrobic jak ustawic jak pytania odpowiedzi',
      t: ['<table class="pgd-tab pgd-how">' + HOW.filter(function (r) { return r.length < 3 || r[2]; }).map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('') + '</table>',
        'Not here? Use the search box above, or ask in {#lan|LAN Party}.'], see: ['new', 'startmenu', 'corner'] },
    { id: 'logon', n: 'Log On', i: 'pep-logo', c: 'start', s: 'Guest in one click, or Discord so the pond remembers you.', k: 'guests join without an account login sign in account register discord guest nickname logout zaloguj konto gosc',
      t: ['<b>As a guest</b> you play almost everything, chat, open tables and join the drops. Your things stay in this browser.',
        '<b>With Discord</b> the pond knows you on every device. You get a {passport|Fren Passport}, {stamps|stamps}, your own {avatar|avatar}, a {gochi|PepeGochi}, your name on the boards, and PEP tips from frens once your {hazelink|wallet is linked}.',
        '<b>One more step:</b> join the Pepecoin Discord too. Logging in here does not add you to the server. That is where the frens are, and pond news lands there in #PepecoinHub.',
        'Want out? Open Log On again and press <b>Log off</b>.'],
      go: [['Log On', '#logon'], ['Join the Pepecoin Discord', 'url:https://discord.gg/pepecoin']], see: ['passport', 'safety'] },
    { id: 'freepep', a: (PEPMAS ? 'Pepmas Drop, every day until 31 December. LAN Party, paste your address, Join. Guests too. Never pay a fee to get free PEP.' : 'Community drops in LAN Party, tips from frens, and Pepe Guesser when its faucet box is open. Never pay a fee to get free PEP.'), n: 'Free PEP: where?', i: 'coin-spin', c: 'start', s: 'Every honest way to get a bit of PEP in the pond.', k: 'free pep faucet airdrop drop reward earn claim money giveaway win za darmo zarobic nagroda kran',
      t: ['<ul>' + (PEPMAS ? '<li>{drop|Pepmas Drops} in LAN Party: every day until 31 December, guests too.</li>' : '') + '<li>{guesser|Pepe Guesser}: when the yellow PEP Faucet box is open, good guesses pay a little PEP.</li><li>{groupdrops|Community drops}: frens hand out PEP in the chat (timed airdrops, trivia, say the word).</li><li>{tips|Tips}: be nice, be funny, find a good article for {spotted|PEP Spotted}. Frens tip.</li></ul>',
        'You only ever give an <b>address</b> (it starts with P). Anyone who asks for a seed phrase, a password or “a small fee first” is a scammer. All of these are gifts, not income, and nothing here is a promise about the price.'],
      go: [['Open LAN Party', '#lan']], see: ['wallets', 'safety', 'tips'] },
    { id: 'safety', a: 'An address is fine. A seed phrase never is. Not here, not in a DM, not “for support”.', n: 'Stay safe, fren', i: 'zipper', c: 'start', s: 'PondOS only ever asks for a PEP address. Never a seed phrase.', k: 'safe safety scam scammer seed phrase private key security phishing dm password security center shield bezpieczenstwo oszust',
      t: ['The golden rule: <b>an address is fine, a seed phrase never is</b>. Not here, not in a DM, not “for support”.',
        '<ul><li>Nobody from PondOS writes to you first about your wallet.</li><li>PEP addresses start with <b>P</b>. Starts with 0x? Wrong frog.</li><li>Not sure about an address? {addr|AddressCheck.exe} tells you if it is a real PEP address.</li><li>Links in {spotted|PEP Spotted} and the chat come from frens. Look before you click, and never connect a wallet because a link says so.</li></ul>',
        'The 🛡️ shield in the corner opens the Security Center.'],
      go: [['AddressCheck.exe', '#addr'], ['Security Center', 'security']], see: ['wallets', 'which'] },
    { id: 'secrets', a: 'Secrets? What secrets. (Click on things nobody clicks on. Find 10 and we talk again.)', n: 'Secrets', i: 'pepe-search', c: 'start', s: 'The pond hides things. Step one: find at least 10 of them.', k: 'secret secrets hidden easter egg mystery map treasure hunter puzzle riddle tajemnice sekrety sekret tajemnica zagadka ukryte',
      t: ['Yes, there are secrets. No, this book will not tell you where.',
        '<b>Step one: find at least 10.</b> Curious frogs do well here. Look twice at things everybody walks past.',
        '<b>After that, the real fun begins.</b> Build a good relationship with your {gochi|PepeGochi}. It might come in handy.',
        'Log on with Discord first: each secret you find goes into your {passport|Fren Passport}, and some unlock a special avatar.'],
      f: [['Who', DISCORD + ' to keep them']], go: [['How many do I have?', 'passport']], see: ['gochi', 'passport'] },
    { id: 'find', n: 'Find', i: 'search', c: 'start', s: 'Type a word, get the game, page or tool.', k: 'search lookup szukaj wyszukiwarka',
      t: ['Type what you are after, or just ask: <i>how do I get free pep</i>. One word works too: <i>golf</i>, <i>wallet</i>, <i>whales</i>, <i>free pep</i>. The best match shows up on top with a picture and a short word about it. Enter opens it, <b>Read more</b> brings you here.', 'Find is on the desktop and in the Start menu. Now and then it finds more than you asked for.'], go: [['Open Find', '#find']] },

    // ------------------------------------------------------------------ events and holidays
    { id: 'pepmas', n: 'What is Pepmas?', i: 'coin-spin', pic: 'img/pepmas-santa.webp', c: 'now', on: function () { return PEPMAS; }, s: 'December in the pond: free PEP every day, presents and a lot of red hats.', k: 'pepmas christmas xmas december holiday santa event what is swieta boze narodzenie gwiazdka mikolaj wigilia',
      t: ['Christmas, but for frogs. From 2 to 31 December the whole pond dresses up and there is something every day.',
        '<table class="pgd-tab"><tr><th>Every day</th><td>{drop|Pepmas Drop}: a pool of free PEP, split between everyone who joins.</td></tr><tr><th>24 December</th><td><b>Pepmas Eve.</b> The biggest drop of all: 250,000 PEP. Bring a fren.</td></tr><tr><th>The present</th><td>{pepboy|PEP Boy 98}, a console with 9999 games. It waits in your {gochi!|PepeGochi} room.</td></tr></table>',
        '<b>To keep:</b> log on with Discord by 31 December and the Pepmas 2026 {stamps|stamp} and the Santa Fren avatar are yours. Join 10 drops, then 20, for two more.',
        'The northern lights on your desktop are part of it. Rather have summer? {walls|Pick another wallpaper}.'],
      f: [['When', '2 to 31 December 2026'], ['Who', ANYONE + ' (stamps with Discord)']], go: [['Join today’s drop', '#lan'], ['The Pepmas page', 'url:../pepmas/']], see: ['drop', 'pepboy', 'calendar'] },
    { id: 'drop', n: 'Pepmas Drops (airdrop)', i: 'gibup', pic: 'img/coin-spin.webp', c: 'now', on: function () { return PEPMAS; }, s: EVE ? 'Today: 250,000 PEP. Paste an address, press Join.' : (LONG ? 'The last drop: 171,600 PEP, open until 1 January, 11:00 UTC. ' : 'Free PEP every day until 31 December. ') + 'Paste an address, press Join.', k: 'next drop end ends pepmas drop drops airdrop free pep gift daily claim join payout when paid rozdanie darmowe airdropy wyplata kiedy',
      t: ['<ol><li><b>Get a PEP address.</b> It starts with P. No wallet yet? {wallets|Pick one}, Haze Wallet works right in the browser.</li><li><b>Open {#lan|LAN Party}.</b> Today’s drop is on top. Paste the address, press Join.</li><li><b>Wait for ' + (LONG ? '11:00 UTC on 1 January.</b> The pool is split equally between everybody who joined.' : '23:00 UTC.</b> The pool is split equally between everybody who joined. Then the next drop opens.') + '</li></ol>',
        '<b>How much do I get?</b> The day’s pool divided by the number of frens in it. The pool grows from day to day, and 24 December is the big one: 250,000 PEP. All of Pepmas: 1,350,000 PEP.',
        '<b>When does it arrive?</b> Usually soon after the drop closes, sometimes a few hours later. Every payout is on the blockchain and listed on the Pepmas page.',
        '<b>Rules in short:</b> one join a day per fren, every day again. Extra accounts do not count. On a shared network a guest may be told to log on with Discord.',
        'You paste an address, nothing else. Anybody who asks for a seed phrase or a fee is not us.'],
      f: [['Who', ANYONE], ['Closes', LONG ? '1 January, 11:00 UTC' : 'every day at 23:00 UTC'], ['Last one', '31 December, open for 36 hours']], go: [['Join today’s drop', '#lan'], ['Every payout', 'url:../pepmas/']], see: ['pepmas', 'wallets', 'freepep', 'safety'] },
    { id: 'nye', n: 'Frog Year’s Eve', i: 'fire-fren', pic: 'avatar-assets/layers/special_party.webp', c: 'now', on: function () { return NYE; }, s: 'Fireworks over the pond at midnight, your time.', k: 'new year eve nye fireworks rocket cozy midnight party countdown 2027 sylwester nowy rok fajerwerki polnoc odliczanie',
      t: ['The last days of the year, 27 December to 1 January. The Santa hats come off, the party hats go on.',
        '<ul><li><b>The countdown</b> ticks next to the clock.</li><li><b>The fuse</b> burns where the Pepmas bulbs used to be: on the home page and in the drop window. The less rope is left, the closer the new year.</li><li><b>At midnight</b>, by your own clock, the rocket at the end of the fuse goes up and takes over the whole screen for about ten seconds. Then the fireworks go on over the desktop. Leave PondOS open and minimize the windows to see them.</li><li><b>A stamp for being here:</b> be in PondOS between 22:00 and 02:00, your own time, logged on with Discord. One evening only.</li><li><b>New wallpapers:</b> fireworks over the fjord, Rocket Pepe and Cozy night in. They are in the {walls|Wallpapers} folder.</li><li><b>New games</b> for {pepboy|PEP Boy}: Brick Party, Firework Fren and The Morning After.</li><li><b>Your {gochi!|PepeGochi}</b> took the tree down and put a party hat on. Balloons, a box of rockets, fireworks behind the window. Nobody told the duck.</li><li><b>Frog not home</b> on the big night? Do not worry and do not wait up. It did not move out.</li></ul>' ,
        PEPMAS ? 'And {drop|the drops} go on until the very end: the last one stays open for 36 hours, until 11:00 UTC on 1 January: the last midnight on Earth.' : 'Happy new year, fren. It is good to have you here.'],
      f: [['When', '27 December to 1 January'], ['Who', ANYONE]], go: [['Play PEP Boy', 'pepboy'], ['Say happy new year', '#lan']], see: ['pepboy', 'walls', 'calendar'] },
    { id: 'book', n: 'Scrypt Family Giveaway', i: 'brain', pic: 'img/dogecoin-tricks.jpg', c: 'now', on: function () { return Date.now() < Date.UTC(2026, 11, 26, 4); }, s: 'Win the ebook Dogecoin Tricks. Free to enter.', k: 'scrypt giveaway book ebook dogecoin tricks chromatic win konkurs ksiazka',
      t: ['16 free ebooks of <b>Dogecoin Tricks</b> by chromatic, 2 for every Scrypt community. Pick your coin, leave a contact, done.'], f: [['Who', ANYONE], ['Until', '26 December, 04:00 UTC']], go: [['Enter the draw', 'url:../scrypt/']] },
    { id: 'calendar', n: 'Pond calendar', i: 'alarm-still', c: 'now', s: 'The days when the pond does something special.', k: 'calendar events holidays when birthday valentine thanksgiving special dates year kalendarz wydarzenia imprezy swieta urodziny kiedy',
      t: ['Some days bring their own stamp and avatar. You only have to show up, logged on with Discord.',
        '<table class="pgd-tab"><tr><th>30 January</th><td><b>Pepecoin’s birthday.</b> The first block was mined on 30 January 2024.</td></tr><tr><th>14 February</th><td>Valentine’s Day. Cupid Fren.</td></tr><tr><th>End of November</th><td>Thanksgiving weekend, Thursday to Sunday.</td></tr><tr><th>December</th><td>' + (PEPMAS ? '{pepmas|Pepmas}' : 'Pepmas') + ': drops, presents, red hats.</td></tr><tr><th>27 Dec to 1 Jan</th><td>' + (NYE ? '{nye|Frog Year’s Eve}' : 'Frog Year’s Eve') + '. Keep your eyes on the sky. Be here on 31 December between 22:00 and 02:00, your time, for a {stamps|stamp}.</td></tr></table>',
        'Something new coming up? {gazette|The Pond Gazette} tells you first.'], go: [['Read the Gazette', 'gazette']], see: ['stamps', 'daily'] },

    // ------------------------------------------------------------------ play with frens
    { id: 'golf', n: 'POND GOLF', i: 'golf', c: 'frens', s: '3 new holes every day. Post your score and challenge the chat.', k: 'golf mini minigolf putt hole course par ghost daily challenge game gra',
      t: ['Everyone plays the same three holes, par 4 each. Press anywhere on the course, pull back like a slingshot, let go. The longer the pull, the harder the putt.',
        '<ul><li>The green is fast, tall grass is slow, sand almost stops the ball.</li><li>Arrows are slopes. They push.</li><li>Water costs a stroke and puts you back.</li></ul>',
        'Your <b>first round of the day</b> is the ranked one. After that, practise as much as you like. Happy with it? Post it to {lan|LAN Party}: frens play against the ghost of your ball. The best round of the day wears a ⛳ for a day.'],
      f: [['Who', ANYONE], ['New holes', 'midnight in Warsaw (23:00 UTC in winter)'], ['Stakes', 'glory only']], go: [['Play Pond Golf', '#golf']], see: ['curling', 'bulletin', 'daily'] },
    { id: 'curling', n: 'POND CURLING', i: 'curling', c: 'frens', s: 'Slide a frog, 3 rounds, 1 fren. No need to be online together.', k: 'turn turns tura runda ruch curling slide frog lily pad spin duel async rounds match cup game gra',
      t: ['You and a fren each slide a frog at the lily pad, <b>at the same moment and in secret</b>. Pull back, set the spin, let go. Then you both watch what happened.',
        'Frogs from earlier rounds stay on the water: knock theirs out, guard yours. After round 3 the pink middle is worth 5, the inner ring 3, the rest of the lily 1, and the frog closest to the middle gets 2 more.',
        'Shoot, close the window, go to bed. When your fren has moved, you see both slides first and then take your next shot. Tap <b>Turn on</b> next to the 🔔 and the pond pings you when it is your turn or a fren plays your challenge.'],
      f: [['Who', ANYONE + ' (log on first)'], ['Time', '48 hours a round, then it is a walkover'], ['Stakes', 'glory only']], go: [['Open Pond Curling', '#curling']], see: ['bulletin', 'notify'] },
    { id: 'king', n: 'POND KING', i: 'pond-king', c: 'frens', s: 'Rock, paper, scissors for the throne.', k: 'king rock paper scissors rps throne crown duel reign papier kamien nozyce krol',
      t: ['One frog sits on the throne with three secret moves. You pick three. They play in the order the king set them, so the trick is guessing the pattern. Win more rounds than the king and the crown is yours. A tie keeps the king.',
        'As king, your three moves defend you while you are away. Change them often: whoever loses to you sees your pattern.',
        'Ten defences in one reign earn the King Fren avatar. Breaking a reign of 13 or more makes you a Crown Breaker.'],
      f: [['Who', ANYONE + ' (stamps with Discord)'], ['How often', 'one duel every 4 hours']], go: [['Challenge the king', '#king']], see: ['bulletin', 'stamps'] },
    { id: 'frogageddon', n: 'FROGAGEDDON', i: 'pondwars', c: 'frens', s: 'Frog artillery. Online with a fren, two on one device, or against the CPU.', k: 'tura runda frogageddon frog artillery worms war weapons bazooka online battle turn based pondwars game gra wojna',
      t: ['Two teams of 2 to 4 frogs take turns blowing each other off the map. 30 seconds a turn: walk a little, pick a weapon, fire, run for cover. Blasts, falls and the pond itself all count.',
        'Bazookas and grenades never run out. The Golden Foot, the drill, the jetpack and the rest do. Nine maps, from Pond Island to the Moon.',
        'To play a fren: <b>Multiplayer → Online</b>, then send the link. On a phone, turn it sideways.', 'You will find it in the {arcade|Arcade} folder.'],
      f: [['Who', ANYONE + ' (log on for online)'], ['CPU', 'easy, normal, hard'], ['Keys', 'A/D move, W/S aim, Space jump, hold to fire']], go: [['Start the war', '#frog']], see: ['yeet', 'boards'] },
    { id: 'pepaint', n: 'PEPaint', find: 'PEPaint.exe', i: 'pepaint', c: 'frens', s: 'The party room: draw a word, your frens guess it. Up to 12 at once.', k: 'draw guess paint party skribbl charades drawing rysowanie kalambury zgadywanie',
      t: ['One frog draws, everybody else types guesses. The faster you guess, the more points. The artist gets points for every fren who gets it. Letter hints appear as time runs out.',
        'Start a room and send the code, or jump into an open one with Quick join. Games with 3 or more frens count for the top of the week.'],
      f: [['Who', ANYONE + ' (log on first)'], ['Players', '2 to 12'], ['Best with', 'a voice chat and terrible drawings']], go: [['Open PEPaint', '#paint']], see: ['lan', 'boards'] },
    { id: 'boards', n: 'Board Games', find: 'Board Games folder', i: 'pond-playground', c: 'frens', s: 'Chess, Checkers, Connect Four and Sea Battle, with a fren or the bot.', k: 'turn turns tura ruch board games chess checkers connect four sea battle battleship table szachy warcaby statki plansza',
      t: ['<b>With a fren:</b> make a table. An <b>open</b> one shows up in the {bulletin|Pond Bulletin}, so anyone can sit down. A <b>private</b> one is only for the fren with your link. The table has its own chat, and others can watch.',
        '<b>With the bot:</b> easy, medium or hard. Starts at once, no account.', 'Chess has a few board styles to choose from, look for 🎨 at the table.'],
      f: [['Who', ANYONE + ' (log on for a table)']], go: [['Open the folder', '#boards']], see: ['bulletin', 'lan'] },
    { id: 'chess', n: 'Chess', i: 'pond-playground', c: '', s: 'Against the bot, or with a fren at a table.', k: 'zagrac w szachy checkmate', go: [['Play chess', 'chess']], to: 'boards' },
    { id: 'checkers', n: 'Checkers', i: 'pond-playground', c: '', s: 'Against the bot, or with a fren at a table.', k: 'warcaby', go: [['Play checkers', 'checkers']], to: 'boards' },
    { id: 'connect4', n: 'Connect Four', i: 'pond-playground', c: '', s: 'Four in a row wins. Bot or fren.', k: 'czworki', go: [['Play Connect Four', 'connect4']], to: 'boards' },
    { id: 'battleship', n: 'Sea Battle', i: 'pond-playground', c: '', s: 'Hide your ships, find theirs. Bot or fren.', k: 'statki ships', go: [['Play Sea Battle', 'battleship']], to: 'boards' },
    { id: 'challenge', n: 'Challenge a fren', i: 'pond-king', c: 'frens', s: 'Pick a fren, pick a game. They get a ping.', k: 'challenge duel invite link paste share copy versus vs play with friend multiplayer pond duels wyzwanie pojedynek zapros',
      t: ['<b>One fren:</b> tap their name in {lan|LAN Party} → ⚔ Challenge. Curling, Golf, Connect Four, Checkers, Chess or Sea Battle. The invite lands in the chat with their @name.', '<b>Whoever is around:</b> press ⚔️ next to the message box and throw it to the whole chat.', '<b>Got a challenge link?</b> Paste it in {lan|LAN Party}. Links to a Pond Curling, Pond Golf or PEP Boy challenge turn into a button on their own. Add your own words if you like.', '<b>Nobody online?</b> Leave an open table or a curling challenge on the {bulletin|Pond Bulletin} and come back later. On a computer, the small {king|POND DUELS} window in the corner has the quick games too. Close it and it stays away until tomorrow.'],
      f: [['Who', 'you: log on first. The fren you tap: Discord']], go: [['Open LAN Party', '#lan'], ['Pond Bulletin', '#bulletin']], see: ['curling', 'golf', 'boards', 'frencard'] },
    { id: 'bulletin', n: 'POND BULLETIN', i: 'bulletin', c: 'frens', s: 'Every open challenge in one place. Somebody is waiting for you.', k: 'bulletin board challenges open tables duels waiting results news tablica wyzwania',
      t: ['The cork board of the pond. Who sits on the throne, which tables have a free chair, who is looking for a curling match, and the challenges posted from the games.',
        'Bored? Open it, pick a challenge, play. Nobody around? Leave one yourself and come back later.'], go: [['Open the board', '#bulletin']], see: ['curling', 'golf', 'boards'] },
    { id: 'pictures', n: 'Pepe Pictures', i: 'unclesam', c: 'frens', s: 'The quiz night is looking for a host. Maybe you?', k: 'quiz night host pictures trivia prowadzacy',
      t: ['A picture quiz run live by a fren: the host picks the pictures, starts the rounds and keeps the chat friendly. It starts again as soon as somebody wants to run it.', 'Sounds like you? {letter|Write a letter} or say so in {lan|LAN Party}.'], go: [['What it is about', 'pictures']] },

    // ------------------------------------------------------------------ arcade
    { id: 'guesser', n: 'Pepe Guesser', i: 'wheres-pepe', c: 'solo', s: 'A new photo every day. Find Pepe on the world map in 2 minutes.', k: 'geo guess guesser geoguessr where map photo travel daily faucet hall of fame zdjecie mapa zgadnij',
      t: ['Pepe travels the world and sends one photo a day. You have 2 minutes to put a pin where he is. Close and fast means more points.',
        '<table class="pgd-tab"><tr><th>First minute</th><td>photo only, up to 5,000 points</td></tr><tr><th>Next 30 s</th><td>plus the continent, up to 4,000</td></tr><tr><th>Last 30 s</th><td>plus the country flag, up to 3,000</td></tr></table>',
        'One guess a day, so think first. The clock keeps running if you close the window, and leaving the tab costs points after the first warning.',
        'The best frog from Monday to Sunday is Frog of the Week and goes into the {hof|Hall of Fame}.'],
      f: [['Who', ANYONE + ' (Hall of Fame with Discord)'], ['New photo', '00:00 UTC']], go: [['Today’s photo', 'guesser'], ['Hall of Fame', 'hof']], see: ['freepep', 'daily', 'leaders'] },
    { id: 'hof', n: 'Hall of Fame', i: 'hall-of-fame', c: 'solo', s: 'The weekly champions of Pepe Guesser, written down for good.', k: 'hall of fame champion weekly legends frog of the week mistrz',
      t: ['Weekly Champions, most days at number one, and the longest guessing streaks. Only Discord players count. A tie at the top of a week has no winner.'], go: [['Open the Hall of Fame', 'hof']], see: ['guesser', 'leaders'] },
    { id: 'leaders', n: 'LEADERS', i: 'leaders', c: 'solo', s: 'Every top 10 in one place.', k: 'leaders leaderboard high score ranking best top 10 wyniki',
      t: ['The best of FUD Invaders, PEP Snake, YEET, Pepe Guesser, Pepe Miner and Pepe Gold Hook. Bold with a frog means a Discord player, grey means a guest.', 'High score, or it did not happen.'], go: [['Open LEADERS', 'leaders']] },
    { id: 'yeet', n: 'YEET THE PEP', i: 'yeet', c: 'solo', s: 'One frog, one catapult, three panic flaps.', k: 'yeet catapult launch fly distance moon jump lot katapulta',
      t: ['Pick an angle, hold to charge, let go. In the air you have three flaps: save them for when you are low. Trampolines, fans, a skateboard and green candles help. Mud and sell walls do not.',
        'The Moon is at <b>6,000 m</b>, and that is as far as it goes. Get there and a very rare {stamps|stamp} is yours.'], f: [['Keys', 'Space or tap: charge, launch, flap']], go: [['Launch a frog', 'yeet']], see: ['leaders'] },
    { id: 'sweeper', n: 'PEPE SWEEPER', i: 'pepesweeper', c: 'solo', s: 'Minesweeper, but the mines are the wrong Pepe.', k: 'minesweeper saper flags lily pads mines',
      t: ['A number tells you how many wrong Pepes sit around that pad. Flag them, open the rest. The first click is always safe.', 'Three sizes: Tadpole, Pond Regular, Diamond Hands. On a phone, switch between DIG and FLAG, or hold a pad to flag it.'], go: [['Play PEPE SWEEPER', 'sweeper']] },
    { id: 'fud', n: 'FUD Invaders', i: 'gif-008-still', c: 'solo', s: 'Shoot receipts at the FUD.', k: 'invaders shooter space arcade strzelanka',
      t: ['“SCAM”, “RUG” and “DM ME” come down from the sky in waves. You have three lives and unlimited receipts.'], f: [['Keys', 'arrows or A/D, Space to fire']], go: [['Defend the pond', '#fud']], see: ['leaders'] },
    { id: 'snake', n: 'PEP Snake', i: 'gif-027-still', c: 'solo', s: 'Eat blocks, not your tail.', k: 'snake waz blocks', t: ['The one from your old phone, with PEP blocks. 40 blocks or more earns the Long Snake stamp.'], f: [['Keys', 'arrows, WASD or swipe']], go: [['Play PEP Snake', '#snake']], see: ['leaders'] },
    { id: 'miner', n: 'Pepe Miner', i: 'pickaxe', c: 'solo', s: 'Click, mine, upgrade. Your rigs keep digging while you sleep.', k: 'miner idle clicker mine rig upgrade koparka klikanie',
      t: ['Click the frog coin, buy a laptop, then rigs, then farms. How close can you get to the real Pepecoin network?', 'The mine is saved in your browser. With Discord there is a cloud save too, and a place on {leaders|LEADERS}. Game PEP are points, not coins.'], go: [['Start mining', 'miner']], see: ['mining', 'goldhook'] },
    { id: 'goldhook', n: 'Pepe Gold Hook', i: 'goldhook', c: 'solo', s: '20 levels, a swinging hook and a shop.', k: 'gold hook claw miner nugget dynamite shop levels zloto hak',
      t: ['The hook swings, you drop it, it brings up the first thing it hits. Reach the goal before the clock runs out. What you dig up above the goal is yours to spend on upgrades for the next level.', 'Bad catch? Dynamite. Each level is shorter, heavier and full of rocks.'], f: [['Keys', 'Space or tap: hook. D: dynamite']], go: [['Dig for gold', 'goldhook']], see: ['leaders'] },
    { id: 'pepboy', n: 'PEP Boy 98', i: 'pepstation', pic: 'img/pepboy-98.webp?v=20261228face1', c: 'solo', s: 'A little console with one very full cartridge: 9999 games in 1.', k: 'pep boy pepboy console handheld gameboy cartridge 9999 pepe bros adventure platform boss shadow ghost race cien wyscig present tree all time top 10 ranking best scores konsola prezent gra tabela wyniki',
      t: [BOYOUT ? 'Press Start, pick a number, play. Every number from 1 to 9999 is a game of its own: Lily Leap, Pond Tank, Fly Feast, Pond Rush, Pond Dive and Duck Duty, each with its own twists.'
          : '<b>Yours is still wrapped.</b> There is a present under the tree in your {gochi!|PepeGochi} room. Open it, and PEP Boy moves in on your desktop. Inside: every number from 1 to 9999 is a game of its own.',
        '<b>Found a good one?</b> Send the number to a fren, or challenge the whole chat with your score. Open challenges hang on the {bulletin|Pond Bulletin}.', '<b>Did anyone beat you?</b> Your challenge in {lan|LAN Party} keeps count: how many frens tried and who beat it. Log on with Discord and you get a ping when your score falls. Who lost stays a secret.',
        '<b>All time:</b> the six original games, #0001 to #0006, each keep a top 10 with names. Press ALL TIME on the console and turn the pages. Your best run goes in by itself. A guest signs with a nickname.',
        '<b>PondOS challenge:</b> one game a day, the same for everybody. A new one at midnight in Warsaw.'].concat(NYCARTS ? ['<b>New Year cartridges:</b> Brick Party, Firework Fren and The Morning After. They are on the shelf, next to the classic one, each with its own all time top 10.', '<b>Pepe Bros:</b> an adventure with its own cartridge. 15 stages, 3 lost little bros in each, 5 bosses and a tongue that catches dragonflies. Clear a stage and the cartridge lands on your shelf. Every stage has a top 10. Points count, and a quick run earns extra points. One more table adds up the whole adventure. Press TOP 10 on its screen. Stars and your ghost are saved in your browser.', '<b>Shadow race:</b> after a stage press CHALLENGE A FREN and send the link, or post it in {lan|LAN Party}. Your fren sees your shadow on the track and has to ring the bell first, with at least as many bros saved. Rather play alone? Switch the duel off on the race card or in the pause menu (or press G); a run with the duel switched off does not count. Your own ghost turns on and off the same way.'] : []),
      f: [['Who', BOYOUT ? ANYONE : DISCORD + ' and a PepeGochi'], ['Keys', 'arrows, X and Z. Or the buttons on the screen'], ['Prizes', 'none, just bragging rights']], go: [BOYOUT ? ['Switch it on', 'pepboy'] : ['Find the present', 'gochi']], see: ['bulletin', 'challenge', 'gochi'] },
    { id: 'arcade', n: 'Arcade', find: 'Arcade folder', i: 'games-folder', c: 'solo', s: 'The folder with games for one. No fren needed.', k: 'bored nothing to do arcade solo single player folder gry',
      t: ['{frogageddon|FROGAGEDDON}, {yeet|YEET THE PEP}, {sweeper|PEPE SWEEPER}, {fud|FUD Invaders}, {snake|PEP Snake}, {miner|Pepe Miner}, {goldhook|Pepe Gold Hook} and more. {pepboy|PEP Boy 98} has 9999 on its own. The games with frens sit right on the desktop.'], go: [['Open the Arcade', '#games']] },

    // ------------------------------------------------------------------ you and your frog
    { id: 'passport', n: 'Fren Passport', i: 'passport', c: 'you', s: 'Your page in the pond: your Fren, your stamps, your secrets.', k: 'passport profile achievements badges account level paszport profil osiagniecia',
      t: ['Everything you did here, in one little book: your avatar, your {stamps|stamps}, the {secrets|secrets} you found, your best YEET.', 'Tap a fren’s name in {lan|LAN Party} or on a board to look into theirs. Yes, they can look into yours.'], f: [['Who', DISCORD]], go: [['Open my Passport', 'passport']], see: ['stamps', 'avatar', 'logon'] },
    { id: 'stamps', n: 'Stamps', i: 'stamp-new', c: 'you', s: 'More than 80 to collect. The server checks every one.', k: 'stamps achievements badges collect rewards unlock stemple pieczatki odznaki',
      t: ['Win a match, keep a streak, get a letter printed, fly to the Moon: a stamp lands in your {passport|Passport}. Many of them unlock a hat, a background or a whole new avatar.', 'You cannot buy them and you cannot fake them. Some days of the year {calendar|bring their own}.'], f: [['Who', DISCORD]], go: [['My stamps', 'passport']], see: ['avatar', 'secrets'] },
    { id: 'avatar', n: 'Create Your Fren', i: 'fresh-fren', c: 'you', s: 'Build your own frog face. The good parts have to be earned.', k: 'avatar maker face hat glasses outfit profile picture look awatar wyglad kreator',
      t: ['Pick eyes, a mouth, clothes, a hat. You start plain on purpose: better parts and special avatars come with {stamps|stamps} and {secrets|secrets}.', 'Your Fren shows up in the chat, in your Passport and in the Hall of Fame.'], f: [['Who', DISCORD]], go: [['Open the Avatar Maker', 'avatar']], see: ['stamps'] },
    { id: 'gochi', a: 'That is me! Feed me, clean me, play with me, let me sleep. Do it regularly. I own a suitcase.', n: 'PEPEGOCHI.EXE', i: 'pep-logo', pic: '../games/img/pepegochi/pepegochi_adult_idle.png?v=20261228face1', c: 'you', s: 'A frog of your own. Feed it, clean it, play with it, let it sleep.', k: 'get a frog my frog pepegochi tamagotchi pet frog care egg hatch room zwierzak zabka jajko',
      t: ['It starts as an egg. Your first care hatches it, then it grows: tadpole, froglet, grown frog. It lives in its own room and follows you around on the taskbar.',
        'It has a life of its own. It keeps a diary, goes on {trips|trips}, brings your {frogpost|post} and asks you a {quiz|question} a day. New things for the room unlock as it grows.',
        'Look after it <b>regularly</b>. Leave it alone for too long and it packs a suitcase. How long is too long? Your frog knows. A frog that likes you is good to have around.'],
      f: [['Who', DISCORD + ', one frog each'], ['Cost', 'free, nothing to buy']], go: [['Visit my frog', 'gochi']], see: ['trips', 'quiz', 'secrets'] },
    { id: 'askfrog', n: 'Ask your frog', i: 'pep-logo', pic: '../games/img/pepegochi/pepegochi_froglet_idle.png?v=20261228face1', c: 'you', s: 'A question about the pond? Your frog knows (almost) everything.', k: 'ask question help assistant answer pepegochi frog knows zapytaj zapytac zaba pomoc pytanie',
      t: ['Click your {gochi|PepeGochi} on the taskbar and pick <b>Ask me…</b>. Type a question the way you would say it, like <i>how do I tip a fren</i>. It gives you a short answer and a button that takes you there.', 'It reads this very book, so it does not make things up. When it has no idea, it says so, and you can send the question to me. The {secrets|Secret Journal} and <b>Just chatting</b> are in there too. Toys and tricks are under <b>Play</b>.', 'No frog yet? {#find|Find} understands the same questions.'], f: [['Who', DISCORD + ' and a PepeGochi']], go: [['Visit my frog', 'gochi']], see: ['gochi', 'find', 'howto'] },
    { id: 'gochiroom', n: 'PepeGochi: room and taskbar', i: 'pond-playground', pic: '../games/img/pepegochi/pepegochi_froglet_idle.png?v=20261228face1', c: 'you', s: 'Click things. Most of them do something.', k: 'room taskbar tricks decorate furniture lemon tree lamp tv duck diary pokoj sztuczki',
      t: ['<b>The room:</b> under it are the care buttons and the tabs for trips and past frens. The things inside can be clicked: the lamp, the TV, the duck, the plant. You start with a few, more come as your frog grows and with some {stamps|stamps}. The diary tells you what it did while you were away. Open a page as a picture: there is a photo of what happened taped to it, and you can save it.', '<b>The taskbar:</b> when the window is closed, your frog sits down there. Click it for the {quiz|question of the day}, the ranking and, once it is grown, tricks like a high five or a dance.'], f: [['Who', DISCORD]], go: [['Open the room', 'gochi']], see: ['gochi', 'trips', 'quiz'] },
    { id: 'trips', n: 'PepeGochi trips', i: 'fren-bus', c: 'you', s: 'Pack a snack, send your frog out, get a postcard.', k: 'trip trips expedition postcard souvenir travel wycieczka wyprawa pamiatka pocztowka',
      t: ['A healthy froglet or grown frog can travel: a short trip (4 hours), a long one (12 hours) or an expedition (24 hours, once every 3 days). Pack a snack, a map or a lantern. It changes where your frog is likely to end up.', 'It always comes back with a postcard and a diary page, and with luck a souvenir for the shelf. A few places are very hard to reach.'], f: [['Who', DISCORD + ' and a PepeGochi']], go: [['Open PepeGochi', 'gochi']], see: ['gochi', 'stamps'] },
    { id: 'quiz', n: 'Pond Quiz', i: 'brain', c: 'you', s: 'One question a day from your frog. 99 in total.', k: 'quiz question trivia knowledge keeper pytanie wiedza',
      t: ['Once your {gochi|PepeGochi} has hatched, the frog on your taskbar has a question for you every day. All of them are about Pepecoin and this site.', 'Right answers count for {stamps|stamps} and a ranking. All 99 and you are the Keeper of the Pond.'], f: [['Who', DISCORD + ' and a PepeGochi']], go: [['Open PepeGochi', 'gochi']] },
    { id: 'frogpost', n: 'Frog Post', i: 'frog-mail', c: 'you', s: 'Got a tip? Your frog brings the parcel.', k: 'frog post parcel tip received morning note paczka',
      t: ['When a PEP tip or a drop reaches your wallet, your {gochi|PepeGochi} stands on the taskbar with a small parcel. Click it to see who it is from. The PEP is already in your wallet, the frog only tells you.', 'Once a day it also has a short note: a move that waits for you, a new Gazette, today’s photo.'], f: [['Who', DISCORD + ', a PepeGochi and a linked wallet']], go: [['Open PepeGochi', 'gochi']], see: ['tips'] },

    // ------------------------------------------------------------------ pond life
    { id: 'lan', n: 'LAN Party', i: 'gif-085-still', c: 'pond', s: 'The chat. Say gm, somebody always answers.', k: 'chat talk lobby messages online gm community emotes gifs mention czat rozmowa',
      t: ['Where the pond lives. The green number on the icon is how many frens are online.',
        '<ul><li><b>@name</b> calls a fren (Discord players get a ping).</li><li>The frog button has Pepe emotes and GIFs.</li><li>⚔️ throws a challenge to the chat: Curling, Golf or Pond King.</li><li>📊 starts a {polls|poll}.</li><li>Tap a name for the {frencard|fren card}: Passport, tip, challenge.</li><li><b>Alerts</b> on top switches between all messages, only @mentions, and muted.</li><li>The <b>online</b> button shows who is here. Drag the bar at the bottom to make the chat taller.</li></ul>',
        'Messages stay for 24 hours and hold up to 200 characters. Wallet addresses are blocked in the chat, to keep scammers out. Be kind: mods can mute.'],
      f: [['Who', ANYONE + ', with a nickname']], go: [['Say gm', '#lan']], see: ['tips', 'groupdrops', 'polls'] },
    { id: 'frencard', n: 'Fren card', i: 'gif-080-still', c: 'pond', s: 'Tap a name in the chat: Passport, mention, tip, challenge.', k: 'fren card profile name tap member since mention karta frena',
      t: ['Every name with a ✓ is a fren logged on with Discord. Tap it and a small card opens: since when they are here, their {passport|Fren Passport}, <b>@ Mention</b>, <b>💚 Tip</b> and <b>⚔ Challenge</b>.', 'No tip button to press? Then that fren has not linked a wallet yet.', 'The little signs next to a name (🏆 🥌 👑 🔎 ⛳) are for {midnight|yesterday’s winners}.'], go: [['Open LAN Party', '#lan']], see: ['tips', 'challenge'] },
    { id: 'midnight', n: 'Midnight in the Pond', i: 'night-shift', c: 'pond', s: 'What happened yesterday, on one line over the chat.', k: 'midnight recap yesterday winners status champion of the day podsumowanie dnia',
      t: ['The 🌙 line on top of {lan|LAN Party}. Tap it for the whole card: the curling champ, the Pond King, the best guesser, the best golf round, the drop and how many new frogs came.', 'Yesterday’s winners wear a sign next to their name until midnight.'], go: [['Open LAN Party', '#lan']], see: ['leaders'] },
    { id: 'tips', n: 'Tip a fren in PEP', i: 'haze', c: 'pond', s: 'Send PEP to a fren right from the chat, with Haze Wallet.', k: 'tip tips tipping send pep pay haze thank napiwek wyslij',
      t: ['Tap a fren’s name and press 💚 Tip, or type <b>/tip @name 10 pepe</b> in the chat. Haze opens, you check it, you confirm. The PEP goes from your wallet straight to theirs. PondOS never holds it.', 'To <b>receive</b> tips, {hazelink|link your Haze wallet} once. A green ◇ next to a name means that fren can be tipped.'],
      f: [['Who', DISCORD + ' and a Haze wallet']], go: [['How to link Haze', 'hazehowto'], ['Open LAN Party', '#lan']], see: ['hazelink', 'groupdrops'] },
    { id: 'hazelink', n: 'How to link Haze', i: 'haze', c: 'pond', s: 'Link your wallet once and frens can tip you.', k: 'link linking connect haze wallet unlink linked jak polaczyc podlaczyc portfel haze',
      t: ['<ol><li>{logon|Log On} with Discord. Guests cannot link a wallet.</li><li>Open {#lan|LAN Party}. On top press <b>◇ Haze</b>, then <b>◇ Link Haze for tips</b>.</li><li>Press <b>Continue with Haze Wallet</b>. The Haze window opens right there.</li><li>No wallet yet? Press Create <b>in that window</b>. Have one? Unlock or Restore it there, not in a new tab. Then press Continue again.</li><li>Approve. Done.</li></ol>',
        '<b>Did it work?</b> A green ◇ shows next to your name in the chat, and you get a stamp. Nothing yet? Give it a minute, then close and open LAN Party.',
        '<b>Is it safe?</b> It shares only your public address. Linking cannot spend your PEP, and PondOS never asks for your keys. To undo it: ◇ Haze → Haze linked → Unlink wallet.'],
      f: [['Who', DISCORD]], go: [['Open LAN Party', '#lan'], ['Help file', 'hazehowto']], see: ['tips', 'haze', 'safety'] },
    { id: 'groupdrops', n: 'Community drops', i: 'gibup', c: 'pond', s: 'Frens handing out PEP in the chat: airdrops, trivia, say the word.', k: 'community drop airdrop trivia word group tips giveaway rozdanie',
      t: ['Any fren with a linked wallet can start one: press <b>🎁 Drop</b> on top of the chat.<ul><li><b>Airdrop</b>: press Join before the time is up. The host picks who may join: logged-on frens, or guests too. From 5 minutes to 12 hours.</li><li><b>Trivia</b>: answer the question with /answer.</li><li><b>Say the word</b>: be among the first to type it.</li></ul>',
        'In a hurry? Type <b>/airdrop 500 pepe 12h</b> in the chat and it starts at once, for logged-on frens with Haze. For a word: <b>/word ribbit 500 pepe 2h 5</b>.', 'A 🎁 next to the chat title means one is live. The host pays from their own wallet when the round is over.'], f: [['Who', DISCORD + ' and a linked Haze wallet. Guests can watch, and join the airdrops marked “guests welcome” with a PEP address']], go: [['Open LAN Party', '#lan']], see: ['tips'] },
    { id: 'polls', n: 'Polls', i: 'math', c: 'pond', s: 'Ask the pond a question. Pizza or tacos?', k: 'poll vote voting question ankieta glosowanie',
      t: ['In {lan|LAN Party} press 📊, write a question and two to four answers. {gazette|The Pond Gazette} has its own polls too. The big questions go to a {pondvote|Pond Vote}.'], f: [['Who', DISCORD + ' to start one']], go: [['Open LAN Party', '#lan']] },
    { id: 'pondvote', n: 'Pond Vote', i: 'frog-mail', c: 'pond', s: 'The big questions. A ballot in every Frog Mail, about three days to answer.', k: 'pond vote ballot referendum big question survey feedback results decide glosowanie referendum ankieta wyniki',
      t: ['When there is something important to ask, a letter with a ballot lands in everybody’s {gazette|Frog Mail}. The red number on the mailbox tells you. Pick your answer, or a few if the letter says so. You can change it until the end.',
        'Nobody sees the result before the end, not even me. Then everybody does. Your answer is not on the list? <b>Write me a letter</b> is right under the ballot.',
        '<b>One fren, one vote.</b> With Discord: an account older than the letter. As a guest: at least 3 PEP Drops before the letter, one vote per network. Fewer drops? Log on with Discord and you can vote right away. Guest votes are counted apart.',
        'Some letters have <b>a goal</b>, like “if 200 frens vote, the next drop gets extra PEP”. Every fren moves the bar by one, whatever you pick. Once you are in the day’s {drop|PEP Drop}, you see the bar there too.'],
      f: [['Who', 'Discord frens and regular guests'], ['Open for', 'About 3 days']], go: [['Open Frog Mail', 'pondvote']], see: ['letter', 'polls', 'notify'] },
    { id: 'spotted', n: 'PEP SPOTTED', i: 'mentioned', c: 'pond', s: 'Help the pond in 3 minutes: raids, daily votes, links worth a tip.', k: 'spotted raid mention x twitter reddit article vote votes coingecko coinmarketcap help promote link rajd glosuj',
      t: ['<b>Raids:</b> somebody wrote about Pepecoin. Open the link, like it, say something <i>of your own</i>, then press I raided. A raid is up for 24 hours.', '<b>Daily votes:</b> a few clicks on Capitoday, CoinMarketCap, CoinGecko and Blockspot.', '<b>Seen PEP in the wild?</b> Pin the link. Frens tip the best finds. Links from guests go live after a quick check.'],
      f: [['Who', ANYONE + ' (log on to pin)'], ['Votes reset', '00:00 UTC']], go: [['Help the pond', '#spotted']], see: ['tips', 'social'] },
    { id: 'frenarcade', n: 'PEPSTATION', i: 'pep-console', c: 'pond', on: function () { return ARCADE; }, s: 'An old console with browser games made by frens. Play them, tip the makers, add your own.', k: 'pepstation console playstation full screen community arcade contest game jam creators indie frens games submit send vote jury itch konkurs gry glosowanie zglos',
      t: ['Every game here was made by a fren. We play each one before it goes on the shelf. The game runs on <b>its creator’s own server</b>, PEPSTATION only gives it a screen. <b>These games are not ours</b> and we do not answer for what they do. A game that asks for a wallet, a seed phrase, a password or PEP is a scam: close it and press Report.',
        'Played something good? <b>Like it, or tip its creator</b> with {tips|Haze} or from any PEP wallet. You can sort the shelf by likes, by the newest or from A to Z. <b>Full screen</b> is one button away.',
        '<b>Made one yourself?</b> Pick an empty slot, paste the link, test it and send it. No files: our robot takes the picture by itself. Two games per fren. Guests can send too, but only a game with a Discord name behind it can win.'].concat(CONTEST ? ['<b>The January contest:</b> send your game by 26 January, frens vote from 27 to 29 January, winners on 30 January. The ballot comes to every Frog Mail: play a game for a minute and vote for it. You can vote for as many games as you want. Likes are a separate thing, just for fun.'] : []),
      f: [['Play or send a game', ANYONE]].concat(CONTEST ? [['Win', DISCORD]] : []).concat(CONTEST ? [['Times', 'UTC']] : []), go: [['Turn it on', '#frenarcade'], ['Read the rules', 'url:https://pepecoinhub.com/pepstation/']], see: ['tips', 'safety'] },
    { id: 'gazette', n: 'The Pond Gazette', find: 'Frog Mail', i: 'newspaper-still', c: 'pond', s: 'The pond’s own newspaper. About once a week in your Frog Mail.', k: 'gazette newspaper news frog mail newsletter issue archive gazeta poczta',
      t: ['Pond news, champions, records, letters from frens. The newspaper on the desktop says NEW and the mailbox in the corner lights up when a new one is out. Tap the issue number to open the archive.'], go: [['Read the latest', '#gazette']], see: ['letter', 'notify'] },
    { id: 'letter', n: 'Write a letter', i: 'frog-mail', c: 'pond', s: 'An idea, a wish or a bug? It goes straight to the builder.', k: 'letter contact feedback bug report idea suggestion editor support kontakt blad pomysl list',
      t: ['Half of what is here started as a fren’s idea. The best letters get printed in {gazette|The Pond Gazette}. Found a real bug? There is a stamp for that.', 'Never put a seed phrase or a password in a letter.'], go: [['Write', '#mail']], see: ['about'] },
    { id: 'tv', n: 'Pond TV', i: 'pond-tv', c: 'pond', s: 'Videos from the Pepecoin channel on an old CRT.', k: 'tv video youtube film watch telewizja', t: ['Flip the channels with CH ▲ ▼. The last channel is {ads|PEP-TV Ads}.'], go: [['Switch it on', '#tv']], see: ['ads'] },
    { id: 'ads', n: 'PEP-TV Ads', i: 'pep-tv-ads', c: 'pond', s: 'Fake late-night infomercials about real things in the pond.', k: 'ads commercials infomercial funny tape reklamy', t: ['The offers are jokes, the facts are not. A red dot means a tape you have not seen yet.'], go: [['Open the tapes', '#ads']] },
    { id: 'social', n: OS.X_ON ? 'Discord, Reddit, X' : 'Discord, Reddit', find: 'Discord', i: 'discord', c: 'pond', s: 'Where the rest of the Pepecoin community lives.', k: 'discord reddit twitter x social community official links r/pepecoin spolecznosc',
      t: [OS.X_ON ? 'The Pepecoin Discord, r/pepecoin on Reddit and @PepecoinNetwork on X. Say PondOS sent you.' : 'The Pepecoin Discord and r/pepecoin on Reddit. Say PondOS sent you.'], go: [['Discord', '#discord'], ['Reddit', '#reddit']].concat(OS.X_ON ? [['X', '#twitter']] : []), see: ['links'] },
    { id: 'shop', n: 'Official Store', i: 'shop-bag', c: 'pond', s: 'The official Pepecoin store: merch and a cold wallet card.', k: 'shop store merch buy tangem sklep koszulka', t: ['Run by the Pepecoin project, not by PondOS. It opens in a new tab.'], go: [['Go to the store', '#shop']] },
    { id: 'about', n: 'About me', i: 'night-shift', c: 'pond', s: 'Who builds this pond.', k: 'about byl author who made support donate autor', t: ['One anon, a lot of late nights, and frens with ideas. PondOS is a community site, not an official Pepecoin publication.'], go: [['Read it', '#tip']], see: ['letter'] },

    // ------------------------------------------------------------------ PEP: facts and tools
    { id: 'whatpep', a: 'A coin with its own blockchain, mined like Dogecoin. Not a token on Ethereum. That other frog is not us.', n: 'What is Pepecoin (PEP)?', i: 'pep-logo', c: 'pep', s: 'A mined coin with its own blockchain. Not a token on Ethereum.', k: 'what is pepecoin pep coin blockchain explain basics co to jest moneta',
      t: ['PEP is a proof-of-work coin, like Dogecoin or Litecoin, and it is mined together with them. It started on 30 January 2024 with no premine and no ICO: every PEP was mined.', 'It is <b>not</b> PEPE, the token on Ethereum. {which|Same frog family, very different thing.}'],
      f: [['Block', '10,000 PEP, about once a minute'], ['Supply', 'no cap, so inflation falls every year'], ['Address', 'starts with P']], go: [['Why PEP?', 'page:which-pepecoin#why-pep']], see: ['which', 'buy', 'mining'] },
    { id: 'which', n: 'Which frog is which?', i: 'glasses', c: 'pep', s: 'PEP, PEPE and PEPECOIN are three different things. Check before you buy.', k: 'is this pepe same as pepe pep pepe pepecoin difference wrong token erc20 kraken ticker roznica',
      t: ['PEP has its own chain and addresses that start with P. PEPE and PEPECOIN are tokens on Ethereum, with addresses that start with 0x. Exchanges list all three, so look at the ticker.'], go: [['See them side by side', 'page:which-pepecoin'], ['Not PEP (0x)', '#notpep']], see: ['buy'] },
    { id: 'buy', n: 'How to buy PEP', i: 'wrongpep', c: 'pep', s: 'Where PEP trades, step by step, without buying the wrong frog.', k: 'buy purchase exchange kraken mexc how gielda kupic jak kupic', t: ['The page lists the exchanges, the steps and the usual mistakes. Not financial advice, just directions.'], go: [['Open the guide', 'page:buy']], see: ['which', 'kraken', 'wallets'] },
    { id: 'kraken', n: 'Kraken', i: 'kraken-pond', c: 'pep', s: 'PEP on the Kraken exchange: the price page, one tap from the desktop.', k: 'kraken exchange buy sell trade price market usd eur gielda kupic sprzedac',
      t: ['The icon opens the PEP page on kraken.com in a new tab. Kraken lists three coins with a Pepe name, so check that the ticker says <b>PEP</b>.', 'Kraken is a company of its own and has nothing to do with PondOS. This is a link, not financial advice.'], go: [['Open Kraken', '#kraken']], see: ['which', 'buy', 'safety'] },
    { id: 'wallets', n: 'Wallets', i: 'zipper', c: 'pep', s: 'Where your PEP lives, from a browser wallet to a card in your pocket.', k: 'wallet store cold hardware tangem core coinomi address portfel adres', t: ['You need one to join a drop or get a tip. {haze|Haze Wallet} is the quickest, it runs in your browser. For bigger bags, look at a hardware card. Write your seed phrase on paper and show it to nobody.'], go: [['Compare wallets', 'page:wallets']], see: ['haze', 'addr', 'safety'] },
    { id: 'haze', n: 'HazeWallet', i: 'haze-folder', c: 'pep', s: 'The wallet behind PEP tips in the pond.', k: 'what is haze haze wallet lewisbong tips portfel hazewallet',
      t: ['A wallet that runs in your browser, built by lewisbong, a member of the team. It is a project of its own: your keys, your PEP and every payment you confirm live on the Haze side, never in PondOS.', 'Want tips from frens? {hazelink|Link it once}, it takes a minute. Trouble with the wallet itself? Ask Haze.'], go: [['How to link it', 'hazehowto'], ['Haze folder', '#haze']], see: ['hazelink', 'tips', 'wallets'] },
    { id: 'addr', n: 'AddressCheck.exe', i: 'pepe-search', c: 'pep', s: 'Paste an address, see if it is a real PEP one.', k: 'address check verify valid checksum sprawdz adres', t: ['It checks the spelling of an address before you send, right in your browser. It cannot tell you <i>whose</i> address it is.'], go: [['Check an address', '#addr']], see: ['safety'] },
    { id: 'mining', n: 'Mining', i: 'pickaxe', c: 'pep', s: 'One Scrypt machine, three coins: LTC, DOGE and PEP.', k: 'mining mine asic pool scrypt hashrate profit kopanie koparka merge', t: ['Which machines, which pools, where the payouts go, and a calculator for your own numbers.'], go: [['Mining guide', 'page:mining'], ['Scrypt family', 'page:scrypt-family']], see: ['miner'] },
    { id: 'price', a: 'I eat flies, I do not predict prices. But I can show you the chart.', n: 'Price', i: 'charts', c: 'pep', s: 'The live chart, and what a ×N would really take.', k: 'wen moon price chart market cap usd value lambo pump cena wykres kurs', t: ['The price in the taskbar comes from the same place. Click it for the story of the Legendary Laptop.', 'No predictions here. The frog does not know wen moon.'], go: [['Open the chart', 'page:price'], ['Legendary Laptop', 'laptop']], see: ['whatif'] },
    { id: 'whatif', n: 'What-if machine', i: 'p-eyes-still', c: 'pep', s: 'Your PEP at Dogecoin’s size. Math, not a promise.', k: 'calculator what if market cap doge compare kalkulator', t: ['Type how much you hold and pick a coin. It does the arithmetic and shows its work.'], go: [['Run the numbers', 'page:calculator']] },
    { id: 'whales', n: 'Whale watch', i: 'detective', c: 'pep', s: 'Who holds the PEP: the rich list, updated once a day.', k: 'who has the most biggest holder whale whales rich list holders top addresses wieloryb bogaci lista', t: ['How much the top 10, 100 and 1,000 addresses hold, and how that changes. An address is not a person: exchanges keep coins for many.'], go: [['Peek at the whales', 'page:rich-list']], see: ['network'] },
    { id: 'network', n: 'Network', i: 'night-shift', c: 'pep', s: 'Blocks, supply and addresses, day by day since the first one.', k: 'network blocks height supply addresses inflation siec bloki', t: ['A robot writes the numbers down every night. The Supply page explains why there is no cap and why inflation still falls.'], go: [['Read the logbook', 'page:network'], ['Supply', 'page:supply']] },
    { id: 'compare', n: 'PEP & DOGE', i: 'pepe-doge', c: 'pep', s: 'Same rules, ten years apart.', k: 'doge dogecoin compare porownanie', t: ['Supply, hashrate and price of both coins, lined up by age.'], go: [['Meet the bros', 'page:compare']] },
    { id: 'glossary', n: 'Glossary', i: 'brain', c: 'pep', s: 'Fren-to-English dictionary.', k: 'glossary words meaning wagmi dyor slownik', t: ['From AuxPoW to WAGMI, in plain words.'], go: [['Look it up', 'page:glossary']] },
    { id: 'links', n: 'Links', i: 'fren-chain', c: 'pep', s: 'Official sites, explorers, wallets and exchanges in one list.', k: 'links official explorer website press media mica linki', t: ['Also handy: the MiCA whitepaper page and the facts for media.'], go: [['All links', 'page:@links.html'], ['MiCA whitepaper', 'page:mica'], ['For media', 'page:@press.html']] },
    { id: 'laptop', n: 'Legendary Laptop', find: 'LaptopIndex.exe', i: 'gif-012-still', c: 'pep', s: 'The laptop that cost 40 million PEP, and what that is worth today.', k: 'laptop legend 40 million ath pizza', t: ['Every coin has its pizza. Ours is a laptop.'], go: [['See the price', 'laptop']] },
    { id: 'notpep', n: 'Not PEP (0x)', i: 'wrongpep', c: '', s: 'PEPE and PEPECOIN are not PEP. Here is why.', k: '', go: [['Open', '#notpep']], to: 'which' },
    { id: 'why', n: 'Why PEP?', i: 'pep-logo', c: '', s: 'Fair start, real people, receipts.', k: 'dlaczego', go: [['Read it', 'page:which-pepecoin#why-pep']], to: 'whatpep' },
    { id: 'family', n: 'Scrypt family', i: 'peaky', c: '', s: 'One miner, three coins: LTC, DOGE and PEP.', k: 'rodzina scrypt', go: [['Meet them', 'page:scrypt-family']], to: 'mining' },
    { id: 'supply', n: 'Supply', i: 'farmer', c: '', s: 'No cap, 10,000 PEP a block, and inflation that falls every year.', k: 'max maximum total how many coins podaz inflacja', go: [['Count the harvest', 'page:supply']], to: 'network' },
    { id: 'mica', n: 'MiCA whitepaper', i: 'serious', c: '', s: 'The EU paperwork of Pepecoin, in plain words.', k: '', go: [['Read it', 'page:mica']], to: 'links' },
    { id: 'media', n: 'For media', i: 'newspaper-still', c: '', s: 'Facts, sources and the logo for anyone writing about PEP.', k: 'press prasa', go: [['Open', 'page:@press.html']], to: 'links' },
    { id: 'serious', n: 'Serious edition', i: 'serious', c: '', s: 'The same facts, no memes.', k: 'powazna strona', go: [['Open', 'page:@']], to: 'internet' },
    { id: 'nerds', n: 'NERDS ONLY', i: 'nerds-folder', c: 'pep', s: 'Charts, whales, math and receipts in one folder.', k: 'nerds folder tools data facts', t: ['Price, whales, the what-if machine, wallets, mining and AddressCheck. Glasses recommended.'], go: [['Open the folder', '#nerds']] },
    { id: 'internet', n: 'Pond HQ', i: 'internet', c: 'pep', s: 'The big window. Everything that matters today, in one place.', k: 'pond hq headquarters internet home page browser main news today strona glowna centrum', t: ['On a computer: what’s new, what is on right now, the chat, and two rows of doors: Start here (the tour, this book, the chat, the Gazette, your frog, your desktop) and Games. The Discord button is at the top. Under it the facts about Pepecoin. (It used to be called Internet. It got promoted.)', 'Closed it by accident? Double-click Pond HQ. Prefer it without the frogs? The <b>Serious | Meme</b> switch in the taskbar shows the same facts in a suit.'], go: [['Open Pond HQ', '#home']], see: ['whatpep'] },

    // ------------------------------------------------------------------ desktop and settings
    { id: 'walls', n: 'Wallpapers', i: 'walls-folder', c: 'desk', s: 'Pick one from the folder. It stays up every time you come back.', k: 'wallpaper winter snow zima background desktop picture theme image tapeta tapety tlo pulpit',
      t: ['Open {#walls|Personalize} on the desktop, click a picture, done. PondOS remembers it in this browser, for guests too, every time you come back.', '<b>Pond’s pick</b> changes with the season. The <b>living sky</b> follows your clock: Pepe sets at 18:00 and the moon frog rises at 20:00. <b>Summer Pepe</b> and <b>Night Pepe</b> stay the same all year, no hats.' + (Date.now() >= new Date(2027, 0, 1).getTime() ? ' <b>Winter Pepe</b> has snow on the pines.' : ''), 'On a new phone or computer, pick again: the choice belongs to the browser.'], f: [['Who', ANYONE]], go: [['Open Wallpapers', '#walls']], see: ['paint', 'mydesk', 'dark'] },
    { id: 'news', a: 'Plenty. Titles first, tap one and it unfolds. The gossip is in LAN Party.', n: 'What’s new', i: 'news', c: 'desk', s: 'Everything that happened lately, titles first.', k: 'news new whats new updates announcements official team dev developers socials twitter reddit changelog today start panel where to start nowosci co nowego aktualnosci ogloszenia od czego zaczac',
      t: ['The panel at the top of the home screen. First the things of today, then the news: tap a title and the story unfolds, tap again and it folds back.', 'The buttons pick what you see. <b>Official</b>: what the Pepecoin team itself announced, on top for its first two days. <b>Socials</b>: posts from X and Reddit worth your time. Then the Gazette, PEP-TV and updates. <b>NEW</b> marks what came since your last visit. Every story has a Share button.', 'In your way? Press – and it stays folded, with a number when something new is in. The full list is in Start → Pond life.'], f: [['Who', ANYONE]], go: [['Open the news', 'news']], see: ['gazette', 'startmenu'] },
    { id: 'comfort', n: 'Comfort', i: 'sleep', c: 'desk', s: 'Calm mode and bigger icons.', k: 'comfort calm mode slow lag animation motion off bigger icons large size accessibility spokojny tryb animacje wieksze ikony muli wolno ladowanie',
      t: ['{comfort!|Personalize → Comfort}. Two switches, for guests too, remembered in this browser.', '<table class="pgd-tab"><tr><th>🧘 Calm mode</th><td>No falling dots, no burning fuse, no blinking. PondOS runs lighter on a slow phone. Games still move.</td></tr><tr><th>🔍 Bigger icons</th><td>Larger pictures and names on the desktop.</td></tr></table>'], f: [['Who', ANYONE]], go: [['Open Comfort', 'comfort']], see: ['mydesk', 'dark'] },
    { id: 'mydesk', n: 'My desktop icons', i: 'walls-folder', c: 'desk', s: 'Throw out what you never use, pin what you love.', k: 'order sort arrange move reorder kolejnosc przesun uloz desktop icons shortcut add remove hide restore favourites favorites pin personalize customize preset gamer nerd socials clean send to desktop pulpit ikony skrot dodaj usun ulubione personalizacja',
      t: ['It is your desktop, so you decide what stands on it. No account needed, PondOS remembers it in this browser.',
        '<table class="pgd-tab"><tr><th>Take one off</th><td>Drag it to the {bin|Recycle Bin}. Or right-click it (hold it on a phone) → Move to Recycle Bin.</td></tr><tr><th>Bring it back</th><td>Open the Recycle Bin → Restore.</td></tr><tr><th>Add one</th><td>Right-click almost anything in the {startmenu|Start menu} (hold it on a phone) → Send to desktop. Games, pages, charts, all of it.</td></tr><tr><th>↕ Change the order</th><td>Right-click an icon (hold it on a phone) → <b>Change the order…</b>, then drag the icons around. The others make room, <b>Done</b> saves it, <b>Original</b> puts them back the way they were. With a mouse there is a shortcut: drop an icon on top of another one and it takes that place.</td></tr><tr><th>⭐ Favourites</th><td>Same menu. Up to 8 stand in a row at the very top.</td></tr><tr><th>Ready-made desktops</th><td>{icons!|Personalize → Icons}: Classic, Gamer, Nerd, Socials or a Clean desk. Click one and you see it on your desktop first. <b>Keep it</b> saves it, <b>Go back</b> changes nothing.</td></tr></table>',
        'LAN Party, this guide, Personalize and the Recycle Bin always stay, so nobody gets lost. Whatever you take off is still in the Start menu.'], f: [['Who', ANYONE]], go: [['Choose my icons', 'icons']], see: ['paint', 'walls', 'startmenu'] },
    { id: 'paint', n: 'Colours of the windows', i: 'walls-folder', c: 'desk', s: 'Purple, terminal green, cherry. Same pond, new paint.', k: 'colour color colours theme scheme skin paint purple terminal green moon campfire cola dragonfly mud personalize kolor kolory motyw okna wyglad',
      t: ['{colours!|Personalize → Colours}. Click a little window and all the big ones follow: title bars, buttons, the taskbar and the Start menu.', 'Every paint has a light and a {dark|dark} version. <b>Night Terminal</b> and <b>Campfire</b> switch the dark windows on by themselves, the 🌙 / ☀️ button still works. Games keep their own colours.'], f: [['Who', ANYONE]], go: [['Pick a colour', 'colours']], see: ['walls', 'dark', 'mydesk'] },
    { id: 'startmenu', n: 'Start menu', i: 'pep-logo', c: 'desk', s: 'Everything in PondOS, one frog button away.', k: 'start menu button settings shut down programs menu start ustawienia przycisk',
      t: ['The frog in the bottom left corner. From top to bottom:',
        '<table class="pgd-tab"><tr><th>You</th><td>Log On, your {passport|Fren Passport}' + (PEPMAS ? ' and the drop of the day' : ' and the Welcome window') + '</td></tr><tr><th>Play with frens</th><td>Curling, Golf, Pond King, Pepe Guesser, FROGAGEDDON, PEPaint, board games</td></tr><tr><th>Arcade (solo)</th><td>games for one, and PepeGochi</td></tr><tr><th>Pond life</th><td>LAN Party, Gazette, Bulletin, PEP Spotted, LEADERS</td></tr><tr><th>Frog Mail</th><td>{gazette|The Pond Gazette} and your letters to me</td></tr><tr><th>PEP</th><td>three groups with the facts: understand it, buy and store it, numbers and charts. Then links and press</td></tr><tr><th>Help</th><td>this guide, {find|Find}, tips, About me</td></tr><tr><th>Settings</th><td>{walls|Wallpaper}, {paint|colours}, {mydesk|desktop icons}, {notify|Notifications}, {dark|light or dark}</td></tr><tr><th>Shut down</th><td>Touch grass, or Restart and watch the old start-up screen</td></tr></table>'], see: ['corner', 'windows'] },
    { id: 'corner', n: 'The icons by the clock', i: 'alarm-still', c: 'desk', s: 'Shield, bulb, mailbox, green dot: what they all do.', k: 'tray taskbar corner icons shield bulb mailbox clock price counter serious meme switch ikonki pasek zegar',
      t: ['Bottom right, next to the clock. All of them can be clicked. On a phone a few are hidden to save space.',
        '<table class="pgd-tab"><tr><th>🛡️</th><td>Security Center: how not to get scammed</td></tr><tr><th>💡</th><td>{tipsbulb|Did you know?} It glows when there is a new tip</td></tr><tr><th>Mailbox</th><td>{gazette|The Pond Gazette}. A red number means you have not read it yet</td></tr><tr><th>Green dot</th><td>how many frens are online. Opens {lan|LAN Party}</td></tr><tr><th>👤</th><td>{logon|Log On} or log off</td></tr><tr><th>PEP $…</th><td>the live price. Opens the {laptop|Legendary Laptop}</td></tr><tr><th>Frogs visited</th><td>an old-school visitor counter</td></tr><tr><th>Serious | Meme</th><td>the same facts without the frogs, and back</td></tr><tr><th>🌙 / ☀️</th><td>{dark|dark or light windows}</td></tr><tr><th>The clock</th><td>the date, with a few facts about the chain</td></tr><tr><th>Green bar</th><td>at the very end: show the desktop</td></tr></table>'], see: ['startmenu', 'windows'] },
    { id: 'notify', n: 'Notifications', i: 'alarm-still', c: 'desk', s: 'A ping when it is your turn, even with PondOS closed.', k: 'notifications push alerts ping phone bell turn on off powiadomienia wlaczyc dzwonek',
      t: ['<ol><li>Open <b>Start → Settings → {notify!|Notifications}</b>.</li><li>Press <b>Turn notifications ON</b> and say yes when your browser asks.</li><li>Tick what is worth a ping. Changes save at once. There is a test button too.</li></ol>',
        'You can choose from: somebody @mentions you, announcements from me, a new Gazette, your matches (your rival moved, you lost or kept the crown), and PEP tips you receive.',
        '<b>iPhone and iPad:</b> {install|install PondOS} first, it only works from there (iOS 16.4 or newer).<br><b>Blocked it by accident?</b> On a computer click the padlock by the address, on a phone look in Settings → Apps → your browser → Notifications.',
        'It counts for this device only. Turn it off in the same window.'],
      f: [['Who', ANYONE + '. @mentions and tips need Discord']], go: [['Open Notifications', 'notify']], see: ['install', 'lan'] },
    { id: 'install', n: 'Install PondOS (phone and PC)', i: 'phone', c: 'desk', s: 'Put it on your phone or computer. It opens like a real app.', k: 'install app download phone computer pc windows mac laptop iphone ios ipad android chrome edge safari pwa home screen mobile aplikacja telefon komputer zainstaluj instalacja pobierz',
      t: ['Same PondOS, with its own icon and its own window, no address bar in the way. It installs from the browser, no app store.',
        '<table class="pgd-tab"><tr><th>Android</th><td>Chrome → menu ⋮ → Add to Home screen → Install.</td></tr><tr><th>iPhone, iPad</th><td>Safari → Share → Add to Home Screen.</td></tr><tr><th>Computer</th><td>Chrome or Edge → the install icon at the right end of the address bar. Not there? In Chrome: menu ⋮ → Cast, save, and share → Install PondOS 98.</td></tr></table>',
        'Then switch on {notify|notifications} and the pond can ping you when it is your turn.'],
      f: [['Who', ANYONE], ['Cost', 'free']], go: [['Notifications', 'notify']], see: ['notify'] },
    { id: 'dark', n: 'Light or dark windows', i: 'sleep', c: 'desk', s: 'Easier on the eyes at 3 AM.', k: 'dark mode light theme night ciemny jasny tryb', t: ['The 🌙 / ☀️ button in the taskbar, or Start → Settings. The wallpaper is a separate choice.'], go: [['Switch now', 'theme']], see: ['paint', 'walls'] },
    { id: 'windows', n: 'Windows, icons, taskbar', i: 'laptop', c: 'desk', s: 'Drag, minimize, right-click. It works like 1998.', k: 'resize size stretch bigger smaller rozmiar rozciagnij window taskbar start menu icons move minimize maximize right click screensaver desktop okno pasek ikony',
      t: ['<ul><li>With a mouse, icons open with a double-click. On a phone, one tap.</li><li>The big windows have a menu: File, View, Receipts (the sources) and Help.</li><li>Drag a window by its title bar, double-click the bar for full screen.</li><li><b>Make a window bigger or smaller:</b> on a computer pull any edge or corner. It remembers its size. Double-click the edge and the normal size is back.</li><li>Move the icons where you like them. Right-click → Line up icons puts them back. {mydesk|Pick your own icons and their order} too.</li><li>Click the empty wallpaper and all windows step aside. So does the green bar at the very end of the taskbar.</li><li>The clock, the price and the 💡 in the corner can all be clicked.</li><li>Leave it alone for two minutes and the screensaver starts.</li></ul>'], see: ['startmenu', 'corner', 'walls'] },
    { id: 'tipsbulb', n: 'Did you know?', i: 'gif-071-still', c: 'desk', s: 'One small thing about the pond at a time.', k: 'tip of the day bulb hints did you know zarowka ciekawostki', t: ['The 💡 in the corner glows when there is a tip you have not read.'], go: [['Show me one', 'tipsapp']] },
    { id: 'bin', n: 'Recycle Bin', i: 'recycle-bin', c: 'desk', s: 'Paper hands and other rubbish. Mostly.', k: 'bin trash recycle paper hands kosz', t: ['Most frogs never look inside. The {mydesk|icons you throw away} land here too, with a Restore button.'], go: [['Look inside', '#bin']] },
    { id: 'bug', a: 'Something broke? I did not touch it. Write to Byl, he reads everything.', n: 'Report a bug', i: 'stop', c: 'desk', s: 'Something broken? Tell me, I read everything.', k: 'game not work doesnt crash frozen bug report problem broken error not working fix blad zglos nie dziala problem',
      t: ['<b>The fast way:</b> {#lan|LAN Party} → ◇ Haze → <b>?</b> → 🐞 Report a problem. It adds your nick and browser by itself.', '<b>The classic way:</b> {#mail|write a letter}. Say what happened, and on which phone or computer.', '<b>A wrong number or fact about PEP?</b> In the menu of any big window: Receipts → Report a mistake.', 'A real bug can earn you the Bug Hunter {stamps|stamp}. Never send a seed phrase or a password, not even in a bug report.'], go: [['Write a letter', '#mail'], ['Open LAN Party', '#lan']], see: ['letter'] },
    { id: 'privacy', n: 'Cookies and privacy', i: 'serious', c: 'desk', s: 'No cookies, no trackers, no ad networks.', k: 'cookies privacy data tracking gdpr rodo prywatnosc ciasteczka', t: ['PondOS keeps small things like your wallpaper in your own browser. Games and the chat keep what they need to work, and the privacy page says exactly what.'], go: [['Read the privacy page', 'url:../games/privacy.html']] }
  ];
  E = E.filter(function (e) { return !e.on || e.on(); });
  var BY = {}; E.forEach(function (e) { BY[e.id] = e; });
  var norm = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l'); };
  var plain = function (h) { return String(h).replace(/\{[#a-z0-9]+!?\|([^}]*)\}/g, '$1').replace(/<[^>]+>/g, ' '); };
  E.forEach(function (e) { e.hay = norm(e.n + ' ' + e.s + ' ' + (e.k || '')); e.deep = norm(plain((e.t || []).concat((e.f || []).map(function (x) { return x.join(' '); })).join(' '))); });
  var pic = function (e) { return e.pic || OS.ico(e.i); };
  var links = function (h) { return h.replace(/\{(#[a-z]+|[a-z0-9]+!)\|([^}]*)\}/g, function (m, k, w) { return '<button type="button" class="pgd-link" data-go="' + k.replace('!', '') + '">' + w + '</button>'; }).replace(/\{([a-z0-9]+)\|([^}]*)\}/g, function (m, id, w) { return BY[id] ? '<button type="button" class="pgd-link" data-e="' + id + '">' + w + '</button>' : w; }); };
  // for Find: name (as Find knows it) -> its entry; entries Find does not know become results that open the guide
  function guideEntries() { return E.map(function (e) { return { id: e.id, name: e.n, find: e.find || e.n, desc: e.s, kw: e.k || '', pic: pic(e), icon: e.i, to: e.to || e.id, go: (e.go || [])[0] }; }); }

  // ---------- a question in, one answer out: your frog (Ask me…) and Find ----------
  // No AI and no server: it picks the page or the quick answer whose words fit best, and says nothing when nothing fits.
  var toWords = function (t) { return norm(t).replace(/['\u2019]/g, '').split(/[^a-z0-9]+/).filter(Boolean); };
  // words that make a question a question; they only break a tie
  var SMALL = {}; toWords('a an and any anyone are am at be by can could did do does for from get go going got has have here hey how i id if im in into is it its ive let me mean my of off on or our out please pls should show so some someone somebody something tell that the there these they thing things this to u us use using want wanna was we were what whats when where wheres which who whos why will with work works would you your about give make put know find see one many play playing next then ' +
    'jak co to jest sa czy gdzie kiedy dlaczego czemu kto ktory moge mozna mam mi moj moja moje sie na w we z ze i o u za dla po od zagrac grac gram chce zrobic dostac znalezc dziala tu ten ta').forEach(function (w) { SMALL[w] = 1; });
  // cards = card, tipping = tip: the same word with another tail
  var stem = function (w) { if (/^friends?$/.test(w)) return 'fren'; return w.length < 4 ? w : w.replace(/(?:ies)$/, 'y').replace(/([^s])s$/, '$1').replace(/(..)(?:pp)?ing$/, function (m, a) { return m.indexOf('pping') > 0 ? a + 'p' : a; }); };
  // one letter wrong, missing, extra or swapped
  var typo = function (a, b) {
    if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
    var i = 0, j = 0; while (i < a.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    var x = a.slice(i, a.length - j), y = b.slice(i, b.length - j); return x.length <= 1 && y.length <= 1 || x.length === 2 && y.length === 2 && x[0] === y[1] && x[1] === y[0];
  };
  var fits = function (w, list) {
    var best = 0, sw = stem(w);
    list.forEach(function (t) { var m = t === w ? 1 : stem(t) === sw ? .95 : w.length >= 4 && t.indexOf(w) === 0 ? .7 : t.length >= 5 && w.indexOf(t) === 0 ? .7 : typo(w, t) ? .6 : 0; if (m > best) best = m; });
    return best;
  };
  var BOOK = null;
  function book() {
    if (BOOK) return BOOK;
    var L = E.map(function (e) { return { id: e.id, name: e.n, text: e.a || e.s, pic: pic(e), go: e.ag || e.go || [], w: [toWords(e.n), toWords(e.k || ''), toWords(e.s)] }; });
    HOW.forEach(function (r) {
      if (!r[4] || !r[2]) return;
      var e = BY[r[4]];
      L.push({ id: e.id, name: r[0], text: plain(r[1].replace(/ ?\{[a-z0-9]+\|(?:More|Step by step)\}\./, '')).trim(), pic: pic(e), go: e.go || [], how: true, w: [toWords(r[0]), toWords(r[3]), []] });
    });
    return (BOOK = L);
  }
  // { id, name, text, pic, go: [[button, where]], also: [{ id, name }], asked: it was a question, not a name } or null
  function guideAnswer(q) {
    var L = book(), all = toWords(q).slice(0, 24), big = all.filter(function (w) { return !SMALL[w]; }), use = big.length ? big : all;
    if (!use.length) return null;
    var weight = {}, total = 0, phrases = [];
    // two words that stand together in the question and on the page
    all.forEach(function (w, i) { if (i && !(SMALL[w] && SMALL[all[i - 1]])) phrases.push(' ' + all[i - 1] + ' ' + w + ' '); });
    use.forEach(function (w) { if (weight[w]) return; var n = L.filter(function (x) { return x.w.some(function (l) { return fits(w, l) > .65; }); }).length; weight[w] = Math.log((L.length + 1) / (n + .5)); total += weight[w]; });
    var hits = L.map(function (x, i) {
      var sum = 0, got = 0;
      Object.keys(weight).forEach(function (w) { var m = Math.max(3 * fits(w, x.w[0]), 2.4 * fits(w, x.w[1]), 1.2 * fits(w, x.w[2])); sum += weight[w] * m; if (m) got += weight[w] * (m > 1.2 ? 1 : .5); });
      phrases.forEach(function (ph) { if ((' ' + x.w[1].join(' ') + ' ').indexOf(ph) >= 0) sum += 3; });
      if (big.length) all.forEach(function (w) { if (SMALL[w] && (x.w[0].indexOf(w) >= 0 || x.w[1].indexOf(w) >= 0)) sum += .15; });
      // a short name that is all there is to the question beats a long one that happens to have the word
      sum += 1.2 * use.filter(function (w) { return fits(w, x.w[0]) > .9; }).length / Math.max(1, x.w[0].filter(function (w) { return !SMALL[w]; }).length) - (x.how && all.length < 2 ? 2 : 0);
      return { x: x, s: sum * (got / total), c: got / total, i: i };
    }).filter(function (h) { return h.c >= (big.length ? .55 : .99); }).sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    if (!hits.length) return null;
    var top = hits[0].x, seen = {}; seen[top.id] = 1;
    return { id: top.id, name: top.name, text: top.text, pic: top.pic, how: !!top.how, asked: big.length < all.length, go: top.go.slice(0, 2),
      also: hits.slice(1).filter(function (h) { if (seen[h.x.id] || h.s < hits[0].s * .45) return false; seen[h.x.id] = 1; return true; }).slice(0, 3).map(function (h) { return { id: h.x.id, name: BY[h.x.id].n }; }) };
  }
  // the first questions, ready to press
  var ASK = ['Where do I start?', 'How do I get free PEP?', 'What’s new today?'];

  // the frog on the throne right now, by name; without an answer it stays "the Pond King"
  function nameKing(box) {
    var spot = box.querySelector('.pgd-king'); if (!spot) return;
    var tk = null; try { tk = localStorage.getItem('pk-token') || null; } catch (e) {}
    OS.rpc('gry_pk_state', { p_token: tk }).then(function (st) { var k = st && st.king; if (k && k.nick) spot.textContent = k.you ? 'every fren who wants your crown' : k.nick; }, function () {});
  }
  // the first page: a cover with the picture of the season, the welcome, what is on right now, and six doors into the book
  function home(e) {
    var card = function (id, t, d) { var x = BY[id]; return x ? '<button type="button" class="pgd-card" data-e="' + id + '"><img src="' + pic(x) + '" alt=""><span><b>' + t + '</b><small>' + d + '</small></span></button>' : ''; };
    var now = [card('drop', 'Pepmas Drop', EVE ? 'Today: 250,000 PEP' : 'Free PEP, every day'), card('nye', 'Frog Year’s Eve', 'Fireworks at midnight'), card('pepmas', 'What is Pepmas?', 'December in the pond'),
      card('pepboy', 'PEP Boy 98', BOYOUT ? '9999 games in 1' : 'A present for you'), card('book', 'Free ebooks', 'Until 26 December')].filter(Boolean).slice(0, 4);
    // a quiet week: today's games stand in
    if (now.length < 3) now.push(card('guesser', 'Pepe Guesser', 'Today’s photo is up'), card('golf', 'Pond Golf', '3 fresh holes'));
    now = now.join('');
    return '<div class="pgd-cover"><img src="img/gm-041.webp" alt="Pepe waving hello" width="320" height="213"><div><small>The Great Book of Pond Awareness</small><h3>' + e.n + '</h3><p>' + e.s + '</p></div></div>' +
      '<div class="pgd-hi"><p class="pgd-lead">' + links(e.t[0]) + '</p><p>' + links(e.t[1]) + '</p><p>' + links(e.t[2]) + '</p></div>' +
      '<h4 class="pgd-sec">On right now</h4><div class="pgd-cards">' + now + '</div>' +
      '<h4 class="pgd-sec">Where to, fren?</h4><div class="pgd-cards">' +
        card('howto', 'How do I…?', 'Quick answers') + card('daily', 'Every day', 'What is new and when') + card('challenge', 'Play with frens', 'Pick a fren, pick a game') +
        card('gochi', 'Your own frog', 'Feed it. It remembers') + card('freepep', 'Free PEP', 'Every honest way') + card('secrets', 'Secrets', 'Shhh') + '</div>' +
      '<div class="pgd-letter"><img src="' + OS.ico('frog-mail') + '" alt=""><p>' + e.t[3] + '</p><button type="button" class="app-btn" data-go="#mail">✏️ Write to me</button><button type="button" class="app-btn go" data-go="#lan">💬 Say gm</button></div>';
  }
  function guideApp(id) {
    var A = OS.openApp('guide', 'Pond Guide - the Great Book of Pond Awareness', 'guide', function (A) {
      A.body.innerHTML = '<div class="pgd-top"><input type="search" class="ac-in pgd-q" placeholder="What are you looking for?" aria-label="Search the guide" autocomplete="off" spellcheck="false">' +
        '<div class="tabs98 pgd-by" role="tablist" aria-label="Sort the contents"><button type="button" role="tab" data-by="topic">By topic</button><button type="button" role="tab" data-by="az">A–Z</button></div></div>' +
        '<div class="pgd"><nav class="pgd-toc" aria-label="Contents"></nav><article class="pgd-art" tabindex="-1" aria-live="polite"></article></div>';
      var box = A.body.querySelector('.pgd'), toc = A.body.querySelector('.pgd-toc'), art = A.body.querySelector('.pgd-art'), q = A.body.querySelector('.pgd-q'), by = 'topic', cur = '';
      try { by = localStorage.getItem('pondos-guide-by') === 'az' ? 'az' : 'topic'; } catch (e) {}
      var book = E.filter(function (e) { return e.t; });
      var item = function (e) { return '<li><button type="button" data-e="' + e.id + '"' + (e.id === cur ? ' aria-current="true"' : '') + '><img src="' + pic(e) + '" alt="" loading="lazy"><span>' + OS.esc(e.n) + '</span></button></li>'; };
      var contents = function () {
        var w = norm(q.value).split(/\s+/).filter(Boolean), hit = book;
        if (w.length) {
          hit = book.filter(function (e) { return w.every(function (x) { return e.hay.indexOf(x) >= 0; }); });
          var more = book.filter(function (e) { return hit.indexOf(e) < 0 && w.every(function (x) { return e.hay.indexOf(x) >= 0 || e.deep.indexOf(x) >= 0; }); });
          toc.innerHTML = (hit.length ? '<ul>' + hit.map(item).join('') + '</ul>' : '') + (more.length ? '<h4>Also mentioned in</h4><ul>' + more.map(item).join('') + '</ul>' : '') +
            (hit.length || more.length ? '' : '<p class="pgd-none">Nothing about that yet. Ask in <button type="button" class="pgd-link" data-go="#lan">LAN Party</button>, frens know everything.</p>');
          return hit.concat(more);
        }
        var name = function (e) { return norm(e.n).replace(/^the /, ''); };
        if (by === 'az') { var last = ''; toc.innerHTML = '<ul>' + book.slice().sort(function (a, b) { return name(a) < name(b) ? -1 : 1; }).map(function (e) { var l = name(e).charAt(0).toUpperCase(), h = l !== last ? '</ul><h4>' + l + '</h4><ul>' : ''; last = l; return h + item(e); }).join('') + '</ul>'; }
        else toc.innerHTML = TOPICS.map(function (t) { return '<h4>' + t[1] + '</h4><ul>' + book.filter(function (e) { return e.c === t[0]; }).map(item).join('') + '</ul>'; }).join('');
        A.body.querySelectorAll('[data-by]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-by') === by)); });
        return book;
      };
      A.show = function (id) {
        var e = BY[id] && BY[id].to ? BY[BY[id].to] : BY[id]; if (!e) return;
        cur = e.id;
        art.classList.toggle('is-home', !!e.home);
        art.innerHTML = e.home ? '<button type="button" class="app-btn pgd-back">☰ Contents</button>' + home(e) : '<button type="button" class="app-btn pgd-back">☰ Contents</button><div class="pgd-h"><img src="' + pic(e) + '" alt=""><div><h3>' + OS.esc(e.n) + '</h3><p>' + OS.esc(e.s) + '</p></div></div>' +
          e.t.map(function (p) { p = links(p); return /^<(ul|ol|table)/.test(p) ? p : /<(ul|ol)>/.test(p) ? '<p>' + p.replace(/<(ul|ol)>/, '</p><$1>') : '<p>' + p + '</p>'; }).join('') +
          (e.f ? '<dl class="pgd-facts">' + e.f.map(function (x) { return '<dt>' + OS.esc(x[0]) + '</dt><dd>' + OS.esc(x[1]) + '</dd>'; }).join('') + '</dl>' : '') +
          (e.go ? '<div class="pgd-go">' + e.go.map(function (g, i) { return '<button type="button" class="app-btn' + (i ? '' : ' go') + '" data-go="' + OS.esc(g[1]) + '">' + OS.esc(g[0]) + '</button>'; }).join('') + '</div>' : '') +
          (e.see ? '<p class="pgd-see">See also: ' + e.see.filter(function (x) { return BY[x]; }).map(function (x) { return links('{' + x + '|' + OS.esc(BY[x].n) + '}'); }).join(', ') + '</p>' : '');
        art.scrollTop = 0;
        nameKing(art);
        toc.querySelectorAll('[data-e]').forEach(function (b) { if (b.getAttribute('data-e') === cur) { b.setAttribute('aria-current', 'true'); b.scrollIntoView({ block: 'nearest' }); } else b.removeAttribute('aria-current'); });
        box.classList.add('is-art');   // a phone shows the contents or one page, not both
      };
      A.body.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-e], [data-go], .pgd-back, [data-by]'); if (!b || !A.body.contains(b)) return;
        if (b.classList.contains('pgd-back')) { box.classList.remove('is-art'); return; }
        if (b.hasAttribute('data-by')) { by = b.getAttribute('data-by'); try { localStorage.setItem('pondos-guide-by', by); } catch (e) {} q.value = ''; box.classList.remove('is-art'); contents(); return; }
        if (b.hasAttribute('data-go')) OS.openAny(b.getAttribute('data-go')); else A.show(b.getAttribute('data-e'));
      });
      q.addEventListener('input', function () { box.classList.remove('is-art'); contents(); });
      q.addEventListener('keydown', function (ev) { if (ev.key !== 'Enter') return; ev.preventDefault(); var h = contents(); if (q.value.trim() && h.length) A.show(h[0].id); });
      contents(); A.show('new');
    }, 900);
    if (typeof id === 'string' && id) A.show(id);
    return A;
  }
    return { guideApp: guideApp, guideEntries: guideEntries, guideAnswer: guideAnswer, guideAsk: ASK };
  };
})();
