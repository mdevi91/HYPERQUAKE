#!/usr/bin/env python3
"""Tries out the server, and tries to misuse it: uploads, statistics, the log, and pages that send nonsense.
   python3 tests/server_test.py
It starts a server of its own in a folder that is removed afterwards, with a key of its own. Takes a few seconds."""
import asyncio, base64, gzip, json, os, re, shutil, socket, struct, subprocess, sys, tempfile, time, urllib.error, urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = tempfile.mkdtemp(prefix='hyperquake-')
STATE, KEY, OTHER = (os.path.join(DIR, x) for x in ('state', 'key', 'other'))
with socket.socket() as s:
    s.bind(('127.0.0.1', 0))
    PORT = s.getsockname()[1]
URL = 'http://127.0.0.1:%d' % PORT
bad = 0


def ok(what, right, more=''):
    global bad
    bad += not right
    print('ok ' if right else 'BAD', what, '' if right else str(more)[:400])


def tool(name, *args):
    p = subprocess.run([sys.executable, os.path.join(DIR, name), *args], capture_output=True, text=True, env={k: v for k, v in os.environ.items() if not k.startswith('DEPLOY_')})
    return p.returncode, p.stdout + p.stderr


def boot():
    p = subprocess.Popen([sys.executable, '-I', os.path.join(DIR, 'server.py'), str(PORT), '127.0.0.1'], env={**os.environ, 'STATE_DIRECTORY': STATE}, stdout=subprocess.DEVNULL)
    for _ in range(50):
        try:
            return socket.create_connection(('127.0.0.1', PORT), 1).close() or p
        except OSError:
            time.sleep(.1)
    sys.exit('the server does not start')


def get(url, headers=None):
    try:
        with urllib.request.urlopen(urllib.request.Request(URL + url, headers=headers or {}), timeout=10) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def signed(text, at, key):
    import deploy
    return {'X-Time': str(at), 'X-Signature': base64.b64encode(deploy.sign((text + ' %d' % at).encode(), key)).decode()}


def stored(name):
    path = os.path.join(STATE, name)
    if not os.path.exists(path):
        return ''
    with (gzip.open if name.startswith('stats') else open)(path, 'rb') as f:
        return f.read().decode()


class Page:
    """As much of a browser as the server notices."""
    async def open(self, room, i, version='v1'):
        self.r, self.w = await asyncio.open_connection('127.0.0.1', PORT)
        self.w.write(('GET /play HTTP/1.1\r\nHost: 127.0.0.1:%d\r\nOrigin: %s\r\nUpgrade: websocket\r\nSec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n' % (PORT, URL, base64.b64encode(os.urandom(16)).decode())).encode())
        await self.r.readuntil(b'\r\n\r\n')
        await self.send({'join': room, 'id': i, 'key': 'k' * 12, 'v': version})
        return self

    async def send(self, o, op=1):
        d = o.encode() if isinstance(o, str) else json.dumps(o).encode()
        n, mask = len(d), os.urandom(4)
        self.w.write(bytes([0x80 | op]) + (bytes([0x80 | n]) if n < 126 else struct.pack('>BH', 0xfe, n)) + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(d)))
        await self.w.drain()

    async def news(self):
        """What the server has said so far."""
        L = []
        try:
            while True:
                a, b = await asyncio.wait_for(self.r.readexactly(2), .3)
                n = b & 127
                if n > 125:
                    n = int.from_bytes(await self.r.readexactly(2 if n == 126 else 8), 'big')
                data = await self.r.readexactly(n)
                if a & 15 == 1:
                    L.append(json.loads(data))
        except (asyncio.TimeoutError, asyncio.IncompleteReadError):
            return L

    async def here(self):
        """Does the server still listen to this page?"""
        try:
            await self.send({'set': {'n': 'x'}})
            while True:
                a, b = await asyncio.wait_for(self.r.readexactly(2), .3)
                n = b & 127
                if n > 125:
                    n = int.from_bytes(await self.r.readexactly(2 if n == 126 else 8), 'big')
                await self.r.readexactly(n)
                if a & 15 == 8:
                    return False
        except asyncio.TimeoutError:
            return True
        except (asyncio.IncompleteReadError, ConnectionError):
            return False


