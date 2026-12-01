-- The Pond Gazette SPECIAL EDITION: Pepmas Drops, 1 000 000 PEP in daily 24-hour drops, 2-31 December 2026 (2026-12-01).
-- Uses only pictures that are already live (pepmas-2026.webp, rich.webp, fren-bus.webp, newspaper.webp).
-- It publishes the issue at once (next free number, at least 17), so the "new Gazette issue" push goes out.
-- Running it again does nothing (it skips when an issue with this title already exists).
-- To fix a typo later: Frog Mail → 📰 Newsroom → open the issue → Save (no new push for an issue already published).
do $$
declare n int;
begin
  if exists (select 1 from games.gazette_issues where title = 'Special: the Editor gives away 1,000,000 PEP for Pepmas') then
    raise notice 'Special edition already there, nothing to do'; return;
  end if;
  select greatest(17, coalesce(max(num), 0) + 1) into n from games.gazette_issues;
  insert into games.gazette_issues (num, title, edition, foot, blocks, published_at)
  values (n, 'Special: the Editor gives away 1,000,000 PEP for Pepmas', 'Pepmas special',
          'Merry Pepmas, frens. Now go tell a fren. 🎄🐸 The Editor',
          $json$[
  {"style": "breaking", "kicker": "Stop the presses · the Editor has lost it",
   "heading": "🎁 1,000,000 PEP. 30 days. Free. Yes, really.",
   "img": "pepmas-2026.webp", "imgSize": "wide", "alt": "Pepe in a Santa hat and a Christmas sweater",
   "body": "Frens, something happened in the newsroom tonight. The Editor looked at his wallet, looked at the calendar, drank a third eggnog and said: **\"Let's give it all away.\"** Nobody stopped him.\n\nSo here it is: **Pepmas Drops.** From **2 December to New Year's Eve**, every single day, a fresh PEP Drop opens in the LAN Party chat.\n- Each drop runs **24 hours**, midnight to midnight (Warsaw time, 23:00 UTC)\n- When one closes, the next one opens by itself. No breaks. Santa does not sleep\n- The pool **grows every day**: **2,150 PEP** on day one, **19,350** on 10 December, **51,600** on Christmas Eve and **64,500 PEP** on New Year's Eve\n- In total: **999,750 PEP**. The missing 250 are for the Editor's coffee. He needs it.\n\nThe first drop opens **tonight at midnight**. Be the first frog in.",
   "btns": [{"label": "Open LAN Party and join →", "go": "lan"}, {"label": "No wallet? Get one", "go": "url", "url": "wallets.html"}]},
  {"style": "story", "kicker": "How it works · 30 seconds",
   "heading": "🪂 Paste an address. Wait. Get PEP.",
   "img": "rich.webp", "alt": "A very rich frog",
   "body": "No forms, no tasks, no \"follow 14 accounts and tag 3 friends\". Just this:\n- Open **LAN Party** on the PondOS desktop\n- Paste your **PEP address** (it starts with P) in the PEP Drop card\n- Press **Join**. Guests welcome, a Discord log on is not needed\n- When the day ends, the pool is **split equally** between everyone who joined\n- The Editor sends it from his own wallet with **Haze**. You see the transaction right on the card\n\nCome back tomorrow, join again. And the day after. Thirty days of free frog money. Your future self will thank you (or at least stop asking where the PEP came from).",
   "fine": "One entry per person and per address; guests one per network. Extra accounts get removed, together with their share. 18+. A gift, not an investment and not a price promise. Never type your seed phrase anywhere, PondOS never asks for it.",
   "btns": [{"label": "Join today's drop →", "go": "lan"}]},
  {"style": "story", "kicker": "The one thing we ask",
   "heading": "📣 Bring your frens. Seriously.",
   "img": "fren-bus.webp", "alt": "A bus full of frogs",
   "body": "Here is the honest math. More frens in a drop = a smaller slice for each. **The Editor does not care.** A pond with ten frogs is a puddle. A pond with ten thousand frogs is an ecosystem, and that is how a small coin gets loud.\n\nSo please, during these 30 days:\n- **Send pepecoinhub.com/meme** to your group chat, your cousin, that one coworker who keeps saying \"crypto is a scam\" (he gets free PEP too, we are generous)\n- **Post it on X or Reddit** in your own words. No copy-paste, frogs can smell bots\n- **Join Lily's 25 Days of Pepmas** on r/pepecoin too, upvote and comment. Two giveaways, one pond\n\nEvery new frog who pastes an address is a new person holding PEP. That is the whole point. 💚",
   "btns": [{"label": "Share on X ↗", "go": "url", "url": "https://x.com/intent/post?url=https%3A%2F%2Fpepecoinhub.com%2Fmeme%2F"}, {"label": "Lily's Pepmas on Reddit ↗", "go": "url", "url": "https://www.reddit.com/r/pepecoin/comments/1y7kpi1/25_days_of_pepmas_announcement/"}]},
  {"style": "letters", "kicker": "A message to the farmers",
   "heading": "🚜 Dear bot farm, we see you",
   "img": "newspaper.webp", "alt": "Pepe reading the newspaper",
   "body": "To whoever is warming up 400 accounts right now: the pool is split equally. Every fake entry steals only from real frens, and the Editor checks the list before every payout. Flagged accounts go in the bin, with their share.\n\nSave the electricity. Grab one honest entry like everyone else and spend the rest of your day being nice to people. It's Pepmas.\n\n*The Editor, eggnog in hand*"}
]$json$::jsonb, now());
  raise notice 'Published The Pond Gazette No. %', n;
end $$;
