#!/usr/bin/env python3
"""Hyperquake on a server of your own: serves the game and passes the players' states on, in place of Firebase.
   python3 server.py [port] [address to listen on]
Needs nothing but Python 3.8. Serves only the files listed below, and logs no addresses.
   A new version of the game comes in through POST /deploy, signed with the key that belongs to deploy.pub (see deploy.py).
   What the pages count for balancing goes into a file, without names, and out through GET /stats, signed too (see stats.py).
   What the server itself has to say goes out through GET /log in the same way (see logs.py).
   The last games of a room are for everybody in it. They have names in them, so they stay in memory and never go into a file."""
import asyncio, base64, gzip, hashlib, io, json, math, os, platform, re, secrets, shutil, signal, struct, sys, tarfile, time, traceback, zlib
from urllib.parse import urlsplit

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8420
HOST = sys.argv[2] if len(sys.argv) > 2 else '0.0.0.0'
HERE = os.path.dirname(os.path.abspath(__file__))
MAX_PLAYERS, MAX_ROOMS, MAX_MESSAGE, SILENT = 32, 50, 64 * 1024, 12
MAX_LINKS, PER_ADDRESS, MAX_OPEN = 200, 60, 500   # players in all, from one address (a whole office can share one), connections of any kind
MESSAGES, BYTES = 90, 150e3                       # what one page may send per second, about ten times what the game does


STATE = os.environ.get('STATE_DIRECTORY')         # where uploaded versions, statistics and the log go, from systemd. Without it there are none of them

# ---------- the log: what happened here, one line each. Pages and games go by the random words that are in the statistics too, never by a name or an address ----------
MAX_LOG, A_MINUTE = 1024 * 1024, 120              # bytes in the file. When it is full it becomes the old one: 2 MB at most. Lines in a minute that somebody else caused, so nobody can flood it
minute = [0, 0]                                   # which one, lines so far


def log(text, own=False):   # own: about the server itself, always kept
    now = int(time.time())
    if now // 60 != minute[0]:
        more, minute[:] = minute[1] - A_MINUTE, [now // 60, 0]
        if more > 0:
            log('%d more lines left out' % more, True)
    if not own:
        minute[1] += 1
        if minute[1] > A_MINUTE:
            return
    print(text, flush=True)
    if not STATE:
        return
    try:
        path = os.path.join(STATE, 'log')
        if os.path.exists(path) and os.path.getsize(path) >= MAX_LOG:
            os.replace(path, path + '.old')
        with open(path, 'a', encoding='utf-8') as f:
            f.write('%s %s\n' % (time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(now)), text))
    except OSError:
        pass


def plain(x, most):
    """Text from a page, fit for one line."""
    return re.sub(r'[^ -~]+', ' ', str(x))[:most].strip()


# ---------- files: read once, nothing else can be asked for ----------
VERSION = ''


def load():
    """Reads the uploaded version if there is one, otherwise the one that lies next to this program."""
    global VERSION
    up = STATE and os.path.join(STATE, 'game')
    home = up if up and os.path.isfile(os.path.join(up, 'index.html')) else HERE
    names = {'/': 'index.html', '/index.html': 'index.html', '/net.js': 'net.js'}
    for f in sorted(os.listdir(os.path.join(home, 'sound'))):
        if f.endswith('.mp3'):
            names['/sound/' + f] = 'sound/' + f
    kinds, out = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mp3': 'audio/mpeg'}, {}
    raw = {}
    for f in names.values():
        with open(os.path.join(home, f), 'rb') as h:
            raw[f] = h.read()
    VERSION = hashlib.sha256(raw['index.html'] + raw['net.js']).hexdigest()[:10]
    raw['net.js'] = raw['net.js'].replace(b'__VERSION__', VERSION.encode())   # the page knows which version it is
    for url, f in names.items():
        data = raw[f]
        ext = os.path.splitext(f)[1]
        out[url] = (kinds[ext], data, None if ext == '.mp3' else gzip.compress(data, 9), 'max-age=3600' if ext == '.mp3' else 'no-cache')
    return out


FILES = load()

# ---------- a new version of the game: only files for the page, and only signed ----------
MAX_UPLOAD, MAX_UNPACKED, MAX_AGE = 4 * 1024 * 1024, 16 * 1024 * 1024, 600
GAME_FILE = re.compile(r'(index\.html|net\.js|sound/[A-Za-z0-9_-]{1,40}\.mp3)\Z')
SHA256 = bytes.fromhex('3031300d060960864801650304020105000420')   # what RSA puts in front of a SHA-256
busy = False


