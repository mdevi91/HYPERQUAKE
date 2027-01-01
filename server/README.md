# Hyperquake on a server of your own

The game without Firebase: `server.py` serves the page and passes the players' states on over WebSockets. It needs nothing but Python 3.8, keeps the states in memory only, and has no traffic limit of its own.

| File | What it is |
|---|---|
| `server.py` | the server |
| `net.js` | takes the place of `public/net.js`, same interface, talks to `server.py` |
| `hyperquake.service` | runs it with systemd at port 80, as a user without rights |
| `deploy.py` | uploads a new version of the game, without a login on the server |
| `install.py` | puts a new `server.py` there over SSH, and takes it back if it does not run |
| `stats.py` | fetches what the players did with the weapons and the waves, and sums it up |
| `logs.py` | fetches what happened on the server, and shows what went wrong |

## Setting it up once

1. `python3 server/deploy.py --new-key` makes a key in `~/.config/hyperquake/` and `server/deploy.pub`. Neither belongs into Git.
2. On the server, put these into `/opt/hyperquake`: `server.py`, `net.js`, `deploy.pub`, `public/index.html` and `public/sound/`.
3. Copy `hyperquake.service` to `/etc/systemd/system/`, then `systemctl daemon-reload` and `systemctl enable --now hyperquake`.
4. Write the address, such as `http://my-server.example/`, into `~/.config/hyperquake/url`, and upload once as below. The upload takes the Firebase scripts out of the page.

## A new version of the game

    python3 server/deploy.py

This sends what is in `public/`. The server takes only packages signed with the key, each one once, and only the page, `net.js` and sounds. 

Nothing restarts: matches go on, a page loads the new version as soon as its player is in the menu, and until then old and new pages play in rooms of their own.

In a pipeline, `DEPLOY_KEY` holds the key itself and `DEPLOY_URL` the address.

## A new server program

    python3 server/install.py

needs SSH to the server without a password. Once, on your own computer:

    ssh-keygen -t ed25519 -f ~/.ssh/hyperquake
    ssh-copy-id -i ~/.ssh/hyperquake.pub root@my-server

It runs the tests on the server, looks that nobody is there, installs `server.py` and `hyperquake.service`, and restarts. The restart ends running games. If the new program does not run, the one before comes back.

## Statistics for balancing

    python3 server/stats.py

shows which weapons people take, keep and do damage with, how hard each wave is, and what people die of. `--days 14` or `--version a69cd1` narrow it down, `--save file` keeps the raw data. The marks in the last column only point at something: weapons are meant to be different, and whether one is fun the players have to say.

- "What came of it" is for weapons that do not always do the same: how often an update failed, or which command the laptop was used for.
- Every page counts for itself and sends one small message after each wave or match, none while the fighting goes on. Whoever controls a fighter counts what it loses, so nothing counts twice.
- No names, no addresses and no room codes are kept. Two random words tell which entries belong to the same game and the same page.
- The server packs each entry and adds it to `stats` in its state directory. At 50 MB the file becomes `stats.old` and the one before goes, so it is never more than 100 MB, or about 3000 games of ten waves with four people.
- Fetching needs the same key as an upload.
- With Firebase nothing is collected.

## The log

    python3 server/logs.py

shows the last day without a login on the server: starts, uploads, games, why pages lost their connection, how busy the server was, and faults in the server or in somebody's page. `--hours 2` is another span (0 for everything), `--faults` only what went wrong, `--lines 200` more of the last lines. Its last line says how many pages and games there are right now.

- Every line about a page or a game has the same random word as in the statistics. No names, no addresses and no room codes.
- While somebody is there, a line every five minutes says how much memory, processor and traffic the server needs, and how long everything had to wait at most. A wait of more than a quarter of a second gets a line of its own.
- A page sends the first five errors that happen in it. What it says about them is text from outside: anybody can send it.
- At 1 MB the file becomes `log.old` and the one before goes, so it is never more than 2 MB. What others cause is limited to 120 lines a minute.
- `journalctl -u hyperquake` on the server shows the same lines, and what happened before the program could start.

## Tests

`python3 tests/server_test.py` tries to misuse the server, `node tests/play.mjs` plays every mode in a browser without a window.
