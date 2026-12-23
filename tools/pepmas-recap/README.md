# Pepmas daily recap (2 to 31 December 2026)

Every night after the drop is paid (about 00:40 Warsaw) the owner gets four things:

0. **The ad of the day** (1200x630 PNG): `python3 tools/pepmas-recap/ad.py N+1 ad-day-N+1.png`, the PEPMAS DROPS card with the day that just opened marked (TODAY arrow and its pool), past days ticked.
1. **The stats slide** (1200x630 PNG) for X and Reddit: `render.py`.
2. **Post text** for Reddit and X in the owner's voice (casual, short, catchy, no price talk, no shill).
3. **A Pepmas leaflet draft** in the Gazette Newsroom (never published by the task: the owner publishes it).

The static ad image is fixed and needs no daily work: `docs/assets/og-pepmas-2026b.jpg (made with `ad.py 0`)` (also the link preview of /pepmas and /merry).

## Steps

1. Run `stats.sql` (Supabase project `azbwciqfbsdpwubznncg`, read only). Save the `recap` object as `stats.json`.
   - If `state` is not `paid` yet, wait 10 minutes and run it again (up to 3 times); after that, say the payout is still pending.
2. `python3 tools/pepmas-recap/render.py stats.json recap-day-N.png` (needs `pip install playwright` + Chromium).
   Look at the PNG before sending it.
3. Post text (English): title with the day's headline number, 5 to 7 bullet facts from stats.json, today's pool,
   `pepecoinhub.com/pepmas`, "never a seed phrase". Link the payout: `https://pepeblocks.com/tx/<txid>`.
   Only facts from the data. A negative change is fine to leave out of the headline; never invent a record.
4. Leaflet draft: insert a new row in `games.gazette_issues` with `published_at = null`:
   - `num` = max(num) + 1, `edition` = `Pepmas leaflet · Day N` (N = day_no), `title` up to 120 characters,
     `foot` up to 200, `blocks` in the Gazette block format (see issue 18: styles `breaking`, `story`, `letters`, `notes`;
     fields `kicker`, `heading`, `body` with **bold** and "- " lists, `img` from `docs/meme/img/` such as
     `pepmas-santa.webp`, `news.webp`, `fren-bus.webp`, `rich.webp`, `btns` with `go` from GZ_GO in meme.js:
     `lan`, `wpgo`, `curl`, `spotted`, `gochi`, `url` + `url`).
   - The Editor's voice: funny, warm, honest numbers. 3 or 4 blocks: the day report, the pond in numbers,
     one fun story, a short notice if there is one.
   - Do not set `published_at`: the push to every subscriber goes out only when the owner presses Publish.
5. Send the owner both PNGs (the ad of the new day and the stats slide) and the post text, and say the leaflet draft is waiting in Frog Mail → Newsroom.

## Day links

`/pepmas/1/` ... `/pepmas/30/` (1 = 2 December) are share pages with their own link preview: the card of that day
(`docs/assets/og-pepmas-day-N.jpg`, the same picture as `ad.py N`), then straight to `/pepmas/`.
X and Reddit cache a preview for days, so in the posts use the link of the day that just opened,
e.g. `pepecoinhub.com/pepmas/4` on the night of 4 to 5 December.
Made once by `python3 tools/pepmas-recap/days.py` (or `days.py 4 5` for single days after a change to `ad.py`).

**From 24 December on the number in the link is the date** (owner, 2026-12-23), one more than day_no:
`/pepmas/24` = Pepmas Eve (day_no 23) ... `/pepmas/31` = 31 December (day_no 30). `/pepmas/23` also shows Pepmas Eve.
Their cards are saved as `docs/assets/og-pepmas-dec-DATE.jpg` and follow the look of the site:
`eve.py` (24), `xmas.py` (25 and 26, Santa hat), `nye.py` (27 to 31, New Year party). `ad.py` uses the same ones.

## Files

- `stats.sql`: the numbers of yesterday (Warsaw time).
- `render.py`, `base.css`: the slide (with a chart of every day: frens as bars, PEP per fren as a line; `history[].pool` from `stats.sql`).
- `ad.py`: the ad of the day; `days.py`: the 30 day links and their pictures.
- `assets/`: fonts (OFL, see the licence files), `santa-frog.png` (the owner's Santa frog, used with permission), `lights.json`.
