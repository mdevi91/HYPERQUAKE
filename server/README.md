# Hyperquake on a server of your own

The game without Firebase: `server.py` serves the page and passes the players' states on over WebSockets. It needs nothing but Python 3.8, keeps the states in memory only, and has no traffic limit of its own.

| File | What it is |
|---|---|
| `server.py` | the server |
| `net.js` | takes the place of `public/net.js`, same interface, talks to `server.py` |
| `hyperquake.service` | runs it with systemd at port 80, as a user without rights |
| `deploy.py` | uploads a new version of the game, without a login on the server |

## Setting it up once

1. `python3 server/deploy.py --new-key` makes a key in `~/.config/hyperquake/` and `server/deploy.pub`. Neither belongs into Git.
2. On the server, put these into `/opt/hyperquake`: `server.py`, `net.js`, `deploy.pub`, `public/index.html` and `public/sound/`.
3. Copy `hyperquake.service` to `/etc/systemd/system/`, then `systemctl daemon-reload` and `systemctl enable --now hyperquake`.
4. Write the address, such as `http://my-server.example/`, into `~/.config/hyperquake/url`, and upload once as below. The upload takes the Firebase scripts out of the page.

## A new version of the game

    python3 server/deploy.py

This sends what is in `public/`. The server takes only packages signed with the key, each one once, and only the page, `net.js` and sounds. A new `server.py` has to be put there by hand.

Nothing restarts: matches go on, a page loads the new version as soon as its player is in the menu, and until then old and new pages play in rooms of their own.

In a pipeline, `DEPLOY_KEY` holds the key itself and `DEPLOY_URL` the address.
