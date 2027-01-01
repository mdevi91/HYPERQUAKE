---
type: Playbook
title: Test a change
description: "The checks there are, how to try something in the real game, and how to see it."
tags: [tests]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
sources:
  - { id: play, resource: "../../tests/play.mjs", title: "The test that plays every mode" }
---

Nobody reviews the code, so a change is done when it has been tried in the real game.

# The checks

| Run | Checks | Takes |
|---|---|---|
| `python3 tests/check.py` | Documents, doubled names, secrets, whether the scripts can be read | A second |
| `python3 tests/server_test.py` | The server, and what happens when somebody misuses it | Seconds |
| `node tests/play.mjs` | Plays every map by itself: errors, broken positions, damage that does not add up | A minute |

The browser tests need Node 22 and Chrome. They run on a server of their own on this computer and never touch Firebase or the server on the internet.

`play.mjs` is different every time, as the bots are. One run without a problem is not proof for something rare: run it again after changes to shooting, bots or the network.

# Playing it yourself

`python3 server/try.py` starts the game as it lies in the folder, on this computer only, and opens the browser. Nothing is uploaded and nothing has to be committed for it.

# Trying one thing

Write a script and run it with `node tests/browser.mjs script.mjs`:

```js
export default async ({ hq, shot, sleep }) => {
  await hq("muted=true;fill=1;start(0);me.own[RAIL]=true;me.ammo[RAIL]=10;me.w=RAIL;0");
  await sleep(1500);
  await shot('/tmp/look.png');
  console.log(await hq('JSON.stringify([me.hp,F.size])'));
};
```

`hq()` runs code inside the game. Its variables are in reach there, so names of your own can be taken already: put helpers into one object.

- **Look at a picture** of everything that can be seen. Models that are right in numbers can be wrong to look at.
- **Measure effects**: health before and after, where somebody lands, how long a stun lasts.
- **Try several frame rates** when something moves: call `step()` with different times.
- **Try it from the other side**: on yourself, on a bot, on a Tesla, on the boss, behind a shield, on a team mate.
- **Try it with two pages** when there is a new event. What one page does has to arrive in the other.

To speed things up, take over the clock as `tests/play.mjs` does.
