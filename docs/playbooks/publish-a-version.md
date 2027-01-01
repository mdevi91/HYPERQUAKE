---
type: Playbook
title: Publish a version
description: "How a change gets into Git, onto our own server, and into the public game."
tags: [git, release, server]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
sources:
  - { id: deploy, resource: "../../server/deploy.py", title: "The upload" }
---

An agent does all of this by itself, except what is marked with **person**.

# Git

1. Work on a branch, never on `main`. The newest state is on `own-server`.
2. Run the three checks in [Test a change](test-a-change.md).
3. Commit the change together with its documents. The message says what changed for the players.
4. Push the branch.

# Our own server

1. `python3 server/deploy.py` puts the page online. Running games go on, and every page loads the new version when its player is back in the menu.
2. `python3 server/logs.py --hours 1` afterwards: a fault in many pages means that the new version is broken. To go back, upload the version before from Git.

A new `server/server.py` has to be put on the server with a login there, and the restart ends running games. **Person**: the login. Look first whether somebody is playing: the last line of `python3 server/logs.py`. Once the branch is pushed, this does it, **typed on the server** as root and not on your own computer:

```bash
cd /opt/hyperquake && cp server.py server.py.before && curl -fsSLo server.py https://raw.githubusercontent.com/mdevi91/HYPERQUAKE/own-server/server/server.py && systemctl restart hyperquake
```

The Python there is older than most. To be sure beforehand, unpack the branch in a temporary folder on the server and run `python3 tests/server_test.py` in it: it uses a port and files of its own.

Then `python3 server/logs.py` has to show the start. If it does not, put `server.py.before` back in its place and restart again.

# The public game

**Person**: the owner of the repository merges the pull request and publishes. Open it as a draft while people are still trying things out, and say in it what is new for the players.

# A pipeline

GitHub's own machines can run the checks and the upload for free: [No computers of our own](../decisions/no-own-runners.md). For the upload the key has to be stored as the secret `DEPLOY_KEY` and the address as `DEPLOY_URL`. **Person**: storing them.
