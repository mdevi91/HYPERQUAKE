---
type: Reference
title: Code map
description: "What is where in public/index.html, and the traps in it."
tags: [code, structure]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-02T16:00:00Z" }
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
| sky, ground and surroundings of the maps that have `look` | `scenery()` draws every map with `look`: `SKIES` for the light, `LOOK` for each kind of box, `movers` for what moves by itself |
| weapon models | Every weapon as side profiles, and the parts that move |
| sound | Recorded sounds, and tones made up until they have loaded |
| effects | Sparks, rings, beams |
| state | `me`, `F` (everybody else, bots included), which weapons are switched off |
| team match | Score, cars and generators |
| firmware race | `versions()` draws `VERSIONS` weapons and their order for the round, `NOT_HERE` are those that do not fit, `install()` takes everything else out of the hand |
| plug & charge | `rushStep()` empties and fills cars, `SOCKET` has the times and distances, `CARS` the battery and the charging curve of every model, `flow()` what goes through a cable right now, `display()` the board above a car |
| zombies | `waveStep()`, `zombieStep()`, `level()` |
| night shift | `nightStep()` runs the night, `SHIFT` has its numbers, `thiefStep()` is a Tesla that goes for a car, `streetTo()` the way to a person on any floor, `nightGoal()` what the bots do, `drawNight()` the sunrise and the cables into the Teslas: [Night shift](night-shift.md) |
| the final boss | The last petrol pump and its drums |
| shooting | `trigger()` fires, `shot()` shows and decides. `rangeOf()` is how far a weapon reaches, `outOfReach()` turns the crosshair grey. After it a part for every weapon with effects of its own |
| pickups | What lies where, `roll()`, and from which wave on |
| bots | `GRADES` holds the four levels as a table of numbers, `grade()` the one that counts for a bot, `teslas()` what the level means for the Teslas. `botThink()` chooses, `botStep()` acts, `route()` finds the way, also over jump pads, and over teleporters on maps with `floors` |
| network | `send()`, `readPeers()`, `take()`, `okShot()`: [Network](network.md) |
| names | Nobody shares one |
| statistics for balancing | What this page counts and reports: [Server](server.md) |
| the last games, for the menu | `remember()` on the page that runs the bots, `showGames()` in the menu |
| vote for the next game | `ballot()` picks nine maps from the number of the round. Counted by the page that runs the bots |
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

# Maps

`MODES` holds every map under its own key, `MAPS` its boxes. `MODE` is the key of the map, `KIND` is the mode whose rules count (`as` in `MODES`), so ask for `KIND` when it is about rules. `COOP` is true where everybody plays together against Teslas, `NIGHT` only in the night shift, `HOOKS` wherever there are cars to plug into. [Overview](overview.md) lists them all.

What a map can have besides boxes, items and starting places:

| Field | What it does |
|---|---|
| `look` | The map is drawn by `scenery()`. Its bots also know how to keep away from edges |
| `land` | Rectangles of ground, everything else is water. `deep`: there is no water but a drop, this far down it is over |
| `cam`, `tour` | The picture in the menu. `cam` is `[x, z, y]`, how far out and how high the camera goes round the map: below the roof, if there is one. Where rock or walls would be in the way, `tour` is a closed line of points `[x, y, z]` it flies along instead |
| `pads` | Jump pads `[x, z, to x, height there, to z]`. The flight always fits, whoever jumps. Its shape follows from the flight: one that mostly throws up is round, one that throws far is long, with arrows that run the way one will fly. The long one needs 1.6 m in front of its centre and 1.4 m behind it |
| `floors`, `storeys` | Only for a map with floors above each other: how many heights one square can have at most, and the heights of the floors for the minimap. There an item, a spawn and a place in `dens` name the height of their floor, a pad that of the floor it lies on, and bots know all floors. `air` of an item is that height, `true` still means that bots cannot get there |
| `bays`, `loads`, `arrows` | What is painted on asphalt: rows of parking bays `[x, z, how many, green for charging, lying across]`, each 3 m wide and 6 m deep, yellow places for lorries and vans `[x, z, width, depth]`, arrows `[x, z, angle]`. The other half of the map gets the same |
| `ceil`, `roof`, `low` | How high the feet get at most, how high the ceiling of a hall is, and a function of `(x, z)` for the lowest thing that hangs below it there, such as a crane. `headOf()` keeps the head half a metre away from all of them, and from every box above. `LIDS` are things one does not get up through though they stop nothing else: parasols and awnings |
| `ice` | Where nobody can brake |
| `perch` | Capture the generator only: places `[x, y, z]` on the red tower that bots with a rifle climb to for a while. The blue ones are turned |
| `train`, `live` | Trains and floors that go live in turns, both by the clock: [Network](network.md). A train with `cars` is a pack of that many racing cars. |
| `belts` | A production line, by the clock as well: belts, the parts on them, the presses above. `BELT` holds all the times and sizes. The parts and the presses are ordinary boxes that `runBelts()` moves, so shots, people and bots need no rules of their own for them. What lies on a belt needs a fixed `plate` below it |
| `traffic` | Cars that drive, by the clock as well: `every` how many seconds they drive on to the next of the `stops` of their lane, for `go` seconds. A lane is `{x: along x, at, stops: where the front stands, late, row: how many at once, full: how many places are taken, kind}`, and the other half of the map gets it turned unless it says `mid`. `back`: one car to and fro, `y` metres up, or along a slope with `hill`, which says how high it is at each place. `sight`: how far beyond the edge the cars are drawn. A `gondel` and a `tram` are made of several boxes (`PARTS`), so that one can step in and ride along. A `hook` and a `last` hang from a crane (`CRANE`). `rideAt()` says where a car is, `lampAt()` what the traffic lights of a town show, `runTraffic()` moves its box, `inTraffic()` carries who stands on it and pushes the others aside. They hurt nobody. Between a lane and a wall leave at least a metre, or nobody fits in there |
| `look.at: 'pass'` | The mountain passes, drawn by `passes()` and `ALPINE`. `of` says which one: the colour of the rock and what its signs say. `sides` is what rises behind the edge: `rock`, `alm`, `clay`, `saw` (steps of a quarry), `see` (the lake goes on) or `none` (an open drop). `cliff` is how high the rock is, `low` how much deeper everything far away lies, `shore` where the land of a map with a `pond` begins, `roads` and `road` what is painted on the ground, `bends` the hairpins outside, `portals` the tunnels the cars come from, `lake` the height of a lake behind, `larch` every how many trees one is a larch. The terraces come from `alms()`, ramps from `climb()`, stairs from `flight()`, roofs from `gable()`, rocks from `boul()`, trees from `fir()`. Where two boxes of one kind touch, `joints()` leaves out the dark line between them |
| `pond` | Where the water is shallow and makes slower |
| `fleet` | Plug & Charge and the night shift: which of `CARS` stands in which place, in the order of the boxes `ecar`. 6 is the lorry, which needs a box of 9 by 3 m |
| `ways` | Different ways for the bots of a team, so that they do not all take the shortest one. Each place in it, like a car to charge (`zones`) or a generator (`flags`), names its height where there are floors |
| `high`, `foot`, `door`, `posts` | Only for Zombies: above which height somebody is on the roof, where the stairs up begin, a door, and the windows and doors to guard. It also needs a box `top` as the roof and boxes `pump`, where the final boss comes out |

