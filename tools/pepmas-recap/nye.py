#!/usr/bin/env python3
"""New Year cards (owner, 2026-12-23): days 26 to 30 (27 to 31 December) wear the party look of the site, not the Santa hat.

ad.py and days.py use it. Alone: python3 tools/pepmas-recap/nye.py DAY out.png
The background is the owner's own wallpaper (wall-fireworks.webp); the colours follow docs/meme/nye.css.
"""
import asyncio
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
IMG = '../../docs/meme/img/'
# a different Pepe every day, the owner's pictures (23 Dec 2026): file, focus, note
PICS = {26: ('balloon', '50% 40%', 'All frens<br>invited!'), 27: ('lights', '60% 60%', 'Follow<br>the lights!'), 28: ('clown-still', '50% 50%', 'Dress code:<br>yes'),
        29: ('rocket', '38% 60%', 'Hold on to<br>your hat!'), 30: ('2027', '50% 80%', 'Last one.<br>Happy Frog Year!')}
C = '<span class="c"><i>_</i><i>□</i><i>×</i></span>'


def build(day):
    import ad
    pool, date, last = f'{ad.POOLS[day]:,}', day + 1, day == 30
    left = 30 - day
    pic, pos, note = PICS[day]
    kick = 'THE LAST DROP OF PEPMAS · 36 HOURS' if last else f'DEC {date} · {left} MORE {"DAY" if left == 1 else "DAYS"} OF FREE PEP AFTER THIS'
    head = "Frog Year's Eve" if last else "Frog Year's party"
    lights = ''.join(f'<i style="background:{c};box-shadow:0 0 12px 2px {c}"></i>' for c in ['#ffd54a', '#ff7ab8', '#8ff0c0', '#c29bff'] * 5)
    return f'''<!doctype html><html><head><meta charset="utf-8"><base href="{HERE.as_uri()}/"><link rel="stylesheet" href="base.css"><style>
body{{background:#0b1a33 url({IMG}wall-fireworks.webp) 0 12%/1900px auto}}
.main{{left:26px;top:26px;width:700px;height:536px;background:#1a1747;border-color:#ffd54a;box-shadow:inset -2px -2px 0 #8a6414,inset 2px 2px 0 #fff3c4,0 14px 34px rgba(4,2,30,.6)}}
.bar{{background:linear-gradient(90deg,#3b1a78,#6a35c9 40%,#1f3f8f 80%,#16265c);border-bottom-color:#14123a}}
.bd{{background:radial-gradient(80% 60% at 50% 0%,#2c2673,transparent 70%),#16143c}}
.row{{display:flex;justify-content:space-between;padding:14px 26px 0}} .row i{{width:11px;height:11px;border-radius:50%}}
.in{{padding:0 30px}}
.kick{{margin-top:20px;font:700 17px Silk;letter-spacing:.3px;color:#ffd54a;white-space:nowrap}}
h1{{margin-top:12px;font:400 84px/1.05 Lob;color:#ff7ab8;-webkit-text-stroke:3px #2a0f52;paint-order:stroke fill;text-shadow:0 5px 0 #2a0f52,0 0 26px rgba(255,122,184,.4);white-space:nowrap}}
.amt{{margin-top:20px;font:900 {106 if len(pool) > 6 else 118}px/1 Nun;letter-spacing:-3px;white-space:nowrap;color:#ffcf3a;text-shadow:0 5px 0 #6b4a00}} .amt b{{color:#fff;text-shadow:0 5px 0 #0c0a2a}}
.sub{{margin-top:18px;font:900 29px/1.2 Nun;color:#8ff0c0;white-space:nowrap}}
.until{{position:absolute;left:30px;right:30px;bottom:24px;height:62px;display:flex;align-items:center;justify-content:center;gap:16px;background:repeating-linear-gradient(135deg,#7a45d6 0 14px,#5527a8 14px 28px);box-shadow:0 0 0 3px #ffd54a,0 6px 14px rgba(0,0,0,.45);font:900 32px Nun;text-shadow:0 2px 0 #22104f;white-space:nowrap}} .until b{{font:700 19px Silk;color:#ffd54a}}
.pic{{position:absolute;left:752px;top:44px;width:414px;height:440px;padding:12px;background:#fff6da;transform:rotate(3deg);box-shadow:0 14px 30px rgba(0,0,0,.55)}} .pic i{{display:block;height:100%;background:#000 url({IMG}nye/{pic}.webp) {pos}/cover}}
.tag{{position:absolute;right:40px;top:478px;padding:10px 18px 11px;background:#fff6da;color:#3b1a78;font:900 26px/1.15 Nun;text-align:center;transform:rotate(-4deg);box-shadow:0 6px 14px rgba(0,0,0,.45)}}
.task{{background:#0c0a24;border-top-color:#6a35c9}} .task .u b{{color:#ffcf3a}} .task .t{{color:#d5d0f2}}
</style></head><body>
<section class="win main"><div class="bar">{"FROG YEARS EVE.EXE" if last else "PARTY.EXE"}{C}</div><div class="bd"><div class="row">{lights}</div><div class="in">
<p class="kick">{kick}</p><h1>{head}</h1><p class="amt">{pool} <b>PEP</b></p><p class="sub">Free, split equally between every fren</p></div>
<p class="until"><b>OPEN UNTIL</b>{'Jan 1, 11:00 UTC' if last else f'Dec {date}, 23:00 UTC'}</p></div></section>
<div class="pic"><i></i></div><p class="tag">{note}</p>
<div class="task"><span class="u">pepecoinhub.com/<b>pepmas</b></span><span class="t">PondOS 98 · the Pepecoin community arcade</span></div>
</body></html>'''


if __name__ == '__main__':
    import ad
    asyncio.run(ad.shoot(build(int(sys.argv[1])), pathlib.Path(sys.argv[2]).resolve()))
    print('nye:', sys.argv[2])