class Refused(Exception):
    pass


def modulus():
    try:
        with open(os.path.join(HERE, 'deploy.pub')) as h:
            n = int(h.read().strip(), 16)
        return n if n.bit_length() >= 2048 else 0
    except (OSError, ValueError):
        return 0


def signed(text, signature):
    """RSA, PKCS #1 v1.5 with SHA-256, compared as a whole."""
    n = modulus()
    size = (n.bit_length() + 7) // 8
    if not n or len(signature) != size:
        return False
    end = SHA256 + hashlib.sha256(text).digest()
    return pow(int.from_bytes(signature, 'big'), 65537, n).to_bytes(size, 'big') == b'\0\1' + b'\xff' * (size - 3 - len(end)) + b'\0' + end


def last_upload():
    try:
        with open(os.path.join(STATE, 'last')) as h:
            return int(h.read())
    except (OSError, ValueError):
        return 0


def check(h, text):
    """Is this request signed with the key, and signed just now? text: what the signature has to say, {} is the time."""
    at = h.get('x-time', '')
    if not STATE or not re.match(r'\d{1,12}\Z', at):
        raise Refused('incomplete')
    try:
        signature = base64.b64decode(h.get('x-signature', ''), validate=True)
    except ValueError:
        raise Refused('not signed')
    if not signed(text.format(at).encode(), signature):
        raise Refused('not signed with the right key')
    if abs(time.time() - int(at)) > MAX_AGE:
        raise Refused('too old, or sent before')
    return at


def allowed(h):
    """Checks the signature before the first byte of the package is read. Returns its size, checksum and time."""
    size, sha = h.get('content-length', ''), h.get('x-sha256', '')
    if not re.match(r'\d{1,8}\Z', size) or not re.match(r'[0-9a-f]{64}\Z', sha):
        raise Refused('incomplete')
    at = check(h, 'hyperquake {} ' + sha)
    if int(at) <= last_upload():   # nobody can send an old package again
        raise Refused('too old, or sent before')
    if not 0 < int(size) <= MAX_UPLOAD:
        raise Refused('too big')
    return int(size), sha, at


def unpack(body):
    z = zlib.decompressobj(31)
    try:
        flat = z.decompress(body, MAX_UNPACKED)
        if not z.eof:
            raise Refused('too big, or cut off')
        files = {}
        with tarfile.open(fileobj=io.BytesIO(flat), mode='r:') as t:
            for m in t:
                if m.isfile() and GAME_FILE.match(m.name) and m.name not in files:
                    files[m.name] = t.extractfile(m).read()
                elif not m.isdir():
                    raise Refused('a file that does not belong here')
    except (zlib.error, tarfile.TarError, EOFError, ValueError):
        raise Refused('not a package')
    if not files.get('index.html') or not files.get('net.js') or not any(f.startswith('sound/') for f in files):
        raise Refused('something is missing')
    return files


def install(files, at):
    """Puts the new version in place of the old one, which stays as "before", and tells every page."""
    global FILES
    new, game, before = (os.path.join(STATE, x) for x in ('new', 'game', 'before'))
    shutil.rmtree(new, ignore_errors=True)
    os.makedirs(os.path.join(new, 'sound'))
    for f, data in files.items():
        with open(os.path.join(new, f), 'wb') as h:
            h.write(data)
    shutil.rmtree(before, ignore_errors=True)
    if os.path.isdir(game):
        os.rename(game, before)
    os.rename(new, game)
    with open(os.path.join(STATE, 'last'), 'w') as h:
        h.write(at)
    FILES = load()
    log('new version %s, %d files' % (VERSION, len(files)), True)
    for l in list(links):
        l.send(pack({'new': VERSION}))


async def deploy(r, w, h):
    global busy
    try:
        size, sha, at = allowed(h)
        if busy:
            raise Refused('another one is on its way')
        busy = True
        try:
            body = await asyncio.wait_for(r.readexactly(size), 90)
            if hashlib.sha256(body).hexdigest() != sha:
                raise Refused('damaged on the way')
            install(unpack(body), at)
        finally:
            busy = False
    except Refused as e:
        log('refused an upload: %s' % e)
        return await answer(w, 403, data=(str(e) + '\n').encode())
    except OSError as e:
        log('could not store an upload: %s' % e, True)
        return await answer(w, 500, data=b'could not be stored\n')
    await answer(w, 200, data=(VERSION + '\n').encode())


