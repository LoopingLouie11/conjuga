#!/usr/bin/env python3
"""
Conjuga-Server: liefert die App aus und speichert den Lernstand pro Benutzer.

Nur Python-Standardbibliothek – läuft auf jedem Raspberry Pi (auch 256 MB RAM, ARMv6).

  python3 server/conjuga_server.py serve [--port 8080] [--data DIR]
  python3 server/conjuga_server.py adduser NAME [--url https://…]   # legt Benutzer an, zeigt Zugangscode
  python3 server/conjuga_server.py newcode NAME [--url https://…]   # neuer Code (alter wird ungültig)
  python3 server/conjuga_server.py deluser NAME                     # Zugang entfernen (Daten bleiben)
  python3 server/conjuga_server.py users                            # Benutzer auflisten

Anmeldung: Jeder Benutzer hat einen zufälligen Zugangscode (80 Bit). Der Server speichert nur
dessen SHA-256-Hash. Die App schickt den Code als "Authorization: Bearer …". Zusätzlich setzt der
Server ein langlebiges HttpOnly-Cookie: Darüber stellt die App die Anmeldung von selbst wieder her,
falls der Browser ihren Speicher geleert hat (Safari nach 7 Tagen ohne Nutzung) oder die
Home-Bildschirm-App einen eigenen Speicher hat.

API:
  GET  /api/me     → {"user": "…", "code": "…"}
  POST /api/logout → Cookie löschen
  GET  /api/data[?course=pt|fr|it] → Sync-Dokument des Benutzers je Kurs ({} wenn leer), Header ETag
  PUT  /api/data  → Dokument speichern; mit If-Match gegen gleichzeitige Änderungen geschützt (412)
"""
import argparse
import hashlib
import hmac
import json
import os
import re
import secrets
import sys
import threading
import time
from email.utils import formatdate, parsedate_to_datetime
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

APP_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_DATA = os.environ.get('CONJUGA_DATA') or os.path.join(APP_ROOT, 'storage')
MAX_BODY = 8 * 1024 * 1024
NAME_RE = re.compile(r'^[a-z0-9_-]{1,32}$')
COURSES = ('es', 'pt', 'fr', 'it')  # es = ursprüngliche Datei <name>.json
COOKIE = 'conjuga'
COOKIE_MAX_AGE = 10 * 365 * 24 * 3600
CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'  # ohne 0/O, 1/I – gut abtippbar

# Nur diese Dateien/Ordner werden ausgeliefert (nie storage/, server/, .git …)
STATIC_FILES = {'/index.html', '/sw.js', '/manifest.webmanifest'}
STATIC_DIRS = ('/css/', '/js/', '/icons/')
MIME = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json',
    '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml',
}


# ——— Zugangscodes ———
def new_code():
    raw = ''.join(secrets.choice(CODE_ALPHABET) for _ in range(16))
    return '-'.join(raw[i:i + 4] for i in range(0, 16, 4))


def normalize_code(code):
    return re.sub(r'[^A-Z0-9]', '', (code or '').upper())


def hash_code(code):
    return hashlib.sha256(normalize_code(code).encode()).hexdigest()


# ——— Speicher ———
class Store:
    def __init__(self, data_dir):
        self.dir = data_dir
        self.users_file = os.path.join(data_dir, 'users.json')
        self.user_dir = os.path.join(data_dir, 'users')
        os.makedirs(self.user_dir, exist_ok=True)
        self._users = {}
        self._users_mtime = None
        self._locks = {}
        self._locks_guard = threading.Lock()

    def users(self):
        # users.json neu einlesen, wenn per Kommandozeile geändert – kein Neustart nötig
        try:
            mtime = os.stat(self.users_file).st_mtime_ns
        except FileNotFoundError:
            return {}
        if mtime != self._users_mtime:
            with open(self.users_file, encoding='utf-8') as f:
                self._users = json.load(f).get('users', {})
            self._users_mtime = mtime
        return self._users

    def save_users(self, users):
        atomic_write(self.users_file, json.dumps({'users': users}, indent=1).encode())
        self._users_mtime = None

    def authenticate(self, code):
        if not code:
            return None
        h = hash_code(code)
        match = None
        for name, u in self.users().items():
            if hmac.compare_digest(u.get('hash', ''), h):
                match = name
        return match

    def lock(self, name):
        with self._locks_guard:
            return self._locks.setdefault(name, threading.Lock())

    def data_path(self, name, course='es'):
        return os.path.join(self.user_dir, name + ('' if course == 'es' else '.' + course) + '.json')

    def read(self, name, course='es'):
        try:
            with open(self.data_path(name, course), 'rb') as f:
                return f.read()
        except FileNotFoundError:
            return None


def atomic_write(path, data):
    tmp = path + '.tmp'
    with open(tmp, 'wb') as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, path)


