---
type: Guideline
title: Design
description: "What fits the game and what the players have turned down, in their own terms."
tags: [design, balance, taste]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-02T14:00:00Z" }
sources:
  - { id: players, resource: "conversations with the people who play and build the game, 30 December 2026 to 2 January 2027", title: "What the players asked for and said after trying it" }
  - { id: curves, resource: "https://www.fastnedcharging.com/en/brands-overview", title: "Charging curves of the single models at Fastned. The curve of the lorry is ours: only its 1000 kW and half an hour from 20 to 80 % are known" }
  - { id: duels, resource: "simulated duels in the real game code, 1 January 2027", title: "Every weapon against a charger with a machine gun, in the open, 200 fights for each distance" }
---

These are the wishes and verdicts of the people who play the game.[^players] They weigh more than any number in the statistics. When a request goes against one of them, the newer word counts, and this document changes with it.

# Theme

- The players are **chargers, not cars**. No wheels, tyres or other car parts as weapons.
- What fits: electricity, the power grid, charging cables and plugs, charger software, networks and viruses. Electricity fits best.
- Things look like what they are. The virus is a computer virus (code, windows, zeros and ones), not an illness.
- Weapons share one look: strong colours, a thin slate line along the edges, and the colour of their type. Pink all over is too much.

# What makes a weapon good

- **One clear trick or risk that people remember**, such as a laser that gives you away or a cannon that launches yourself. Not just other numbers.
- Turned down as dull: a plain melee arm, a plain pistol, a bouncy shotgun, a burst gun, a storm coil, and a copy of another gun such as the Shadow gun.
- Every weapon should feel different from the others. Evening them all out makes the game boring.
- A right click with a use of its own, tactical or defensive, that does not replace the weapon itself. If people pick something up only for its right click, the weapon has failed.
- Weapons for close range are welcome. They need places where they pay off: tunnels, a truck to walk through, a stairwell, a building. Such places go into what was solid before, so the map does not get bigger. Maps are made for two to six players, eight at most.
- Many maps that differ a lot are welcome, and UberStrike is a good example of fun maps.[^players] Each should have one idea of its own that changes how people play: a gorge to fall into, trains, a race, a crane to ride on. Every mode should have more than two or three of them.[^players] Height is such an idea too: floors above each other, with quick ways up and down and a shaft to shoot through.[^players] A map nobody finds fun goes out again. Traffic is welcome as cover that moves: too slow to hurt anybody, with traffic lights, and on fixed plans so that nothing gets stuck. The lights say what the cars do: orange before they brake, red while they stop.[^players] It should look finished: cars parked inside their lines, no two car parks on top of each other, nothing stuck in something else, no trees on the streets, and no branches, signs or roofs where a head can be.[^players] What looks like ground is ground, and nobody gets to see a wall from behind, a gap between two parts that should meet, or the inside of a ceiling, no matter how high they jump or fly.[^players] What hangs over a road stands on something.[^players] Places in **South Tyrol** are the favourite theme, best famous ones that people recognize: the passes, the church tower in the lake, the boathouse, the earth pyramids, the marble of Laas. They replaced the ferry, the wind farm, the moon base, the mountain hut and the nameless mountain pass, which looked plainer beside them or did not fit, and not every map needs cars.[^players] A danger needs a reason to go into it: a place that only hurts is a place nobody enters. The best reason is the way itself, when the short way across leads through it. It needs no safe spots inside when it hurts little enough to run through.[^players] Double damage for standing in it was tried and turned down: with many players one is too exposed there, with two it is an unfair advantage.[^players] A danger announces itself where it is, for the eye as well as for the ear, because some play without sound: the track flashes, the floor crackles, the belt stops before the press comes down. It never gets a countdown, a text or a mark on the minimap. Noticing it is part of the game.[^players]

# Balance

- **A price instead of a waiting time.** But it has to be worth paying: health for ammo is not, ammo for health is.
- What is hard to do pays off: a melee hit, a shot that has to be charged.
- Bots aim too well for weapons that are hard to aim. They do less damage with those, or use them less.
- How many bots there are and how good they are belongs to the game and is locked once it runs: somebody who joins must not bring theirs along.[^players] There are four levels, from Easy to Expert. They differ in how fast bots react, how well they aim, how often they shoot and how much they move. With the rifle, the rail and the laser sniper no bot aims better than a normal one (`FINE`), so that no level is about those three. Against somebody who dodges on open ground at 13 m and does not shoot back, Normal needs 4 to 15 seconds depending on the weapon, Expert 2 to 4. Where everybody plays together the level is about the Teslas instead, and the bots on the side of the players stay as they are.
- After being stunned or thrown, a target can be hit again at once.
- Areas of effect are drawn on the ground, and there is a way out of them, such as jumping.

- **A duel is short.** Two chargers with 100 health and machine guns are done after about two and a half seconds.[^duels] An effect that takes longer to arrive does not win that duel. And a weapon that only has an effect must not keep the hand busy for a second afterwards: that costs more than the effect brings.

# Rules of the game

- Health lies around in three sizes (`PACK`). The small ones are everywhere, the big one takes long to come back and lies in a tight place, so that it has to be fought for.
- There is no armour. A surge protector that took half of every hit was tried and taken out again, because it upset the balance between the weapons.[^players]
- Everybody starts with the pistol and the taser. There is no mode in which everybody starts with every weapon; for trying things out there is the weapon test.
- **Plug & Charge**, called Rush hour at first, is the players' own idea of a mode that fits the theme: run to the cars that are empty, charge them, and have the team keep one's back free.[^players] The type of a charger is its power, so an HYC400 gives up to 400 kW, but the car limits it as well: every model has its own battery and takes less the fuller it is, after real measurements.[^players][^curves] The small chargers ramp up faster, so no type is the only right one. Who charges cannot shoot, and a car takes one plug only, so two in a team do better with one charging and one on guard.
- **Firmware race**: the order is new in every round, and there is only one weapon at a time, without a melee weapon beside it.[^players] Two of the same type never follow each other. A frag with the melee weapon of the race sets the other one back by one version, which keeps whoever leads careful.
- One weapon per type in the hand, except in the firmware race, which hands out the weapons itself. A place on the map always brings the same type, and shows it on the ground, so nobody swaps a weapon they like by accident.
- Whoever opens a game first may switch weapons off for everybody.
- **The list of players shows who did something for the goal**, not only who shot best.[^players] In a deathmatch frags are the goal, everywhere else there are points (`WORTH`): 10 for a frag, more if it happened at a car or hit whoever carried the generator, one for every 4 kWh in Plug & Charge, and points for charging, for taking, saving and bringing home the generator. Bringing it home is worth five frags. In Zombies everybody gets their share of the health they took off a Tesla, so a big one is worth more than the small ones one could have shot with the same ammo, and the last shot takes nothing away from the others.[^players]

# What is shown

Information is part of the thing itself rather than one more bar on the screen: the price on the petrol pump is its health, the screen of the update gun shows its risk, the laptop shows its commands. The crosshair gets small and grey when what one aims at is out of reach for the weapon in the hand.[^players] Beside the name of a map, the menu shows how many places it has for each type of weapon. Every map has all seven types, and the numbers say what it leans towards.[^players] A jump pad shows by its shape what it does, as in UberStrike: a round one throws up, a long one with arrows throws far, and the arrows point to where one will land.[^players] It has to lead somewhere the stairs do not, or it makes no sense.[^players]

[^players]: What the players asked for and said after trying it
[^curves]: How the real cars charge, and how large their batteries are
[^duels]: Every weapon against a charger with a machine gun, in the open, 200 fights for each distance
