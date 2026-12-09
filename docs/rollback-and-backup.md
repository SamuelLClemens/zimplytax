# Rollback and repository backup (ZT-P9)

Plain words, exact steps. Written 2026-12-08. Nothing here needs a server: the app is static files
that Cloudflare Pages publishes from the `site/` folder of the private GitHub repository.

Where the user's data lives: only on each user's own device (opt-in encrypted save in the
browser). There is no server copy, so a rollback or a repository restore can never lose or
expose a user's saved answers. Never ask a user for their data to fix an outage.

## 1. How we notice a problem
- The workflow `uptime` (`.github/workflows/uptime.yml`) runs every hour. It fetches the start
  page and `asset-manifest.json` of https://zimplytax.com/ and checks both.
- If a check fails three times in a row (five seconds apart), it opens one GitHub issue labelled
  `uptime`. While the site stays down it adds a comment to that issue each hour. When the check
  passes again, it closes the issue.
- Run it by hand: GitHub, repository, Actions, `uptime`, Run workflow.
- GitHub pauses scheduled workflows in a repository with no activity for 60 days. Any push or a
  manual run wakes it again. A paused check is silent, so look at the Actions tab once a month.

### Drill record (ZT-A13, 2026-12-09, times in UTC)
The open and close path was run for real on a throwaway branch. The branch pointed the check at
the reserved host `uptime-drill.invalid` (it never resolves), and the workflow was started by hand
with `gh workflow run uptime --ref <branch>`. The branch was deleted afterwards; `main` and the
live site were not touched.
- 02:24:01 run 1 started, failed in 32 s (three tries, five seconds apart). Issue 72 opened at
  02:24:31, label `uptime`, with the report and the run link.
- 02:25:12 run 2 started (the change was not yet undone), failed. It added a comment to issue 72
  instead of opening a second issue. This proves the "one issue, many comments" rule.
- 02:26:33 run 3 started with the real address, passed in 15 s. Issue 72 closed at 02:26:44 by
  the workflow, with the run link in its closing comment.
- Measured: down detected to issue open, about 30 s. Recovery run start to issue closed, about
  11 s. Duration of the whole drill, about 2 min 40 s. In production the hourly schedule adds up
  to 60 minutes before a failure is seen.
- Not exercised: the hourly schedule trigger itself (it ran green at 01:18 on 2026-12-09), and a
  failure caused by a real outage.
- Gotchas found: a manual run on a branch needs the workflow file on that branch and on the
  default branch. The check reads its address from the script default (`DEFAULT_BASE`); a test
  must pass another address in the workflow command, as above.

### Not yet drilled (needs the owner's yes, ZT-A13 part 2)
- Live rollback in the Cloudflare `zimplytax` project (section 2, fast path): the measured time,
  and that the live manifest `version` returns to the old value, are still unknown. The "about
  two minutes" above is an estimate from the dashboard layout.
- Mirror restore (section 3): the times for `git clone --mirror`, the pack, and `git push --mirror`
  to a new empty private repository are unknown. The steps were not run.
Both are written onto the owner desk with the exact steps.

## 2. Rollback: the site is broken after a release
Use this when the last release broke the live site. Pick the fast path first.

### Fast path (about two minutes, no code change): Cloudflare dashboard
Owner or an engineer with access to the Cloudflare account does this.
1. Open https://dash.cloudflare.com/ and sign in.
2. Go to Workers and Pages, then the project `zimplytax`, then the tab Deployments.
3. Find the last deployment that worked (the one before the broken release; compare the commit
   message and time).
4. Open the menu of that deployment (three dots) and choose "Rollback to this deployment". Confirm.
5. Check https://zimplytax.com/ and https://zimplytax.com/asset-manifest.json in a private window.
   The `version` in the manifest must be the old one.
6. Run the `uptime` workflow by hand. It must be green.

Rollback in Cloudflare changes what is served. It does not change `main`, so the next merge
deploys the broken code again unless step 3 of the next section is done first.

### Fix on the repository (makes the rollback permanent)
1. `git fetch`, then find the broken merge: `git log --oneline -n 10 origin/main`.
2. Create a branch: `git switch -c fix/revert-NNN origin/main`.
3. Undo the merge commit: `git revert <merge commit>` (a squash merge is a single commit, so no
   `-m` flag is needed).
4. Rebuild the manifest so the cache version changes: `python3 scripts/build-manifest.py`.
   This matters: users get the old files back only when the manifest version changes.
5. Run `python3 scripts/check.py`. It must pass.
6. Push the branch, open a pull request, wait for green checks, merge (squash).
7. Cloudflare deploys the merge. Check the live manifest version, then run `uptime`.

### What a rollback does to users
- Users with the old release cached get the reverted files at their next visit, through the same
  update check as any release (`site/js/lib/update.js`). A user with unsaved typing is not reloaded.
- Saved answers are in the user's browser and are not touched.

## 3. Repository backup
The repository is private (T8). GitHub holds the only copy of the code and history unless we keep
another. Every clone on a laptop is also a full copy of the history; the steps below make a
deliberate, dated one.

### Monthly backup (owner or engineer, about five minutes)
1. In Terminal, choose a folder outside the repository, for example Documents.
2. Make a full mirror (all branches, tags and history):
   `git clone --mirror git@github.com:OWNER/REPO.git zimplytax-backup.git`
   Replace `OWNER/REPO` with the repository path shown on its GitHub page.
3. Pack it into one dated file: `tar czf zimplytax-backup-YYYY-MM-DD.tar.gz zimplytax-backup.git`
4. Move the `.tar.gz` to a second place that is not the same laptop (an encrypted external disk
   or the company's file storage). Keep the last three.
5. Test it once per quarter: `tar xzf` the file, then `git clone zimplytax-backup.git test-restore`
  ; `git log` must show the latest merge.

The backup holds code and docs only. It must hold no secrets: this repository has none by rule
(`scripts/check.py` and the project rules). If one is ever found in history, treat it as leaked:
rotate it first, then clean the history.

### Restore: the repository was deleted or lost
1. Create a new empty private repository on GitHub.
2. From the mirror folder: `git push --mirror git@github.com:OWNER/NEW-REPO.git`
3. In Cloudflare, Workers and Pages, project `zimplytax`, Settings, Builds, reconnect the Git
   repository (output folder `site`, no build command).
4. Re-add the repository settings by hand: branch protection on `main`, required checks
   (`guards`, `proofs`), Actions enabled. Check `.github/workflows/` came back with the push.
5. Merge nothing until the live manifest version matches `site/asset-manifest.json` on `main`.

### Cloudflare project lost
The Pages project has no build command and no secrets. Create a new Pages project from the
repository (output `site`), add the custom domain `zimplytax.com`, then check the live site.