async def pages():
    a, b = await Page().open('secretroom', 'p-secretid-1'), await Page().open('secretroom', 'p-other-1')
    await a.send({'set': {'n': 'Secretname', 'on': 1}})
    await a.send({'log': {'k': 'wave', 'n': 1}})
    await b.send({'log': {'k': 'wave', 'n': 2}})
    await asyncio.sleep(.2)
    L = sorted((json.loads(l) for l in stored('stats').split('\n')[:-1]), key=lambda l: l['e']['n'])   # two connections: either can be the first to arrive
    ok('entries are stored, one word for a game and one for each page', len(L) == 2 and L[0]['r'] == L[1]['r'] and L[0]['p'] != L[1]['p'], L)
    ok('the log uses the same words', 'page %s plays in game %s' % (L[0]['p'], L[0]['r']) in stored('log'), stored('log'))
    for what, text in (('a list', '{"log":[1]}'), ('null', '{"log":null}'), ('far too deep', '{"log":{"a":' + '[' * 900 + ']' * 900 + '}}'), ('too long', json.dumps({'log': {'a': 'x' * 17000}}))):
        await a.send(text)
        ok('nonsense does no harm: ' + what, await a.here())
    await b.send({'log': {'k': 'error', 'mode': 'dm', 'm': 'boom\n2026-01-01T00:00:00Z status: forged\x1b[31m ' + 'y' * 5000}})
    for _ in range(100):
        await b.send({'log': {'k': 'error', 'mode': 'dm', 'm': 'again'}})
    ok('a fault in a page is in the log, on one line and not too long', await b.here() and re.search(r'^\S+ fault in page %s, version v1, dm: boom 2026\S+ status: forged \[31m y+$' % L[1]['p'], stored('log'), re.M) and max(map(len, stored('log').split('\n'))) < 1000, stored('log'))
    ok('a page cannot flood the log', stored('log').count('fault in page') < 25)
    for _ in range(150):
        await a.send({'set': {'wrong': 1}})
    await asyncio.sleep(.2)
    ok('refused messages are one line for each page', stored('log').count('refused a message') == 1, stored('log'))
    await a.send(b'\x03\xe8'.decode('latin-1'), 8)
    b.w.transport.abort()
    await asyncio.sleep(.2)


