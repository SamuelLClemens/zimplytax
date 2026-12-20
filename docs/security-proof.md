# Security and privacy proof (ZT-S1, ZT-S2)

What is verified, by which re-runnable test. Measured on a local run with the real response headers (`site/_headers`) and invented values only. This is engineering evidence, not legal or tax advice.

## How to re-run
```bash
python3 -I scripts/test_privacy_static.py          # files and headers, about 1 second, no browser
node scripts/test_crypto_proof.js                  # encryption properties (node 22)
node scripts/test_idlelock.js                      # idle lock logic, fake clock (ZT-S2)
node scripts/test_vault_fixture.js                 # an older save still opens and is stored again at the current count (ZT-S2)
python3 -I scripts/verify_idle.py . OUT_DIR        # idle lock and unlock timing in headless Chrome (ZT-S2)
python3 -I scripts/verify_privacy.py . OUT_DIR     # one headless Chrome run through the real flows (tool sandbox off, one Chrome at a time)
```
CI runs all of them in `.github/workflows/guards.yml`. Each test also runs a self-test that feeds the rule a bad input and requires it to fail.

## What each test proves
| Area | Test | What is asserted |
|---|---|---|
| Nothing leaves the device | `test_privacy_static.py` | The policy in `site/_headers` has `connect-src 'self'`, no host in any directive, no inline or eval script, `form-action 'none'`, no report endpoint. Every web address written in app code is on a short link and namespace list; the self-hosted libraries mention only a known set. App code has no fetch of an absolute address, XMLHttpRequest, beacon, socket, window.open, eval, HTML string sink, cookie, web storage or console output. |
| | `verify_privacy.py` | Through the W-2 picture reader, typed answers, save, autosave, lock and reopen, calendar file, forms PDF, backup file and delete: every address the page or its workers started in Chrome's net log is this origin; zero security-policy violations during the flows. A canary aimed at a second local server by fetch, socket, image, script and stylesheet is blocked and that server sees zero requests. |
| Encrypted at rest | `test_crypto_proof.js`, `verify_privacy.py` | PBKDF2-SHA256 with at least 1000000 iterations for new and re-saved records (a record made at 600000 still opens: the count is stored in each record), 16 byte random salt, AES-256-GCM, 12 byte random nonce, key not extractable, 300 seals give 300 different nonces. The stored record and the backup file have exactly the keys `app, v, kdf, iter, salt, iv, ct` and no marker value or field name in plain text. Wrong passcode, changed ciphertext, nonce, salt, iteration count, version or algorithm name are all refused. |
| Left behind | `verify_privacy.py` | After the flows no invented marker appears in the address, history, title, web storage, cookies, Cache Storage (every entry is a file of the release manifest), service worker, resource timings, console output, or any file of the browser profile on disk. IndexedDB holds the one database `zimplytax`. Delete everything removes it. |
| Backup and import | `verify_privacy.py`, `test_store.js` | The backup opens only with its own passcode. A backup carrying markup is shown as text, runs nothing and adds no element; unsafe keys, oversized values and wrong types are refused. |
| Idle lock | `test_idlelock.js`, `verify_idle.py` | An opened save locks after 10 idle minutes or 10 minutes hidden. The cover is up at once, the page behind it is inert, the newest answers are written first, and only then the key is forgotten and the answers dropped from memory. A failed write keeps the key and the answers and is tried again. Text typed and not yet an answer is never dropped. A wrong passcode keeps the cover; the right one restores every answer and draws the screen again. Real Chrome run at 375 px, light, dark and Hebrew (right to left). No automatic page reload is involved. |
| Older saves | `test_vault_fixture.js` | The frozen schema 1 save (600000 iterations) opens, is stored again at the current count right after opening, and a refused write leaves the old copy and the old key in use. |
| Save screen hint | `verify_idle.py` | The save screen says, in English and Hebrew, that the browser may offer to remember the passcode. Informational only; no behaviour change. |
| Typed text | `test_privacy_static.py` | Every typed text input turns spell check off and asks the browser not to remember it. |

## Reading the network result
`requests.txt` and `requests-by-browser.txt` in the output folder list every address in Chrome's own net log. Requests started by the page or its workers are all this origin. Chrome also makes its own service requests (for example autofill field lookups and safe-browsing checks) from the browser process; they are not started by the page, are not under the app's control, and the test allows them only on Google service hosts and only when the net log marks them as browser-started.

## Not covered
- A live deployment header check lives in `scripts/uptime_check.py` and `scripts/capture_live_net.py`.
- Operating-system and browser features outside the page (password managers, browser sync, keyboards, screenshots, other people with the device).
- The manual Lock button on the save screen forgets the key but leaves the answers on screen; only the idle lock also drops them from memory.
- The forms PDF is not encrypted; a locked PDF option is studied in `docs/locked-pdf-study.md` (not built).
- Unlock time on a slow phone budget (CPU 4x slower) is recorded by `verify_idle.py` in `unlock-timing.txt` in its output folder.
