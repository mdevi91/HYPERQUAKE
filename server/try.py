#!/usr/bin/env python3
"""Plays the game as it lies in this folder, committed or not, on this computer only. Nothing is uploaded.
   python3 try.py [port] [address]     default: 8420 on 127.0.0.1. With 0.0.0.0 others in the same network get in too
Stop it with Ctrl+C. After a change: stop it, start it again, load the page again."""
import os, re, shutil, signal, subprocess, sys, tempfile, webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(HERE, '..', 'public')
port, host = (sys.argv[1:2] or ['8420'])[0], (sys.argv[2:3] or ['127.0.0.1'])[0]

with open(os.path.join(GAME, 'index.html'), encoding='utf-8') as h:   # without Firebase, like the page on our own server
    page = re.sub(r'<script src="(https://www\.gstatic\.com/firebasejs/[^"]*|firebase-config\.js)"></script>\n', '', h.read())
if 'firebasejs' in page:
    sys.exit('This page does not load its scripts the way I know.')
signal.signal(signal.SIGTERM, lambda *_: sys.exit())   # tidies up as with Ctrl+C
with tempfile.TemporaryDirectory(prefix='hyperquake-try-') as folder:
    for name in ('server.py', 'net.js'):
        shutil.copy(os.path.join(HERE, name), folder)
    shutil.copytree(os.path.join(GAME, 'sound'), os.path.join(folder, 'sound'))
    with open(os.path.join(folder, 'index.html'), 'w', encoding='utf-8') as h:
        h.write(page)
    url = 'http://127.0.0.1:%s/' % port
    server = subprocess.Popen([sys.executable, '-I', os.path.join(folder, 'server.py'), port, host])
    try:
        server.wait(1)
        sys.exit('The server did not start. Is the port taken? Then give another one: python3 try.py 8421')
    except subprocess.TimeoutExpired:
        pass
    print('Play here: ' + url, flush=True)
    if not os.environ.get('NO_BROWSER'):
        webbrowser.open(url)
    try:
        server.wait()
    except KeyboardInterrupt:
        pass
    finally:
        server.terminate()
        server.wait()
