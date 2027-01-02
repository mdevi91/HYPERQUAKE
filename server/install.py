#!/usr/bin/env python3
"""Puts a new server.py onto the server, over SSH. The page goes there with deploy.py, without SSH.
   python3 install.py           tries it out on the server, looks that nobody is there, installs it, and restarts
   --now                        also when somebody is there. It ends their game
   --ssh user@host              default: root at the address in ~/.config/hyperquake/url
   --ssh-key file               default: ~/.ssh/hyperquake
If the new one does not run, the one before comes back. Needs Python 3.8 and ssh, and a login that works without a password."""
import argparse, io, os, re, subprocess, sys, tarfile
from urllib.parse import urlsplit
from deploy import HERE, KEY, address, fetch

TRY = r'''
set -e
d=$(mktemp -d /tmp/hyperquake-new.XXXXXX)
trap 'rm -rf "$d"' EXIT
tar xz -C "$d"
chmod -R a+rX "$d"
cd "$d"
runuser -u nobody -- python3 tests/server_test.py 2>&1
'''
INSTALL = r'''
trap '' HUP PIPE        # goes on to the end when the connection breaks
d=$(mktemp -d /tmp/hyperquake-new.XXXXXX)
trap 'rm -rf "$d"' EXIT
tar xz -C "$d" || exit 1
cd /opt/hyperquake || exit 1
unit=/etc/systemd/system/hyperquake.service
put() {                 # in one step, so there is never half a file
  cp "$1" "$2.new" && chmod 644 "$2.new" && mv "$2.new" "$2"
}
runs() {
  systemctl daemon-reload; systemctl restart hyperquake; sleep 4
  systemctl is-active -q hyperquake && [ "$(systemctl show -p NRestarts --value hyperquake)" = 0 ] &&
    python3 -c 'import urllib.request as u; u.urlopen("http://127.0.0.1:80/", timeout=5).read()' 2>/dev/null
}
put server.py server.py.before && put $unit hyperquake.service.before || exit 1
put "$d/server/server.py" server.py && put "$d/server/hyperquake.service" $unit && runs && { echo "It runs."; exit 0; }
echo "The new one does not run:"
journalctl -u hyperquake -n 12 --no-pager -o cat
put server.py.before server.py; put hyperquake.service.before $unit
runs && echo "The one before is back and runs." || echo "THE ONE BEFORE DOES NOT RUN EITHER. Somebody has to look."
exit 1
'''


def package():
    out, root = io.BytesIO(), os.path.dirname(HERE)
    with tarfile.open(fileobj=out, mode='w:gz') as t:
        for f in ('public', 'server', 'tests'):
            t.add(os.path.join(root, f), f, filter=lambda m: None if re.search(r'__pycache__|deploy\.pub$', m.name) else m)
    return out.getvalue()


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--now', action='store_true')
    p.add_argument('--ssh')
    p.add_argument('--ssh-key', default=os.path.expanduser('~/.ssh/hyperquake'))
    p.add_argument('--url')
    p.add_argument('--key', default=KEY)
    a = p.parse_args()
    url = address(a.url)
    who = a.ssh or 'root@' + urlsplit(url).hostname

    def there(script, data=b''):
        quoted = "'" + script.replace("'", "'\\''") + "'"
        r = subprocess.run(['ssh', '-i', a.ssh_key, '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', '-o', 'LogLevel=ERROR', who, 'bash -c ' + quoted], input=data, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=180)
        text = r.stdout.decode('utf-8', 'replace').strip()
        if r.returncode == 255:
            sys.exit('No login on the server: %s\nIf it was cut without a reason, the network here may not let SSH through.' % text)
        return r.returncode, text

    files = [os.path.join(HERE, f) for f in ('server.py', 'hyperquake.service')]
    _, old = there('cat /opt/hyperquake/server.py /etc/systemd/system/hyperquake.service | sha256sum')
    new = subprocess.run(['sha256sum'], input=b''.join(open(f, 'rb').read() for f in files), capture_output=True).stdout.decode().strip()
    if old == new:
        return print('This one is there already.')
    data = package()
    code, text = there(TRY, data)
    if code:
        sys.exit('The tests do not pass on the server. Nothing changed.\n' + '\n'.join(l for l in text.split('\n') if not l.startswith('ok ')))
    print('The tests pass on the server.')
    if not a.now:
        here = re.findall(r'status: (\d+) pages', fetch(url, 'log', a.key).decode('utf-8', 'replace'))
        if not here or int(here[-1]):
            sys.exit('%s there right now. Nothing changed. Try again later, or with --now.' % ('Nobody knows whether somebody is' if not here else 'Somebody is (%s pages)' % here[-1]))
    code, text = there(INSTALL, data)
    print(text)
    sys.exit(code)


if __name__ == '__main__':
    main()
