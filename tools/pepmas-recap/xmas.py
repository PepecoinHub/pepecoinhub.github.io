#!/usr/bin/env python3
"""Pepmas Day cards (owner, 2026-12-23): Pepe in the Santa hat, for days 24 and 25 (25 and 26 December) instead of the bar chart.

ad.py and days.py use it. Alone: python3 tools/pepmas-recap/xmas.py DAY out.png
The background is the owner's own wallpaper (wall-day-hat.webp).
"""
import asyncio
import json
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
IMG = '../../docs/meme/img/'
C = '<span class="c"><i>_</i><i>□</i><i>×</i></span>'

# box colours: light, main, dark, ribbon, ribbon edge
SKINS = {
    'gold': ('#fff0b0', '#e8b02c', '#b57a0c', '#d92f2f', '#7d0f12'),
    'red': ('#ff8a7a', '#d92f2f', '#8f1418', '#ffd54a', '#8a6414'),
    'blue': ('#a9d3ff', '#2f74d0', '#174586', '#f4f7fa', '#8495a6'),
}


def gift(skin, style):
    a, b, c, r, e = SKINS[skin]
    return f'''<svg class="gift" style="{style}" viewBox="0 0 260 264"><defs><linearGradient id="{skin}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset=".5" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></linearGradient></defs>
<g stroke="{c}" stroke-width="3"><rect x="30" y="120" width="200" height="140" rx="4" fill="url(#{skin})"/><rect x="16" y="84" width="228" height="42" rx="5" fill="url(#{skin})"/></g>
<rect x="31" y="127" width="198" height="9" fill="rgba(0,0,0,.2)"/><rect x="109" y="86" width="42" height="173" fill="{r}"/>
<g transform="translate(130 82)" stroke="{e}" stroke-width="3" fill="{r}"><path d="M0 0 C-22 -46 -78 -52 -74 -20 C-72 4 -30 6 0 0Z"/><path d="M0 0 C22 -46 78 -52 74 -20 C72 4 30 6 0 0Z"/><path d="M-6 2 L-40 34 L-22 32 L-16 44 L4 6Z"/><path d="M6 2 L40 34 L22 32 L16 44 L-4 6Z"/><rect x="-13" y="-15" width="26" height="24" rx="7"/></g></svg>'''


def build(day=24):
    import ad
    pool, date = f'{ad.POOLS[day]:,}', day + 1
    note = 'Last call: <b>free Dogecoin Tricks ebook draw</b>' if day == 24 else 'Second helping: <b>bring a fren to the table</b>'
    lights = json.loads((HERE / 'assets/lights.json').read_text())['L780']
    return f'''<!doctype html><html><head><meta charset="utf-8"><base href="{HERE.as_uri()}/"><link rel="stylesheet" href="base.css"><style>
body{{background:#3f7d16 url({IMG}wall-day-hat.webp) -34px 0/1234px auto}}
.main{{left:618px;top:22px;width:562px;height:470px;border-color:#e6c36a;box-shadow:inset -2px -2px 0 #8a6414,inset 2px 2px 0 #fff3c4,0 14px 34px rgba(0,20,40,.5)}}
.lights{{overflow:hidden}} .lights svg{{width:780px}}
.in{{text-align:center}}
.kick{{margin-top:6px;font:700 17px Silk;letter-spacing:.5px;color:#ffd54a;white-space:nowrap}}
h1{{margin-top:12px;font:400 86px/1.05 Lob;color:#e53935;-webkit-text-stroke:4px #ffd54a;paint-order:stroke fill;text-shadow:0 5px 0 #5d0a0a;transform:rotate(-2deg);white-space:nowrap}}
.amt{{margin-top:14px;font:900 98px/1 Nun;letter-spacing:-3px;white-space:nowrap;color:#ffcf3a;text-shadow:0 5px 0 #6b4a00}} .amt b{{color:#fff;text-shadow:0 5px 0 #0a1f14}}
.sub{{margin-top:18px;font:900 28px/1.2 Nun;color:#7be386;text-shadow:0 2px 0 #0a1f14}}
.until{{position:absolute;left:24px;right:24px;bottom:20px;height:56px;display:flex;align-items:center;justify-content:center;gap:14px;background:#c62828;box-shadow:0 0 0 3px #ffd54a;font:900 29px Nun;white-space:nowrap}} .until b{{font:700 18px Silk;color:#ffd54a}}
.gift{{position:absolute;filter:drop-shadow(0 8px 7px rgba(0,0,0,.45))}}
.book{{position:absolute;left:618px;right:20px;top:512px;height:56px;display:flex;align-items:center;justify-content:center;gap:12px;background:#152a20;border:3px solid #e6c36a;font:900 23px Nun;white-space:nowrap}} .book b{{color:#ffcf3a}}
</style></head><body>
{gift('blue', 'left:52px;top:398px;width:158px')}{gift('red', 'left:372px;top:382px;width:176px')}{gift('gold', 'left:186px;top:352px;width:222px')}
<section class="win main"><div class="bar">PEPMAS DAY.EXE{C}</div><div class="bd"><div class="lights">{lights}</div><div class="in">
<p class="kick">DEC {date} · TODAY UNDER THE TREE</p><h1>Happy Pepmas!</h1><p class="amt">{pool} <b>PEP</b></p><p class="sub">Free, split equally between every fren</p></div>
<p class="until"><b>OPEN UNTIL</b>Dec {date}, 23:00 UTC</p></div></section>
<p class="book">{note}</p>
<div class="task"><span class="u">pepecoinhub.com/<b>pepmas</b></span><span class="t">PondOS 98 · the Pepecoin community arcade</span></div>
</body></html>'''


if __name__ == '__main__':
    import ad
    asyncio.run(ad.shoot(build(int(sys.argv[1])), pathlib.Path(sys.argv[2]).resolve()))
    print('xmas:', sys.argv[2])