def main():
    sys.path.insert(0, DIR)
    os.makedirs(STATE)
    for f in ('server.py', 'net.js', 'deploy.py', 'stats.py', 'logs.py'):
        shutil.copy(os.path.join(REPO, 'server', f), DIR)
    shutil.copytree(os.path.join(REPO, 'public'), os.path.join(DIR, 'public'))
    shutil.copytree(os.path.join(REPO, 'public', 'sound'), os.path.join(DIR, 'sound'))
    shutil.copy(os.path.join(REPO, 'public', 'index.html'), DIR)
    tool('deploy.py', '--new-key', '--key', KEY)
    shutil.copy(os.path.join(DIR, 'deploy.pub'), os.path.join(DIR, 'right.pub'))
    tool('deploy.py', '--new-key', '--key', OTHER)
    shutil.copy(os.path.join(DIR, 'right.pub'), os.path.join(DIR, 'deploy.pub'))
    at = ('--url', URL, '--key')
    p = boot()
    try:
        ok('the page is there', get('/')[0] == 200 and get('/net.js')[0] == 200)
        for url in ('/deploy.pub', '/server.py', '/log.old', '/../state/log', '/state/stats'):
            ok('not to be had: ' + url, get(url)[0] in (400, 404))
        code, text = tool('deploy.py', os.path.join(DIR, 'public'), *at, KEY)
        ok('an upload with the key works', code == 0 and 'is online' in text, text)
        code, text = tool('deploy.py', os.path.join(DIR, 'public'), *at, OTHER)
        ok('with another key it does not', code and '403' in text, text)
        asyncio.run(pages())
        now = int(time.time())
        for name in ('stats', 'log'):
            right, text = signed('hyperquake ' + name, now, KEY), 'hyperquake ' + name
            ok(name + ': the right key gets it', get('/' + name, right)[0] == 200)
            wrong = [{}, {**right, 'X-Signature': ''}, {**right, 'X-Signature': '%%'}, {**right, 'X-Time': str(now + 5)}, signed(text, now - 700, KEY), signed(text, now, OTHER), signed('hyperquake ' + ('log' if name == 'stats' else 'stats'), now, KEY)]
            ok(name + ': nobody else does', all(get('/' + name, h)[0] == 403 for h in wrong))
        code, text = tool('logs.py', *at, KEY, '--hours', '0')
        ok('logs.py shows it', code == 0 and 'Started 1 times, 1 new versions, 1 games' in text and 'What went wrong' in text and 'status: 0 pages' in text, text)
        ok('logs.py --faults shows only those', 'plays in game' not in tool('logs.py', *at, KEY, '--faults')[1])
        code, text = tool('stats.py', *at, KEY)
        ok('stats.py shows them', code == 0 and 'Waves' in text, text)
        asyncio.run(games())
        everything = stored('log') + stored('stats')
        ok('no names, rooms or addresses anywhere', not re.search(r'Secretname|secretroom|secretid|127\.0\.0\.1', everything), everything)
        ok('why somebody left is in the log', re.search(r'left game \w+ after \d+ s, \d+ still in it: closed, 150 messages refused', stored('log')), stored('log'))
        for name, size in (('log', 2 ** 20), ('stats', 50 * 2 ** 20)):
            with open(os.path.join(STATE, name), 'ab') as f:
                f.truncate(size)
        p.terminate()
        p.wait()
        ok('a full log makes room', os.path.getsize(os.path.join(STATE, 'log')) < 1000 and os.path.getsize(os.path.join(STATE, 'log.old')) >= 2 ** 20)
        p = boot()
        ok('it starts again, with the uploaded version', get('/')[0] == 200 and 'started: port' in stored('log'))
        asyncio.run(full())
    finally:
        p.terminate()
        p.wait()
        shutil.rmtree(DIR, ignore_errors=True)
    print('%d problems' % bad if bad else 'All good.')
    sys.exit(bool(bad))


async def games():
    """The last games of a room: for everybody in it, for nobody else, and never in a file."""
    a, b, c = await Page().open('room1', 'p-aa-1'), await Page().open('room1', 'p-bb-1', 'v2'), await Page().open('room2', 'p-cc-1')
    game = {'m': 'dm', 'e': 'Secretname wins', 't': [[[['Secretname', 15]], 3]]}
    await a.send({'game': game})
    ok('only who plays can report a game', not any('games' in m for m in await b.news() if 'all' not in m))
    await a.send({'set': {'n': 'Secretname', 'on': 1}})
    for g in ([1], None, 'x', {'e': 'x' * 2000}, game, {**game, 'm': 'zom'}):   # the last one comes too soon after the one before
        await a.send({'game': g})
    for who, page in (('the one who played', a), ('another version in the same room', b)):
        L = [m['games'] for m in await page.news() if 'games' in m and 'all' not in m]
        ok('a game is passed on once to ' + who, len(L) == 1 and [{k: v for k, v in g.items() if k != 'ago'} for g in L[0]] == [game] and L[0][0]['ago'] < 5, L)
    ok('but not to another room', not any('games' in m and 'all' not in m for m in await c.news()))
    for page in (a, b):
        page.w.close()
    await asyncio.sleep(.2)
    d, e = await Page().open('room1', 'p-dd-1'), await Page().open('room3', 'p-ee-1')
    ok('whoever comes later gets it too', [g['e'] for g in (await d.news())[0]['games']] == ['Secretname wins'])
    ok('a new room has none', (await e.news())[0]['games'] == [])


async def full():
    a = await Page().open('r1', 'p-a-1')
    await a.send({'log': {'k': 'wave', 'n': 3}})
    await asyncio.sleep(.2)
    ok('full statistics make room', stored('stats').count('\n') == 1 and os.path.exists(os.path.join(STATE, 'stats.old')))


if __name__ == '__main__':
    main()
