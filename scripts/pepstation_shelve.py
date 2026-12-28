#!/usr/bin/env python3
"""Second half of the PEPSTATION robot: takes the folder the first job made and puts the pictures on the site.

The first job opened strangers' pages, so nothing in the folder is trusted: only files named <number>.jpg count, every picture
is opened and saved again as a small JPEG (640 px, no hidden data), and only three known fields go into docs/data/pepstation.json.
Usage: python3 scripts/pepstation_shelve.py <folder>
"""
import hashlib, io, json, re, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'docs' / 'data'
Image.MAX_IMAGE_PIXELS = 1280 * 720 * 4


def picture(raw):
    """A 16:9 cover: the whole game in the middle, its own colours, darker, on the sides."""
    im = Image.open(io.BytesIO(raw)); im.load(); im = im.convert('RGB'); w, h = 640, 360
    k = max(w / im.width, h / im.height); back = im.resize((max(w, round(im.width * k)), max(h, round(im.height * k))))
    x, y = (back.width - w) // 2, (back.height - h) // 2
    back = back.crop((x, y, x + w, y + h)).resize((16, 9)).resize((w, h), Image.BICUBIC).point(lambda v: v * 0.45)
    k = min(w / im.width, h / im.height); game = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    clean = Image.new('RGB', (w, h)); clean.paste(back, (0, 0))   # a new picture: Pillow would carry hidden comments over
    clean.paste(game, ((w - game.width) // 2, (h - game.height) // 2)); out = io.BytesIO(); clean.save(out, 'JPEG', quality=80); return out.getvalue()


def main(folder, root=ROOT):
    folder, book, shelf = Path(folder), root / 'pepstation.json', root / 'pepstation'
    data = json.loads((folder / 'found.json').read_text()); known = json.loads(book.read_text()) if book.exists() else {}
    live = {str(int(i)) for i in data['live']}; shelf.mkdir(parents=True, exist_ok=True)
    for key, f in data['found'].items():
        if not re.fullmatch(r'[1-9][0-9]{0,8}', str(key)) or key not in live: continue
        r = f.get('r'); entry = {'r': round(float(r), 3) if isinstance(r, (int, float)) and 0.4 < r < 3 else None, 'mark': re.sub(r'[^0-9a-f]', '', str(f.get('mark', '')))[:16], 'pic': known.get(key, {}).get('pic')}
        if int(f.get('tries') or 0) and not entry['pic']: entry['tries'] = int(f['tries'])
        src = folder / (key + '.jpg')
        if src.is_file() and not src.is_symlink() and src.stat().st_size < 3_000_000:
            try:
                jpg = picture(src.read_bytes()); entry['pic'] = key + '-' + hashlib.sha256(jpg).hexdigest()[:8] + '.jpg'; (shelf / entry['pic']).write_bytes(jpg)
            except Exception as e: print('not a picture:', key, type(e).__name__)
        known[key] = entry
    known = {k: v for k, v in sorted(known.items(), key=lambda x: int(x[0])) if k in live}   # a game that is gone takes its picture along
    keep = {v['pic'] for v in known.values() if v.get('pic')}
    for p in shelf.glob('*.jpg'):
        if p.name not in keep: p.unlink()
    book.write_text(json.dumps(known, indent=0, separators=(',', ':')) + '\n'); print(len(known), 'games in the book,', len(keep), 'pictures')


if __name__ == '__main__': main(sys.argv[1])
