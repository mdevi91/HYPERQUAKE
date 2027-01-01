---
type: Reference
title: Weapons
description: "Every weapon by type, its trick, and where the game keeps what belongs to it."
tags: [weapons, balance]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
sources:
  - { id: game, resource: "../public/index.html", title: "The game" }
---

There are seven types, one for each number key. Everybody holds one weapon of each type at most. Numbers such as damage and range are in `GUNS` and on the game's own weapon page (`facts()`), not here.

# Sidearm

| Weapon | Trick | Right click |
|---|---|---|
| Pistol | Never runs out, everybody has it | Turned sideways: fast and wild |
| Akimbo | One in each hand | Both sideways |
| Warp gun | You swap places with whoever you hit | Takes you to the ball while it flies |
| Card reader | Every hit moves ammo from their weapon to yours. The third in a row locks that weapon: card declined | Sells ammo for health |
| Service laptop | Connects to somebody, who then does what the screen says: restart, be taken over, charge to 100% | Next command |

# Melee

| Weapon | Trick | Right click |
|---|---|---|
| Taser | A live plug that slows them, everybody has it | Leaps forward |
| Cable whip | Hits everybody in front, hardest with the tip | A lasso that swings somebody around |
| Earth fault | Whoever is hit sends out pulses that spread. Jump over them | A pulse from yourself, for health |
| Emergency stop | Stops them and blocks their ability, through a shield too | Stops everybody around, you too |

# Rapid fire

| Weapon | Trick | Right click |
|---|---|---|
| Machine gun | Steady | Aims |
| Minigun | Has to spin up | Faster and wilder |
| Laser | A short beam | A plasma ball that the beam can blow up |
| Splatter gun | Paint that bounces around corners | A fan of it |
| Overcharge | Hits charge them up, and from 25% on so does every shot they fire themselves: they stop shooting or blow up. At 100% they discharge into everybody around | A shot that costs more and charges more |

# Sniper

| Weapon | Trick | Right click |
|---|---|---|
| Rifle | Hurts more at the top | Zooms |
| Rail driver | Charges, then goes through everybody in line | Zooms |
| Laser sniper | Strongest after resting its laser on them, and everybody sees that laser | Switches the laser on and zooms |
| Lightning rod | Lightning two seconds later. A roof helps | Zooms |

# Grenades

| Weapon | Trick | Right click |
|---|---|---|
| Grenade | Thrown in an arc | Loads several |
| Sticky bombs | Wait for somebody to come close | Sets them off |
| Ultima | Sticks, and throws whoever touches it far away, you too | Sets them off |
| Black hole | A single shot that drags everybody in, you too | A white hole that pushes opponents away and blinds them |

# Launcher

| Weapon | Trick | Right click |
|---|---|---|
| Rocket | Straight and heavy | Loads several |
| Force cannon | Hardly hurts, but throws people about, and you up | Fires at your feet |
| Virus | Spreads to whoever comes close. In the end they share the damage | Lays an infected stick on the ground |
| Transformer | A box that stays and zaps whoever comes close | Blows it up |
| Stuck cable | Ties somebody to a spot for a while. Pulling hurts | Winds the cable in: they are pulled back and cannot shoot. Aimed at a second one, it ties the two together |

# Close range

| Weapon | Trick | Right click |
|---|---|---|
| Shotgun | Many pellets | Both barrels |
| Short circuit | Sticks a plus and then a minus pole on them. Both on one charger stun it, on two they wait until those meet | Pulls the two together |
| Power drain | Sucks out power, heals, and fills a battery | Empties the battery into everybody around |
| Circuit breaker | No shooting for them | Takes yourself offline: safe, but no shooting |
| Forced update | A gamble: less health, other weapons, another charger, or it fails and they blow up | The same on yourself, with better odds |

# Where a weapon is entered

`GUNS`, a constant with its number, `TYPES`, `ALT`, `MUZZLE`, `SHOTS`, `OPENS`, `RANK`, `INFO`, `facts()`, its model, and the lists in `botThink()`. Step by step: [Add a weapon](playbooks/add-a-weapon.md).

# A limit

Which weapons are switched off travels as one number with a bit for each weapon. That is enough for 32, and there are 32. One more needs another way to write that number in `send()`, `readPeers()`, `sane()` and in what the browser stores.
