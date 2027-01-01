#!/usr/bin/env python3
"""Puts a version of the game onto the server, without a login there.
   python3 deploy.py [folder with index.html and sound/]     default: ../public
   python3 deploy.py --new-key                               makes the key, and deploy.pub for the server
   --url http://host/   the server            or the variable DEPLOY_URL, or a line in ~/.config/hyperquake/url
   --key file           another key           or the variable DEPLOY_KEY with the key itself
Needs Python 3.8 and openssl. The key never leaves this computer, only a signature does."""
import argparse, base64, gzip, hashlib, io, os, re, subprocess, sys, tarfile, tempfile, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
KEY = os.path.expanduser('~/.config/hyperquake/deploy.key')
URL = os.path.expanduser('~/.config/hyperquake/url')   # which server is nobody's business but yours, so it is not in here


def new_key(path):
    if os.path.exists(path):
        sys.exit('There is a key already: ' + path)
    os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
    old = os.umask(0o077)
    subprocess.run(['openssl', 'genpkey', '-algorithm', 'RSA', '-pkeyopt', 'rsa_keygen_bits:3072', '-out', path], check=True, stderr=subprocess.DEVNULL)
    os.umask(old)
    out = subprocess.run(['openssl', 'rsa', '-in', path, '-noout', '-modulus'], check=True, capture_output=True, text=True).stdout
    with open(os.path.join(HERE, 'deploy.pub'), 'w') as h:
        h.write(out.strip().split('=')[1].lower() + '\n')
    print('Key made: %s\nThe server needs deploy.pub from this folder.' % path)


def sign(text, path):
    given, tmp = os.environ.get('DEPLOY_KEY'), None
    try:
        if given:   # in a pipeline the key comes as a secret variable
            fd, tmp = tempfile.mkstemp()   # readable for this user only
            with os.fdopen(fd, 'w') as h:
                h.write(given.strip() + '\n')
        return subprocess.run(['openssl', 'dgst', '-sha256', '-sign', tmp or path], input=text, check=True, capture_output=True).stdout
    except subprocess.CalledProcessError as e:
        sys.exit('Signing did not work: ' + e.stderr.decode().strip().split('\n')[0])
    finally:
        if tmp:
            os.unlink(tmp)


def address(given):
    url = given or os.environ.get('DEPLOY_URL', '')
    if not url and os.path.isfile(URL):
        with open(URL) as h:
            url = h.read().strip()
    if not re.match(r'https?://[^/]', url):
        sys.exit('Which server? Give it with --url, in DEPLOY_URL, or in ' + URL)
    return url.rstrip('/')


def fetch(url, what, path):
    """Gets what the server hands out to whoever has the key: stats or log."""
    at = str(int(time.time()))
    ask = urllib.request.Request('%s/%s' % (url, what), headers={'X-Time': at, 'X-Signature': base64.b64encode(sign(('hyperquake %s %s' % (what, at)).encode(), path)).decode()})
    try:
        with urllib.request.urlopen(ask, timeout=120) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        if e.code == 404:
            sys.exit('This server does not know /%s yet. It needs the new server.py.' % what)
        sys.exit('The server refused it (%d): %s' % (e.code, re.sub(r'[^ -~]', '', e.read(200).decode('utf-8', 'replace'))))
    except OSError as e:
        sys.exit('The server could not be reached, or cut the connection: %s' % e)


def package(folder):
    with open(os.path.join(folder, 'index.html'), encoding='utf-8') as h:
        page = h.read()
    # this server shares the players' states itself, so the page does not load Firebase
    page = re.sub(r'<script src="(https://www\.gstatic\.com/firebasejs/[^"]*|firebase-config\.js)"></script>\n', '', page)
    if 'firebasejs' in page or '<script src="net.js"></script>' not in page:
        sys.exit('This page does not load its scripts the way I know. Nothing sent.')
    if 'globalThis.hq=' in page:
        sys.exit('This is a test build. Nothing sent.')
    with open(os.path.join(HERE, 'net.js'), 'rb') as h:
        files = {'index.html': page.encode(), 'net.js': h.read()}
    for f in sorted(os.listdir(os.path.join(folder, 'sound'))):
        if f.endswith('.mp3'):
            with open(os.path.join(folder, 'sound', f), 'rb') as h:
                files['sound/' + f] = h.read()
    flat = io.BytesIO()
    with tarfile.open(fileobj=flat, mode='w', format=tarfile.USTAR_FORMAT) as t:
        for f, data in files.items():
            m = tarfile.TarInfo(f)
            m.size = len(data)
            t.addfile(m, io.BytesIO(data))
    return files, gzip.compress(flat.getvalue(), 9)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('folder', nargs='?', default=os.path.join(HERE, '..', 'public'))
    p.add_argument('--url')
    p.add_argument('--key', default=KEY)
    p.add_argument('--new-key', action='store_true')
    a = p.parse_args()
    if a.new_key:
        return new_key(a.key)
    url = address(a.url)
    files, body = package(a.folder)
    sha, at = hashlib.sha256(body).hexdigest(), str(int(time.time()))
    signature = base64.b64encode(sign(('hyperquake %s %s' % (at, sha)).encode(), a.key)).decode()
    ask = urllib.request.Request(url + '/deploy', data=body, method='POST', headers={'X-Time': at, 'X-Sha256': sha, 'X-Signature': signature, 'Content-Type': 'application/gzip'})
    try:
        with urllib.request.urlopen(ask, timeout=120) as r:
            version = r.read().decode().strip()
    except urllib.error.HTTPError as e:
        sys.exit('The server refused it (%d): %s' % (e.code, e.read(200).decode('utf-8', 'replace').strip()))
    except OSError as e:
        sys.exit('The server could not be reached, or cut the connection: %s' % e)
    with urllib.request.urlopen(url + '/', timeout=30) as r:   # look at what players get now
        same = r.read() == files['index.html']
    with urllib.request.urlopen(url + '/net.js', timeout=30) as r:
        same = same and version.encode() in r.read()
    if not same:
        sys.exit('Sent, but the server shows something else. Please look at %s/' % url)
    print('Version %s is online at %s/ (%d files, %d KB sent)' % (version, url, len(files), len(body) // 1024))


if __name__ == '__main__':
    main()