# ---------- statistics for balancing: what the pages counted, one line of JSON each. No names, no addresses, no room codes ----------
# Each line is packed by itself and added to the end. Such files can be read as one, so nothing has to be unpacked or packed again here.
MAX_ENTRY, MAX_STATS = 16 * 1024, 50 * 1024 * 1024   # characters in one entry, bytes in the file. When it is full it becomes the old one, and the one before goes: 100 MB at most
ENTRIES, EVERY = 20, 5                               # so many at once from one page, then one in so many seconds
tags = {}                                            # room -> a random word, which tells which entries belong to one game


def keep(link, entry):
    t = time.monotonic()
    link.notes, link.noted = min(ENTRIES, link.notes + (t - link.noted) / EVERY), t
    if not STATE or not isinstance(entry, dict) or link.notes < 1:
        return
    link.notes -= 1
    if entry.get('k') == 'error':   # something went wrong in the page itself
        return log('fault in page %s, version %s, %s: %s' % (link.tag, link.room.split(' ')[1], plain(entry.get('mode'), 5), plain(entry.get('m'), 600)))
    try:
        line = pack({'t': int(time.time()), 'v': link.room.split(' ')[1], 'r': tags[link.room], 'p': link.tag, 'e': entry}) + '\n'
        if len(line) > MAX_ENTRY:
            return
        path = os.path.join(STATE, 'stats')
        if os.path.exists(path) and os.path.getsize(path) >= MAX_STATS:
            os.replace(path, path + '.old')
        with open(path, 'ab') as f:
            f.write(gzip.compress(line.encode(), 6))
    except (OSError, ValueError, RecursionError) as e:
        log('could not store statistics: %s' % e)


# ---------- what can be fetched with the key: url -> what the signature says, the files, oldest first, and what they are ----------
FETCH = {'/stats': ('hyperquake stats {}', ('stats.old', 'stats'), 'application/gzip'), '/log': ('hyperquake log {}', ('log.old', 'log'), 'text/plain; charset=utf-8')}


async def hand_out(w, h, url):
    text, names, kind = FETCH[url]
    try:
        check(h, text)
    except Refused as e:
        log('refused to hand out %s: %s' % (url, e))
        return await answer(w, 403, data=(str(e) + '\n').encode())
    if url == '/log':
        log(status(), True)   # so the last line says how things are right now
    files = []
    try:
        for f in names:
            if os.path.exists(os.path.join(STATE, f)):
                files.append(open(os.path.join(STATE, f), 'rb'))
        sizes = [os.fstat(f.fileno()).st_size for f in files]   # what comes in meanwhile is for the next time
        w.write(('HTTP/1.1 200 OK\r\nContent-Type: %s\r\nContent-Length: %d\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n' % (kind, sum(sizes))).encode())
        for f, left in zip(files, sizes):
            while left:   # piece by piece, so it neither fills the memory nor holds up the game
                data = f.read(min(left, 64 * 1024))
                if not data:
                    return
                left -= len(data)
                w.write(data)
                await asyncio.wait_for(w.drain(), 60)
                await asyncio.sleep(0)
    finally:
        for f in files:
            f.close()


# ---------- rooms: the same limits as database.rules.json ----------
rooms = {}   # room -> {player id: Player}
OK_ROOM, OK_ID, OK_VERSION = re.compile(r'[a-z0-9]{1,12}\Z'), re.compile(r'p-[a-z0-9]{1,20}-[a-z0-9]{1,10}\Z'), re.compile(r'[a-z0-9_]{0,12}\Z', re.I)
FIELDS = {'on', 'n', 'c', 'm', 'rd', 'q', 's', 'p', 'g', 'h', 't'}


def ok_value(v):
    if v is None:
        return True
    if isinstance(v, str):
        return len(v) <= 3000
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and abs(v) < 1e15


def pack(o):
    return json.dumps(o, separators=(',', ':'))


def no_constant(_):
    raise ValueError('not JSON')


# ---------- the last games of a room, for the menu ----------
PAST, MAX_GAME, PAUSE = 5, 1500, 5   # so many of each room, characters in one, seconds between two
past = {}                            # room, whatever the version -> [(when, game)], newest first


