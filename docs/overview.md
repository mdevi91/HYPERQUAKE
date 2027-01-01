---
type: Reference
title: Overview
description: "What Hyperquake is, its modes, where it runs, and which branch is for what."
tags: [game, modes, hosting]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T14:14:00Z" }
sources:
  - { id: game, resource: "../public/index.html", title: "The game" }
---

Hyperquake is an arena shooter for the browser in which the players are fast chargers (HYC50, HYC200, HYC400, HYC1000). It is one page, `public/index.html`, with Three.js and a few recorded sounds. There is no build step and nothing to install.

The whole project is written with AI agents. Nobody reviews the code by hand, so what keeps it working are the tests in `tests/` and the people who play it.

# Modes

| Name | What it is |
|---|---|
| Deathmatch | Everybody for themselves |
| Team deathmatch | Red against blue |
| Dominion | Teams charge cars by standing next to them |
| Capture the generator | Teams steal each other's generator |
| Zombies | Everybody together against waves of walking Teslas: [Zombies](zombies.md) |
| Weapon test | Alone in the test hall, every weapon at hand, nobody shoots back |

# Maps

The key is what the code, the messages and the statistics call a map. The first map of a mode has the key of the mode.

| Key | Mode | Map | What is special about it |
|---|---|---|---|
| `dm` | Deathmatch | Parking lot | The first map, a deck in the middle |
| `sea` | Deathmatch | Wind farm | Platforms in the sea, jump pads between them, and whoever falls in is out |
| `rack` | Deathmatch | Data centre | Small, tight aisles between server racks, for two to four |
| `moon` | Deathmatch | Moon base | Little gravity: long, high jumps |
| `sub` | Deathmatch | Substation | Two halves with different weapons. The short way across is one of two yards, which take turns going live every 11 seconds. Tunnels and a roof in the middle are the long way |
| `high` | Deathmatch | Skyscraper | Three floors and the roof of a tower above each other, around an open shaft, with two landing pads next door |
| `hydro` | Deathmatch | Hydro plant | One old hall, a gallery along both walls, two deep basins |
| `fab` | Deathmatch | Charger factory | Four belts carry people and unfinished chargers along. Every six seconds they stop and the presses come down |
| `tdm` | Team deathmatch | Garage | Indoors, on two levels |
| `alp` | Team deathmatch | Via degli Artigiani | Around the factory, the largest map |
| `rail` | Team deathmatch | Railway station | Trains come through every 26 seconds and stop for nobody |
| `span` | Team deathmatch | Sky bridge | A red and a blue tower with three floors and a roof each. Three ways lead across, one above the other: a glass tunnel, a bridge, and the roof over its middle |
| `port` | Team deathmatch | Container port | At night between containers, ways on top of them and through them |
| `dom` | Dominion | Charging park | A building in the middle that can be walked through |
| `boat` | Dominion | Car ferry | Two quays and a ship full of cars |
| `ctf` | Capture the generator | Facing worlds | Two towers in space |
| `snow` | Capture the generator | Mountain pass | Two forts, a frozen lake nobody can brake on |
| `zom` | Zombies | Autogrill | A motorway service area |
| `hut` | Zombies | Mountain hut | A snow storm at night, the Teslas are seen late |
| `lab` | Weapon test | End of line | The test hall |

# Where it runs

| Where | How pages find each other | How a version gets there |
|---|---|---|
| The public game, hyperquake.web.app | Firebase Realtime Database, free plan with a monthly traffic limit | The owner of the repository publishes `main` |
| Our own server, for test builds | `server/server.py`, over WebSockets, without such a limit | `python3 server/deploy.py`: [Publish a version](playbooks/publish-a-version.md) |

Both use the same page. `public/net.js` talks to Firebase, `server/net.js` takes its place on our own server and has the same interface.

# Branches

`main` belongs to the owner of the repository (GitHub login `mdevi91`) and is what the public game is made from. Work happens on branches and reaches `main` only through a pull request that the owner merges. `own-server` holds the newest state: everything that runs on our own server.
