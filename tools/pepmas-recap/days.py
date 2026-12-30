#!/usr/bin/env python3
"""Pepmas day links (owner, 2026-12-05): /pepmas/1/ ... /pepmas/31/, each with its own link preview.
From 24 December on the number is the date: /pepmas/24 = Pepmas Eve ... /pepmas/31 = Frog Year's Eve.

    python3 tools/pepmas-recap/days.py            # all 30 days
    python3 tools/pepmas-recap/days.py 4 5        # only these days

For every day N (1 = 2 December) it writes
  docs/assets/og-pepmas-day-N.jpg   the PEPMAS DROPS card with day N marked (ad.py N)
  docs/pepmas/N/index.html          a share page with that card as og:image, then straight to /pepmas/
X and Reddit cache a link preview for days, so a new link per day always shows the right day.
"""
import asyncio
import io
import pathlib
import sys

from PIL import Image

import ad

ROOT = ad.HERE.parents[1]
DOCS = ROOT / 'docs'
CSP_PAGE = DOCS / 'merry/index.html'


def csp_block():
    text = CSP_PAGE.read_text(encoding='utf-8')
    a = text.index('<!-- csp:begin')
    b = text.index('<!-- csp:end -->') + len('<!-- csp:end -->')
    return text[a:b]


def image(day):
    return f'og-pepmas-dec-{day + 1}.jpg' if day >= 23 else f'og-pepmas-day-{day}.jpg'


def link(day):
    """The number in the link: the day of Pepmas up to 22, the date from 24 December on (owner, 2026-12-23).
    /pepmas/23 stays as it was made on 22 December (also Pepmas Eve), because it is already out there."""
    return day + 1 if day >= 23 else day


def page(day, csp):
    pool = f'{ad.POOLS[day]:,}'
    date = f'{day + 1} December'
    title = f'Pepmas day {day} of 30: {pool} PEP today'
    desc = (f'Happy Pepmas! {pool} PEP in today\'s free drop ({date}), split equally between every fren who joins. '
            'Paste your PEP address, press Join. Never type a seed phrase.')
    alt = (f'PEPMAS DROPS, day {day} of 30: today\'s pool is {pool} PEP, part of a {ad.TOTAL:,} PEP Pepecoin airdrop, '
           'free every day from 2 to 31 December. Join at pepecoinhub.com/pepmas.')
    head = f'Happy Pepmas! Day {day}: {pool} PEP for the whole pond'
    if day == 23:  # Pepmas Eve (owner, 2026-12-22): its own card, under a new name so no cache shows the old one
        title = f'Pepmas Eve, Dec 24: {pool} PEP today'
        head = f'Happy Pepmas Eve! {pool} PEP for the whole pond'
        desc = (f'The biggest gift of Pepmas: {pool} PEP, free, split equally between every fren who joins. '
                'Open until Dec 24, 23:00 UTC. Paste your PEP address, press Join. Never type a seed phrase.')
        alt = (f'Pepmas Eve on PondOS 98: an open golden gift with {pool} PEP, split equally between every fren who joins, '
               'open until Dec 24, 23:00 UTC. Join at pepecoinhub.com/pepmas.')
    until = 'Jan 1, 11:00 UTC, the last midnight on Earth' if day == 30 else f'Dec {day + 1}, 23:00 UTC'   # the last drop: 36 hours (owner, 30 Dec 2026)
    if day >= 24:  # 25 to 31 December: by the date, each with its own card (owner, 2026-12-23)
        title = f'Dec {day + 1}: {pool} PEP today'
        desc = (f'{pool} PEP, free, split equally between every fren who joins. Open until {until}. '
                'Paste your PEP address, press Join. Never type a seed phrase.')
        look = 'Pepe in a Santa hat behind a pile of gifts' if day < 26 else 'a party Pepe under the fireworks'
        alt = (f'PondOS 98: {look}, {pool} PEP split equally between every fren who joins, '
               f'open until {until}. Join at pepecoinhub.com/pepmas.')
        head = (f'Happy Pepmas! {pool} PEP for the whole pond' if day < 26 else
                f"Frog Year's Eve! {pool} PEP in the last Pepmas drop" if day == 30 else
                f"Frog Year's party: {pool} PEP for the whole pond")
    img = f'https://pepecoinhub.com/assets/{image(day)}'
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
{csp}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} | PondOS 98</title>
<meta name="description" content="{desc}">
<!-- day share link (owner, 2026-12-05): made by tools/pepmas-recap/days.py, its own link preview, then straight to /pepmas -->
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="https://pepecoinhub.com/pepmas/">
<meta http-equiv="refresh" content="0; url=/pepmas/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Pepecoin Hub">
<meta property="og:title" content="{head}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="https://pepecoinhub.com/pepmas/{link(day)}/">
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{head}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{img}">
<meta name="theme-color" content="#0b1a3a">
<style>body{{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1a3a;color:#f6f0dc;font:16px/1.5 system-ui,sans-serif;text-align:center}}a{{color:#ffd54a}}</style>
<script src="/count.js?v=20261223all"></script>
</head>
<body>
<p>{'🎆' if day >= 26 else '🎄'} {f'Dec {day + 1}' if day >= 23 else f'Happy Pepmas! Day {day}'}: {pool} PEP today. Taking you to the gift…<br><a href="/pepmas/">Open pepecoinhub.com/pepmas</a></p>
</body>
</html>
'''


def main(days):
    csp = csp_block()
    tmp = ad.HERE / '_day.png'
    try:
        for day in days:
            asyncio.run(ad.shoot(ad.build(day), tmp))
            out = DOCS / f'assets/{image(day)}'
            buf = io.BytesIO()
            Image.open(tmp).convert('RGB').save(buf, 'JPEG', quality=86, optimize=True, progressive=True)
            out.write_bytes(buf.getvalue())
            html = DOCS / f'pepmas/{link(day)}/index.html'
            html.parent.mkdir(parents=True, exist_ok=True)
            html.write_text(page(day, csp), encoding='utf-8')
            print(f'day {day}: {out.relative_to(ROOT)} ({out.stat().st_size // 1024} KB), {html.relative_to(ROOT)}')
    finally:
        tmp.unlink(missing_ok=True)


if __name__ == '__main__':
    main([max(1, min(30, int(a))) for a in sys.argv[1:]] or range(1, 31))