def recent(r):
    return [{**g, 'ago': int(time.monotonic() - t)} for t, g in past.get(r.split(' ')[0], [])]


def played(link, g):
    """The page that runs the bots says how a game ended."""
    t, r = time.monotonic(), link.room.split(' ')[0]
    L = past.get(r, [])
    if not isinstance(g, dict) or rooms[link.room][link.id].data.get('on') != 1 or L and t - L[0][0] < PAUSE:
        return
    try:
        if len(pack(g)) > MAX_GAME:
            return
    except (ValueError, RecursionError):
        return
    past.pop(r, None)
    past[r] = [(t, g)] + L[:PAST - 1]
    while len(past) > MAX_ROOMS * 2:   # the room that was quiet for the longest time goes first
        del past[next(iter(past))]
    for name, room in rooms.items():
        if name.split(' ')[0] == r:
            tell_room(room, None, {'games': recent(r)})


class Player:
    def __init__(self, link, key):
        self.data, self.link, self.key, self.seen = {}, link, key, 0   # seen: since when they play


def tell_room(room, but, msg):
    text = pack(msg)
    for i, p in list(room.items()):
        if i != but:
            p.link.send(text)


def leave(link):
    name, i, link.room = link.room, link.id, None
    room = rooms.get(name)
    if not room or i not in room or room[i].link is not link:
        return
    p = room.pop(i)
    tell_room(room, i, {'gone': i})
    if p.seen:
        log('page %s left game %s after %d s, %d still in it: %s' % (link.tag, tags[name], time.monotonic() - p.seen, len(room), link.why) + (', %d messages refused' % link.refused if link.refused else ''))
    if not room and rooms.get(name) is room:
        del rooms[name]
        del tags[name]


def hear(link, text):
    try:
        m = json.loads(text, parse_constant=no_constant)
    except (ValueError, RecursionError):
        return link.close(1007)
    if not isinstance(m, dict):
        return link.close(1008)
    if 'join' in m:   # the first message: which room, and who
        r, i, key, v = m['join'], m.get('id'), m.get('key'), m.get('v', '')
        if link.room or not all(isinstance(x, str) for x in (r, i, key, v)) or not OK_ROOM.match(r) or not OK_ID.match(i) or not 8 <= len(key) <= 64 or not OK_VERSION.match(v):
            return link.close(1008)
        r += ' ' + v   # different versions of the game do not understand each other, so each has rooms of its own
        old = rooms.get(r, {}).get(i)
        if old:       # the same page again, after a break
            if old.key != key:
                return link.close(1008)
            old.link.why = 'came back with a new connection'
            leave(old.link)
            old.link.close(1000)
        if r not in rooms and len(rooms) >= MAX_ROOMS or len(rooms.get(r, {})) >= MAX_PLAYERS:
            return link.close(1013)
        room = rooms.setdefault(r, {})
        tags.setdefault(r, secrets.token_hex(4))
        link.send(pack({'all': {j: p.data for j, p in room.items() if p.data}, 'log': 1 if STATE else 0, 'games': recent(r)}))
        link.room, link.id, room[i] = r, i, Player(link, key)
        if v != VERSION:   # the page was opened before an update
            link.send(pack({'new': VERSION}))
        return
    if 'log' in m and link.room:
        return keep(link, m['log'])
    if 'game' in m and link.room:
        return played(link, m['game'])
    diff = m.get('set')
    if not link.room or not isinstance(diff, dict):
        return link.close(1008)
    room = rooms[link.room]
    p = room[link.id]
    if not all(k in FIELDS and ok_value(v) for k, v in diff.items()):   # all or nothing, like the database
        link.refused += 1
        return log('refused a message of page %s: %s' % (link.tag, plain(', '.join(map(str, diff)), 80))) if link.refused == 1 else None
    had = bool(p.data)
    for k, v in diff.items():
        if v is None:
            p.data.pop(k, None)
        else:
            p.data[k] = v
    if not p.seen and p.data.get('on') == 1:
        p.seen = time.monotonic()
        log('page %s plays in game %s, %d in it, version %s' % (link.tag, tags[link.room], len(room), link.room.split(' ')[1]))
    if p.data:
        tell_room(room, link.id, {'id': link.id, 'set': diff})
    elif had:
        tell_room(room, link.id, {'gone': link.id})


