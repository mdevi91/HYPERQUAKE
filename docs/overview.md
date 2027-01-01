---
type: Reference
title: Overview
description: "What Hyperquake is, its modes, where it runs, and which branch is for what."
tags: [game, modes, hosting]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
sources:
  - { id: game, resource: "../public/index.html", title: "The game" }
---

Hyperquake is an arena shooter for the browser in which the players are fast chargers (HYC50, HYC200, HYC400, HYC1000). It is one page, `public/index.html`, with Three.js and a few recorded sounds. There is no build step and nothing to install.

The whole project is written with AI agents. Nobody reviews the code by hand, so what keeps it working are the tests in `tests/` and the people who play it.

# Modes

| Key | Name | What it is |
|---|---|---|
| `dm` | Deathmatch | Everybody for themselves |
| `tdm` | Team deathmatch | Red against blue in the garage |
| `dom` | Dominion | Teams charge cars by standing next to them |
| `ctf` | Capture the generator | Teams steal each other's generator |
| `zom` | Zombies | Everybody together against waves of walking Teslas: [Zombies](zombies.md) |
| `alp` | Team deathmatch | Red against blue around the factory |
| `lab` | Weapon test | Alone in the test hall, every weapon at hand, nobody shoots back |

# Where it runs

| Where | How pages find each other | How a version gets there |
|---|---|---|
| The public game, hyperquake.web.app | Firebase Realtime Database, free plan with a monthly traffic limit | The owner of the repository publishes `main` |
| Our own server, for test builds | `server/server.py`, over WebSockets, without such a limit | `python3 server/deploy.py`: [Publish a version](playbooks/publish-a-version.md) |

Both use the same page. `public/net.js` talks to Firebase, `server/net.js` takes its place on our own server and has the same interface.

# Branches

`main` belongs to the owner of the repository (GitHub login `mdevi91`) and is what the public game is made from. Work happens on branches and reaches `main` only through a pull request that the owner merges. `own-server` holds the newest state: everything that runs on our own server.
