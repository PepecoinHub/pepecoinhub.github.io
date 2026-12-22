#!/usr/bin/env python3
"""docs/meme/meme.js is put together from the smaller files in games/meme-src/ (in name order, nothing added).

  python3 scripts/meme_parts.py build   parts -> meme.js        (after editing a part)
  python3 scripts/meme_parts.py sync    meme.js -> parts        (after somebody edited meme.js itself, or after a merge)
  python3 scripts/meme_parts.py check   do they match, and is every part valid JavaScript on its own?

Browsers still load the one meme.js. All parts share one function scope, exactly as before, so a part can use a function
from any other part. build and sync refuse to run when they would throw away an edit made on the other side.
"""
import hashlib
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'games/meme-src'
OUT = ROOT / 'docs/meme/meme.js'


def parts(src=SRC):
    return sorted(src.glob('[0-9][0-9]-*.js'))


def join(files):
    return b''.join(f.read_bytes() for f in files)


def cut(text, heads):
    """Cut meme.js where each part's first line stands. heads: the first line of every part, in order."""
    spots, start = [], 0
    for head in heads:
        n = text.count(b'\n' + head) if spots else int(text.startswith(head))
        at = text.find(b'\n' + head, start) + 1 if spots else 0
        if n != 1 or at < start:
            raise SystemExit('sync: the first line of a part is missing, moved or not unique in meme.js:\n  '
                             + head.decode()[:120].strip() + '\nCopy the edit into games/meme-src/ by hand, then run build.')
        spots.append(at)
        start = at
    return [text[a:b] for a, b in zip(spots, spots[1:] + [len(text)])]


def git(*args):
    r = subprocess.run(['git', *args], cwd=ROOT, capture_output=True)
    return r.stdout if r.returncode == 0 else None


def committed(path):
    return git('show', 'HEAD:' + path.relative_to(ROOT).as_posix())


def last_build():
    """A note inside .git: the hash of the meme.js this computer built last, so building twice before a commit is fine."""
    p = git('rev-parse', '--git-path', 'meme-last-build')
    return ROOT / p.decode().strip() if p else None


def syntax(files):
    """Each part alone, as a function body (the first opens the shared function, the last closes it)."""
    bad = []
    for i, f in enumerate(files):
        code = f.read_text(encoding='utf-8')
        # same line, so node reports the right line number
        code = ('' if i == 0 else '(function () {') + code + ('' if i == len(files) - 1 else '\n})();')
        r = subprocess.run(['node', '--check', '-'], input=code.encode(), capture_output=True)
        if r.returncode:
            bad.append(f.name + ': ' + r.stderr.decode().replace('[stdin]', f.name).strip()[:600])
    return bad


def main(cmd):
    files = parts()
    if not files:
        raise SystemExit('No parts in games/meme-src/')
    if cmd == 'build':
        new, old = join(files), OUT.read_bytes()
        if old != new:
            before = [committed(f) for f in files]
            known = b''.join(b for b in before if b is not None)
            note = last_build()
            ours = note and note.exists() and note.read_text() == hashlib.sha256(old).hexdigest()
            if old != known and not ours:
                raise SystemExit('build: meme.js has edits that are not in games/meme-src/. Run "sync" first '
                                 '(or copy them by hand), otherwise they would be lost.')
        bad = syntax(files)
        if bad:
            raise SystemExit('build: syntax error, meme.js was not touched\n' + '\n'.join(bad))
        OUT.write_bytes(new)
        note = last_build()
        if note:
            note.write_text(hashlib.sha256(new).hexdigest())
        print('meme.js built from', len(files), 'parts')
    elif cmd == 'sync':
        text = OUT.read_bytes()
        if join(files) == text:
            print('Already in sync')
            return
        dirty = [f.name for f in files if committed(f) not in (None, f.read_bytes())]
        if dirty:
            raise SystemExit('sync: these parts have edits that are not committed and would be lost: ' + ', '.join(dirty))
        pieces = cut(text, [f.read_bytes().split(b'\n', 1)[0] + b'\n' for f in files])
        for f, piece in zip(files, pieces):
            if f.read_bytes() != piece:
                f.write_bytes(piece)
                print('updated', f.name)
    elif cmd == 'check':
        bad = syntax(files)
        if join(files) != OUT.read_bytes():
            bad.append('meme.js and games/meme-src/ differ. Edited a part? Run "build". Edited meme.js? Run "sync".')
        if bad:
            raise SystemExit('\n'.join(bad))
        print('meme.js matches its', len(files), 'parts')
    else:
        raise SystemExit(__doc__)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) == 2 else '')
