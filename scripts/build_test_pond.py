#!/usr/bin/env python3
"""TEST POND (owner, 28 Dec 2026): a hidden copy of PondOS with the drafts that are not public yet, for frens from the Discord.

Run it on the branch that holds the drafts: python3 scripts/build_test_pond.py <folder>. It writes docs/<folder>/, a sibling of
docs/meme/, so every ../ address works unchanged. Only that folder goes to main. Nothing links to it and search engines are told
to stay out; the address is the only lock. It looks exactly like the public release will (owner, 28 Dec 2026). The copy never becomes the installed app and never touches the notifications.

The same build as meme/2027 is the New Year version (owner, 28 Dec 2026): every fren moves there after the rocket, at midnight of
their own clock (boot.js and 32-pepmas-season.js on main). It lies inside /meme/, so the installed app and the notifications stay.
On 1 January at noon UTC, when it is 2027 everywhere, the same version becomes /meme/ itself.
"""
import re, shutil, sys
from pathlib import Path

DOCS = Path(__file__).resolve().parents[1] / 'docs'
MEME = DOCS / 'meme'


def swap(text, old, new, times=1):
    assert text.count(old) == times, (old, text.count(old))
    return text.replace(old, new)


def edit(path, *pairs):
    s = path.read_text(encoding='utf-8')
    for p in pairs: s = swap(s, *p)
    path.write_text(s, encoding='utf-8')


def private(s):
    s, n = re.subn(r'<meta name="robots" content="[^"]*">', '<meta name="robots" content="noindex, nofollow">', s)
    if not n: s = s.replace('<title>', '<meta name="robots" content="noindex, nofollow">\n<title>', 1)
    s = re.sub(r'<link rel="(?:canonical|manifest|alternate)"[^>]*>\n?', '', s)
    s = re.sub(r'<meta (?:property="og|name="twitter):[^>]*>\n?', '', s)
    return s


def main(name):
    assert re.fullmatch(r'pond-test-[a-z0-9]{6,12}|meme/2027', name); year = name == 'meme/2027'
    out = DOCS / name
    if out.exists(): shutil.rmtree(out)
    shutil.copytree(MEME, out, ignore=shutil.ignore_patterns('sw.js', 'pondos.webmanifest', '2027'))
    if year:   # one folder deeper
        for p in out.iterdir():
            if p.suffix in ('.html', '.js', '.mjs', '.css'): t = p.read_text(encoding='utf-8'); p.write_text(t.replace('../', '../../'), encoding='utf-8')
    for p in out.glob('*.html'):
        s = private(p.read_text(encoding='utf-8'))
        p.write_text(s, encoding='utf-8')
    # PEPSTATION is open here without the ?beta= flag, which would follow the tester to the real pond
    edit(out / 'meme.js', ("    var early = false;\n    try {\n      var q = new URLSearchParams(location.search).get('beta');\n      if (q === 'arcade')", "    return true;   // test copy\n    var early = false;\n    try {\n      var q = new URLSearchParams(location.search).get('beta');\n      if (q === 'arcade')"))
    if year: edit(out / 'notify.js', ("register('sw.js?v=20261119', { scope: './' })", "register('../sw.js?v=20261119', { scope: '../' })", 2))
    else: edit(out / 'notify.js', ("return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;", 'return false;   /* test copy: the real pond keeps the notifications */'),
         ("if (isIos() && !standalone()) blocked('First add", "if (0) blocked('First add"),
         ("'This browser cannot show notifications', 'Try Chrome, Edge, Firefox or Safari, or install PondOS from the browser menu.'", "'Notifications live in the real PondOS', 'Switch them on at pepecoinhub.com/meme. What you set there keeps working.'"))
    # the changed tip helper and the contest rules are not public yet: the copy brings its own
    up = '../../' if year else '../'; tips = (DOCS / 'games/js/haze-tips.mjs').read_text(encoding='utf-8')
    tips = re.sub(r"(from\s*|import\()(['\"])\./", r"\1\2" + up + "games/js/", tips); tips = tips.replace("new URL('../haze-tips.css", "new URL('" + up + "games/haze-tips.css"); assert tips.count('import.meta.url') == 1; (out / 'haze-tips.mjs').write_text(tips, encoding='utf-8')
    for part in ('part-community-arcade.js', 'part-fren-passport.js', 'part-pep-spotted.js'):
        p = out / part; s, n = re.subn(r"OS\.BASE \+ 'games/js/haze-tips\.mjs", "'./haze-tips.mjs", p.read_text(encoding='utf-8')); assert n == 1, (part, n); p.write_text(s, encoding='utf-8')
    edit(out / 'part-community-arcade.js', ("OS.BASE + 'pepstation/'", "'rules/'", 2), ('https://pepecoinhub.com/meme/#pepstation=', 'https://pepecoinhub.com/' + name + '/#pepstation='))
    p = out / 'part-guide.js'; s, n = re.subn(r'https://pepecoinhub\.com/pepstation(?!/make)/?', 'https://pepecoinhub.com/' + name + '/rules/', p.read_text(encoding='utf-8')); assert n; p.write_text(s, encoding='utf-8')
    (out / 'rules').mkdir()
    s = private((DOCS / 'pepstation/index.html').read_text(encoding='utf-8'))
    s = re.sub(r'(href|src)="\.\./meme/', r'\1="../', s); s = re.sub(r'(href|src)="\.\./(?!#|")(assets|facts|prices|chrome)', r'\1="../../\2', s); s = swap(s, 'href="../" aria-label="Pepecoin Hub"', 'href="../../" aria-label="Pepecoin Hub"')
    s = swap(s, '../../assets/pepstation-og.jpg', 'pepstation-og.jpg')
    if year: s = s.replace('="../../', '="../../../')
    (out / 'rules/index.html').write_text(s, encoding='utf-8'); shutil.copy(DOCS / 'assets/pepstation-og.jpg', out / 'rules')
    sys.path.insert(0, str(Path(__file__).parent)); import add_csp   # the inline scripts changed with their paths
    for p in out.rglob('*.html'):
        new = add_csp.process(str(p))
        if new: p.write_text(new, encoding='utf-8')
    print('built', out, sum(1 for f in out.rglob('*') if f.is_file()), 'files')


if __name__ == '__main__': main(sys.argv[1])
