-- The Pond Gazette No. 17, Christmas edition (owner, 2026-12-16).
-- Row 31 was the Day 14 leaflet draft. It becomes a regular, numbered issue (No. 17, since leaflets are not counted).
-- Front page: the Scrypt Family Giveaway (Dogecoin Tricks by chromatic) + the new daily record, 261 frens on Day 14.
-- Numbers checked in the database on 2026-12-16: Day 14 (slot 2026-12-15) 261 entries, previous record 234 (Day 13),
-- 638 different frens, 225,750 PEP paid. Publishing sets published_at, which sends the "Gazette No. 17 is out" push.
update games.gazette_issues set
 edition = 'Christmas edition',
 title = 'Christmas edition: a record 261 frens, and 16 free books for the Scrypt family 📚🐸',
 foot = 'Two records in two days and books under the tree. Happy Pepmas, frens! 🎄🐸 The Editor',
 blocks = $json$[
  {"style": "breaking", "kicker": "FRONT PAGE · CHRISTMAS EDITION",
   "img": "dogecoin-tricks.jpg", "alt": "Dogecoin Tricks book cover",
   "heading": "🎄 A new record, and books under the tree",
   "body": "Frens. FRENS. **261 frogs** joined yesterday's Pepmas drop. That's a **brand-new record**, and it beat the record from the day before (234). Two records in two days. The Editor had to sit down. 🐸🔥\n\nAnd Pepmas just got a real gift on top: **Dogecoin Tricks** by **chromatic**, a Dogecoin Core developer, is up for grabs. **16 free ebooks**, 2 for every Scrypt community: LTC, DOGE, PEP, BELLS, LKY, JKC, DINGO and SHIC. 📚\n- Pick your favorite Scrypt coin and say why. **30 seconds**, no wallet needed\n- Share your own link: every new fren who enters through it gives you **+1 ticket** (up to +5)\n- Joined a Pepmas drop? Tick the 📚 box in the drop for **1 extra book**, just for Pepmas frens\n\nEntries until **25 December, 8 PM Los Angeles time**. Then Pepecoin block **#1,351,100** picks the winners, and anyone can check it.",
   "btns": [{"go": "url", "url": "https://pepecoinhub.com/scrypt/", "label": "Enter in 30 seconds"},
            {"go": "url", "url": "https://pepecoinhub.com/pepmas/15", "label": "Grab today's share"}]},

  {"style": "story", "kicker": "DAY 14 · NEW RECORD",
   "img": "fren-bus.webp", "alt": "A bus full of frogs",
   "heading": "261 frens. The pond keeps getting louder",
   "body": "Look at this climb, frens:\n- **Day 1:** 94 frens\n- **Day 7:** 203\n- **Day 11:** 216\n- **Day 13:** 234 (record)\n- **Day 14:** **261** (new record) 🏆\n\nThat's **2.8x more frogs** than on Day 1. **30,100 PEP** split equally: **~115.3 PEP each**.\n\n✅ **Delivered!** All 261 frens got their share. [See the transaction](https://pepeblocks.com/tx/72dfde0c911a6e126fee778431b2edb28e27be2ae3dea35011a2405d2dce460d)\n\n**179 frens** from Day 13 came straight back, and **52 brand-new frogs** hopped in for the first time. **32 frens** haven't missed a single day. Fourteen out of fourteen. 🫡",
   "btns": [{"go": "url", "url": "https://pepecoinhub.com/pepmas/15", "label": "Join Day 15 (32,250 PEP)"}]},

  {"style": "story", "kicker": "WHY THE EDITOR IS EXCITED",
   "img": "pepmas-santa.webp", "alt": "Pepe in a Santa hat",
   "heading": "One algorithm, one big family",
   "body": "Litecoin, Dogecoin, Pepecoin, Bellscoin, Luckycoin, Junkcoin, Dingocoin and Shibacoin all run on **Scrypt**. Same proof of work, same miners, and plenty of them are merge-mined together. Different coins, one family. 🐸🐕⛏️\n\nSo when a **Dogecoin Core developer** wrote a book of **101 tools, tips and techniques**, it felt right to share it with the whole family, not just one corner of it. Huge thanks to **chromatic** for the books. 💚\n\nCan't wait for the draw? The book page has a **free 10-trick preview**, and you can get the full PDF with DOGE or PEP.",
   "btns": [{"go": "url", "url": "https://ifdogethenwow.com/books/dogecoin-tricks/", "label": "Free preview ↗"},
            {"go": "url", "url": "https://pepecoinhub.com/scrypt/", "label": "Enter the giveaway"}]},

  {"style": "letters", "kicker": "FUN FACT",
   "heading": "Halfway to Pepmas Eve",
   "body": "Day 14 closed week two. The share per fren dipped a hair (from ~119.4 to ~115.3 PEP) because the pond got busier, which the Editor counts as the best kind of problem.\n\nNext week the pools keep climbing, all the way to **49,450 PEP** on Pepmas Eve (24 December). Set a reminder, frens. 🐸⏰"},

  {"style": "notes", "kicker": "THE POND IN NUMBERS",
   "body": "- **638 different frens** in 14 Pepmas days\n- **225,750 PEP** handed out so far\n- **261 frens** in one day: the new record\n- **16 free books** waiting for the Scrypt family, plus **1** just for Pepmas frens\n- **29** Pepe Guesser players, **16** curling duels, **90** chat messages, **2** Pepegochis adopted"},

  {"style": "notes", "kicker": "NEW HERE? JOIN PEPMAS IN 2 MINUTES",
   "body": "- **Get a PEP wallet** (Haze Wallet works right in the browser) and copy your address. It starts with **P** (not 0x).\n- **Open pepecoinhub.com/pepmas/15**, click the gift → **Grab my share**, paste your address, press **Join**. Once a day.\n- At midnight (Warsaw time) the pool is split equally and sent to everyone who joined.\n\n🔒 You only ever paste an address. Nobody here asks for a seed phrase or a password. Ever.",
   "btns": [{"go": "url", "url": "https://pepecoinhub.com/meme/wallets.html", "label": "Pick a wallet"}]}
 ]$json$::jsonb,
 published_at = now(), updated_at = now()
where num = 31 and published_at is null;

select num, edition, title, published_at from games.gazette_issues where num = 31;
