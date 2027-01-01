---
type: Playbook
title: Add a weapon
description: "Every place a weapon has to be entered, and what to try out afterwards."
tags: [weapons]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
sources:
  - { id: game, resource: "../../public/index.html", title: "The game" }
---

Read [Design](../design.md) first. A weapon needs one clear trick and a right click that is worth having.

**There is no bit left for a 33rd weapon**: see [Weapons](../weapons.md). Replace one, or change that number first.

# Entering it

1. Its numbers at the end of `GUNS`, and a constant with its place in the list.
2. Its type in `TYPES`. A third list there makes it rarer or more frequent than the others.
3. Its right click in `ALT`.
4. What it does: in `trigger()` and `shot()` for an ordinary shot, otherwise functions of its own next to those of the other weapons, and an event with `tell()`. Allow the event in `okShot()`.
5. Its model next to the others, its `MUZZLE`, and its sound in `SHOTS`.
6. The wave in which it appears (`OPENS`), its place when weapons are changed by themselves (`RANK`), its text (`INFO`), and its numbers for the weapon page (`facts()`).
7. At what distance bots use it, in `botThink()`, and when they should not.
8. Count up the version at the end of `ARENA`.
9. If its damage comes later or from something else, its entry in `WHOLE`, so that the statistics know whose it is. If it does not always do the same, count what came of it in `stats.more`.
10. Its row in [Weapons](../weapons.md).

# Trying it

Besides the tests in [Test a change](test-a-change.md): the model in the hand, in somebody else's hand, on the ground and in the bar; the weapon page; what happens when its owner dies, leaves or changes weapons in the middle of it; switched off; in Zombies and against the boss; and whether bots get too good with it.
