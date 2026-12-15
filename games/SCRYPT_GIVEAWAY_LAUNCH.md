# Scrypt Family Giveaway: launch runbook (owner + chromatic, Dec 2026)

LAUNCHED 2026-12-15 23:38 UTC. Closes 2026-12-26 04:00 UTC (moved by the owner from 22 Dec) (25 Dec 8 PM PT). Draw block #1,351,100.

Everything lives on branch `scrypt-launch` until the owner says "start".

## On "start"
1. Supabase: `update games.scrypt_settings set opens_at = now(), closes_at = ((<launch date + 7 days> || ' 20:00')::timestamp at time zone 'America/Los_Angeles');`
   The giveaway always ends at 8 PM Los Angeles time (owner, 2026-12-16): 04:00 UTC / 05:00 Warsaw the next day.
2. Pick the draw block: current PEP height + minutes until closes_at + ~60 (1-min blocks). Put it in
   docs/scrypt/index.html (the `#[height]` span) and remove the `tbc` class there.
3. Static dates (not from the database): homepage news line (docs/index.html), PEP-TV ad scene 5
   (docs/meme/meme.js, free_book_for_frens.mpg), og image (docs/assets/scrypt/og.jpg, footer line),
   Gazette front page (games/supabase/oneoff/scrypt_gazette_front.sql). Bump the og.jpg ?v=.
4. Merge `scrypt-launch` into main, run scripts/add_csp.py + check_site.py, push.
5. Gazette: run scrypt_gazette_front.sql with the issue number the owner names.

## On close
1. Run games/supabase/oneoff/scrypt_tickets_export.sql, review `games.scrypt_review` (same_network, referred_by),
   mark cheats `removed = true` with a note, export again.
2. Save as docs/scrypt/tickets.json with "fingerprint" = output of draw.py's fingerprint(); publish before the block.
3. After the block: `python3 docs/scrypt/draw.py docs/scrypt/tickets.json <hash>`; post winners on the page.
4. Send chromatic the winners' contacts (games.scrypt_review: contact_kind, contact). Delete contacts after delivery.

## Pieces
- DB: games/supabase/update_scrypt_giveaway.sql (+ edge function games/supabase/functions/scrypt-enter, verify JWT off,
  secret TURNSTILE_SECRET = widget "PondOS Pepmas", site key 0x4AAAAAAGgQsRG3EgAb1woc).
- Page docs/scrypt/, short invite links docs/s/ (pepecoinhub.com/s?CODE), old preview link redirects.
- PondOS: book card in the Pepmas drop (bookBox in meme.js), PEP-TV ad, /pepmas panel.
