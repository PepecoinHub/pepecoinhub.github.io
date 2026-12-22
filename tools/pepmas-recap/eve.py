#!/usr/bin/env python3
"""Pepmas Eve card (owner, 2026-12-22): the open golden gift, for day 23 (24 December) instead of the bar chart.

ad.py 23 and days.py 23 use it. Alone: python3 tools/pepmas-recap/eve.py out.png
"""
import asyncio
import json
import pathlib
import random
import sys

HERE = pathlib.Path(__file__).resolve().parent
IMG = '../../docs/meme/img/'
C = '<span class="c"><i>_</i><i>□</i><i>×</i></span>'


def dots(n, x0, x1, y0, y1, seed):
    random.seed(seed)
    return ''.join(f'<i class="dot" style="left:{random.randint(x0,x1)}px;top:{random.randint(y0,y1)}px;width:{(s:=random.choice([2,3,3,4,5]))}px;height:{s}px;opacity:{random.uniform(.35,.95):.2f}"></i>' for _ in range(n))


DEFS = '''<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".55" stop-color="#e8b02c"/><stop offset="1" stop-color="#b57a0c"/></linearGradient>
<linearGradient id="r" x1="0" x2="1"><stop offset="0" stop-color="#b81c22"/><stop offset=".5" stop-color="#ff5a4f"/><stop offset="1" stop-color="#a31515"/></linearGradient>
<linearGradient id="in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffd54a"/></linearGradient></defs>'''
BOW = '''<g stroke="#7d0f12" stroke-width="3" fill="url(#r)"><path d="M0 0 C-22 -46 -78 -52 -74 -20 C-72 4 -30 6 0 0Z"/><path d="M0 0 C22 -46 78 -52 74 -20 C72 4 30 6 0 0Z"/><path d="M-6 2 L-40 34 L-22 32 L-16 44 L4 6Z"/><path d="M6 2 L40 34 L22 32 L16 44 L-4 6Z"/><rect x="-13" y="-15" width="26" height="24" rx="7"/></g>'''
BOX = '''<rect x="30" y="120" width="200" height="140" rx="4" fill="url(#g)" stroke="#6d4a06" stroke-width="3"/><rect x="110" y="120" width="40" height="140" fill="url(#r)"/><rect x="30" y="248" width="200" height="12" fill="rgba(0,0,0,.16)"/>'''
LID = '''<rect x="16" y="84" width="228" height="42" rx="5" fill="url(#g)" stroke="#6d4a06" stroke-width="3"/><rect x="108" y="84" width="44" height="42" fill="url(#r)"/>'''
GIFT = f'<svg viewBox="0 0 260 264" overflow="visible">{DEFS}<ellipse cx="130" cy="121" rx="98" ry="15" fill="url(#in)"/>{BOX}<g transform="translate(150 -52) rotate(17 130 105)">{LID}<g transform="translate(130 82)">{BOW}</g></g></svg>'


