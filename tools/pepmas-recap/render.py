#!/usr/bin/env python3
"""Pepmas daily recap slide (owner, 2026-12-04).

    python3 tools/pepmas-recap/render.py stats.json out.png

stats.json: the "recap" object from stats.sql. Draws a 1200x630 slide in the PondOS Pepmas look:
the day's frens (with the change against the day before and a record badge), six tiles, a chart of every day
(frens and PEP per fren),
today's pool and the Santa frog (assets/santa-frog.png, used with the owner's permission).
Needs Python Playwright with Chromium.
"""
import asyncio
import html
import json
import pathlib
import random
import sys

HERE = pathlib.Path(__file__).resolve().parent


def fmt(x):
    x = float(x or 0)
    return f'{x:,.0f}' if abs(x - round(x)) < 1e-9 or x >= 100 else f'{x:,.1f}'


def chart(hist, day):
    """Bars: frens per day. Line: PEP each fren got that day (the pool split equally). 300x200 SVG."""
    W, H, L, R, T, B = 306, 196, 6, 6, 30, 26
    pts = []
    for i, h in enumerate(hist):
        n = int(h.get('frens') or 0)
        pool = float(h.get('pool') or 2150 * (i + 1))
        pts.append((n, pool / n if n else 0))
    if not pts:
        return ''
    k = len(pts)
    top_n = max(p[0] for p in pts) or 1
    top_e = max(p[1] for p in pts) or 1
    slot = (W - L - R) / k
    bw = max(4, min(22, slot * .68))
    ih = H - T - B
    out = [f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">']
    for f in (.5, 1):
        y = T + ih * (1 - f)
        out.append(f'<line x1="{L}" x2="{W - R}" y1="{y:.1f}" y2="{y:.1f}" stroke="#2a5a3a" stroke-dasharray="3 4"/>')
    line = []
    for i, (n, each) in enumerate(pts):
        cx = L + slot * (i + .5)
        bh = max(3, ih * n / top_n)
        last = i == k - 1
        out.append(f'<rect x="{cx - bw / 2:.1f}" y="{T + ih - bh:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="2" fill="{"#62d46e" if last else "#2f8f48"}"/>')
        line.append((cx, T + ih - ih * .92 * each / top_e))
    out.append('<polyline fill="none" stroke="#ffcf3a" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" points="'
               + ' '.join(f'{x:.1f},{y:.1f}' for x, y in line) + '"/>')
    for i, (x, y) in enumerate(line):
        last = i == k - 1
        out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{5.5 if last else 3}" fill="#ffcf3a" stroke="#142a1f" stroke-width="{2 if last else 1}"/>')
    # labels: first and last day under the axis, the last values next to the last bar and dot
    fx = L + slot * .5
    lx = L + slot * (k - .5)
    out.append(f'<text x="{fx - bw / 2:.1f}" y="{H - 8}" fill="#bcd2c4" font-size="13" font-weight="800">D1</text>')
    if k > 1:
        out.append(f'<text x="{min(lx + bw / 2, W - 1):.1f}" y="{H - 8}" fill="#fff" font-size="13" font-weight="900" text-anchor="end">D{day}</text>')
    n_last, e_last = pts[-1]
    # legend with the newest values (no labels inside the plot: bars and line meet at the top)
    out.append(f'<rect x="{L}" y="3" width="12" height="12" rx="2" fill="#62d46e"/>'
               f'<text x="{L + 17}" y="14" fill="#bcd2c4" font-size="13" font-weight="800">frens <tspan fill="#fff" font-weight="900">{n_last}</tspan></text>')
    out.append(f'<circle cx="{L + 120}" cy="9" r="5.5" fill="#ffcf3a"/>'
               f'<text x="{L + 131}" y="14" fill="#bcd2c4" font-size="13" font-weight="800">PEP per fren <tspan fill="#ffcf3a" font-weight="900">~{e_last:,.1f}</tspan></text>')
    out.append('</svg>')
    return ''.join(out)


def build(r):
    e = html.escape
    day = int(r['day_no'])
    frens = int(r['frens'] or 0)
    hist = r.get('history') or []
    prev = hist[-2]['frens'] if len(hist) >= 2 else None
    best_before = max([h['frens'] for h in hist[:-1]] or [0])
    pills = []
    if prev:
        ch = (frens - prev) / prev * 100
        pills.append(('', f'{"+" if ch >= 0 else ""}{ch:.0f}% vs day {day - 1}') if abs(ch) >= 0.5 else ('', f'same as day {day - 1}'))
    if frens > best_before:
        pills.append(('r', '🏆 new record'))
    pool = float(r['pool'] or 0)
    each = pool / frens if frens else 0
    tiles = [
        ('', str(r.get('new_frens', 0)), 'brand-new frens, first time in the pond'),
        ('', str(r.get('back_again', 0)), f'day-{day - 1} frens came back for more' if day > 1 else 'frens joined on day one'),
        ('', fmt(r.get('unique_frens', 0)), f'frens joined Pepmas in {day} days'),
        ('g', f'~{each:,.1f} <small>PEP</small>', f'for every fren from the {fmt(pool)} pool'),
        ('', str(r.get('guessers', 0)), 'played Pepe Guesser'),
        ('', str(r.get('curl_matches', 0)), 'Pond Curling duels thrown'),
    ]
    # the chart: every day so far, frens as bars and PEP per fren as a line (owner, 2026-12-13)
    bars = chart(hist, day)
    lights = json.loads((HERE / 'assets/lights.json').read_text())['L780']
    random.seed(day)
    sky = ''.join(
        f'<i class="dot" style="left:{random.randint(800, 1195)}px;top:{random.randint(300, 560)}px;'
        f'width:{(s := random.choice([2, 3, 3, 4]))}px;height:{s}px;opacity:{random.uniform(.4, .9):.2f}"></i>' for _ in range(16))
    date_txt = f'{int(str(r["day_date"])[8:])} DECEMBER'
    today = r.get('today_pool')
    today_box = (f'<p>🎁 Day {day + 1} is open now</p><p class="p">{fmt(today)} <small>PEP</small></p>'
                 f'<p style="font-size:15px">split equally, paid out after midnight</p>'
                 f'<p class="l">Join at <b>pepecoinhub.com/pepmas</b></p>') if today else \
                '<p>🎆 That was the last drop</p><p class="p">THANK YOU</p><p class="l">Happy New Year, <b>frens!</b></p>'
    bubble = random.choice(['The pond keeps growing, frens! 🐸', 'Ho ho hop! What a day, frens 🎄', 'More frogs, more fun! 🐸',
                            'See you in the pond tonight! 🎁']) if prev is None or frens >= prev else 'Bring a fren, the gift grows! 🎁'
    return f'''<!doctype html><html><head><meta charset="utf-8"><base href="{HERE.as_uri()}/"><link rel="stylesheet" href="base.css"><style>
.main{{left:18px;top:14px;width:784px;height:566px}}
.kick{{margin:4px 24px 0;font:700 16px Silk;letter-spacing:.5px;color:#ffd54a}}
.head{{display:flex;align-items:flex-end;gap:16px;margin:8px 24px 0}}
.head .n{{font:900 104px/0.9 Nun;letter-spacing:-2px;text-shadow:0 5px 0 #0a1f14}}
.head .w{{font:900 28px/1.05 Nun;color:#62d46e;padding-bottom:6px}}
.pill{{display:inline-block;margin:12px 0 0 24px;padding:6px 14px;font:900 22px Nun;color:#3a2a00;background:#ffcf3a;box-shadow:0 4px 0 #8a6200}}
.pill.r{{margin-left:10px;background:#e53935;color:#fff;box-shadow:0 4px 0 #7a1010}}
.grid{{position:absolute;left:24px;right:24px;bottom:22px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}}
.t{{background:#0f2219;border:2px solid #2a9a4a;padding:12px 14px 10px;box-shadow:inset 0 0 0 1px #0a1712}}
.t b{{display:block;font:900 42px/1 Nun;color:#fff}} .t b small{{font-size:22px;color:#ffcf3a}}
.t span{{display:block;margin-top:4px;font:800 16px/1.2 Nun;color:#bcd2c4}}
.t.g b{{color:#ffcf3a}}
.trend{{position:absolute;right:22px;top:84px;font-family:Nun}} .trend svg text{{font-family:Nun}}
.today{{left:820px;top:14px;width:364px;height:262px}}
.today .in{{position:absolute;inset:30px 0 0 0;padding:14px 16px;background:radial-gradient(70% 80% at 50% 30%,#1f4a30,#142a1f)}}
.today p{{font:900 19px Nun;color:#bcd2c4}}
.today .p{{font:900 58px/1 Nun;color:#ffcf3a;text-shadow:0 4px 0 #6b4a00;margin:6px 0 2px}} .today .p small{{font-size:26px}}
.today .l{{font:900 21px Nun;color:#fff;margin-top:12px}} .today .l b{{color:#62d46e}}
.party{{position:absolute;right:14px;bottom:36px;width:240px;z-index:3;filter:drop-shadow(0 8px 6px rgba(0,0,0,.5))}}
.bub{{position:absolute;left:830px;top:300px;width:200px;padding:10px 12px;background:#fff;color:#142a1f;font:900 19px/1.15 Nun;border-radius:14px;box-shadow:0 6px 14px rgba(0,0,0,.4);z-index:4;transform:rotate(-3deg)}}
.bub::after{{content:"";position:absolute;right:18px;bottom:-14px;border:10px solid transparent;border-top-color:#fff;border-left-color:#fff}}
.mound{{position:absolute;right:-40px;bottom:30px;width:440px;height:110px;background:radial-gradient(ellipse at 50% 100%,#f3f8fc 60%,#dfe9f2 75%,transparent 76%)}}
</style></head><body>
<section class="win main"><div class="bar">POND STATS.EXE · DAY {day} RECAP<span class="c"><i>_</i><i>□</i><i>×</i></span></div><div class="bd">
<div class="lights">{lights}</div>
<p class="kick">PEPMAS DROPS · DAY {day} · {date_txt}</p>
<div class="head"><span class="n">{frens}</span><span class="w">frens joined<br>yesterday's drop</span></div>
<div class="trend">{bars}</div>
{''.join(f'<span class="pill {c}">{e(t)}</span>' for c, t in pills)}
<div class="grid">{''.join(f'<div class="t {c}"><b>{v}</b><span>{e(t)}</span></div>' for c, v, t in tiles)}</div></div></section>
<section class="win today"><div class="bar">TODAY.EXE<span class="c"><i>_</i><i>□</i><i>×</i></span></div><div class="in">{today_box}</div></section>
{sky}<div class="mound"></div><p class="bub">{e(bubble)}</p><img class="party" src="assets/santa-frog.png" alt="">
<div class="task"><span class="u">pepecoinhub.com/<b>pepmas</b></span><span class="t">PondOS 98 · the Pepecoin community arcade</span></div>
</body></html>'''


async def shoot(page_html, out):
    from playwright.async_api import async_playwright
    tmp = HERE / '_slide.html'
    tmp.write_text(page_html, encoding='utf-8')
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            pg = await b.new_page(viewport={'width': 1200, 'height': 630})
            await pg.goto(tmp.as_uri())
            await pg.wait_for_timeout(600)
            await pg.screenshot(path=str(out))
            await b.close()
    finally:
        tmp.unlink(missing_ok=True)


if __name__ == '__main__':
    data = json.loads(pathlib.Path(sys.argv[1]).read_text())
    data = data.get('recap', data)
    asyncio.run(shoot(build(data), pathlib.Path(sys.argv[2]).resolve()))
    print('slide:', sys.argv[2])
