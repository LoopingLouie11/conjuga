#!/usr/bin/env python3
"""
Conjuga-Server: liefert die App aus und speichert den Lernstand pro Benutzer.

Nur Python-Standardbibliothek – läuft auf jedem Raspberry Pi (auch 256 MB RAM, ARMv6).

  python3 server/conjuga_server.py serve [--port 8080] [--data DIR]
  python3 server/conjuga_server.py adduser NAME [--url https://…]   # legt Benutzer an, zeigt Zugangscode
  python3 server/conjuga_server.py newcode NAME [--url https://…]   # neuer Code (alter wird ungültig)
  python3 server/conjuga_server.py deluser NAME                     # Zugang entfernen (Daten bleiben)
  python3 server/conjuga_server.py admin NAME                       # Admin: kann in der App Freunde einladen
  python3 server/conjuga_server.py users                            # Benutzer auflisten

Anmeldung: Jeder Benutzer hat einen zufälligen Zugangscode (80 Bit). Der Server speichert nur
dessen SHA-256-Hash. Die App schickt den Code als "Authorization: Bearer …". Zusätzlich setzt der
Server ein langlebiges HttpOnly-Cookie: Darüber stellt die App die Anmeldung von selbst wieder her,
falls der Browser ihren Speicher geleert hat (Safari nach 7 Tagen ohne Nutzung) oder die
Home-Bildschirm-App einen eigenen Speicher hat.

API:
  GET  /api/me     → {"user": "…", "code": "…"}
  POST /api/logout → Cookie löschen
  GET  /api/data[?course=pt|fr|it|en] → Sync-Dokument des Benutzers je Kurs ({} wenn leer), Header ETag
  PUT  /api/data  → Dokument speichern; mit If-Match gegen gleichzeitige Änderungen geschützt (412)
  POST /api/duels {opponent, course, questions} → {id}    Duell herausfordern (≤ 10 Fragen, gleiche für beide)
  GET  /api/duels → eigene Duelle (neueste zuerst, max. 30) mit Fragen, Ergebnissen und Status
  POST /api/duels/<id>/result {score, ms} → jede Seite einmal
  POST /api/errors {message, source, line, col, stack, …} → Fehlerbericht der App (≤ 8 KB) → <data>/errors.jsonl (letzte 500)
  GET/DELETE /api/admin/errors → (nur Admin) Fehlerliste, neueste zuerst (max. 200) / leeren
  POST /api/feedback {course, id, word, tr, text} → Meldung „Vokabel fehlerhaft“ → <data>/feedback.jsonl (letzte 500)
  GET/DELETE /api/admin/feedback → (nur Admin) gemeldete Vokabeln/Übungen, neueste zuerst / leeren
  POST /api/admin/feedback/resolve {t, user, id} → (nur Admin) eine Meldung als erledigt entfernen
  GET  /api/admin/status → (nur Admin) Zustand des Pi: Backup, Speicher, Arbeitsspeicher, Laufzeit, App-Version
"""
import argparse
import hashlib
import hmac
import json
import os
import re
import shutil
import secrets
import sys
import threading
import time
from email.utils import formatdate, parsedate_to_datetime
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

