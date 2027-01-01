---
name: new-version
description: "Test, commit, push and publish a new version of Hyperquake on our own server. Use when a change is finished, or when somebody says commit, push, upload, deploy, publish, release, put it online or let us try it. Needs no approval, except for main, the public game, and a new server.py."
---

# Publish a new version

No question in between. `docs/playbooks/publish-a-version.md` has the background.

1. **Try it.** Run these together, and correct what they find:

   ```bash
   python3 tests/check.py
   python3 tests/server_test.py
   node tests/play.mjs
   ```

   Then try out the change itself, and look at a picture of whatever can be seen: `docs/playbooks/test-a-change.md`.

2. **Count up the version** at the end of `ARENA` in `public/index.html` if weapons, events or their meaning changed.

3. **Commit** the change with its documents, by path and not with `git add -A`, so that nothing strange comes along. One subject, one commit.

4. **Push** the branch. Never `main`, never with `--force`. The repository is public, so read through what goes out once more.

5. **Upload** the page:

   ```bash
   python3 server/deploy.py
   ```

   Running games go on. Without the key on this computer, leave this step out and say so.

6. **Look** a little later, and again after people have played: `python3 server/logs.py --hours 1`. Faults in many pages: upload the version
   before (`git worktree add .scratch/before <commit>`, then `python3 server/deploy.py .scratch/before/public`), then fix it.

If `server/server.py` changed, it has to be put on the server by somebody who can log in there, and the restart ends running games. Prepare
everything, look in the log whether somebody is playing, and say exactly what is left to do. The new page has to work with the old server
until then.

At the end say what is new for the players and where they can try it. The address of the server is for the chat, not for the repository.
