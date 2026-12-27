#!/usr/bin/env python3
"""Frog Year's Eve colours for the Pepmas pieces (owner, 2026-12-22): docs/meme/nye.css.

Reads the Pepmas rules of meme.css, scene.css and pepmas.css and writes the same rules under .season-nye with the
Christmas reds and greens turned into violet and night blue. boot.js (PondOS) and scene.js (/pepmas) load the file
only from 27 December to 1 January. After a change to the Pepmas colours: python scripts/build_nye_css.py
"""
import re
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent / 'docs'
MAP = {
    '#8e1414': '#3b1a78', '#a51818': '#4a2494', '#c62828': '#6a35c9', '#b71c1c': '#5527a8', '#d62b2b': '#7a45d6', '#e53935': '#8a55e6',
    '#a31515': '#4a1f99', '#5d0a0a': '#22104f', '#7a1010': '#3b1a78', '#ff8a80': '#b794ff', '#b8323a': '#6a35c9', '#5c100e': '#22104f', '#ff5a4f': '#ff8ac2',
    '#2e7d32': '#1f3f8f', '#1b5e20': '#16265c', '#0e2618': '#14123a', '#143523': '#1e1b52', '#1f4d30': '#2d2873', '#2f6b45': '#4a43a3', '#04120a': '#07061c',
    '#173b2a': '#231a55', '#4f8a62': '#6f66cf', '#0b1d12': '#0e0c2b', '#26603b': '#383291', '#1a4229': '#262262', '#050d08': '#0a0820', '#173117': '#1a1747',
    '#0e1f0e': '#100e30', '#2a3a2e': '#2b2856', '#9fb7a5': '#a9a4d6', '#cfe3d3': '#d5d0f2', '#9fdcb0': '#b9a8ff', '#6f8f77': '#857fb8', '#dfeee2': '#e4e0ff',
    '#e4f0d8': '#e8e4ff', '#b9cfae': '#c3bce8', '#1d2a1d': '#2a2550', '#5dff7a': '#c29bff', '#ff4d4d': '#ff7ab8', '#1f6b35': '#383291', '#eef6ff': '#2b2166',
    '#e9f2fb': '#3a2f78', '#36506b': '#e8e4ff', '#9fe07c': '#8ff0c0', 'rgba(20,53,35,': 'rgba(30,27,82,', 'rgba(14,38,24,': 'rgba(20,18,58,',
    # the bulbs and the wire in the LAN Party drop, the payout table and the Pond Guide bar in PEPMAS.EXE (owner, 26 Dec 2026)
    '#e8483f': '#ff7ab8', '#6fd06b': '#c29bff', '#2a3a28': '#2a2550', '#3e6b34': '#5a50b8',
    '#1b4429': '#3b1a78', '#06140c': '#0c0a24', '#1d3d29': '#2d2873', '#1d5a39': '#4a2494', '#123a26': '#1f2f78',
    'rgba(255,255,255,.35)': 'rgba(150,120,255,.4)', 'rgba(255,90,79,': 'rgba(255,138,194,', 'rgba(198,40,40,': 'rgba(122,69,214,',
}
PICK = re.compile(r'pm-|pmd|pmx|sm-pepmas|lan-drop\.pepmas|\.pms|\.pmg|#pepmas')


def blocks(css):
    i = 0
    while True:
        j = css.find('{', i)
        if j < 0:
            return
        depth, k = 1, j + 1
        while depth:
            depth += {'{': 1, '}': -1}.get(css[k], 0)
            k += 1
        yield css[i:j].split(';')[-1].strip(), css[j + 1:k - 1]
        i = k


def recolour(text):
    for a, b in MAP.items():
        text = re.sub(re.escape(a), b, text, flags=re.I)
    return text


def scope(sel):
    out = []
    for s in re.split(r',(?![^(]*\))', sel):
        s = s.strip()
        out.append('.season-nye' + s if re.match(r'\.(pondos|pm-home|pm-desk)', s) and not s.startswith('.pondos .') or s.startswith('.pondos .') else '.season-nye ' + s)
    return ', '.join(out)


def convert(css, every, frames):
    out = []
    for head, body in blocks(css):
        if head.startswith('@keyframes'):
            continue
        if head.startswith('@'):
            if head.startswith(('@media', '@container')):
                inner = convert(body, every, frames)
                if inner:
                    out.append(head + ' {\n' + '\n'.join(inner) + '\n}')
            continue
        if not every and not PICK.search(head):
            continue
        keep = []
        for d in re.split(r';(?![^(]*\))', body):
            d = d.strip()
            if not d or 'url(' in d:
                continue
            new = recolour(d)
            for name in frames:
                new = re.sub(r'(?<![\w-])' + name + r'(?![\w-])', 'nye-' + name, new) if new.startswith('animation') else new
            if new != d:
                keep.append(new)
        if keep:
            out.append(scope(head) + ' { ' + '; '.join(keep) + '; }')
    return out


