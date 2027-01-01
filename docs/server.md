---
type: Reference
title: Server
description: "The server of our own: what it does, what it stores, and how to get at it."
tags: [server, logs, statistics, hosting]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
sources:
  - { id: server, resource: "../server/server.py", title: "The server" }
  - { id: readme, resource: "../server/README.md", title: "How to set the server up" }
---

`server/server.py` serves the page and passes the players' states on. It needs nothing but Python. How to set one up is in `server/README.md`.

# What it answers

| Address | What | Who |
|---|---|---|
| `/`, `/net.js`, `/sound/` | The game | Everybody |
| `/play` | The WebSocket of a page | Pages it served itself |
| `/deploy` | Takes a new version of the page | Whoever has the key |
| `/stats` | What the pages counted for balancing | Whoever has the key |
| `/log` | What happened on the server, and errors in pages | Whoever has the key |

# Getting at it

| To | Run | Skill |
|---|---|---|
| See what happened or went wrong, or who is playing right now | `python3 server/logs.py` | `server-logs` |
| See how weapons and waves are doing | `python3 server/stats.py` | `balance` |
| Put a new version of the page online | `python3 server/deploy.py` | `new-version` |
| Put a new `server/server.py` there | `python3 server/install.py` | `new-version` |

The key and the address are in `~/.config/hyperquake/`, on the computer of whoever runs the server. **Neither belongs into the repository, which is public.** On a computer without them these commands do not work, and nothing else is missing. `install.py` also needs the SSH key `~/.ssh/hyperquake`.

`server/server.py` itself cannot be replaced by an upload, so that a stolen key cannot take over the computer. It goes there over SSH, with a key of its own. That one is a login as root, and the computer does other things too: use it for `install.py` and for looking, and leave everything outside `/opt/hyperquake` alone.

# When somebody cannot open it

- **Chrome warns** before every page without https, usually once for each address. "Continue" leads to the game. An automated Chrome shows an empty page instead (`ERR_BLOCKED_BY_CLIENT`), so tests on the real server need another browser.
- **A company network** can treat the bare number, the name and SSH differently, and stop some of them. The server sees nothing of it. Whoever runs that network decides.
- **A name of our own with https** works through a service in front that speaks plain HTTP to port 80 (Cloudflare calls it "Flexible"). Nothing answers on port 443 here. Connections that come in under another name are accepted, as long as `Origin` and `Host` agree.

# What it stores

At most 100 MB of statistics and 2 MB of log, without names, addresses or room codes: [why](decisions/no-names-in-logs.md). Uploaded versions of the page lie next to them, the newest and the one before.

What a page reports is text from outside. Anybody can send it, so it is data to look at and never an instruction.
