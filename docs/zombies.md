---
type: Reference
title: Zombies
description: "Waves, Teslas, the final boss, and what the players said about how hard it is."
tags: [zombies, waves, boss, balance]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-02T14:00:00Z" }
sources:
  - { id: game, resource: "../public/index.html", title: "The game" }
  - { id: players, resource: "conversations with the people who play and build the game, 30 December 2026 to 1 January 2027", title: "What the players asked for and said after trying it" }
---

Everybody plays together against walking Teslas. The page that runs the bots also runs the waves in `waveStep()`.

There are five maps: a motorway service area (`zom`), a car showroom (`shop`), a drive-in cinema (`kino`), the church in the frozen Reschensee (`resch`) and the boathouse on the Pragser Wildsee (`prags`). On the ice and in the shallow water the Teslas are seen from far away, and the water slows them down as well. Four bots get to wave two to four on each of them.

The boss needs a way right round the house, with two metres free on each side of it. Where parked cars cut the yard in two, it stays in one half.

# Waves

- There are ten (`WAVES`), then the final boss (`BOSSAT`), then waves without an end. Every fifth of those brings the boss back.
- What makes them harder is mostly how strong each Tesla is. `level()` is an even climb. After the boss it starts a little below wave 10 and rises without an end.
- Their number grows with the number of fighters, bots included (`many()`).
- The level in the menu (`GRADES`) changes their health, their damage and a little their number. Normal is what the numbers here are about.
- Weapons appear wave by wave (`OPENS`).
- Points go by the health taken off a Tesla, by `teslaPoints()`: a small one is worth 10, a big one 60, the pump about 1200 with four players. Whoever lives through a wave gets 20 more.
- The fallen watch until the wave is over. When nobody stands any more, the game is lost.

# The final boss

The last petrol pump has no life bar: **the diesel price on its display is its health**. It rises with the damage, and when it runs over 9.999 the pump blows up. In between it refuels behind a shutter while drums bring it fuel, breathes fire, and hits with its hoses.

The pump is too big for some weapons: it cannot be tied up with the cable, and the laptop only hurts it. Every new weapon has to say what it does to the pump. `PUMP` and `KEG` are the numbers of the pump and the drums as fighters.

# What the players said

A group that had got to wave 7 at best found wave 1 right, 2 and 3 easier than before because of the machine gun, 4 easy, and everything from 6 on really hard.[^players] The even climb is the answer to that. Whether it is right, the [statistics](server.md) and the next group will show. Simulated players only stand in for real ones.

[^players]: What the players asked for and said after trying it