APP_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STARTED = time.time()
DEFAULT_DATA = os.environ.get('CONJUGA_DATA') or os.path.join(APP_ROOT, 'storage')
MAX_BODY = 8 * 1024 * 1024
NAME_RE = re.compile(r'^[a-z0-9_-]{1,32}$')
COURSES = ('es', 'pt', 'fr', 'it', 'en')  # es = ursprüngliche Datei <name>.json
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
        self._summaries = {}
        self.duels = Duels(data_dir)
        self.errors = ErrorLog(data_dir)
        self.feedback = Feedback(data_dir)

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

    # ——— Profil & Profilbild ———
    def profile_path(self, name):
        return os.path.join(self.user_dir, name + '.profile.json')

    def avatar_path(self, name):
        return os.path.join(self.user_dir, name + '.avatar.jpg')

    def profile(self, name):
        try:
            with open(self.profile_path(name), encoding='utf-8') as f:
                p = json.load(f)
        except (FileNotFoundError, ValueError):
            p = {}
        try:
            avatar = int(os.stat(self.avatar_path(name)).st_mtime)
        except FileNotFoundError:
            avatar = None
        return {'display': p.get('display') or name, 'ranking': p.get('ranking', True), 'avatar': avatar,
                'pet': clean_pet(p.get('pet'))}

    def save_profile(self, name, changes):
        p = self.profile(name)
        p.pop('avatar', None)
        p.update(changes)
        atomic_write(self.profile_path(name), json.dumps(p, ensure_ascii=False).encode())

    # Kurz-Statistik je Kurs (vom Client im Dokument mitgeschickt) für die Freundesliste
    def summary(self, name, course):
        key = (name, course)
        if key not in self._summaries:
            data = self.read(name, course)
            try:
                self._summaries[key] = (json.loads(data) or {}).get('summary') if data else None
            except ValueError:
                self._summaries[key] = None
        return self._summaries[key]

    def data_path(self, name, course='es'):
        return os.path.join(self.user_dir, name + ('' if course == 'es' else '.' + course) + '.json')

    def read(self, name, course='es'):
        try:
            with open(self.data_path(name, course), 'rb') as f:
                return f.read()
        except FileNotFoundError:
            return None


# ——— Lern-Haustier: { kind, name } im Profil ———
PET_KINDS = ('goldfish', 'llama', 'parrot', 'sloth', 'octopus')


def clean_pet(pet):
    if not isinstance(pet, dict) or pet.get('kind') not in PET_KINDS:
        return None
    name = ''.join(ch for ch in str(pet.get('name') or '') if ch.isprintable()).strip()[:20].strip()
    return {'kind': pet['kind'], 'name': name} if name else None


# ——— Duelle: eine JSON-Datei <data>/duels.json, im Speicher gehalten (klein: max. 400 Duelle) ———
MAX_DUELS = 400
DUEL_MAX_AGE = 60 * 24 * 3600


class Duels:
    def __init__(self, data_dir):
        self.path = os.path.join(data_dir, 'duels.json')
        self.lock = threading.Lock()
        try:
            with open(self.path, encoding='utf-8') as f:
                self.items = json.load(f).get('duels', {})
        except (FileNotFoundError, ValueError):
            self.items = {}

    def _save(self):
        now = time.time()
        for k in [k for k, d in self.items.items() if now - d.get('t', 0) > DUEL_MAX_AGE]:
            del self.items[k]
        if len(self.items) > MAX_DUELS:
            for k in sorted(self.items, key=lambda k: self.items[k].get('t', 0))[:len(self.items) - MAX_DUELS]:
                del self.items[k]
        atomic_write(self.path, json.dumps({'duels': self.items}, ensure_ascii=False, separators=(',', ':')).encode())

    @staticmethod
    def view(d):
        return {'id': d['id'], 'challenger': d['c'], 'opponent': d['o'], 'course': d['course'], 'created': d['t'],
                'questions': d['q'], 'results': d.get('r', {}), 'done': len(d.get('r', {})) >= 2}

    def create(self, challenger, opponent, course, questions):
        with self.lock:
            did = secrets.token_hex(6)
            self.items[did] = {'id': did, 'c': challenger, 'o': opponent, 'course': course, 'q': questions,
                               't': int(time.time()), 'r': {}}
            self._save()
            return did

    def mine(self, user):
        with self.lock:
            mine = [d for d in self.items.values() if user in (d['c'], d['o'])]
            mine.sort(key=lambda d: d['t'], reverse=True)
            return [self.view(d) for d in mine[:30]]

    def result(self, user, did, score, ms):
        """→ (status, payload)"""
        with self.lock:
            d = self.items.get(did)
            if not d or user not in (d['c'], d['o']):
                return 404, 'not found'
            if user in d.setdefault('r', {}):
                return 409, 'already played'
            d['r'][user] = {'score': score, 'ms': ms, 't': int(time.time())}
            self._save()
            return 200, self.view(d)


# ——— Fehlerberichte der App: <data>/errors.jsonl, nur die letzten 500 Zeilen ———
MAX_ERRORS = 500


