---
type: Reference
title: Night shift
description: "The second mode in which everybody plays together: how a night runs, what makes it hard, and how far bots get."
tags: [zombies, coop, balancing]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-02T16:00:00Z" }
sources:
  - { id: game, resource: "../public/index.html", title: "The game" }
---

Everybody together keeps a charging park running from ten in the evening until six in the morning. The night asks for a number of cars. It is won when they are full, and lost when the sun is up before that or when nobody stands any more. The page that runs the bots also runs the night in `nightStep()`, and its numbers are in `SHIFT`.

It differs from [Zombies](zombies.md) in what one has to do: nobody can stay in one place, and whoever does what the night is about cannot shoot meanwhile.

# How a night runs

- It is played on the maps of Plug & Charge, after dark, and plugging in works as it does there. Cars charge at 60 percent of that speed, and a hit only halves the power for a moment.
- Two to four cars want power at a time. The number the night asks for grows with the number of fighters (18 for four, 8 for one) and is fixed after the first hour.
- An hour takes 52 seconds. Every full hour there are new weapons, as with the waves in Zombies, but one hour earlier.
- **Hunters** go for people, and rather for those who are plugged in. **Thieves**, a little less than half of the Teslas, go for the cars: they put their cable in, the car flashes red and its alarm goes off, and the thief does not fight back. A car they have emptied is lost, another one comes nine seconds later, and the thief has become a big Tesla that hunts people.
- Who falls comes back with the next full car and with every full hour. So charging is also how one helps the others.
- **The last car** is the lorry where the map has one, otherwise the one with the largest battery. It takes as many plugs as there are people, the car itself sets the limit, and more Teslas come.
- How late it is can be seen in the sky. From three in the morning on it gets lighter.

# How hard it is

The level in the menu changes the health, the damage and the number of the Teslas (`GRADES`). Their strength per hour is that of the wave with the same number.

Four bots, a few nights on each level: on Easy they get nearly all cars full and win now and then, on Normal they get 11 to 18 of 18 and fall between two and five in the morning, on Expert they fall around one with 6 to 10 cars. In Zombies people get about twice as far as bots do. People have not played the night shift yet.
