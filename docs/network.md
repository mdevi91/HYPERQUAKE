---
type: Reference
title: Network
description: "Who decides what when several pages play together, and the limits of a message."
tags: [network, multiplayer]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-02T16:00:00Z" }
sources:
  - { id: game, resource: "../public/index.html", title: "The game" }
  - { id: server, resource: "../server/server.py", title: "The server" }
  - { id: rules, resource: "../database.rules.json", title: "What Firebase accepts" }
---

There is no game logic on a server. Every page sends the state of what it controls about 15 times a second (`send()`) and reads the others (`readPeers()`). Firebase or our own server only passes it on.

# Who decides

| What | Who |
|---|---|
| Whether a shot hit | The page of whoever fired |
| How much health somebody loses, and what an effect does to them | The page that controls them |
| Bots, Teslas, the boss, waves, the hour of the night, score, everybody's points, pickups, which cars are empty and how full they are | One page, `host`. If it goes, another takes over in `lead()` |
| Who is plugged into a car | The page that controls them says that they are, `host` finds the car and gives it to one only |
| Mode, and which weapons are on | The page whose game is the furthest (`ahead`), so whoever joins plays by the rules that are there |
| How many bots there are and how good they are | Whoever started the game. `botRules()` travels with every fighter, everybody takes it over from the page that runs the bots (`playWith()`), and so it stays the same when that page leaves and another one goes on. What somebody prefers themself (`myFill`, `mySkill`) counts only for a game they start |

The last games of a room are the only thing the server itself remembers about a game: the page that runs the bots sends `game` at the end, the server adds the time and gives everybody in the room the last five. The public game has no such server: there each page remembers the ones it ran the bots for.

So an effect is always an event. `tell()` sends it, and it runs on every page through `shot()`. Each page then changes only the fighters it controls. `DET` is the event for everything that happens to something that is already there; its last number (the head) says what.

The last number in the state of a fighter packs two things: 1 for a raised shield and 2 for the laser sight.

# What comes from outside

Every page checks everything it reads: `num()` for numbers, `arr()` for lists, `okShot()` for events. **A new event needs its number allowed in `okShot()`**, or nobody else sees it.

# Limits

- A page writes only the fields that `database.rules.json` and `server/server.py` allow, and a text of at most 3000 characters. Both have the same limits, so a change has to be made in both.
- Trains, racing cars, the live floor and the belts and presses of the factory need no messages: every page works them out from the clock of the computer (`wall()`), and each page only hurts the players it controls. Two computers whose clocks differ by a second see the train a second apart.
- Pages of different versions must not meet: count up the end of `ARENA` whenever weapons, maps, events or their meaning change. Our own server also keeps versions apart by itself.

# Tests never go to Firebase

The public game has a monthly traffic limit, and real people play there. The tests use `server/server.py` on the same computer. Never open `public/index.html` in a test with `public/net.js` and the Firebase scripts in it.