def build():
    L = json.loads((HERE / 'assets/lights.json').read_text())['L780']
    rays = ''.join(f'<path d="M0 0 L-26 -520 L26 -520Z" transform="rotate({a})" fill="url(#ry)"/>' for a in range(-64, 65, 16))
    return f'''<!doctype html><html><head><meta charset="utf-8"><base href="{HERE.as_uri()}/"><link rel="stylesheet" href="base.css"><style>
body{{background:#04140f url({IMG}wall-aurora.webp) 50% 42%/cover}}
.win{{background:#152a20}}
.gold{{border-color:#e6c36a;box-shadow:inset -2px -2px 0 #8a6414,inset 2px 2px 0 #fff3c4,0 0 34px rgba(255,205,96,.35),0 10px 28px rgba(0,0,0,.55)}}
.gt{{color:#ffcf3a;text-shadow:0 5px 0 #6b4a00,0 0 30px rgba(255,207,58,.45)}}
.main{{left:18px;top:14px;width:784px;height:566px;overflow:hidden}}
.main .bd{{background:linear-gradient(180deg,rgba(10,34,25,.96) 0 34%,rgba(10,34,25,.35) 62%,transparent),url({IMG}wall-aurora.webp) 18% 100%/1150px auto}}
.kick{{margin:4px 24px 0;font:700 17px Silk;letter-spacing:.5px;color:#ffd54a;white-space:nowrap}}
.big{{margin:8px 22px 0;font:900 122px/1 Nun;letter-spacing:-3px;white-space:nowrap;position:relative;z-index:2}} .big b{{color:#fff;text-shadow:0 5px 0 #0a1f14}}
.sub{{margin:8px 24px 0;font:900 29px Nun;color:#7be386;text-shadow:0 2px 0 #0a1f14;position:relative;z-index:2}}
.rays{{position:absolute;left:392px;top:398px;overflow:visible;width:1px;height:1px}}
.snowb{{position:absolute;left:-60px;right:-60px;bottom:-70px;height:150px;border-radius:50%;background:linear-gradient(#f6fafd,#cddcea)}}
.gift{{position:absolute;left:290px;bottom:34px;width:204px;filter:drop-shadow(0 0 26px rgba(255,213,74,.9))}}
.pb{{position:absolute;left:628px;bottom:34px;height:196px;transform:rotate(5deg);filter:drop-shadow(0 6px 8px rgba(0,0,0,.5))}}
.bk{{position:absolute;left:48px;bottom:34px;height:180px;transform:rotate(-5deg);box-shadow:0 6px 12px rgba(0,0,0,.5)}}
.cap{{position:absolute;bottom:12px;padding:4px 10px 5px;background:#c62828;box-shadow:0 0 0 2px #ffd54a;font:900 17px Nun;white-space:nowrap}}
.greet{{left:820px;top:14px;width:364px;height:168px}}
.g{{position:absolute;inset:30px 0 0 0;display:grid;place-items:center;text-align:center;background:radial-gradient(70% 80% at 50% 50%,#1f4a30,#142a1f)}}
.g p{{font:400 50px/1 Lob;color:#e53935;-webkit-text-stroke:2px #ffd54a;paint-order:stroke fill;text-shadow:0 3px 0 #5d0a0a;transform:rotate(-3deg)}} .g span{{display:block;font:400 38px/1 Lob;color:#ffd54a;-webkit-text-stroke:0;margin-top:4px}}
.how{{left:820px;top:198px;width:364px;height:222px}}
.how ol{{list-style:none;position:absolute;inset:42px 14px 0 14px}} .how li{{display:flex;align-items:center;gap:10px;margin-bottom:11px;font:800 17px Nun;white-space:nowrap}}
.how li i{{flex:none;width:24px;height:24px;display:grid;place-items:center;font:700 15px Silk;background:#2a9a4a;box-shadow:inset -1px -1px 0 #0e3a1d,inset 1px 1px 0 #7ee08a}} .how li b{{color:#7be386}}
.how p{{position:absolute;left:14px;right:14px;bottom:12px;font:800 14px/1.35 Nun;color:#d5e4da}} .how p b{{color:#ffcf3a}}
.mound{{position:absolute;right:-70px;bottom:-40px;width:458px;height:170px;border-radius:50%;background:linear-gradient(#f6fafd,#cddcea)}}
.santa{{position:absolute;right:26px;bottom:40px;width:165px;filter:drop-shadow(0 0 16px rgba(255,214,90,.45));z-index:3}}
.until{{position:absolute;left:826px;top:446px;padding:8px 13px 9px;background:#c62828;box-shadow:0 0 0 3px #ffd54a,0 6px 14px rgba(0,0,0,.45);font:900 23px/1.15 Nun;transform:rotate(-4deg);z-index:4}} .until b{{display:block;font:700 14px Silk;color:#ffd54a}}
</style></head><body>{dots(26,800,1195,420,570,3)}
<section class="win main gold"><div class="bar">PEPMAS EVE.EXE{C}</div><div class="bd"><div class="lights">{L}</div>
<p class="kick">DAY 23 OF 30 · TODAY ONLY · THE BIGGEST GIFT OF PEPMAS</p><p class="big gt">250,000 <b>PEP</b></p><p class="sub">Free, split equally between every fren who joins</p>
<svg class="rays"><defs><linearGradient id="ry" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe27a" stop-opacity=".75"/><stop offset=".48" stop-color="#ffe27a" stop-opacity="0"/></linearGradient></defs>{rays}</svg>
{dots(34,10,770,240,500,8)}<div class="snowb"></div><img class="bk" src="{IMG}dogecoin-tricks.jpg"><img class="pb" src="{IMG}pepboy-98.webp"><div class="gift">{GIFT}</div>
<p class="cap" style="left:38px">Last call: free ebook draw</p><p class="cap" style="right:20px">PEP Boy for everyone</p></div></section>
<section class="win greet gold"><div class="bar">GREETINGS.EXE{C}</div><div class="g"><p>Happy Pepmas<span>Eve, frens!</span></p></div></section>
<section class="win how gold"><div class="bar">HOW TO JOIN.TXT{C}</div><ol><li><i>1</i><span>Open <b>pepecoinhub.com/pepmas</b></span></li><li><i>2</i><span>Click the gift → <b>Grab my share</b></span></li><li><i>3</i><span>Paste your <b>PEP address</b>, press <b>Join</b></span></li></ol><p>Your PEP address starts with <b>P</b> (not 0x).<br>Never type a seed phrase. Anywhere.</p></section>
<div class="mound"></div><img class="santa" src="assets/santa-pepe.webp"><p class="until"><b>OPEN UNTIL</b>Dec 24<br>23:00 UTC</p>
<div class="task"><span class="u">pepecoinhub.com/<b>pepmas</b></span><span class="t">PondOS 98 · the Pepecoin community arcade</span></div>
</body></html>'''


if __name__ == '__main__':
    import ad
    asyncio.run(ad.shoot(build(), pathlib.Path(sys.argv[1]).resolve()))
    print('eve:', sys.argv[1])