def etag_of(data):
    return '"' + (hashlib.sha256(data).hexdigest()[:20] if data is not None else 'empty') + '"'


# ——— HTTP ———
class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    server_version = 'Conjuga'
    sys_version = ''
    timeout = 30
    store: Store = None

    def log_message(self, fmt, *args):
        if self.server.verbose:
            super().log_message(fmt, *args)

    def send(self, status, body=b'', ctype='application/json', headers=None):
        if isinstance(body, (dict, list)):
            body = json.dumps(body).encode()
        self.send_response(status)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('X-Content-Type-Options', 'nosniff')
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def error(self, status, msg):
        self.send(status, {'error': msg}, headers={'Cache-Control': 'no-store'})

    # ——— Routing ———
    def do_GET(self):
        path, _, query = self.path.partition('?')
        if path.startswith('/api/'):
            return self.api(path, query)
        if path == '/manifest.webmanifest' and query:
            return self.personal_manifest(query)
        return self.static(path)

    # Manifest mit Code in der Start-Adresse: "Zum Home-Bildschirm" übernimmt so die Anmeldung
    def personal_manifest(self, query):
        code = normalize_code(dict(p.partition('=')[::2] for p in query.split('&')).get('c', ''))[:32]
        with open(os.path.join(APP_ROOT, 'manifest.webmanifest'), encoding='utf-8') as f:
            manifest = json.load(f)
        if code:
            manifest['start_url'] = './#code=' + code
        self.send(HTTPStatus.OK, json.dumps(manifest, ensure_ascii=False).encode(),
                  'application/manifest+json', {'Cache-Control': 'no-store'})

    do_HEAD = do_GET

    def do_PUT(self):
        path, _, query = self.path.partition('?')
        if path.startswith('/api/'):
            return self.api(path, query)
        self.error(HTTPStatus.METHOD_NOT_ALLOWED, 'method not allowed')

    do_POST = do_PUT

    # ——— Cookie ———
    def cookie_code(self):
        for part in self.headers.get('Cookie', '').split(';'):
            k, _, v = part.strip().partition('=')
            if k == COOKIE:
                return v
        return ''

    def cookie_header(self, code, max_age=COOKIE_MAX_AGE):
        secure = '; Secure' if self.headers.get('X-Forwarded-Proto') == 'https' else ''
        return f'{COOKIE}={code}; Max-Age={max_age}; Path=/; HttpOnly; SameSite=Lax{secure}'

    def static(self, path):
        if path == '/':
            path = '/index.html'
        if path not in STATIC_FILES and not path.startswith(STATIC_DIRS):
            return self.error(HTTPStatus.NOT_FOUND, 'not found')
        full = os.path.realpath(os.path.join(APP_ROOT, path.lstrip('/')))
        if not full.startswith(APP_ROOT + os.sep) or not os.path.isfile(full):
            return self.error(HTTPStatus.NOT_FOUND, 'not found')
        st = os.stat(full)
        headers = {'Last-Modified': formatdate(st.st_mtime, usegmt=True), 'Cache-Control': 'no-cache'}
        ims = self.headers.get('If-Modified-Since')
        if ims:
            try:
                if int(st.st_mtime) <= parsedate_to_datetime(ims).timestamp():
                    self.send_response(HTTPStatus.NOT_MODIFIED)
                    for k, v in headers.items():
                        self.send_header(k, v)
                    self.send_header('Content-Length', '0')
                    self.end_headers()
                    return
            except (TypeError, ValueError):
                pass
        with open(full, 'rb') as f:
            body = f.read()
        ctype = MIME.get(os.path.splitext(full)[1], 'application/octet-stream')
        self.send(HTTPStatus.OK, body, ctype, headers)

    def api(self, path, query=''):
        if path == '/api/logout' and self.command == 'POST':
            return self.send(HTTPStatus.OK, {'ok': True}, headers={'Set-Cookie': self.cookie_header('', 0)})

        auth = self.headers.get('Authorization', '')
        code = normalize_code(auth[7:] if auth.startswith('Bearer ') else self.cookie_code())
        if not code and path == '/api/me':
            # Stille Prüfung der App beim Start, ob ein Cookie existiert: kein Fehler, nicht ausbremsen
            return self.send(HTTPStatus.OK, {'user': None}, headers={'Cache-Control': 'no-store'})
        user = self.store.authenticate(code)
        if not user:
            time.sleep(0.5)  # Raten ausbremsen
            return self.error(HTTPStatus.UNAUTHORIZED, 'invalid code')
        headers = {'Cache-Control': 'no-store'}
        if normalize_code(self.cookie_code()) != code:
            headers['Set-Cookie'] = self.cookie_header(code)

        if path == '/api/me' and self.command in ('GET', 'HEAD'):
            return self.send(HTTPStatus.OK, {'user': user, 'code': code}, headers=headers)

        if path == '/api/data':
            course = dict(p.partition('=')[::2] for p in query.split('&') if p).get('course', 'es')
            if course not in COURSES:
                return self.error(HTTPStatus.BAD_REQUEST, 'unknown course')
            if self.command in ('GET', 'HEAD'):
                data = self.store.read(user, course)
                return self.send(HTTPStatus.OK, data if data is not None else b'{}',
                                 headers={**headers, 'ETag': etag_of(data)})
            if self.command == 'PUT':
                return self.put_data(user, course, headers)

        self.error(HTTPStatus.NOT_FOUND, 'not found')

    def put_data(self, user, course, headers):
        try:
            length = int(self.headers.get('Content-Length', ''))
        except ValueError:
            return self.error(HTTPStatus.LENGTH_REQUIRED, 'length required')
        if length > MAX_BODY:
            return self.error(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, 'too large')
        body = self.rfile.read(length)
        try:
            doc = json.loads(body)
        except ValueError:
            return self.error(HTTPStatus.BAD_REQUEST, 'invalid json')
        if not isinstance(doc, dict):
            return self.error(HTTPStatus.BAD_REQUEST, 'expected object')
        data = json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode()
        with self.store.lock(user + '/' + course):
            current = etag_of(self.store.read(user, course))
            want = self.headers.get('If-Match')
            if want and want != '*' and want != current:
                return self.error(HTTPStatus.PRECONDITION_FAILED, 'changed meanwhile')
            atomic_write(self.store.data_path(user, course), data)
        self.send(HTTPStatus.OK, {'ok': True}, headers={**headers, 'ETag': etag_of(data)})