# the fuse with the rocket (owner, 27 Dec 2026): --nye-p is how much of it has burnt, 0 to 1. Only the spark moves.
FUSE = """/* the fuse */
.season-nye .nye-fuse { --w: calc(100% - 44px); position: absolute; top: 0; left: 8px; right: 6px; height: 26px; z-index: 4; pointer-events: none; }
.season-nye .nye-fuse i { position: absolute; }
.season-nye .nf-ash { left: 0; width: calc(var(--nye-p, .03) * var(--w)); top: 13px; height: 3px; border-radius: 2px; background: repeating-linear-gradient(90deg, #6d6791 0 7px, #4a4570 7px 10px, transparent 10px 12px); }
.season-nye .nf-rope { left: calc(var(--nye-p, .03) * var(--w)); right: 34px; top: 11px; height: 7px; border-radius: 4px; background: repeating-linear-gradient(115deg, #e6c084 0 4px, #a9763a 4px 6px); box-shadow: 0 2px 0 rgba(0,0,0,.35); }
.season-nye .nf-spark { left: calc(var(--nye-p, .03) * var(--w) - 15px); top: -1px; width: 30px; height: 30px; will-change: transform; animation: nf-fizz .9s steps(5) infinite; background: radial-gradient(circle, #fff 0 12%, #ffe58a 20%, rgba(255,150,40,.75) 34%, transparent 52%), repeating-conic-gradient(rgba(255,213,74,.95) 0 7deg, transparent 7deg 45deg); -webkit-mask: radial-gradient(circle, #000 0 55%, transparent 72%); mask: radial-gradient(circle, #000 0 55%, transparent 72%); }
@keyframes nf-fizz { 0% { transform: rotate(0) scale(1); } 40% { transform: rotate(50deg) scale(1.18); } 70% { transform: rotate(100deg) scale(.86); } 100% { transform: rotate(135deg) scale(1); } }
.season-nye .nf-rocket { position: absolute; right: 4px; top: -7px; transform: rotate(40deg); transform-origin: 50% 60%; overflow: visible; filter: drop-shadow(0 2px 2px rgba(0,0,0,.5)); }
.season-nye .nye-fuse.nf-days { position: relative; left: 0; right: 0; height: 34px; margin: 2px 0 8px; }
.season-nye .lan-drop.pepmas > .nye-fuse.nf-days { position: relative; }
.season-nye .nye-fuse small { position: absolute; top: 21px; left: calc(var(--at) * var(--w)); transform: translateX(-50%); font: 700 10px/1.2 var(--f-chrome, sans-serif); color: #c3bce8; }
.season-nye.nye-lit .nf-rope, .season-nye.nye-lit .nf-spark, .season-nye.nye-lit .nf-rocket { display: none; }
.season-nye.nye-lit .nf-ash { width: 100%; }
.season-nye .nye-fly { position: fixed; left: -13px; top: -24px; z-index: 9500; pointer-events: none; will-change: transform; }
.season-nye .nye-fly .nf-rocket { display: block; position: static; transform: none; filter: none; }
.season-nye .nye-fly > i { position: absolute; left: 4px; top: 34px; width: 16px; height: 46px; border-radius: 50% 50% 50% 50% / 20% 20% 80% 80%; background: linear-gradient(#fff, #ffd54a 25%, #ff7a2a 60%, transparent); }
.season-nye .pm-card { padding-top: 36px; }
@media (prefers-reduced-motion: reduce) { .season-nye .nf-spark { animation: none; } }"""


def main():
    parts = ["/* Made by scripts/build_nye_css.py. Do not edit by hand. Frog Year's Eve colours of the Pepmas pieces, 27 Dec - 1 Jan. */"]
    for name, every in (('meme/meme.css', False), ('pepmas/scene.css', True), ('pepmas/pepmas.css', True)):
        css = re.sub(r'/\*.*?\*/', '', (DOCS / name).read_text(encoding='utf-8'), flags=re.S)
        frames = []
        for head, body in blocks(css):
            if head.startswith('@keyframes') and (every or PICK.search(head)) and recolour(body) != body:
                n = head.split()[1]
                frames.append(n)
                parts.append('@keyframes nye-' + n + ' {' + recolour(body) + '}')
        parts += convert(css, every, frames)
    parts.append(FUSE)
    (DOCS / 'meme/nye.css').write_text('\n'.join(parts) + '\n', encoding='utf-8')
    print('nye.css:', len(parts), 'rules')


if __name__ == '__main__':
    main()
