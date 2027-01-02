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

A new `server/server.py` goes there over SSH:

```bash
python3 server/install.py
```

It runs the server test on the server itself, whose Python is older than most, and stops if somebody is there, because the restart ends running games. If the new program does not run, it puts the one before back. `python3 server/logs.py` shows the start afterwards.

If there is no login, the network may not let SSH through: try again from another one. **Person**: the first login, which stores the SSH key on the server, and any change to what a company network allows.

# The public game

**Person**: the owner of the repository merges the pull request and publishes. Open it as a draft while people are still trying things out, and say in it what is new for the players.

# A pipeline

GitHub's own machines can run the checks and the upload for free: [No computers of our own](../decisions/no-own-runners.md). For the upload the key has to be stored as the secret `DEPLOY_KEY` and the address as `DEPLOY_URL`. **Person**: storing them.
