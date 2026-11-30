# Launch kit: the SQL to run, in order

For the launch of the Fren Passport, Create Your Fren (Avatar Maker), PepeGochi and the Pepe Guesser Hall of Fame,
plus the Pepe Guesser and PEPaint updates already merged into `main`. Everything is in `games/supabase/`.

**How:** Supabase > SQL Editor > New query > paste the whole file > Run. One file at a time, top to bottom.
Every file is safe to run twice. **Stop at the first error** and send it to Claude (file name + the red message).

## Step 0: what is already there (read only)
Run `deploy/00_check.sql`. It lists every file below as `done` or `missing`. Skip the `done` ones (running them again
does no harm). The last row shows whether the Passport has launched (the Pond Pioneer snapshot time).

## A. Game and chat updates (merged into `main` or approved: #251, #246)
1. `update_wheres_pepe_1km.sql`: full 5000 points only within 1 km, from the 2026-11-10 puzzle.
2. `update_wheres_pepe_monday_reset.sql`: the PEP reward week resets Monday 00:00 UTC.
3. `update_wheres_pepe_paid_by_bot.sql`: "Paid" without a txid, for the Filippy tip bot.
4. `update_wheres_pepe_hide_host.sql`: the host's Pepe Guesser score is hidden from others (#251).
5. `update_pepaint_first_wins.sql`: PEPaint, the first right guess wins the turn.
6. `update_pepaint_top.sql`: PEPaint top of the week (after 5).
7. `update_words_pepaint.sql`: 84 new PEPaint words.
8. `update_lobby_who.sql`: LAN Party chat, who is online (#246).

## B. The launch (public beta Thursday 12 XI, season from Monday 16 XI)
9. `update_passport_season.sql`: the season start, Monday 16 XI 2026 00:00 Warsaw time (2026-11-15 23:00 UTC).
   Until then (the beta) the server gives only Pond Pioneer; from then on every stamp counts, from zero.
10. `update_fren_passport.sql`
11. `update_fren_avatar.sql`
12. `update_passport_awards.sql`: its first run takes the Pond Pioneer snapshot (everyone with Discord linked right
    then); after that, every Discord fren who opens PondOS before the season start gets it too. No backfills.
13. `update_passport_public.sql`: other frens' passports, read only.
14. `update_wheres_pepe_hall_of_fame.sql`: Days at #1, Weekly Champion, Pond Dominator, Hall of Fame (#258). Last, so
    the week board is Monday-Sunday and still hides the host. The Hall of Fame starts with the season (16 XI).

## All at once
`deploy/LAUNCH_ALL.sql` is files 1-14 in this order in ONE transaction (built by `scripts/build_launch_sql.py`, the
files' own begin/commit lines taken out): paste it, Run, and either everything is in or, on any error, nothing is.
Use it instead of the 14 files, not as well (running both is harmless, only slower).

Then run `deploy/00_check.sql` again: all rows `done`, and the last row shows the launch time.

## Optional, after B
- Supabase > Database > Extensions > `pg_cron` on, then run step 14 again: the Hall of Fame closes each day at 00:01 UTC
  by itself. Without it, days close on the next Passport visit or Hall of Fame view (same result, a bit later).

## PepeGochi hidden beta on production (owner, 2026-11-15: variant B)
Paste `deploy/PEPEGOCHI_BETA.sql` (one transaction: the game, the room, Room-4 and the Pond Quiz; no stamp files),
then the PRIVATE `update_pond_quiz_questions.sql`. The game stays behind `?beta=gochi`. Nothing awards a Passport
stamp during the beta; on PepeGochi day the stamp files below deliver every milestone and quiz threshold reached.

## PepeGochi day: ONE paste (owner, 2026-11-30)
`deploy/PEPEGOCHI_LAUNCH.sql` (built by `scripts/build_pepegochi_launch_sql.py`): the reset (testers from zero, the owner
keeps everything), the six A12 stamps in `passport_award()`, `update_pepegochi_passport.sql`, `update_pepegochi_rewards.sql`,
`update_pond_quiz.sql` and `update_pepegochi_life.sql`, in one transaction. It replaces the file-by-file list below,
which stays as the record of what the kit contains. Run it right before the release merge.

## Later: PepeGochi day (owner, 2026-11-09: PepeGochi launches after the Passport)
Not in LAUNCH_ALL.sql. On PepeGochi day, in this order: `update_pepegochi_v2.sql`, `update_pepegochi_passport.sql`,
`update_pepegochi_room_v1.sql`, `update_pepegochi_rewards.sql`, `update_pepegochi_room_departure.sql` (Room-4: the frog
takes one random starter item when it moves out); then its five stamps go `live` and the `?beta=gochi` gate
comes off.
Pond Quiz (the frog's fact of the day with points and a ranking, draft 2026-11-13), after the PepeGochi files:
`update_passport_awards.sql` once more (safe to run again: its allowlist now knows the five Pond Quiz stamps),
`update_pond_quiz.sql`, then the PRIVATE `update_pond_quiz_questions.sql`. The stamps (1, 10, 25, 50 and 99 right
answers) go `live` with PepeGochi's five, once their art is approved. The questions are not in this public repo:
Claude builds that file from the owner's private questions file (`node scripts/build_pond_quiz_sql.mjs <file>`, output
in the git-ignored `games/supabase/private/`) and hands it over. Run it again whenever the questions change.
Without these files the taskbar frog shows no quiz. Until then its API does not exist, so nobody can adopt a frog before the window is public.
Frog Post and the morning note (owner, 2026-11-28), last, after the files above: `update_pepegochi_post.sql` (tips for a
chosen fren without a chat message, parcels from the frog for every tip or drop received, the once-a-day note). It
needs the Haze tips and drops, Three Lilies, Pepe Guesser, the Gazette newsroom and PEP Spotted, which are all live.
Without it the frog shows no parcel and no note, and the 🐸 Frog Post buttons answer with a server error.

## Included decisions
- #253 (Pond Pioneer V3, Share Fren as a secret) is merged into the launch branch: step 11 is that file.
- #251, #246 and #258 ship with the launch; their PondOS code comes with the release merge.

## Fren Passport expansion 7 (owner, 2026-11-15; draft PR #349)
After the POND duels are live: paste `deploy/EXPANSION7.sql` (one transaction, built by `scripts/build_expansion7_sql.py`).
It records Three Lilies and Gold Hook progress for Lord of the Lilies, Master Tactician, Gold Digger and Gold Rush;
nothing is awarded until those four go into the allowlist (see `games/fren-passport/STATUS.md`). If the Gold Hook
campaign is live, paste `update_gold_hook_campaign.sql` again afterwards. Super Parent comes with the PepeGochi files.
Then (owner, 2026-11-17) `deploy/EXPANSION7_LILIES_ON.sql`: Lord of the Lilies and Master Tactician on, delivered at once
to everyone whose recorded progress already reached them. Gold Hook's two stamps wait for its launch.
