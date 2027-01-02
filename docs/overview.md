---
type: Reference
title: Overview
description: "What Hyperquake is, its modes, where it runs, and which branch is for what."
tags: [game, modes, hosting]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-02T16:00:00Z" }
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
| Plug & Charge | Teams plug into cars that are nearly empty and have to stay with them while the power flows. How much flows depends on the charger and on the car |
| Capture the generator | Teams steal each other's generator |
| Firmware race | Everybody for themselves with one weapon at a time, in an order that is new in every round and the same for everybody: every frag brings the next one |
| Zombies | Everybody together against waves of walking Teslas: [Zombies](zombies.md) |
| Night shift | Everybody together keeps a charging park running from ten in the evening until the sun comes up, while Teslas hunt the people and suck the cars dry: [Night shift](night-shift.md) |
| Weapon test | Alone in the test hall, every weapon at hand, nobody shoots back |

# Maps

The key is what the code, the messages and the statistics call a map. The first map of a mode has the key of the mode. The firmware race runs on every map of the deathmatch: `race` is the parking lot, and the others have an `r` in front of their key, such as `rsece`. In the same way the night shift runs on every map of Plug & Charge: `night` is the charging hub, and the others have an `n` in front of their key, such as `nold`.

| Key | Mode | Map | What is special about it |
|---|---|---|---|
| `dm` | Deathmatch | Parking lot | The first map, a deck in the middle |
| `sece` | Deathmatch | Seceda | The ridge in Gröden: two green slopes that rise towards each other and break off at a gorge. Three bridges lead across, and whoever is pushed over an edge is out |
| `rack` | Deathmatch | Data centre | Small, tight aisles between server racks, for two to four |
| `pyr` | Deathmatch | Earth pyramids | The pillars of clay on the Ritten, each with a stone on its head. One fights between them in the gullies, on wooden walks along them, and from two terraces above |
| `sub` | Deathmatch | Substation | Two halves with different weapons. The short way across is one of two yards, which take turns going live every 11 seconds. Tunnels and a roof in the middle are the long way |
| `high` | Deathmatch | Skyscraper | Three floors and the roof of a tower above each other, around an open shaft, with two landing pads next door |
| `hydro` | Deathmatch | Hydro plant | An old power station like the one of Töll: one tall hall, a gallery along both walls, round machines, deep basins |
| `fab` | Deathmatch | Charger factory | Four belts carry people and unfinished chargers along. Every six seconds they stop and the presses come down |
| `sella` | Deathmatch | Stone City | Huge boulders below the Sella Pass with narrow gaps and caves between them, and a lift to stand in that runs above them and lets people out on the highest rock |
| `tdm` | Team deathmatch | Garage | Indoors, on two levels |
| `alp` | Team deathmatch | Via degli Artigiani | Around the factory, the largest map |
| `junk` | Deathmatch | Junkyard | Piles of pressed cars to climb, a bus to walk through, and a crane that carries a wreck from pile to pile: a bridge that moves |
| `rail` | Team deathmatch | Railway station | Trains come through every 26 seconds and stop for nobody |
| `span` | Team deathmatch | Sky bridge | A red and a blue tower with three floors and a roof each. Three ways lead across, one above the other: a glass tunnel, a bridge, and the roof over its middle |
| `port` | Team deathmatch | Container port | At night between containers, ways on top of them and through them |
| `mendel` | Team deathmatch | Mendola | A ridge with hotels, and a team at the bottom of each side. Each side has a funicular with two cars, one going up while the other comes down, beside it a long stair and terraces with vines |
| `dom` | Dominion | Charging park | A building in the middle that can be walked through |
| `laas` | Dominion | Laas marble quarry | A white pit sawn in steps, with electric dumpers to charge on the terraces and in the middle. Two cranes carry a block across, and one can ride on it |
| `park` | Dominion | Parking tower | Three levels above each other, with drive-up ramps. One car stands on the roof |
| `pit` | Dominion | Race track | Racing cars come through every 16 seconds, on both sides of the cars to charge |
| `drive` | Dominion | Drive-in | A burger restaurant with two queues of cars around it. One car to charge stands on its roof |
| `sattel` | Dominion | Staller Sattel | A road with one lane up to a mountain lake. Uphill and downhill take turns every 20 seconds, and one can ride on the roofs |
| `rush` | Plug & Charge | Charging hub | A park on the motorway with 22 cars, solar roofs to walk on |
| `old` | Plug & Charge | Old town | A square with a fountain, narrow streets, galleries above arcades |
| `city` | Plug & Charge | City grid | Four crossings with traffic lights and cars that keep to them, bridges from roof to roof |
| `toll` | Plug & Charge | Toll station | Six lanes of cars and lorries queue for the booths of Bolzano Sud, with a canopy above to walk on |
| `mebo` | Plug & Charge | MeBo | The expressway from Merano to Bolzano in a jam that stops and goes, between apple orchards |
| `gard` | Plug & Charge | Gardena Pass | A road up a meadow in three steps, with the cars to charge on gravel between rocks and hay huts |
| `ctf` | Capture the generator | Facing worlds | Two towers in space |
| `fort` | Capture the generator | Franzensfeste | The fortress of granite: vaults below, a walk along the walls above, and the railway in between |
| `tube` | Capture the generator | Tunnel site | Indoors: two tubes on the ground, a gallery above, a drilling rig where they meet |
| `cspan` | Capture the generator | Sky bridge | The same place as `span`, with a generator high up in each tower |
| `garden` | Capture the generator | City park | Tall hedges on one side, a playground on the other, a bandstand in a shallow pond between them |
| `stel` | Capture the generator | Stelvio | Hairpins on both sides of a summit with a hotel and souvenirs. The road is the long way up, steep stairs in the walls are the short one |
| `zom` | Zombies | Autogrill | A motorway service area |
| `prags` | Zombies | Pragser Wildsee | The boathouse in the lake, with a channel for the boats right through it. In the shallow water everybody is slower, on the jetties quick |
| `shop` | Zombies | Car showroom | Large windows and two wide gates: one sees them coming, from everywhere |
| `kino` | Zombies | Drive-in cinema | A snack bar between two screens, and parked cars that hide what walks between them |
| `resch` | Zombies | Reschensee | The church tower in the frozen lake. The Teslas come over the ice, old tank barriers give cover |
| `lab` | Weapon test | End of line | The test hall |

# Where it runs

| Where | How pages find each other | How a version gets there |
|---|---|---|
| The public game, hyperquake.web.app | Firebase Realtime Database, free plan with a monthly traffic limit | The owner of the repository publishes `main` |
| Our own server, for test builds | `server/server.py`, over WebSockets, without such a limit | `python3 server/deploy.py`: [Publish a version](playbooks/publish-a-version.md) |

Both use the same page. `public/net.js` talks to Firebase, `server/net.js` takes its place on our own server and has the same interface.

# Branches

`main` belongs to the owner of the repository (GitHub login `mdevi91`) and is what the public game is made from. Work happens on branches and reaches `main` only through a pull request that the owner merges. `own-server` holds the newest state: everything that runs on our own server.
