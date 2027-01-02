---
name: balance
description: "Look at what Hyperquake's players did with the weapons and how the Zombies waves went, to tune the balancing. Use when somebody asks which weapons are too strong, too weak or not used, whether a wave or the boss is too hard, what the statistics say, or before changing damage, ammo, waves or what bots do."
---

# Look at the balance

```bash
python3 server/stats.py                         # everything
python3 server/stats.py --days 7
python3 server/stats.py --version a69cd1        # only one version of the game
python3 server/stats.py --save .scratch/stats.txt    # then --file .scratch/stats.txt
```

## Before believing a number

- **Is it enough?** Rows marked "few data" say nothing. One good player changes a whole evening.
- **Is it one version?** Numbers from before and after a change do not belong together. `--version` keeps them apart.
- **Is it meant to be like that?** Read `docs/design.md`. Weapons are supposed to differ. A weapon that kills little can be the one
  everybody laughs about. Do not even them out.
- Bots aim differently and are left out of the weapon tables.

## What the marks suggest

| Mark | Look at |
|---|---|
| people leave it | Is it known what it does? Its text, its look, its first shot |
| hardly used after it was taken, soon swapped for another | It disappoints. The trick does not work or is not understood |
| mostly used for its right click | The right click replaces the weapon. The first shot needs a reason |
| hits twice as hard as usual | Too easy to use, or too much ammo, before lowering the damage |
| a big step up (waves) | How strong the Teslas are (`level()`), not only how many |
| "What came of it" | Outcomes that never happen, and commands that nobody picks |

## Changing something

Change one thing at a time and by a visible amount, say what you expect, and look again after the next evening with players. Write what the
players themselves said into `docs/design.md`: it weighs more than the table. Then publish with the `new-version` skill.
