#!/usr/bin/env python3
"""Every shared link gets the picture of the game it was shared from (owner, 2026-12-26).

Discord, X and Reddit never see the part of an address after '#', so all /meme/#game=... links used to show the
picture of the PondOS front page. Two fixes, both written by this script:
  1. docs/play/<game>/index.html: small pages with their own title and picture that send the visitor straight on:
     /play/pepe-bros/?<id>  ->  /meme/#bros=<id>   (docs/play/go.js does it, only ids that match the pattern pass)
  2. a block of og: tags in the game pages that are shared under their own address (PEP Boy, Pepe Miner, ...).
The pictures: docs/assets/share/<card>.jpg, drawn by scripts/share_cards.cjs from games/share-cards/cards.html.
Old links (/meme/#..., room.html?r=...) keep working.

  python3 scripts/share_pages.py          # write
  python3 scripts/share_pages.py --check  # exit 1 if a page is out of date
"""
import hashlib
import html
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import add_csp  # noqa: E402

DOCS = add_csp.DOCS
SITE = 'https://pepecoinhub.com/'
BEGIN, END = '<!-- share:begin (managed by scripts/share_pages.py) -->', '<!-- share:end -->'
UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'

# name: (target with an id, pattern of the id, target without one, title, description)
PLAY = {
    'pepe-bros': ('../../meme/#bros=', '[0-9a-f]{12}', '../../pepboy/', '👻 Race my shadow in Pepe Bros',
                  'My run is saved and my shadow is on the track. Ring the bell first. On PEP Boy 98, free, in the browser.'),
    'curling': ('../../meme/#curling=', UUID, '../../meme/#curling', '🥌 Take my Pond Curling challenge',
                'I slid a frog at the lily pad and hid the shot. Three rounds, one pond, free in the browser.'),
    'golf': ('../../meme/#golf=', UUID, '../../meme/#golf', '⛳ Beat my round of Pond Golf',
             'The same three holes, fewer strokes. Your move, fren. Free in the browser.'),
    'pond-king': ('', '', '../../meme/#king', '👑 POND KING: take the throne',
                  'One frog holds the pond with three secret moves. Beat it at rock, paper, scissors. Free in the browser.'),
    'frogageddon': ('../../meme/#frog=', '[A-HJ-NP-Z2-9]{6,8}', '../../meme/', '🚀 Join my FROGAGEDDON battle',
                    'Two teams of frogs, one pond, far too many rockets. The room is open. Free in the browser.'),
    'pepe-guesser': ('../../meme/?ref=wp#wp=', r'[0-9]{1,6}-[0-9]{1,4}', '../../meme/#wp', '📍 Beat me at Pepe Guesser',
                     'One photo a day, two minutes, one pin on the map. Find the frog, earn a little PEP.'),
    'gazette': ('../../meme/#gazette=', '[0-9]{1,4}', '../../meme/#gazette', '📰 The Pond Gazette',
                'All the news that fits in a pond. Fresh from the Pepecoin community.'),
    'table': ('../../games/table.html?t=', '[A-Z0-9]{3,12}', '../../games/', '♟️ Your move, fren',
              'A seat at my table is waiting. Open the link, sit down and play. Free in the browser.'),
    'pepaint': ('../../games/room.html?r=', '[A-Z0-9]{3,12}', '../../games/pepaint.html', '🎨 Join my PEPaint party',
                'You draw, frens guess, nobody can draw. The room is open. Free in the browser.'),
}
# page: (card, title, description)
PAGES = {
    'pepboy/index.html': ('pepboy', '🎮 PEP Boy 98: beat my score, fren', 'The pocket console of the Pepecoin pond. Thousands of cartridges, one frog, free in the browser.'),
    'games/miner.html': ('miner', '⛏️ Pepe Miner: beat my farm', 'Click the coin, buy the rigs, mine blocks while you sleep. A free idle game from the Pepecoin pond.'),
    'games/gold-hook.html': ('gold-hook', '🪝 Pepe Gold Hook: dig deeper than me', '20 levels, one hook. Dig up gold, spend it, go deeper. Free in the browser.'),
    'games/yeet.html': ('yeet', '🐸🚀 YEET THE PEP', 'One frog, three panic flaps and no flight plan. Can you yeet Pepe further? Free in the browser.'),
    'games/pepe-sweeper.html': ('sweeper', '💣 PEPE SWEEPER: trust no pad', 'Find the safe lily pads and leave the wrong Pepes alone. Free in the browser.'),
    'games/pond-echo.html': ('pond-echo', '🌊 POND ECHO: use my splash', 'I fell in just before the far bank. Your turn, and my echo helps you across. Free in the browser.'),
    'games/pepegochi-live.html': ('pepegochi', '🥚 PEPEGOCHI: a frog lives here now', 'Feed it, wash it, tuck it in. A little frog of your own in PondOS 98.'),
    'games/curling.html': ('curling',) + PLAY['curling'][3:],
    'games/golf.html': ('golf',) + PLAY['golf'][3:],
    'games/pond-king.html': ('pond-king',) + PLAY['pond-king'][3:],
    'games/pondwars.html': ('frogageddon', '🚀 FROGAGEDDON: frog artillery', 'Two teams of frogs, one pond, far too many rockets. Free in the browser.'),
    'games/pondwars-beta.html': ('frogageddon',) + PLAY['frogageddon'][3:],
    'games/pepaint.html': ('pepaint',) + PLAY['pepaint'][3:],
    'games/room.html': ('pepaint',) + PLAY['pepaint'][3:],
    'games/table.html': ('table',) + PLAY['table'][3:],
}


