# Update delivery (slice ZT-UPD1, 2026-12-11)

Owner rule 9: every update reaches every installed copy, and an update never loses what a person typed or saved.

## What is guaranteed
- A copy installed from any earlier release finds the new release when the person returns to the app (`visibilitychange` check in `site/js/lib/update.js`, release named by `asset-manifest.json`).
- A page that holds unsaved work (typed text, or interview answers, which live only in memory) is never reloaded by an update. The worker waits; the bar "A new version is ready" appears and the person taps "Update now". Answers that are saved are not touched either way.
- Nothing stored is changed or removed by an update. The only storage the app writes: IndexedDB `zimplytax` (store `vault`, key `answers`, an encrypted envelope) and Cache Storage (`zimplytax-<release>` and `zimplytax-vendor`). The app uses no localStorage, sessionStorage or cookies (`grep` of `site/js`, 2026-12-11). Storage changes stay additive (`MIGRATIONS` in `vault.js`; a newer schema is refused, never guessed at).
- The worker deletes only caches that start with `zimplytax-` and are not the current release or the vendor cache. A cache of anything else on the same origin is left alone.
- The version line at the bottom of every page shows the running release; a newer one is flagged "(newer one is installing)".

## How the worker waits (change in this slice)
Before: the new worker called `skipWaiting()` at the end of install, so it took over every open page at once and the page's own guard was the only protection.
Now (`site/sw.js`, `takeOverUnlessWorkIsOpen`): at the end of install the worker asks each open page, on a message channel, whether it holds unsaved work. All clean, none open, or no answer within 1.5 s: it takes over as before. Any page says dirty: it stays waiting, and the page's "Update now" tap (or the next check, once the page is clean) sends `zt-skip-waiting`. Copies installed before this release do not answer the question, so they update exactly as they always did (they keep their own reload guard).

## Past addresses (git history, checked 2026-12-11)
No file or path ever moved, so no redirect or keep-alive file is needed or added.

| What | Value | Proof |
|---|---|---|
| Hosting | One Cloudflare Pages project, output folder `site` | `docs/PLAN.md` decisions T10 and T18 |
| Hostname 1 | `zimplytax.zimpost.com` (the first start address; stopped resolving, NXDOMAIN, 2026-12-08) | `da6898f`, `2ef1c6b`, `fceadbf` (docs); `e0daa11` (NXDOMAIN note) |
| Hostname 2 | `zimplytax.pages.dev` (the project's own name, answers 200) | `ddcf67b` (docs), `e0daa11` |
| Hostname 3 | `zimplytax.com` (canonical since 2026-12-08, same project) | `0b258df` (T18) |
| `start_url` / `scope` | `./` and `./`, never changed (`git log -p site/manifest.webmanifest`: one commit) | `de725d6` |
| Worker path | `sw.js?v=<release>`, registered with scope of the page folder; never moved (`git log -p` on `site/sw.js`, `site/js/lib/update.js`) | `de725d6`, `6243ffb` (only the variable name changed) |
| Cache names | `zimplytax-<release>` since the first release; `zimplytax-vendor` added with T6 | `de725d6`, `886c692` |
| `_redirects` | never existed | `git log --all -- site/_redirects` is empty |

A host is its own origin: an installed copy on one hostname has its own storage and worker, and a saved vault does not follow to another hostname (only the encrypted export file does). That is why the "we moved" notice (P3b) comes before any redirect, and why this slice adds none.
Releases before `4dbab91` (2026-12-04, about four hours of releases T1 to T13) reload by themselves when the worker changes, with no guard; nothing a new release can do changes that old page code. The test reports this case as "clean only".

## How the test proves it (`scripts/verify_update.py`, CI step "Update delivery proof")
Headless Chrome over CDP, local server only. `zimplytax.zimpost.com` and `zimplytax.com` are mapped to 127.0.0.1 inside Chrome (`--host-resolver-rules`), so each has its own origin, storage and worker. `zimplytax.pages.dev` is not in the browser run: the `.dev` top level domain is on Chrome's HSTS preload list, so a local http server cannot answer there; it serves the same files as another origin, which the two hosts above already show.
For each hostname and each older release (rebuilt from git: `de725d6` first release, `4dbab91` audit fix, `6243ffb^` last build before the version line, and a build of the current code with one more css line):
1. Install the older release; it takes control.
2. Save a vault with the page's own `vault.save` (fictional answers `wages 130000`, `filingStatus single`, fictional passcode); seed a foreign cache and a localStorage probe.
3. Serve the current release; fire the return-to-app check.
4. Clean page: updates by itself. Dirty page (text typed): not reloaded, bar shown, text kept; for the previous build of this code the new worker is proved to be waiting with the old release still in control; then "Update now".
5. After: version line and controlling worker show the new release; the IndexedDB record is byte for byte the same, database name, stores and version unchanged; the new release opens the old save with the same passcode and gets the same answers; only the old release cache is gone, the vendor and the foreign cache remain; localStorage probe kept; `/index.html` under the same scope runs the new release.
Also checked per release: `start_url` and `scope` resolve to the site root, the worker is `sw.js` with the `zimplytax-` prefix.
Unit side: `scripts/test_sw_install.js` covers the cache deletion rule and the wait-for-unsaved-work rule with stand-ins.

Result on 2026-12-11 (local, load 1.9 at the Chrome start): 206 of 206 checks passed (2 hostnames, 4 older releases, clean and dirty runs).

## Not verified
- The live hosts (no load against production was made).
- The `zimplytax.pages.dev` origin in a browser (see above).
- A real phone (iOS Home Screen): owner steps are on the desk, "ZimplyTax ZT-UPD1".
- Android install prompts and old pages from before `4dbab91` (see above).
