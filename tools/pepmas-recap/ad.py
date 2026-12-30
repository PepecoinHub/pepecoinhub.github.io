#!/usr/bin/env python3
"""Pepmas ad of the day (owner, 2026-12-04): the PEPMAS DROPS card with today marked.

    python3 tools/pepmas-recap/ad.py DAY out.png        # DAY 1..30 (1 = 2 December); 0 = no marker (the static card)

Bars of the past days are ticked, today's bar glows with an arrow and its pool, the rest wait.
Same look as docs/assets/og-pepmas-2026b.jpg (ad.py 0) (the static link preview of /pepmas).
"""
import asyncio
import json
import os
import pathlib
import random
import sys

HERE = pathlib.Path(__file__).resolve().parent
STEP = 2150
# pools as in games.gdrop_schedule (owner, 2026-12-21): Pepmas Eve (day 23) is 250,000 PEP after 100 votes,
# the old Eve pool (49,450) is spread over Dec 25-31 (+7,100 a day)
POOLS = {k: k * STEP for k in range(1, 23)}
POOLS[23] = 250000
POOLS.update({k: k * STEP + 7100 for k in range(24, 31)})
POOLS[30] = 171600  # 200 frens voted in the Pond Vote: +100,000 PEP (owner, 30 Dec 2026)
TOTAL = sum(POOLS.values())