class ErrorLog:
    FIELDS = {'message': 400, 'source': 300, 'stack': 1500, 'ua': 200, 'path': 200, 'course': 8, 'version': 40}
    INTS = ('line', 'col')
    FILE = 'errors.jsonl'

    def __init__(self, data_dir):
        self.path = os.path.join(data_dir, self.FILE)
        self.lock = threading.Lock()

    def _lines(self):
        try:
            with open(self.path, 'rb') as f:
                return [ln for ln in f.read().split(b'\n') if ln.strip()]
        except FileNotFoundError:
            return []

    def add(self, user, body):
        entry = {'t': int(time.time()), 'user': user}
        for k, n in self.FIELDS.items():
            entry[k] = str(body.get(k) or '')[:n]
        for k in self.INTS:
            v = body.get(k)
            entry[k] = v if isinstance(v, int) and not isinstance(v, bool) and 0 <= v < 10**7 else None
        line = json.dumps(entry, ensure_ascii=False, separators=(',', ':')).encode()
        with self.lock:
            lines = self._lines()
            lines.append(line)
            atomic_write(self.path, b'\n'.join(lines[-MAX_ERRORS:]) + b'\n')

    def recent(self, limit=200):
        with self.lock:
            lines = self._lines()
        out = []
        for ln in reversed(lines[-limit:]):
            try:
                out.append(json.loads(ln))
            except ValueError:
                pass
        return out

    def clear(self):
        with self.lock:
            try:
                os.remove(self.path)
            except FileNotFoundError:
                pass

    def remove(self, t, user, item_id=''):
        """Einen Eintrag entfernen (erkannt an Zeit, Nutzer und ggf. id) → Anzahl entfernter Zeilen."""
        with self.lock:
            keep, n = [], 0
            for ln in self._lines():
                try:
                    e = json.loads(ln)
                except ValueError:
                    keep.append(ln)
                    continue
                if e.get('t') == t and e.get('user') == user and str(e.get('id') or '') == str(item_id or ''):
                    n += 1
                    continue
                keep.append(ln)
            if n:
                atomic_write(self.path, (b'\n'.join(keep) + b'\n') if keep else b'')
            return n


# ——— Zustand des Servers für den Admin-Bereich (alles optional: fehlt etwas, steht null) ———
def _read(path):
    try:
        with open(path, encoding='utf-8') as f:
            return f.read()
    except OSError:
        return None


