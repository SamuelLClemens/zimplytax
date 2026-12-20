# Security and privacy proof (ZT-S1)

What is verified, by which re-runnable test. Measured on a local run with the real response headers (`site/_headers`) and invented values only. This is engineering evidence, not legal or tax advice.

## How to re-run
```bash
python3 -I scripts/test_privacy_static.py          # files and headers, about 1 second, no browser
node scripts/test_crypto_proof.js                  # encryption properties (node 22)
python3 -I scripts/verify_privacy.py . OUT_DIR     # one headless Chrome run through the real flows (tool sandbox off, one Chrome at a time)
```
CI runs all three in `.github/workflows/guards.yml`. Each test also runs a self-test that feeds the rule a bad input and requires it to fail.

## What each test proves
| Area | Test | What is asserted |
|---|---|---|
| Nothing leaves the device | `test_privacy_static.py` | The policy in `site/_headers` has `connect-src 'self'`, no host in any directive, no inline or eval script, `form-action 'none'`, no report endpoint. Every web address written in app code is on a short link and namespace list; the self-hosted libraries mention only a known set. App code has no fetch of an absolute address, XMLHttpRequest, beacon, socket, window.open, eval, HTML string sink, cookie, web storage or console output. |
| | `verify_privacy.py` | Through the W-2 picture reader, typed answers, save, autosave, lock and reopen, calendar file, forms PDF, backup file and delete: every address the page or its workers started in Chrome's net log is this origin; zero security-policy violations during the flows. A canary aimed at a second local server by fetch, socket, image, script and stylesheet is blocked and that server sees zero requests. |
| Encrypted at rest | `test_crypto_proof.js`, `verify_privacy.py` | PBKDF2-SHA256 with at least 600000 iterations, 16 byte random salt, AES-256-GCM, 12 byte random nonce, key not extractable, 300 seals give 300 different nonces. The stored record and the backup file have exactly the keys `app, v, kdf, iter, salt, iv, ct` and no marker value or field name in plain text. Wrong passcode, changed ciphertext, nonce, salt, iteration count, version or algorithm name are all refused. |
| Left behind | `verify_privacy.py` | After the flows no invented marker appears in the address, history, title, web storage, cookies, Cache Storage (every entry is a file of the release manifest), service worker, resource timings, console output, or any file of the browser profile on disk. IndexedDB holds the one database `zimplytax`. Delete everything removes it. |
| Backup and import | `verify_privacy.py`, `test_store.js` | The backup opens only with its own passcode. A backup carrying markup is shown as text, runs nothing and adds no element; unsafe keys, oversized values and wrong types are refused. |
| Typed text | `test_privacy_static.py` | Every typed text input turns spell check off and asks the browser not to remember it. |

## Reading the network result
`requests.txt` and `requests-by-browser.txt` in the output folder list every address in Chrome's own net log. Requests started by the page or its workers are all this origin. Chrome also makes its own service requests (for example autofill field lookups and safe-browsing checks) from the browser process; they are not started by the page, are not under the app's control, and the test allows them only on Google service hosts and only when the net log marks them as browser-started.

## Not covered
- A live deployment header check lives in `scripts/uptime_check.py` and `scripts/capture_live_net.py`.
- Operating-system and browser features outside the page (password managers, browser sync, keyboards, screenshots, other people with the device).
