---
type: Reference
title: Code map
description: "What is where in public/index.html, and the traps in it."
tags: [code, structure]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
sources:
  - { id: game, resource: "../public/index.html", title: "The game" }
---

`public/index.html` holds the style sheet, the page and the whole game in one script. Search for the headings below (`// ---------- heading`) instead of for line numbers.

| Heading | What is there |
|---|---|
| tuning | `GUNS`, `TYPES`, `SHOT`, `ALT`, `MODELS`: chargers and weapons as tables of numbers |
| room and mode | `MODES`, `MAPS`, and the room in the address. `ARENA` ends in a version that keeps different builds apart |
| movement | `move()`, collisions, `mend()` against broken numbers |
| scene | The map as joined meshes, one look for all surfaces, `unstack()` against flickering faces |
| weapon models | Every weapon as side profiles, and the parts that move |
| sound | Recorded sounds, and tones made up until they have loaded |
| effects | Sparks, rings, beams |
| state | `me`, `F` (everybody else, bots included), which weapons are switched off |
| team match | Score, cars and generators |
| zombies | `waveStep()`, `zombieStep()`, `level()` |
| the final boss | The last petrol pump and its drums |
| shooting | `trigger()` fires, `shot()` shows and decides. After it a part for every weapon with effects of its own |
| pickups | What lies where, `roll()`, and from which wave on |
| bots | `botThink()` chooses, `botStep()` acts, `route()` finds the way |
| network | `send()`, `readPeers()`, `take()`, `okShot()`: [Network](network.md) |
| names | Nobody shares one |
| statistics for balancing | What this page counts and reports: [Server](server.md) |
| vote for the next game | Counted by the page that runs the bots |
| controls | One key for every action |
| you | `step()`: what the keys do to the player |
| drawing | `draw()`: everything that is seen in a frame |
| chat | The last few lines travel with the player's state |
| heads-up display | `hud()`, the round map |
| loop | `frame()`, `handOver()` |
| menu and input | The weapon page with `facts()`, play and quit |
| game menu | Pause, and watching others in Zombies |
| arena link | The address to invite others |
| start | What happens when the page opens |

# Traps

- **Everything shares one scope.** Two functions of the same name are no error: the later one silently replaces the earlier one. `tests/check.py` looks for that. Short names such as `tick`, `side`, `spare` and `faults` are taken. Search before naming something.
- **One broken number spreads.** A position that is not a number reaches everybody nearby through aiming and pushing. `mend()` repairs it and reports it, which hides the cause: a report of a broken position is a bug to find.
- **A hidden tab stops.** The browser halts `frame()` there. After more than 1.5 seconds the page gives the bots away with `handOver()`.
- **Weapons are numbers.** Their place in `GUNS` is used everywhere, in messages too. New ones go at the end, and the version in `ARENA` goes up.
