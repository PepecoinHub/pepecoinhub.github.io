-- The Pond Gazette No. 18: Pepmas day 1 report. A DRAFT (published_at null): open it in
-- PondOS → Frog Mail → 📰 Newsroom → No. 18 → preview → Publish (the push goes out on Publish).
-- Numbers from the database, day 1 = 2 December 2026, 00:00–24:00 Warsaw time.
insert into games.gazette_issues (num, title, edition, foot, blocks, published_at, created_at, updated_at)
values (18,
 'Pepmas day 1: 94 frens, 2,150 PEP, and the Editor got destroyed at curling',
 'Pepmas daily',
 '94 frens on day one. Let''s make it 940. 🎄🐸 The Editor',
 $json$[
  {"style": "breaking", "kicker": "Pepmas · day 1 report", "imgSize": "wide",
   "img": "pepmas-santa.webp", "alt": "Pepe in a Santa hat",
   "heading": "🎁 94 frens. 2,150 PEP. Day one is in the books.",
   "body": "The first Pepmas Drop is done, frens, and it went better than the Editor's eggnog-soaked brain expected:\n- **94 frens** joined, from **94 different networks**. 41 with Discord, 53 guests. Honest frogs, all of them\n- **2,150 PEP** split equally: about **22.87 PEP each**, sent with Haze at 00:12, transaction on the card\n- **131 different visitors** came by, and the pond saw **2.5× more page views** than a normal day\n- **20 new frens** logged on with Discord for the first time, and **7 new PepeGochi** moved in (welcome Sobhy, Pepetux, Perebinha, Lilly, Fren, Blackcoffee and Rachichicha 🐸)\n\nAnd today? The pool **doubled to 4,300 PEP**. 78 frens were already in by breakfast. If you're reading this and you're not one of them, you know what to do.",
   "btns": [{"go": "lan", "label": "Join today's drop →"}]},

  {"style": "story", "kicker": "The pond in numbers",
   "img": "news.webp", "alt": "Pepe reading the news",
   "heading": "🎮 Turns out free PEP makes frogs play games",
   "body": "- **Pepe Guesser:** 59 plays, 54 frens found Pepe. **Peptoad**, a guest, dropped his pin **7 meters** from the spot. Seven. Meters. **Lemon** and **Naux** went perfect with 5,000\n- **Week 3 so far:** **Naux** is flawless with **20,000** after four photos, **PepeChad** is breathing down his neck with 19,926, **Maatsu** third with 18,992\n- **Pond King:** 55 duels, the crown changed heads **20 times**. **tjjc27** won 3 of his 4\n- **Pond Curling:** 13 matches. **BeebleBoxn** won 5 of 6 (only **Slightly Stoopid** beat him, 11–3), Slightly Stoopid won 4\n- **LAN Party:** 146 messages from 57 frens, **27 raids** on PEP Spotted, 20 PepeGochi trips and 8 Haze tips\n\nA pond full of frogs doing frog things. The Editor is emotional.",
   "btns": [{"go": "wpgo", "label": "Play today's photo →"}, {"go": "curl", "label": "Pond Curling"}]},

  {"style": "letters", "kicker": "A confession from the newsroom",
   "img": "gibup.webp", "alt": "A frog giving up",
   "heading": "🥌 The Editor would like to talk about curling. Briefly.",
   "body": "Yesterday the Editor played **7 curling matches**. He lost **5**. Lemon took him 5–1. BeebleBoxn took him twice. Slightly Stoopid took him twice and did not even look sorry.\n\nHis only two wins came against **Rotzul Daniel**. Sorry, Daniel. Somebody had to be the Editor's Christmas present.\n\nIn Pond King he challenged the crown **4 times** and won **0**. He has now returned to the newsroom, where he is safe, to write about other people winning.\n\n*The Editor, hiding behind the eggnog*"},

  {"style": "story", "kicker": "Day 2 pays double",
   "img": "fren-bus.webp", "alt": "A bus full of frogs",
   "heading": "📣 94 is cute. Let's get loud.",
   "body": "Every day the pool gets bigger, all the way to **64,500 PEP** on New Year's Eve. So the best Pepmas gift you can give is **one more fren in the pond**.\n- Send **pepecoinhub.com/pepmas** to your group chat, your brother, that one coworker who says crypto is a scam\n- Post it on X or Reddit **in your own words**. Frogs smell copy-paste from a mile away\n- Pin anything about PEP you find in **PEP Spotted**, and raid what others pinned\n\nEvery new frog with an address is a new person holding PEP. That's the whole point. 💚",
   "btns": [{"go": "url", "url": "https://x.com/intent/post?url=https%3A%2F%2Fpepecoinhub.com%2Fpepmas", "label": "Share on X ↗"},
            {"go": "spotted", "label": "Open PEP Spotted"}]},

  {"style": "notes", "kicker": "Notice board",
   "heading": "⏸ Pepe Guesser payouts take a holiday",
   "body": "- 📌 **This week (week 3)** pays out as usual. Keep guessing, Naux is not safe\n- 📌 From **Monday 7 December**, the weekly Pepe Guesser PEP payouts **pause for the holidays**. Every spare PEP goes into the Pepmas Drops\n- 📌 The game itself does **not** stop: a new photo every day, the weekly crown, Days at #1, streaks, stamps and the Hall of Fame all still count\n- 📌 Payouts come back after the holidays. The Gazette will tell you when"}
 ]$json$::jsonb, null, now(), now())
on conflict (num) do nothing;

select num, title, published_at from games.gazette_issues where num = 18;
