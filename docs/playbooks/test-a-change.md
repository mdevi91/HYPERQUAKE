---
type: Playbook
title: Test a change
description: "The checks there are, how to try something in the real game, and how to see it."
tags: [tests]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-02T16:00:00Z" }
sources:
  - { id: play, resource: "../../tests/play.mjs", title: "The test that plays every mode" }
---

Nobody reviews the code, so a change is done when it has been tried in the real game.

# The checks

| Run | Checks | Takes |
|---|---|---|
| `python3 tests/check.py` | Documents, doubled names, secrets, whether the scripts can be read | A second |
| `python3 tests/server_test.py` | The server, and what happens when somebody misuses it | Seconds |
| `node tests/play.mjs` | Plays every map by itself: errors, broken positions, damage that does not add up. The firmware race only on its first map | Six minutes |
| `node tests/points.mjs` | Two people on two pages: whoever does something for the goal gets the points for it, and both pages show the same. Also plugging in, the single weapon of a firmware race, and a whole night shift in short. `rush` behind it for only this mode | A minute |
| `node tests/bots.mjs` | That the bots of a running game are those of whoever started it, also after they have left, and that each level of bots beats the one below it. `lock` or `level` behind it for only one of the two | A minute |
| `node tests/maps.mjs` | Whether everything on the maps stands where it belongs: cars inside their lines, nothing inside something else, no tree on the road or grown through a rock or a roof, no sign half in a wall or over an edge, nothing solid that cannot be seen, no ceiling, lamp or beam that a head gets into, ground wherever the picture shows some, bridges that are open at both ends, jump pads that reach their target, nobody starts inside something, bots find a way to everything that lies around, and a picture in the menu that shows the map and not its roof. `dm,alp` behind it for only these | One minute |
| `node tests/traffic.mjs` | Half an hour of traffic on every map that has some: no car touches another one or anything that stands there, nobody gets stuck in one or is thrown about, who steps into a cabin gets to the other end in it, and no car runs a red light or brakes at a green one | Ten seconds |
| `node tests/speed.mjs dm,zom` | How long a picture takes on these maps, and whether the graphics chip gets programs in the middle of a fight | Ten seconds a map |

The browser tests need Node 22 and Chrome. They run on a server of their own on this computer and never touch Firebase or the server on the internet.

`play.mjs` is different every time, as the bots are. One run without a problem is not proof for something rare: run it again after changes to shooting, bots or the network.

# Frame rate

`speed.mjs` draws with the graphics chip, in the same views each time. Compare with the version before, in turns and more than once: other programs on the computer change the numbers by half. Most of the time per picture goes into pixels and shadows, then into the number of things that are drawn one by one: join what never moves (`baker()`) and what moves together (`weld()`).

Something that is drawn for the first time with a new kind of material stops the picture for up to a sixth of a second. `warm()` draws one of each kind while the map loads. `speed.mjs` names what is missing there.

**Run no tests while somebody plays on the same computer.** Processor and graphics chip share their power there: one test browser makes the game three to four times slower, also with the lowest priority.

# Playing it yourself

`python3 server/try.py` starts the game as it lies in the folder, on this computer only, and opens the browser. Nothing is uploaded and nothing has to be committed for it.

# Trying one thing

Write a script and run it with `node tests/browser.mjs script.mjs`:

```js
export default async ({ hq, shot, sleep }) => {
  await hq("muted=true;chooseBots(1,1);start(0);me.own[RAIL]=true;me.ammo[RAIL]=10;me.w=RAIL;0");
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
