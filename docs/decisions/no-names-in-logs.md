---
type: Decision
title: Statistics and log without names
description: "The server stores neither names nor addresses nor room codes, and as little as is useful."
tags: [server, logs, privacy]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
sources:
  - { id: server, resource: "../../server/server.py", title: "The server" }
---

# Question

What may the server store about the people who play?

# Decision

Two random words: one for a game and one for a page. They last as long as the connection and are the same in the statistics and in the log, so that the two can be compared. No names, no network addresses, no room codes, no chat.

The menu shows the last five games of a room with the names of who played, because the players asked for it. The server keeps those in memory only, gives them to nobody outside that room, and forgets them when it restarts.

# Why

Balancing and finding faults need what happened, not who it was. People should be able to play without thinking about it.

# What follows

- The same person in two games cannot be recognised. Questions such as "do people come back?" have no answer here, on purpose.
- Everything has a size at which the oldest goes, and a page reports after a wave or a match, never during the fight, so that it costs the game nothing.
- `tests/server_test.py` fails when a name, a room or an address turns up in what is stored.
