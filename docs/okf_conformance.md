---
type: Reference
title: OKF conformance
description: "Which version of the Open Knowledge Format this bundle follows, and what to do when a new one is out."
tags: [meta, okf]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
stale_after: "2027-04-01"
sources:
  - { id: spec, resource: "https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md", title: "Open Knowledge Format specification" }
---

This bundle follows the [Open Knowledge Format](https://github.com/open-knowledge-format/open-knowledge-format) v0.3, declared in the [index](index.md). The format asks for little: frontmatter with a `type`, and `index.md` and `log.md` used for what they are for.[^spec] What we make of the rest is in [Conventions](conventions.md).

# The skills

`.claude/skills/okf-generate/` writes and validates bundles, `.claude/skills/okf-consume/` answers questions from one. Both are unchanged copies from the repository of the format, commit `dfef2d1`, under the Apache License 2.0, whose text is in each. Do not edit them: an update is a plain copy. Where they differ from the conventions here, the conventions win. In particular, they ask the user more often than this project wants.

Their scripts need PyYAML. Without it, `tests/check.py` still does its own checks.

# When a new version is out

Look on the date in `stale_after`. Read what changed in the specification, copy the skills anew, change the documents, and set `okf_version`, this document and the [log](log.md). If nothing changes for us, only move the date.

[^spec]: Open Knowledge Format specification
