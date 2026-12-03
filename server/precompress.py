#!/usr/bin/env python3
"""
Legt neben große css/js/json/html-Dateien vorkomprimierte .gz-Dateien (und .br, falls das Modul
"brotli" installiert ist), die Caddy (`file_server { precompressed br gzip }`) direkt ausliefert.
So muss der Pi nichts bei jeder Anfrage komprimieren. Nur Python-Standardbibliothek.

  python3 server/precompress.py            # nach jedem "git pull" ausführen
  python3 server/precompress.py --clean    # alle .gz/.br-Dateien wieder löschen
"""
import argparse
import gzip
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIRS = ('css', 'js', 'icons')
TOP = ('index.html', 'sw.js', 'manifest.webmanifest')
EXTS = ('.css', '.js', '.json', '.html', '.webmanifest', '.svg')
MIN_SIZE = 1024

try:
    import brotli  # optional
except ImportError:
    brotli = None


def sources():
    for name in TOP:
        yield os.path.join(ROOT, name)
    for d in DIRS:
        for base, _, files in os.walk(os.path.join(ROOT, d)):
            for f in files:
                yield os.path.join(base, f)


def write(path, data, mtime):
    tmp = path + '.tmp'
    with open(tmp, 'wb') as f:
        f.write(data)
    os.utime(tmp, (mtime, mtime))
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--clean', action='store_true', help='vorkomprimierte Dateien löschen')
    args = ap.parse_args()
    made = removed = 0
    for src in sources():
        if src.endswith(('.gz', '.br')) or not src.endswith(EXTS) or not os.path.isfile(src):
            continue
        targets = [('.gz', lambda d: gzip.compress(d, 9, mtime=0))]
        if brotli:
            targets.append(('.br', lambda d: brotli.compress(d, quality=11)))
        st = os.stat(src)
        for ext, fn in targets:
            out = src + ext
            if args.clean:
                continue
            if st.st_size < MIN_SIZE:
                if os.path.exists(out):
                    os.remove(out)  # veraltet
                continue
            # aktuell, wenn gleiche Änderungszeit (wird beim Schreiben übernommen)
            if os.path.exists(out) and int(os.stat(out).st_mtime) == int(st.st_mtime):
                continue
            with open(src, 'rb') as f:
                data = f.read()
            comp = fn(data)
            if len(comp) >= len(data):
                if os.path.exists(out):
                    os.remove(out)
                continue
            write(out, comp, st.st_mtime)
            made += 1
    if args.clean:
        for d in DIRS + ('.',):
            for base, dirs, files in os.walk(os.path.join(ROOT, d)):
                if d == '.':
                    dirs[:] = []
                for f in files:
                    if f.endswith(('.gz', '.br')) and os.path.isfile(os.path.join(base, f[:-3])):
                        os.remove(os.path.join(base, f))
                        removed += 1
        print(f'{removed} Dateien gelöscht')
    else:
        print(f'{made} Dateien komprimiert' + ('' if brotli else ' (nur gzip – Modul "brotli" nicht installiert)'))


if __name__ == '__main__':
    sys.exit(main())
