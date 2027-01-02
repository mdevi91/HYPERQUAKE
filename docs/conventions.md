---
type: Reference
title: Conventions
description: "How documents in this bundle are written and kept true."
tags: [meta, okf]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
---

Agents write and read these documents. Nobody checks them by hand, so the rules are few and a script checks what can be checked: `python3 tests/check.py`.

# Rules

- **English**, in plain words.
- **One line per paragraph and per list item**, however long.
- **Write what is, not what changed.** When something changes, rewrite the sentence that said otherwise. Two sentences that disagree are worse than none.
- **No numbers that the code holds**, such as damage or ranges. Name the constant or function instead. Exceptions are limits that explain something.
- **Names of functions are written with brackets**, as in `move()`. The check then makes sure that they exist.
- **What a session finds out goes into the document it concerns**, in the same commit as the change: a trap into the [code map](code-map.md), a verdict of the players into [Design](design.md), a reason into a decision.
- **No names of people, no addresses of servers, nothing from inside a company.** The repository is public.

# Types

| Type | For |
|---|---|
| `Reference` | How something is |
| `Guideline` | What is wanted |
| `Playbook` | How to do something, step by step |
| `Decision` | Why something is the way it is |

# Frontmatter

`type`, `title`, `description`, `tags` and `generated` are always there. `generated` names who wrote the text and moves with every change in meaning. `sources` names the files or conversations a document rests on. `verified` is only for a person who checked it and asked for that to be recorded.

Every document is listed in the `index.md` of its directory.
