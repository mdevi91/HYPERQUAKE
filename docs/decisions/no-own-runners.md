---
type: Decision
title: No computers of our own as GitHub runners
description: "Pipelines of this repository run on GitHub's own machines, never on somebody's computer."
tags: [github, pipeline, security]
generated: { by: "claude-code/claude-opus-5-6", at: "2027-01-01T11:30:00Z" }
sources:
  - { id: secure, resource: "https://docs.github.com/en/actions/reference/security/secure-use", title: "Secure use reference" }
  - { id: billing, resource: "https://docs.github.com/en/billing/concepts/product-billing/github-actions", title: "GitHub Actions billing" }
  - { id: runners, resource: "https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners", title: "Adding self-hosted runners" }
  - { id: secrets, resource: "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets", title: "Using secrets in GitHub Actions" }
---

# Question

Other projects register the developers' own computers as machines that run their pipelines. Does that make sense here?

# Decision

No. If this project gets a pipeline, it runs on GitHub's own machines.

# Why

- **The repository is public.** Anybody can open a pull request, and its code would run on that computer. GitHub advises against machines of your own for public repositories for this reason.[^secure]
- **Nothing is gained.** GitHub's standard machines are free for public repositories.[^billing]
- **Only the owner could do it.** In a repository that belongs to a person, nobody else can add such a machine.[^runners]

# What follows

- The checks need only Python, Node and Chrome, and our own server can be reached from the internet, so GitHub's machines can do everything, the upload included.
- Everybody who may push can store secrets there, and a pipeline that they change can read them.[^secrets] Pull requests from copies of the repository do not get them, as long as no pipeline is started by `pull_request_target` or `workflow_run` with foreign code.

[^secure]: Secure use reference
[^billing]: GitHub Actions billing
[^runners]: Adding self-hosted runners
[^secrets]: Using secrets in GitHub Actions
