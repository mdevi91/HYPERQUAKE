---
type: Decision
title: The server stays in Python
description: "A faster language for server/server.py would not make the game faster."
tags: [server, performance]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
sources:
  - { id: server, resource: "../../server/server.py", title: "The server" }
---

# Question

Would C++, Rust or Zig be better for the server than Python?

# Decision

It stays in Python, in one file, without anything to install.

# Why

The server only passes small messages on. All the work of the game is done in the players' browsers. What people feel is the way through the internet, which no language makes shorter.

# When to think again

`python3 server/logs.py` shows how busy the processor is and how long everything had to wait at most. If waits of more than a quarter of a second show up while many people play, look there first at what blocks it, and only then at the language.
