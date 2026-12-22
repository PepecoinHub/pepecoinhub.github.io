---
inclusion: always
---
# PepecoinHub site rules (owner decisions)

- **If it works, don't touch it.** No unrequested "improvements", hardening or refactors of working features. The November 2026 CSP hardening (#190) silently blocked the Pepe Guesser map, Pond TV, the guest log-on and every game window in PondOS (#192, #194, #195, #203). Any change to shared infrastructure (CSP, `scripts/add_csp.py`, `chrome.js`, `meme.js` boot code) must be checked in a real browser: open every PondOS window and game before merging.
- After any CSP change, run `node --test tests/csp.test.mjs` and open the games in PondOS (YEET, PEPE SWEEPER, Pepe Miner, FROGAGEDDON, Draw & Guess, Pepe Guesser, Pond TV).
- Bigger features get a PEP-TV ad in the `ADS` list in `docs/meme/meme.js` (late-night infomercial style, real facts, offers marked as not real).
- The Pond Gazette lives in `docs/meme/meme.js` (`gazetteN()`, `MAIL_ISSUE`). A new issue bumps `MAIL_ISSUE`, adds a tab, and moves the previous issue to the archive. Polls: `games/supabase/update_polls.sql` (one row in `games.polls` per poll; everyone votes, guests once per network).
- **`docs/meme/meme.js` is built from the files in `games/meme-src/`** (chat, passport, Pepe Guesser, PEP-TV…). Edit the file there, then run `python3 scripts/meme_parts.py build`. Edited `meme.js` itself, or merged a branch that did? Run `python3 scripts/meme_parts.py sync` and commit the parts too. Never edit both sides at once.
- **Big windows load when they are opened: `docs/meme/part-*.js`** (Pepe Guesser, Fren Passport, Avatar Maker, PEP Spotted, Hall of Fame, Snake and FUD Invaders, the old Gazette issues). Edit these files directly; `build` does not touch them. Anything they need from `meme.js` is written `OS.name` and must be listed in `PARTS_API` (`games/meme-src/01-on-demand.js`; `tests/meme-on-demand.test.mjs` checks it). Changed a part? Bump `meme.js?v=` on every page as usual, the parts use the same number. Keep them next to `meme.js`: `import()` counts paths from the file it is in.
- **A new app, game or feature gets its page in the Pond Guide**: one entry in `E` in `docs/meme/part-guide.js` (one good line, how it works, who can use it, when it resets). Find shows the same line. `tests/pond-guide.test.mjs` fails when a desktop icon has no entry. No spoilers about secrets.
- **A new wallpaper**: a picture in `docs/meme/img/wall/ID.webp`, a small one in `t-ID.webp`, one line in `WALLS` in `docs/meme/boot.js`. A wallpaper somebody picked is never taken away by a season.
