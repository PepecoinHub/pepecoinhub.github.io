-- The Pond Gazette: the Great Book of Pond Awareness on the front page (owner, 23 December 2026).
-- Run in Supabase → SQL Editor. It makes a DRAFT with the next free number; nothing goes out yet.
-- Then: PondOS → Frog Mail → 📰 Newsroom → this issue → Publish (the notification rings on Publish).
-- It does not touch any other issue. Safe to run twice: the second time it changes nothing.
insert into games.gazette_issues (num, title, edition, foot, blocks)
select (select greatest(max(num), 31) + 1 from games.gazette_issues),
 '📖 The wisest book in the pond is out. It is free, and it weighs nothing',
 'Encyclopaedic edition',
 'Now you know everything. Almost. 📖🐸 The Editor',
 $json$[
  {"style": "breaking", "kicker": "Front page · A great day for knowledge", "img": "ico/guide.webp", "alt": "The Great Book of Pond Awareness",
   "heading": "📖 The Great Book of Pond Awareness is open",
   "body": "Scholars searched for it for centuries. Mostly in the wrong pond.\n\nToday it opens to the public: **over 80 pages** that explain (almost) everything in PondOS. What you should know. What you may want to know. And what you never thought you would want to know.\n\n- **New here?** Start on the first page. It says hello and points you to the good stuff\n- **Here every day?** Type one word, like *curling* or *wallet*, and it finds every page that mentions it\n- **Looking for the secrets?** The book knows. The book is not telling",
   "btns": [{"go": "guide", "label": "Open the Great Book →"}, {"go": "ad:the_great_book.mpg", "label": "Watch the very serious ad"}]},

  {"style": "facts", "kicker": "Questions the book has answered", "heading": "🧐 Ask it anything",
   "body": "- When does the free PEP arrive, and how much do I get?\n- How do I link Haze Wallet?\n- What are all those little icons next to the clock?\n- How do I put PondOS on my phone like an app?\n- Why is my PepeGochi packing a suitcase?",
   "fine": "Find it on the desktop, in the Start menu, on the home screen and on the Pepmas page. We may have overdone it."},

  {"style": "story", "kicker": "Also new", "img": "ico/walls-folder.webp", "alt": "The Wallpapers folder",
   "heading": "🖼️ Pick your own wallpaper",
   "body": "There is a **Wallpapers** folder on the desktop now. Miss Summer Pepe? He is in there, tanned as ever.\n\nPick one and it stays when you come back on the same device. Guests too, no logon needed.",
   "btns": [{"go": "walls", "label": "Open Wallpapers"}]},

  {"style": "story", "kicker": "Also smarter", "img": "ico/search.webp", "alt": "Find",
   "heading": "🔎 Find now shows what it found",
   "body": "Type *pond golf* and you get the picture, one line about it and a button to play. **Read more** takes you to its page in the book.\n\nIt went to school. We are very proud."},

  {"style": "letters", "kicker": "From the Editor",
   "heading": "✍️ Something missing? Tell me",
   "body": "I collected everything I could think of, and I surely forgot something. If you looked for an answer and the book had none, **write me a letter**. I read them all.",
   "btns": [{"go": "write", "label": "Write a letter"}]},

  {"style": "notes", "kicker": "Notice board",
   "body": "- 🎅 **Pepmas Eve, 24 December:** 250,000 PEP in one day, split equally between everyone who joins. Bring a fren\n- 🪂 First drop ever? The book has a page for that: **Pepmas Drops**",
   "btns": [{"go": "url", "url": "https://pepecoinhub.com/pepmas", "label": "Today's drop"}]}
 ]$json$::jsonb
where not exists (select 1 from games.gazette_issues where edition = 'Encyclopaedic edition');

select num, title, edition, published_at from games.gazette_issues order by num desc limit 5;