# ——— Kommandozeile ———
def print_code(name, code, url):
    print(f'Benutzer:     {name}')
    print(f'Zugangscode:  {code}')
    if url:
        print(f'Einladungslink: {url.rstrip("/")}/#code={code}')
    print('Der Code wird nur jetzt angezeigt – bei Verlust mit "newcode" einen neuen erzeugen.')


def main():
    p = argparse.ArgumentParser(description='Conjuga-Server')
    p.add_argument('--data', default=DEFAULT_DATA, help='Datenordner (Standard: %(default)s)')
    sub = p.add_subparsers(dest='cmd')
    s = sub.add_parser('serve')
    s.add_argument('--host', default='127.0.0.1')
    s.add_argument('--port', type=int, default=8080)
    s.add_argument('--verbose', action='store_true')
    for c in ('adduser', 'newcode'):
        a = sub.add_parser(c)
        a.add_argument('name')
        a.add_argument('--url', default=os.environ.get('CONJUGA_URL'), help='öffentliche Adresse für den Einladungslink')
    sub.add_parser('deluser').add_argument('name')
    sub.add_parser('users')
    args = p.parse_args()
    store = Store(args.data)
    cmd = args.cmd or 'serve'

    if cmd == 'serve':
        Handler.store = store
        httpd = ThreadingHTTPServer((getattr(args, 'host', '127.0.0.1'), getattr(args, 'port', 8080)), Handler)
        httpd.daemon_threads = True
        httpd.verbose = getattr(args, 'verbose', False)
        print(f'Conjuga läuft auf http://{httpd.server_address[0]}:{httpd.server_address[1]}  (Daten: {store.dir})', flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
        return

    users = dict(store.users())
    if cmd in ('adduser', 'newcode', 'deluser'):
        name = args.name.lower()
        if not NAME_RE.match(name):
            sys.exit('Name: nur a–z, 0–9, _ und -, max. 32 Zeichen')
    if cmd == 'adduser':
        if name in users:
            sys.exit(f'"{name}" gibt es schon – für einen neuen Code: newcode {name}')
        code = new_code()
        users[name] = {'hash': hash_code(code), 'created': int(time.time())}
        store.save_users(users)
        print_code(name, code, args.url)
    elif cmd == 'newcode':
        if name not in users:
            sys.exit(f'"{name}" gibt es nicht')
        code = new_code()
        users[name]['hash'] = hash_code(code)
        store.save_users(users)
        print_code(name, code, args.url)
    elif cmd == 'deluser':
        if users.pop(name, None) is None:
            sys.exit(f'"{name}" gibt es nicht')
        store.save_users(users)
        print(f'Zugang für "{name}" entfernt. Daten liegen weiter in {store.data_path(name)}')
    elif cmd == 'users':
        if not users:
            print('Noch keine Benutzer. Anlegen mit: adduser NAME')
        for name in sorted(users):
            parts = []
            for course in COURSES:
                try:
                    st = os.stat(store.data_path(name, course))
                    parts.append(f'{course}: {st.st_size // 1024} KB, {time.strftime("%Y-%m-%d %H:%M", time.localtime(st.st_mtime))}')
                except FileNotFoundError:
                    pass
            info = ' · '.join(parts) or 'noch keine Daten'
            print(f'{name:20} {info}')


if __name__ == '__main__':
    main()