What is special about the boxes:

- **Bots know only what stands on the ground.** A box whose bottom is above 0 floats, and they walk below it as if it were not there. That makes a tunnel simple: a gap with a floating roof. But nothing may stand on that roof, or bots run against it, and things that lie on it need `true` at the end so that they leave them alone.
- **Bots think in squares of one metre.** A passage needs at least one whole square without a wall in it, a step is at most half a metre, and a jump pad must not lie in front of a door.
- **Cars stand in the middle of a bay**, so a car of 2 m starts half a metre beside the line. The factory paints its own streets and bays in `bolzano()`, from `ROADS`. A car on a street at an angle is a `slant` that is drawn turned, and a row of `unseen` squares to bump into. `unseen` steps also follow the round lining of the tunnel site, or people get their heads behind it: a wall drawn as a single sheet can only be seen from one side, so close its ends and let nobody get behind it. `tests/maps.mjs` finds what is out of place.
- In Plug & Charge every box of the kind `ecar` is a car to charge (`STALLS`). They stand in bays, with a charger next to them, and become as large as their model is.
- `slope()` is a ramp for cars, 14 m long and 3.5 m high.
- `look.decks` paints bays and arrows on upper floors, `look.arches` puts arches between the pillars of a gallery, `look.roofs` joins the boxes of one house under one roof.
- `trailer()` and `house()` build the truck and the building that can be walked through. `lamps` hang under roofs, and `dens` are the tight places that bots with a weapon for close range look for.
- Shots and people go past the edge of `land`. Whatever lies there has to ask `MAP.wet`.
- Buildings with floors are put together from `rise()` (stairs), `slabs()`, `panes()` and `stand()` (things on a floor). Bots neither stand on a `pane` nor on a `sill`. `look.rims` are the edges of the shafts, `look.teams` paints each side in the colour of its team.
- **A lamp gives no light in the shadow of the sun.** That is how Three.js adds up light here. Rooms with lamps of their own are made of `inn` and `innW` in `scenery()`, which know no shadows.
- Where a floating roof meets a wall, a box that is never seen throws a shadow into the corner. Without it, light comes in there.

# Traps

- **Everything shares one scope.** Two functions of the same name are no error: the later one silently replaces the earlier one. `tests/check.py` looks for that. Short names such as `tick`, `side`, `spare` and `faults` are taken. Search before naming something.
- **One broken number spreads.** A position that is not a number reaches everybody nearby through aiming and pushing. `mend()` repairs it and reports it, which hides the cause: a report of a broken position is a bug to find.
- **A hidden tab stops.** The browser halts `frame()` there. After more than 1.5 seconds the page gives the bots away with `handOver()`.
- **Weapons are numbers.** Their place in `GUNS` is used everywhere, in messages too. New ones go at the end, and the version in `ARENA` goes up.
