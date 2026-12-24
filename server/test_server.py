"""Tests für den Conjuga-Server (nur Standardbibliothek).

Ausführen im Projektordner:  python3 -m unittest server/test_server.py
"""
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import conjuga_server as cs  # noqa: E402


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


OPENER = urllib.request.build_opener(NoRedirect)


class Resp:
    def __init__(self, status, headers, body):
        self.status, self.headers, self.body = status, headers, body

    def json(self):
        return json.loads(self.body)


class ServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        store = cs.Store(cls.tmp.name)
        users = {}
        cls.codes = {}
        for name, admin in (('admin', True), ('anna', False), ('ben', False)):
            code = cs.new_code()
            cls.codes[name] = code
            users[name] = {'hash': cs.hash_code(code), 'created': 1, **({'admin': True} if admin else {})}
        store.save_users(users)
        cs.Handler.store = store
        cls.httpd = ThreadingHTTPServer(('127.0.0.1', 0), cs.Handler)
        cls.httpd.daemon_threads = True
        cls.httpd.verbose = False
        cls.base = 'http://127.0.0.1:%d' % cls.httpd.server_address[1]
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()
        cls.tmp.cleanup()

    def req(self, method, path, user=None, body=None, headers=None, raw=None):
        h = dict(headers or {})
        if user:
            h['Authorization'] = 'Bearer ' + self.codes[user]
        data = raw
        if body is not None:
            data = json.dumps(body).encode()
            h.setdefault('Content-Type', 'application/json')
        r = urllib.request.Request(self.base + path, data=data, headers=h, method=method)
        try:
            with OPENER.open(r, timeout=10) as res:
                return Resp(res.status, res.headers, res.read())
        except urllib.error.HTTPError as e:
            return Resp(e.code, e.headers, e.read())

    # ——— statische Dateien ———
    def test_static_whitelist(self):
        for p in ('/', '/index.html', '/sw.js', '/manifest.webmanifest', '/css/style.css', '/js/errlog.js',
                  '/icons/icon-192.png'):
            self.assertEqual(self.req('GET', p).status, 200, p)

    def test_static_blocked(self):
        for p in ('/server/conjuga_server.py', '/data/vocab/x.json', '/storage/users.json', '/.git/config',
                  '/README.md', '/tools/build-packs.mjs', '/archive/german-ui/README.md',
                  '/js/../server/conjuga_server.py', '/js/%2e%2e/server/conjuga_server.py',
                  '/css/../../etc/passwd', '/js/nope.js'):
            self.assertEqual(self.req('GET', p).status, 404, p)

    # ——— Anmeldung ———
    def test_auth(self):
        self.assertEqual(self.req('GET', '/api/data').status, 401)
        self.assertEqual(self.req('GET', '/api/data', headers={'Authorization': 'Bearer AAAA-BBBB-CCCC-DDDD'}).status, 401)
        r = self.req('GET', '/api/me', 'anna')
        self.assertEqual(r.status, 200)
        self.assertEqual(r.json()['user'], 'anna')
        self.assertFalse(r.json()['admin'])
        self.assertIn('conjuga=', r.headers['Set-Cookie'])
        # ohne Anmeldung: stille Antwort
        self.assertIsNone(self.req('GET', '/api/me').json()['user'])

    def test_cookie_restore_and_logout(self):
        r = self.req('GET', '/api/me', headers={'Cookie': 'conjuga=' + cs.normalize_code(self.codes['ben'])})
        self.assertEqual(r.json()['user'], 'ben')
        self.assertEqual(r.json()['code'], cs.normalize_code(self.codes['ben']))
        out = self.req('POST', '/api/logout')
        self.assertEqual(out.status, 200)
        self.assertIn('Max-Age=0', out.headers['Set-Cookie'])

    # ——— Daten ———
    def test_data_etag_and_courses(self):
        r = self.req('GET', '/api/data', 'anna')
        self.assertEqual((r.status, r.json()), (200, {}))
        self.assertEqual(r.headers['ETag'], '"empty"')
        put = self.req('PUT', '/api/data', 'anna', {'a': 1, 'summary': {'x': 1}}, {'If-Match': r.headers['ETag']})
        self.assertEqual(put.status, 200)
        etag = put.headers['ETag']
        self.assertEqual(self.req('GET', '/api/data', 'anna').json()['a'], 1)
        # veralteter ETag → 412
        self.assertEqual(self.req('PUT', '/api/data', 'anna', {'a': 2}, {'If-Match': '"empty"'}).status, 412)
        self.assertEqual(self.req('PUT', '/api/data', 'anna', {'a': 3}, {'If-Match': etag}).status, 200)
        # anderer Kurs ist getrennt
        self.assertEqual(self.req('GET', '/api/data?course=pt', 'anna').json(), {})
        self.assertEqual(self.req('PUT', '/api/data?course=pt', 'anna', {'pt': True}).status, 200)
        self.assertEqual(self.req('GET', '/api/data?course=pt', 'anna').json(), {'pt': True})
        self.assertEqual(self.req('GET', '/api/data?course=xx', 'anna').status, 400)
        self.assertEqual(self.req('PUT', '/api/data', 'anna', raw=b'[1]').status, 400)

    # ——— Profil ———
    def test_profile_and_avatar(self):
        r = self.req('PUT', '/api/profile', 'ben', {'display': 'Benny', 'ranking': False})
        self.assertEqual(r.json()['display'], 'Benny')
        self.assertFalse(r.json()['ranking'])
        self.assertEqual(self.req('PUT', '/api/avatar', 'ben', raw=b'not a jpeg').status, 400)
        jpeg = b'\xff\xd8\xff\xe0' + b'0' * 50
        r = self.req('PUT', '/api/avatar', 'ben', raw=jpeg)
        self.assertEqual(r.status, 200)
        self.assertIsNotNone(r.json()['avatar'])
        got = self.req('GET', '/api/avatar/ben', 'anna')
        self.assertEqual((got.status, got.body), (200, jpeg))
        self.assertEqual(got.headers['Content-Type'], 'image/jpeg')
        self.assertEqual(self.req('PUT', '/api/avatar', 'ben', raw=b'\xff\xd8\xff' + b'0' * 300000).status, 413)
        self.assertEqual(self.req('DELETE', '/api/avatar', 'ben').json()['avatar'], None)
        self.assertEqual(self.req('GET', '/api/avatar/ben', 'anna').status, 404)

    def test_pet(self):
        self.assertIsNone(self.req('GET', '/api/me', 'ben').json()['profile']['pet'])
        r = self.req('PUT', '/api/profile', 'ben', {'pet': {'kind': 'llama', 'name': '  Vin\x00cent\n '}})
        self.assertEqual(r.json()['pet'], {'kind': 'llama', 'name': 'Vincent'})
        self.assertEqual(self.req('GET', '/api/me', 'ben').json()['profile']['pet']['kind'], 'llama')
        fr = {f['user']: f for f in self.req('GET', '/api/friends', 'anna').json()}
        self.assertEqual(fr['ben']['pet'], {'kind': 'llama', 'name': 'Vincent'})
        self.assertIsNone(fr['anna']['pet'])
        self.assertEqual(self.req('PUT', '/api/profile', 'ben', {'pet': {'kind': 'dog', 'name': 'x'}}).status, 400)
        self.assertEqual(self.req('PUT', '/api/profile', 'ben', {'pet': {'kind': 'llama', 'name': '   '}}).status, 400)
        r = self.req('PUT', '/api/profile', 'ben', {'pet': {'kind': 'sloth', 'name': 'x' * 40}})
        self.assertEqual(len(r.json()['pet']['name']), 20)
        r = self.req('PUT', '/api/profile', 'ben', {'display': 'B'})  # Haustier bleibt bei anderen Änderungen
        self.assertEqual(r.json()['pet']['kind'], 'sloth')
        self.assertIsNone(self.req('PUT', '/api/profile', 'ben', {'pet': None}).json()['pet'])

    def test_friends(self):
        r = self.req('GET', '/api/friends', 'anna')
        self.assertEqual(r.status, 200)
        names = [f['user'] for f in r.json()]
        self.assertEqual(names, ['admin', 'anna', 'ben'])
        self.assertEqual([f['user'] for f in r.json() if f['me']], ['anna'])

    # ——— Admin ———
    def test_admin(self):
        self.assertEqual(self.req('GET', '/api/admin/users', 'anna').status, 403)
        self.assertEqual(self.req('POST', '/api/admin/users', 'anna', {'name': 'x'}).status, 403)
        r = self.req('POST', '/api/admin/users', 'admin', {'name': 'carl'})
        self.assertEqual(r.status, 200)
        code = r.json()['code']
        self.codes['carl'] = code
        self.assertEqual(self.req('GET', '/api/me', 'carl').json()['user'], 'carl')
        self.assertEqual(self.req('POST', '/api/admin/users', 'admin', {'name': 'carl'}).status, 409)
        self.assertEqual(self.req('POST', '/api/admin/users', 'admin', {'name': 'Bad Name!'}).status, 400)
        new = self.req('POST', '/api/admin/users/carl/code', 'admin').json()['code']
        self.assertNotEqual(new, code)
        self.assertEqual(self.req('GET', '/api/me', headers={'Authorization': 'Bearer ' + code}).status, 401)
        self.codes['carl'] = new
        self.assertIn('carl', [u['user'] for u in self.req('GET', '/api/admin/users', 'admin').json()])
        self.assertEqual(self.req('DELETE', '/api/admin/users/admin', 'admin').status, 400)
        self.assertEqual(self.req('DELETE', '/api/admin/users/carl', 'admin').status, 200)
        self.assertEqual(self.req('GET', '/api/me', 'carl').status, 401)

    # ——— Duelle ———
    def test_duels(self):
        qs = [{'q': 'hablar', 'a': 'hablo'}]
        self.assertEqual(self.req('POST', '/api/duels', 'anna', {'opponent': 'anna', 'course': 'es', 'questions': qs}).status, 400)
        self.assertEqual(self.req('POST', '/api/duels', 'anna', {'opponent': 'ben', 'course': 'zz', 'questions': qs}).status, 400)
        self.assertEqual(self.req('POST', '/api/duels', 'anna', {'opponent': 'ben', 'course': 'es', 'questions': []}).status, 400)
        r = self.req('POST', '/api/duels', 'anna', {'opponent': 'ben', 'course': 'es', 'questions': qs})
        self.assertEqual(r.status, 200)
        did = r.json()['id']
        mine = self.req('GET', '/api/duels', 'ben').json()
        self.assertIn(did, [d['id'] for d in mine])
        self.assertNotIn(did, [d['id'] for d in self.req('GET', '/api/duels', 'admin').json()])
        res = f'/api/duels/{did}/result'
        self.assertEqual(self.req('POST', res, 'admin', {'score': 1, 'ms': 5}).status, 404)
        self.assertEqual(self.req('POST', res, 'anna', {'score': 99, 'ms': 5}).status, 400)
        self.assertEqual(self.req('POST', res, 'anna', {'score': 1, 'ms': 5000}).status, 200)
        self.assertEqual(self.req('POST', res, 'anna', {'score': 1, 'ms': 5000}).status, 409)
        d = self.req('POST', res, 'ben', {'score': 0, 'ms': 4000}).json()
        self.assertTrue(d['done'])
        self.assertEqual(d['results']['anna']['score'], 1)

    # ——— Server-Status für Admins ———
    def test_status(self):
        self.assertEqual(self.req('GET', '/api/admin/status', 'anna').status, 403)
        st = self.req('GET', '/api/admin/status', 'admin').json()
        for k in ('now', 'serverStarted', 'disk', 'dataKB', 'version', 'backup'):
            self.assertIn(k, st)
        self.assertIsNone(st['backup'])
        self.assertTrue(st['version'].startswith('conjuga-v'))
        with open(os.path.join(self.tmp.name, '.backup-status'), 'w') as f:
            f.write('{"t": 1700000000, "ok": false, "msg": "push failed"}')
        st = self.req('GET', '/api/admin/status', 'admin').json()
        self.assertEqual(st['backup'], {'t': 1700000000, 'ok': False, 'msg': 'push failed'})

    # ——— Gemeldete Vokabeln ———
    def test_feedback(self):
        self.assertEqual(self.req('POST', '/api/feedback', body={'id': 'x', 'text': 'y'}).status, 401)
        self.assertEqual(self.req('GET', '/api/admin/feedback', 'anna').status, 403)
        self.assertEqual(self.req('POST', '/api/feedback', 'anna', {'text': ' '}).status, 400)
        r = self.req('POST', '/api/feedback', 'anna', {'course': 'es', 'id': 'casa.noun', 'word': 'la casa',
                                                       'tr': 'the house', 'text': 'z' * 3000, 'line': 4})
        self.assertEqual(r.status, 200)
        lst = self.req('GET', '/api/admin/feedback', 'admin').json()
        self.assertEqual(len(lst), 1)
        self.assertEqual((lst[0]['user'], lst[0]['id'], lst[0]['word']), ('anna', 'casa.noun', 'la casa'))
        self.assertEqual(len(lst[0]['text']), 1000)
        self.assertNotIn('line', lst[0])
        self.assertEqual(self.req('DELETE', '/api/admin/feedback', 'admin').status, 200)
        self.assertEqual(self.req('GET', '/api/admin/feedback', 'admin').json(), [])

    def test_feedback_resolve_and_cli(self):
        for i in ('a.noun', 'les:ser-estar#3'):
            self.assertEqual(self.req('POST', '/api/feedback', 'anna', {'course': 'es', 'id': i, 'word': 'w', 'tr': 't', 'text': 'falsch'}).status, 200)
        lst = self.req('GET', '/api/admin/feedback', 'admin').json()
        self.assertEqual(len(lst), 2)
        e = next(x for x in lst if x['id'] == 'les:ser-estar#3')
        self.assertEqual(self.req('POST', '/api/admin/feedback/resolve', 'anna', {'t': e['t'], 'user': 'anna', 'id': e['id']}).status, 403)
        self.assertEqual(self.req('POST', '/api/admin/feedback/resolve', 'admin', {'t': 'x'}).status, 400)
        r = self.req('POST', '/api/admin/feedback/resolve', 'admin', {'t': e['t'], 'user': 'anna', 'id': e['id']})
        self.assertEqual(r.json()['removed'], 1)
        self.assertEqual([x['id'] for x in self.req('GET', '/api/admin/feedback', 'admin').json()], ['a.noun'])
        # Kommandozeile: feedback --json --clear
        import io, contextlib
        out = io.StringIO()
        argv = sys.argv
        try:
            sys.argv = ['conjuga_server.py', '--data', self.tmp.name, 'feedback', '--json', '--clear']
            with contextlib.redirect_stdout(out):
                cs.main()
        finally:
            sys.argv = argv
        self.assertEqual([x['id'] for x in json.loads(out.getvalue())], ['a.noun'])
        self.assertEqual(self.req('GET', '/api/admin/feedback', 'admin').json(), [])

    # ——— Fehlerberichte ———
    def test_errors(self):
        self.assertEqual(self.req('POST', '/api/errors', body={'message': 'x'}).status, 401)
        self.assertEqual(self.req('GET', '/api/admin/errors', 'anna').status, 403)
        self.assertEqual(self.req('DELETE', '/api/admin/errors', 'anna').status, 403)
        self.assertEqual(self.req('DELETE', '/api/admin/errors', 'admin').status, 200)
        self.assertEqual(self.req('POST', '/api/errors', 'anna', raw=b'{"message":"' + b'x' * 9000 + b'"}').status, 413)
        for i in range(2):
            r = self.req('POST', '/api/errors', 'anna', {'message': f'boom {i}', 'source': '/js/app.js', 'line': 5,
                                                         'col': 2, 'stack': 's' * 5000, 'course': 'es'})
            self.assertEqual(r.status, 200)
        lst = self.req('GET', '/api/admin/errors', 'admin').json()
        self.assertEqual([e['message'] for e in lst], ['boom 1', 'boom 0'])
        self.assertEqual(lst[0]['user'], 'anna')
        self.assertEqual(lst[0]['line'], 5)
        self.assertLessEqual(len(lst[0]['stack']), 1500)
        self.assertIn('t', lst[0])
        # nur die letzten 500 Zeilen bleiben
        for i in range(cs.MAX_ERRORS + 3):
            cs.Handler.store.errors.add('anna', {'message': f'n{i}'})
        with open(os.path.join(self.tmp.name, 'errors.jsonl'), 'rb') as f:
            self.assertEqual(len(f.read().split(b'\n')) - 1, cs.MAX_ERRORS)
        lst = self.req('GET', '/api/admin/errors', 'admin').json()
        self.assertEqual(len(lst), 200)
        self.assertEqual(lst[0]['message'], f'n{cs.MAX_ERRORS + 2}')
        self.assertEqual(self.req('DELETE', '/api/admin/errors', 'admin').status, 200)
        self.assertEqual(self.req('GET', '/api/admin/errors', 'admin').json(), [])

    # ——— persönliches Manifest ———
    def test_personal_manifest(self):
        plain = self.req('GET', '/manifest.webmanifest').json()
        r = self.req('GET', '/manifest.webmanifest?c=ABCD-EFGH')
        self.assertEqual(r.status, 200)
        self.assertEqual(r.json()['start_url'], './#code=ABCDEFGH')
        self.assertEqual(r.headers['Cache-Control'], 'no-store')
        self.assertNotIn('#code=', plain.get('start_url', ''))


if __name__ == '__main__':
    unittest.main()