# ---------- WebSocket (RFC 6455), only what the game needs: text messages ----------
links = set()


class Link:
    def __init__(self, reader, writer, address):
        self.r, self.w, self.address = reader, writer, address
        self.room = self.id = None
        self.closed, self.why, self.refused = False, 'connection lost', 0
        self.tag, self.notes, self.noted = secrets.token_hex(4), ENTRIES, time.monotonic()
        self.left, self.fill = [MESSAGES * 3, BYTES * 3], time.monotonic()

    def frame(self, op, data):
        if self.closed:
            return
        n = len(data)
        head = bytes([0x80 | op, n]) if n < 126 else struct.pack('>BBH', 0x80 | op, 126, n) if n < 65536 else struct.pack('>BBQ', 0x80 | op, 127, n)
        if self.w.transport.get_write_buffer_size() > 4 * 1024 * 1024:
            self.why = 'could not keep up'
            return self.drop()
        traffic[1] += len(head) + n
        self.w.write(head + data)

    def send(self, text):
        self.frame(1, text.encode('utf-8'))

    def close(self, code):
        if self.closed:
            return
        if code != 1000:
            self.why = 'sent something wrong (%d)' % code
        self.frame(8, struct.pack('>H', code))
        self.closed = True
        leave(self)
        self.w.close()

    def drop(self):
        if not self.closed:
            self.closed = True
            leave(self)
        self.w.transport.abort()

    def too_much(self, messages, size):
        t = time.monotonic()
        dt, self.fill = t - self.fill, t
        self.left = [min(MESSAGES * 3, self.left[0] + dt * MESSAGES) - messages, min(BYTES * 3, self.left[1] + dt * BYTES) - size]
        return min(self.left) < 0

    async def run(self):
        parts, size = [], 0
        while not self.closed:
            a, b = await asyncio.wait_for(self.r.readexactly(2), SILENT)
            fin, op, n = a & 0x80, a & 15, b & 127
            if a & 0x70 or not b & 0x80:   # browsers always mask what they send
                return self.close(1002)
            if op >= 8 and (n > 125 or not fin):
                return self.close(1002)
            if n == 126:
                n, = struct.unpack('>H', await asyncio.wait_for(self.r.readexactly(2), SILENT))
            elif n == 127:
                n, = struct.unpack('>Q', await asyncio.wait_for(self.r.readexactly(8), SILENT))
            if n > MAX_MESSAGE:
                return self.close(1009)
            body = await asyncio.wait_for(self.r.readexactly(4 + n), SILENT)
            traffic[0] += n + 6
            if self.too_much(1, n):
                log('page %s sent too much' % self.tag)
                return self.close(1008)
            mask = (body[:4] * (n // 4 + 1))[:n]
            data = (int.from_bytes(body[4:], 'big') ^ int.from_bytes(mask, 'big')).to_bytes(n, 'big')
            if op == 8:
                self.why = 'closed'
                return self.close(1000)
            if op == 9:
                self.frame(10, data)
            if op >= 8:
                continue
            if op != (0 if parts else 1):
                return self.close(1003)
            parts.append(data)
            size += n
            if size > MAX_MESSAGE:
                return self.close(1009)
            if fin:
                whole, parts, size = b''.join(parts), [], 0
                try:
                    text = whole.decode('utf-8')
                except UnicodeDecodeError:
                    return self.close(1007)
                hear(self, text)


# ---------- how the server itself is doing ----------
traffic, held = [0, 0], 0.0                       # bytes in and out, and the longest time everything had to wait, all since the last line about it
since, worked, STATUS, HELD = time.monotonic(), time.process_time(), 300, .25   # seconds between two such lines, seconds of waiting that get a line of their own


def status():
    global held, since, worked
    now, work = time.monotonic(), time.process_time()
    try:
        with open('/proc/self/statm') as f:
            memory = int(f.read().split()[1]) * os.sysconf('SC_PAGE_SIZE') / 2 ** 20
    except (OSError, ValueError, IndexError):
        memory = 0
    s = max(.001, now - since)
    text = 'status: %d pages, %d games, %d MB of memory, %.1f %% of a processor, %.1f KB/s in, %.1f KB/s out, held up for %d ms at most, over %d s' % (
        len(links), len(rooms), memory, 100 * (work - worked) / s, traffic[0] / s / 1024, traffic[1] / s / 1024, held * 1000, s)
    traffic[:], held, since, worked = [0, 0], 0.0, now, work
    return text


async def ping():   # browsers answer by themselves. Whoever is silent for too long is dropped in run()
    global held
    while True:
        t = time.monotonic()
        await asyncio.sleep(4)
        late = time.monotonic() - t - 4   # nothing else could run in that time either
        held = max(held, late)
        if late > HELD:
            log('everything was held up for %d ms' % (late * 1000), True)
        for l in list(links):
            l.frame(9, b'')
        if time.monotonic() - since >= STATUS:
            text = status()
            if links:   # nobody here, nothing to say
                log(text, True)


# ---------- http ----------
REASON = {200: 'OK', 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 500: 'Internal Server Error', 503: 'Service Unavailable'}
opened = 0


async def answer(w, code, kind='text/plain; charset=utf-8', data=None, extra='', head=False):
    data = REASON[code].encode() if data is None else data
    w.write(('HTTP/1.1 %d %s\r\nContent-Type: %s\r\nContent-Length: %d\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n%s\r\n' % (code, REASON[code], kind, len(data), extra)).encode() + (b'' if head else data))
    await asyncio.wait_for(w.drain(), 60)


async def visit(r, w):
    global opened
    opened += 1
    link = None
    try:
        if opened > MAX_OPEN:
            return await answer(w, 503)
        lines = (await asyncio.wait_for(r.readuntil(b'\r\n\r\n'), 10)).decode('latin-1').split('\r\n')
        first, h = lines[0].split(' '), {}
        if len(first) != 3:
            return await answer(w, 400)
        for l in lines[1:]:
            k, _, v = l.partition(':')
            h[k.strip().lower()] = v.strip()
        method, url = first[0], first[1].split('?')[0]
        if method == 'POST' and url == '/deploy':
            return await deploy(r, w, h)
        if method not in ('GET', 'HEAD'):
            return await answer(w, 405)
        if method == 'GET' and url in FETCH:
            return await hand_out(w, h, url)
        if h.get('upgrade', '').lower() != 'websocket':
            if url not in FILES:
                return await answer(w, 404)
            kind, data, small, keep = FILES[url]
            extra = 'Cache-Control: %s\r\n' % keep
            if small and 'gzip' in h.get('accept-encoding', ''):
                data, extra = small, extra + 'Content-Encoding: gzip\r\nVary: Accept-Encoding\r\n'
            return await answer(w, 200, kind, data, extra, method == 'HEAD')
        key = h.get('sec-websocket-key', '')
        if url != '/play' or h.get('sec-websocket-version') != '13' or not re.match(r'[A-Za-z0-9+/]{22}==\Z', key):
            return await answer(w, 400)
        try:
            origin = urlsplit(h.get('origin', '')).netloc
        except ValueError:
            origin = ''
        if not origin or origin != h.get('host'):   # only the page this server served itself, no other website
            return await answer(w, 403)
        address = (w.get_extra_info('peername') or ['?'])[0]
        if len(links) >= MAX_LINKS or sum(l.address == address for l in links) >= PER_ADDRESS:
            return await answer(w, 503)
        accept = base64.b64encode(hashlib.sha1((key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
        w.write(('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n\r\n' % accept).encode())
        link = Link(r, w, address)
        links.add(link)
        await link.run()
    except asyncio.TimeoutError:
        if link:
            link.why = 'silent for %d s' % SILENT
    except (asyncio.IncompleteReadError, asyncio.LimitOverrunError, ConnectionError, OSError):
        pass   # gone, or not a browser
    except Exception:   # a fault in this program: only this one connection ends
        log('fault in the server: ' + plain(traceback.format_exc(limit=-3), 900))
    finally:
        opened -= 1
        if link:
            links.discard(link)
            if not link.closed:
                link.drop()
        w.close()


async def main():
    server = await asyncio.start_server(visit, HOST, PORT, limit=128 * 1024)
    log('started: port %d, version %s, %d files, Python %s' % (PORT, VERSION, len(FILES), platform.python_version()), True)
    done = asyncio.Event()
    for s in (signal.SIGINT, signal.SIGTERM):
        asyncio.get_running_loop().add_signal_handler(s, done.set)
    task = asyncio.ensure_future(ping())
    await done.wait()
    task.cancel()
    server.close()
    for l in list(links):
        l.drop()
    log('stopped', True)


if __name__ == '__main__':
    asyncio.run(main())