def tags(card, title, text):
    file = os.path.join(DOCS, 'assets', 'share', card + '.jpg')
    # the stamp changes only with the picture itself, so the apps that keep previews fetch a new one
    img = SITE + 'assets/share/' + card + '.jpg?v=' + hashlib.sha256(open(file, 'rb').read()).hexdigest()[:8]
    e = html.escape
    return '\n'.join([
        BEGIN,
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="PondOS 98 · Pepecoin Hub">',
        f'<meta property="og:title" content="{e(title)}">',
        f'<meta property="og:description" content="{e(text)}">',
        f'<meta property="og:image" content="{img}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{e(title)}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:image" content="{img}">',
        END])


def play_page(name):
    to, pattern, bare, title, text = PLAY[name]
    e = html.escape
    page = f'''<!doctype html>
<html lang="en" data-to="{e(to)}" data-id="{e(pattern)}" data-bare="{e(bare)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} | PondOS 98</title>
<meta name="description" content="{e(text)}">
<meta name="robots" content="noindex">
{tags(name, title, text)}
<script src="/count.js?v=20261223all"></script>
<script src="../go.js"></script>
</head>
<body style="background:#1c4a38;color:#fff;font:18px sans-serif;text-align:center;padding-top:20vh">
<p><a style="color:#b6f58a" href="{e(bare)}">Open it in PondOS →</a></p>
</body>
</html>
'''
    return page


def with_tags(page, block):
    page = re.sub(re.escape(BEGIN) + '.*?' + re.escape(END) + '\n?', '', page, flags=re.S)
    at = page.index('</title>') + len('</title>')
    rest = page[at:]
    return page[:at] + '\n' + block + '\n' + (rest[1:] if rest.startswith('\n') else rest)


def main():
    check, stale = '--check' in sys.argv, []
    want = {}
    for name in PLAY:
        want[os.path.join(DOCS, 'play', name, 'index.html')] = None
    for path in want:
        name = os.path.basename(os.path.dirname(path))
        page = play_page(name)
        at = page.index('<meta charset="utf-8">\n') + len('<meta charset="utf-8">\n')
        want[path] = page[:at] + add_csp.build_meta(page) + '\n' + page[at:]
    for rel, (card, title, text) in PAGES.items():
        path = os.path.join(DOCS, rel)
        want[path] = with_tags(open(path, encoding='utf-8').read(), tags(card, title, text))
    for path, page in want.items():
        old = open(path, encoding='utf-8').read() if os.path.exists(path) else None
        if old == page:
            continue
        stale.append(os.path.relpath(path, add_csp.ROOT))
        if not check:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            open(path, 'w', encoding='utf-8').write(page)
    print(('out of date: ' if check else 'written: ') + (', '.join(stale) or 'nothing'))
    return 1 if check and stale else 0


if __name__ == '__main__':
    raise SystemExit(main())