def server_status(data_dir):
    out = {'now': int(time.time()), 'serverStarted': int(STARTED)}
    up = _read('/proc/uptime')
    out['uptime'] = int(float(up.split()[0])) if up else None
    mem = _read('/proc/meminfo')
    if mem:
        kv = {ln.split(':')[0]: int(ln.split()[1]) for ln in mem.splitlines() if ln.split()[1:2] and ln.split()[1].isdigit()}
        out['mem'] = {'total': kv.get('MemTotal', 0) // 1024, 'available': kv.get('MemAvailable', 0) // 1024}
    else:
        out['mem'] = None
    try:
        du = shutil.disk_usage(data_dir)
        out['disk'] = {'total': du.total // 2**20, 'free': du.free // 2**20}
    except OSError:
        out['disk'] = None
    size = 0
    for root, _dirs, files in os.walk(data_dir):
        for fn in files:
            try:
                size += os.path.getsize(os.path.join(root, fn))
            except OSError:
                pass
    out['dataKB'] = size // 1024
    temp = _read('/sys/class/thermal/thermal_zone0/temp')
    out['tempC'] = round(int(temp) / 1000, 1) if temp and temp.strip().isdigit() else None
    try:
        out['load'] = round(os.getloadavg()[0], 2)
    except OSError:
        out['load'] = None
    sw = _read(os.path.join(APP_ROOT, 'sw.js')) or ''
    m = re.search(r"VERSION = '([^']+)'", sw)
    out['version'] = m.group(1) if m else None
    # deploy/backup.sh schreibt nach jedem Lauf <data>/.backup-status = {"t": …, "ok": true|false, "msg": "…"}
    try:
        b = json.loads(_read(os.path.join(data_dir, '.backup-status')) or 'null')
        out['backup'] = {'t': int(b['t']), 'ok': bool(b['ok']), 'msg': str(b.get('msg', ''))[:300]} if isinstance(b, dict) and 't' in b else None
    except (ValueError, TypeError, KeyError):
        out['backup'] = None
    return out


# ——— Gemeldete Vokabeln („stimmt nicht“): <data>/feedback.jsonl, gleiche Mechanik wie ErrorLog ———
class Feedback(ErrorLog):
    FIELDS = {'course': 8, 'id': 120, 'word': 200, 'tr': 300, 'text': 1000, 'ua': 200}
    INTS = ()
    FILE = 'feedback.jsonl'


def valid_questions(qs):
    """Kleine, einfache Fragenliste: ≤ 10 Einträge, nur kurze Strings/Zahlen."""
    if not isinstance(qs, list) or not 1 <= len(qs) <= 10:
        return False

    def ok(v, depth=0):
        if isinstance(v, bool) or v is None:
            return True
        if isinstance(v, (int, float)):
            return abs(v) < 1e6
        if isinstance(v, str):
            return len(v) <= 80
        if isinstance(v, list) and depth < 2:
            return len(v) <= 6 and all(ok(x, depth + 1) for x in v)
        return False
    for q in qs:
        if not isinstance(q, dict) or not 1 <= len(q) <= 8:
            return False
        if not all(isinstance(k, str) and len(k) <= 12 and ok(v) for k, v in q.items()):
            return False
    return True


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
    do_DELETE = do_PUT

    def read_body(self, limit):
        try:
            length = int(self.headers.get('Content-Length', ''))
        except ValueError:
            self.error(HTTPStatus.LENGTH_REQUIRED, 'length required')
            return None
        if length > limit:
            self.error(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, 'too large')
            return None
        return self.rfile.read(length)

    def read_json(self, limit=64 * 1024):
        body = self.read_body(limit)
        if body is None:
            return None
        try:
            obj = json.loads(body or b'{}')
        except ValueError:
            obj = None
        if not isinstance(obj, dict):
            self.error(HTTPStatus.BAD_REQUEST, 'expected object')
            return None
        return obj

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
        # Nach dem Auflösen von ".." muss die Datei weiterhin in der Whitelist liegen
        rel = '/' + os.path.relpath(full, APP_ROOT).replace(os.sep, '/')
        if not full.startswith(APP_ROOT + os.sep) or not (rel in STATIC_FILES or rel.startswith(STATIC_DIRS)) \
                or not os.path.isfile(full):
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

        is_admin = bool(self.store.users().get(user, {}).get('admin'))
        if path == '/api/me' and self.command in ('GET', 'HEAD'):
            return self.send(HTTPStatus.OK, {'user': user, 'code': code, 'admin': is_admin,
                                             'profile': self.store.profile(user)}, headers=headers)

        # ——— Profil ———
        if path == '/api/profile' and self.command == 'PUT':
            body = self.read_json()
            if body is None:
                return
            changes = {}
            if 'display' in body:
                changes['display'] = str(body['display'] or '').strip()[:40]
            if 'ranking' in body:
                changes['ranking'] = bool(body['ranking'])
            if 'pet' in body:
                if body['pet'] is None:
                    changes['pet'] = None
                else:
                    pet = clean_pet(body['pet'])
                    if not pet:
                        return self.error(HTTPStatus.BAD_REQUEST, 'invalid pet')
                    changes['pet'] = pet
            self.store.save_profile(user, changes)
            return self.send(HTTPStatus.OK, self.store.profile(user), headers=headers)

        if path == '/api/avatar':
            if self.command == 'PUT':
                img = self.read_body(200 * 1024)
                if img is None:
                    return
                if not img.startswith(b'\xff\xd8\xff'):
                    return self.error(HTTPStatus.BAD_REQUEST, 'jpeg expected')
                atomic_write(self.store.avatar_path(user), img)
            elif self.command == 'DELETE':
                try:
                    os.remove(self.store.avatar_path(user))
                except FileNotFoundError:
                    pass
            return self.send(HTTPStatus.OK, self.store.profile(user), headers=headers)

        if path.startswith('/api/avatar/') and self.command in ('GET', 'HEAD'):
            name = path[len('/api/avatar/'):]
            if not NAME_RE.match(name) or not os.path.isfile(self.store.avatar_path(name)):
                return self.error(HTTPStatus.NOT_FOUND, 'not found')
            with open(self.store.avatar_path(name), 'rb') as f:
                img = f.read()
            # Version steckt in der URL (?v=mtime) → lange cachen
            return self.send(HTTPStatus.OK, img, 'image/jpeg', {'Cache-Control': 'private, max-age=31536000'})

        # ——— Freunde: Rangliste aus den Kurz-Statistiken aller Kurse ———
        if path == '/api/friends' and self.command in ('GET', 'HEAD'):
            out = []
            for name in sorted(self.store.users()):
                prof = self.store.profile(name)  # alle Nutzer sind für alle sichtbar (nur Freunde auf dem Server)
                courses = {c: s for c in COURSES if (s := self.store.summary(name, c))}
                out.append({'user': name, 'display': prof['display'], 'avatar': prof['avatar'], 'pet': prof['pet'],
                            'me': name == user, 'courses': courses})
            return self.send(HTTPStatus.OK, out, headers=headers)

        # ——— Duelle ———
        if path == '/api/duels' and self.command in ('GET', 'HEAD'):
            return self.send(HTTPStatus.OK, self.store.duels.mine(user), headers=headers)
        if path == '/api/duels' and self.command == 'POST':
            body = self.read_json(16 * 1024)
            if body is None:
                return
            opp, course, qs = str(body.get('opponent', '')), body.get('course'), body.get('questions')
            if opp == user or opp not in self.store.users():
                return self.error(HTTPStatus.BAD_REQUEST, 'unknown opponent')
            if course not in COURSES:
                return self.error(HTTPStatus.BAD_REQUEST, 'unknown course')
            if not valid_questions(qs):
                return self.error(HTTPStatus.BAD_REQUEST, 'invalid questions')
            return self.send(HTTPStatus.OK, {'id': self.store.duels.create(user, opp, course, qs)}, headers=headers)
        m = re.match(r'^/api/duels/([0-9a-f]{12})/result$', path)
        if m and self.command == 'POST':
            body = self.read_json()
            if body is None:
                return
            score, ms = body.get('score'), body.get('ms')
            if not (isinstance(score, int) and not isinstance(score, bool) and 0 <= score <= 10
                    and isinstance(ms, int) and not isinstance(ms, bool) and 0 <= ms <= 3600 * 1000):
                return self.error(HTTPStatus.BAD_REQUEST, 'invalid result')
            status, res = self.store.duels.result(user, m.group(1), score, ms)
            if status != 200:
                return self.error(status, res)
            return self.send(HTTPStatus.OK, res, headers=headers)

        if path == '/api/feedback' and self.command == 'POST':
            body = self.read_json(8 * 1024)
            if body is None:
                return
            if not str(body.get('text') or '').strip() and not str(body.get('id') or '').strip():
                return self.error(HTTPStatus.BAD_REQUEST, 'empty')
            self.store.feedback.add(user, body)
            return self.send(HTTPStatus.OK, {'ok': True}, headers=headers)

        if path == '/api/errors' and self.command == 'POST':
            body = self.read_json(8 * 1024)
            if body is None:
                return
            self.store.errors.add(user, body)
            return self.send(HTTPStatus.OK, {'ok': True}, headers=headers)

        # ——— Verwaltung (nur Admin) ———
        if path.startswith('/api/admin/'):
            if not is_admin:
                return self.error(HTTPStatus.FORBIDDEN, 'admin only')
            return self.admin(path[len('/api/admin/'):], headers)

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

    def admin(self, sub, headers):
        users = dict(self.store.users())
        parts = [p for p in sub.split('/') if p]
        if parts == ['users'] and self.command == 'GET':
            out = []
            for name in sorted(users):
                last, courses = 0, []
                for c in COURSES:
                    try:
                        m = os.stat(self.store.data_path(name, c)).st_mtime
                        courses.append(c)
                        last = max(last, int(m))
                    except FileNotFoundError:
                        pass
                out.append({'user': name, 'admin': bool(users[name].get('admin')), 'created': users[name].get('created'),
                            'last': last or None, 'courses': courses, 'display': self.store.profile(name)['display']})
            return self.send(HTTPStatus.OK, out, headers=headers)
        if parts == ['errors'] and self.command == 'GET':
            return self.send(HTTPStatus.OK, self.store.errors.recent(200), headers=headers)
        if parts == ['errors'] and self.command == 'DELETE':
            self.store.errors.clear()
            return self.send(HTTPStatus.OK, {'ok': True}, headers=headers)
        if parts == ['status'] and self.command == 'GET':
            return self.send(HTTPStatus.OK, server_status(self.store.dir), headers=headers)
        if parts == ['feedback'] and self.command == 'GET':
            return self.send(HTTPStatus.OK, self.store.feedback.recent(200), headers=headers)
        if parts == ['feedback'] and self.command == 'DELETE':
            self.store.feedback.clear()
            return self.send(HTTPStatus.OK, {'ok': True}, headers=headers)
        if parts == ['feedback', 'resolve'] and self.command == 'POST':
            body = self.read_json()
            if body is None:
                return
            t = body.get('t')
            if not isinstance(t, int) or isinstance(t, bool):
                return self.error(HTTPStatus.BAD_REQUEST, 't')
            n = self.store.feedback.remove(t, str(body.get('user') or ''), str(body.get('id') or ''))
            return self.send(HTTPStatus.OK, {'ok': True, 'removed': n}, headers=headers)
        if parts == ['users'] and self.command == 'POST':
            body = self.read_json()
            if body is None:
                return
            name = str(body.get('name', '')).strip().lower()
            if not NAME_RE.match(name):
                return self.error(HTTPStatus.BAD_REQUEST, 'invalid name')
            if name in users:
                return self.error(HTTPStatus.CONFLICT, 'exists')
            code = new_code()
            users[name] = {'hash': hash_code(code), 'created': int(time.time())}
            self.store.save_users(users)
            return self.send(HTTPStatus.OK, {'user': name, 'code': code}, headers=headers)
        if len(parts) >= 2 and parts[0] == 'users' and parts[1] in users:
            name = parts[1]
            if parts[2:] == ['code'] and self.command == 'POST':
                code = new_code()
                users[name] = {**users[name], 'hash': hash_code(code)}
                self.store.save_users(users)
                return self.send(HTTPStatus.OK, {'user': name, 'code': code}, headers=headers)
            if parts[2:] == [] and self.command == 'DELETE':
                if users[name].get('admin'):
                    return self.error(HTTPStatus.BAD_REQUEST, 'cannot delete admin')
                users.pop(name)
                self.store.save_users(users)
                return self.send(HTTPStatus.OK, {'ok': True}, headers=headers)
        return self.error(HTTPStatus.NOT_FOUND, 'not found')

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
            self.store._summaries[(user, course)] = doc.get('summary')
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
    sub.add_parser('admin', help='Benutzer zum Admin machen (Einladen in der App)').add_argument('name')
    sub.add_parser('users')
    fb = sub.add_parser('feedback', help='gemeldete Fehler (Vokabeln, Grammatik-Übungen) anzeigen')
    fb.add_argument('--json', action='store_true', help='als JSON ausgeben (zum Auswerten mit tools/feedback.mjs)')
    fb.add_argument('--clear', action='store_true', help='nach der Ausgabe alle Meldungen löschen')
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

    if cmd == 'feedback':
        items = store.feedback.recent(MAX_ERRORS)
        if args.json:
            print(json.dumps(items, ensure_ascii=False, indent=1))
        else:
            if not items:
                print('Keine Meldungen.')
            for e in items:
                when = time.strftime('%Y-%m-%d %H:%M', time.localtime(e.get('t') or 0))
                print(f"{when}  {e.get('user')}  [{e.get('course')}] {e.get('id')}\n  {e.get('word')} – {e.get('tr')}\n  💬 {e.get('text')}\n")
        if args.clear:
            store.feedback.clear()
        return

    users = dict(store.users())
    if cmd in ('adduser', 'newcode', 'deluser', 'admin'):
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
    elif cmd == 'admin':
        if name not in users:
            sys.exit(f'"{name}" gibt es nicht')
        users[name]['admin'] = True
        store.save_users(users)
        print(f'"{name}" ist jetzt Admin und kann in der App (Tab „Statistik“) Freunde einladen.')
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