def build(day):
    if day == 23:  # Pepmas Eve has its own card (owner, 2026-12-22)
        import eve
        return eve.build()
    if day in (24, 25):  # 25 and 26 December: the Santa hat (owner, 2026-12-23)
        import xmas
        return xmas.build(day)
    if day >= 26:  # 27 to 31 December: the New Year party
        import nye
        return nye.build(day)
    L = json.loads((HERE / 'assets/lights.json').read_text())
    random.seed(5)
    bars = ''
    for k in range(1, 31):
        h = 248 if k in (23, 30) else 18 + POOLS[k] / STEP * 6.1  # Eve not to scale: it would leave the window
        cls = ['b']
        if k in (9, 23, 30):
            cls.append('g')
        if day and k < day:
            cls.append('past')
        if day and k == day:
            cls.append('now')
        extra = '<i class="bow"></i>' if k == 30 else ''
        if day and k < day:
            extra += '<i class="ok">✓</i>'
        if day and k == day:
            pool = f'{POOLS[k]:,}'
            side = 'side' if k >= 16 else 'l' if k < 4 else ''
            extra += f'<em class="flag {side}"><b>TODAY</b>{pool} PEP</em>'
        bars += f'<div class="{" ".join(cls)}" style="height:{h:.0f}px">{extra}</div>'
    flakes = ''.join(f'<i class="dot" style="left:{random.randint(30, 790)}px;top:{random.randint(300, 500)}px;width:{(s := random.choice([3, 3, 4, 5]))}px;height:{s}px;opacity:{random.uniform(.5, .95):.2f}"></i>' for _ in range(14))
    flakes += ''.join(f'<i class="flake" style="left:{random.randint(60, 760)}px;top:{random.randint(290, 470)}px">✳</i>' for _ in range(5))
    sky = ''.join(f'<i class="dot" style="left:{random.randint(800, 1195)}px;top:{random.randint(415, 560)}px;width:{(s := random.choice([2, 3, 3, 4]))}px;height:{s}px;opacity:{random.uniform(.4, .9):.2f}"></i>' for _ in range(14))
    kick = f'DAY {day} OF 30 · {POOLS.get(day, 0):,} PEP TODAY · FREE UNTIL DEC 31' if day else 'FREE · EVERY DAY · DEC 2 – DEC 31 · LAN PARTY'
    return f'''<!doctype html><html><head><meta charset="utf-8"><base href="{HERE.as_uri()}/"><link rel="stylesheet" href="base.css"><style>
.main{{left:18px;top:14px;width:784px;height:566px}}
.kick{{margin:4px 24px 0;font:700 16px Silk;letter-spacing:.5px;color:#ffd54a}}
.big{{margin:6px 22px 0;font:900 104px/1 Nun;letter-spacing:-2px;white-space:nowrap;color:#fff;text-shadow:0 5px 0 #0a1f14,0 0 30px rgba(0,0,0,.4)}}
.big b{{color:#ffcf3a;text-shadow:0 5px 0 #6b4a00,0 0 26px rgba(255,207,58,.35)}}
.sub{{margin:6px 24px 0;font:900 32px Nun;color:#62d46e;text-shadow:0 2px 0 #0a1f14}}
.chart{{position:absolute;left:24px;right:24px;bottom:62px;height:205px;display:flex;align-items:flex-end;gap:5px;border-bottom:5px solid #e8eef0}}
.b{{position:relative;flex:1;background:linear-gradient(90deg,#2f8f45,#3aa653 60%,#2b8440);box-shadow:inset 0 -6px 0 rgba(0,0,0,.18)}}
.b::before{{content:"";position:absolute;left:-2px;right:-2px;top:-5px;height:8px;background:#f2f7fb;border-radius:5px 5px 3px 3px;box-shadow:0 2px 0 rgba(0,0,0,.15)}}
.b.g{{background:linear-gradient(90deg,#d9a21b,#f2be2e 60%,#c9921a)}}
.b.past{{filter:saturate(.45) brightness(.75)}}
.b .ok{{position:absolute;left:50%;bottom:6px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#2e9a3e;color:#fff;font:900 11px/16px Nun;font-style:normal;text-align:center;box-shadow:0 0 0 2px #fff}}
.b.now{{background:linear-gradient(90deg,#d62b2b,#ef4b3f 60%,#c21f1f);box-shadow:0 0 0 2px #ffd54a,0 0 18px 4px rgba(255,213,74,.75);z-index:3}}
.flag{{position:absolute;left:50%;bottom:calc(100% + 26px);transform:translateX(-50%);padding:5px 9px 6px;background:#c62828;color:#fff;font:900 17px/1.05 Nun;font-style:normal;text-align:center;white-space:nowrap;box-shadow:0 0 0 2px #ffd54a,0 6px 14px rgba(0,0,0,.45);z-index:5}}
.flag b{{display:block;font:700 13px Silk;letter-spacing:1px;color:#ffd54a}}
.flag::after{{content:"";position:absolute;left:50%;top:100%;margin-left:-11px;border:11px solid transparent;border-top-color:#ffd54a}}
.flag.r{{left:auto;right:-6px;transform:none}} .flag.r::after{{left:auto;right:0;margin:0}}
.flag.l{{left:-6px;transform:none}} .flag.l::after{{left:0;margin:0}}
.flag.side{{left:auto;right:calc(100% + 16px);bottom:auto;top:-4px;transform:none}}
.flag.side::after{{left:100%;top:50%;margin:-11px 0 0 0;border-top-color:transparent;border-left-color:#ffd54a}}
.bow{{position:absolute;left:50%;top:-24px;width:44px;height:22px;margin-left:-22px;background:radial-gradient(circle at 50% 70%,#ff5a4f 0 4px,transparent 5px),radial-gradient(ellipse 11px 8px at 28% 50%,#e53935 92%,transparent 100%),radial-gradient(ellipse 11px 8px at 72% 50%,#e53935 92%,transparent 100%);z-index:2}}
.lab{{position:absolute;bottom:14px;font:800 15px/1.15 Nun;color:#cfe0d4}} .lab b{{display:block;font:900 20px Nun;color:#ffcf3a}}
.greet{{left:820px;top:14px;width:364px;height:168px}}
.gt{{position:absolute;inset:30px 0 0 0;display:grid;place-items:center;text-align:center;background:radial-gradient(70% 80% at 50% 50%,#1f4a30,#142a1f)}}
.gt p{{font:400 52px/1 Lob;color:#e53935;-webkit-text-stroke:2px #ffd54a;paint-order:stroke fill;text-shadow:0 3px 0 #5d0a0a,0 0 18px rgba(255,90,79,.45);transform:rotate(-3deg)}}
.gt span{{display:block;font:400 34px/1 Lob;color:#62d46e;-webkit-text-stroke:1px #0a1f14;margin-top:2px}}
.gt .f{{position:absolute;color:#fff;font:400 18px Nun;opacity:.8}}
.how{{left:820px;top:198px;width:364px;height:222px}}
.how ol{{list-style:none;position:absolute;inset:40px 14px 0 14px}}
.how li{{display:flex;align-items:center;gap:10px;margin-bottom:11px;font:800 17px Nun;white-space:nowrap;color:#fff}}
.how li i{{flex:none;width:24px;height:24px;display:grid;place-items:center;font:700 15px Silk;font-style:normal;background:#2a9a4a;color:#fff;box-shadow:inset -1px -1px 0 #0e3a1d,inset 1px 1px 0 #7ee08a}}
.how li b{{color:#62d46e}}
.how p{{position:absolute;left:14px;right:14px;bottom:12px;font:800 13px/1.35 Nun;color:#bcd2c4}} .how p b{{color:#ffcf3a}}
.mound{{position:absolute;right:-40px;bottom:30px;width:440px;height:120px;background:radial-gradient(ellipse at 50% 100%,#f3f8fc 60%,#dfe9f2 75%,transparent 76%)}}
.santa{{position:absolute;right:34px;bottom:40px;width:165px;filter:drop-shadow(0 0 16px rgba(255,214,90,.35)) drop-shadow(0 6px 5px rgba(0,0,0,.45));z-index:3}}
.wel{{position:absolute;left:836px;top:470px;font:900 27px/1.15 Nun;color:#fff;text-shadow:0 2px 0 #000,0 0 10px rgba(0,0,0,.6);z-index:4;transform:rotate(-4deg)}} .wel b{{color:#ffcf3a;display:block}}
</style></head><body>
<section class="win main"><div class="bar">PEPMAS DROPS.EXE<span class="c"><i>_</i><i>□</i><i>×</i></span></div><div class="bd">
<div class="lights">{L["L780"]}</div>
<p class="kick">{kick}</p>
<p class="big">{TOTAL:,} <b>PEP</b></p>
<p class="sub">Pepecoin airdrop for the whole pond</p>
{flakes}
<div class="chart">{bars}</div>
<div class="lab" style="left:24px">Day 1<b>2,150</b></div><div class="lab" style="left:226px">Dec 10<b>19,350</b></div><div class="lab" style="left:560px">Dec 24 🎅<b>{POOLS[23]:,}</b></div><div class="lab" style="left:690px">Dec 31<b>{POOLS[30]:,}</b></div>
</div></section>
<section class="win greet"><div class="bar">GREETINGS.EXE<span class="c"><i>_</i><i>□</i><i>×</i></span></div><div class="gt"><i class="f" style="left:14px;top:10px">✳</i><i class="f" style="right:14px;top:10px">✳</i><i class="f" style="left:14px;bottom:8px">✳</i><i class="f" style="right:14px;bottom:8px">✳</i><p>Happy Pepmas<span>frens</span></p></div></section>
<section class="win how"><div class="bar">HOW TO JOIN.TXT<span class="c"><i>_</i><i>□</i><i>×</i></span></div><ol>
<li><i>1</i><span>Open <b>pepecoinhub.com/pepmas</b></span></li>
<li><i>2</i><span>Click the gift → <b>Grab my share</b></span></li>
<li><i>3</i><span>Paste your <b>PEP address</b>, press <b>Join</b></span></li></ol>
<p>Your PEP address starts with <b>P</b> (not 0x).<br>Never type a seed phrase. Anywhere.</p></section>
{sky}<div class="mound"></div><img class="santa" src="assets/santa-pepe.webp" alt=""><p class="wel">All frens<b>welcome!</b></p>
<div class="task"><span class="u">pepecoinhub.com/<b>pepmas</b></span><span class="t">PondOS 98 · the Pepecoin community arcade</span></div>
</body></html>'''


async def shoot(page_html, out):
    from playwright.async_api import async_playwright
    tmp = HERE / '_ad.html'
    tmp.write_text(page_html, encoding='utf-8')
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
            pg = await b.new_page(viewport={'width': 1200, 'height': 630})
            await pg.goto(tmp.as_uri())
            await pg.wait_for_timeout(600)
            await pg.screenshot(path=str(out))
            await b.close()
    finally:
        tmp.unlink(missing_ok=True)


if __name__ == '__main__':
    day = max(0, min(30, int(sys.argv[1])))
    asyncio.run(shoot(build(day), pathlib.Path(sys.argv[2]).resolve()))
    print('ad:', sys.argv[2])
