# Study: a password-protected forms PDF (ZT-S2, study only)

Owner decision 2026-12-20: study a locked PDF option, write no code, add no dependency. Status: not built. Every library fact below is from memory of the public package pages and is **ESTIMATED** (fewer than three independent sources read in this session); re-check versions, licences and sizes before any build. This is engineering notes, not legal advice.

## Why it was raised
The downloaded forms PDF holds income figures and is not encrypted (it is the tax form to print and sign). Once saved to disk it can be copied by folder sync, cloud backup or another person using the device. The backup file, in contrast, is encrypted.

## What the app uses today
`pdf-lib` 1.17.1 (`site/js/vendor/pdf-lib-1.17.1`, about 520 KB, MIT, lazy loaded, self-hosted). It fills and saves PDFs. It has no PDF encryption feature.

## Options
| Option | Licence | Weight | Fit with CSP and offline | Notes |
|---|---|---|---|---|
| Fork of pdf-lib with encryption (for example `pdf-lib-plus-encrypt`) | MIT | about the size of pdf-lib | Same shape as today: plain JS, self-hosted, no network | Small fork, thinly maintained; check that it writes AES-256 (security handler revision 6), not RC4 or AES-128. Must be pinned by SHA-256 like the other vendor files. |
| qpdf compiled to WebAssembly (for example `@neslinesli93/qpdf-wasm`) | Apache-2.0 | roughly 1 to 2 MB of WebAssembly, lazy | Needs `wasm-unsafe-eval` in `script-src` (a CSP change, which needs a decision entry in `docs/PLAN.md`); runs in a worker, no network | Mature encryption code (AES-256). Biggest cost: CSP loosening and the 2.0 MB precache cap (it would be lazy, not precached). |
| MuPDF compiled to WebAssembly (`mupdf`) | AGPL-3.0 or commercial | several MB | Same wasm CSP change | The AGPL licence is a legal question for the owner; not recommended on weight alone. |
| Write the encryption ourselves (standard security handler on WebCrypto) | ours | very small | Fits CSP, no dependency | Hand-written PDF encryption is easy to get subtly wrong and hard to prove; not recommended. |

## Behaviour to decide first (owner)
- Which passcode: a new one typed for the PDF, or the saved-file passcode (never stored, so it would have to be typed again). Using the same passcode in two places widens the damage of one leak.
- The password is asked by every viewer, printer app and phone preview. People who print at a shop or from a phone viewer may not be able to open it; the app must explain this in plain words and keep the plain PDF available on purpose, with the "not encrypted" line.
- A PDF password protects against casual copies, not against a determined attacker with a weak password: the hint under the passcode field would apply here too.

## What a build would need
1. The owner's choice of library and of passcode behaviour.
2. The library vetted (maintenance, licence, weight), pinned with SHA-256, entered in `docs/dependencies.md`.
3. A test that the output is encrypted (no readable field value in the bytes, AES-256 flag set) and opens with the right password and in at least two viewers, plus a line in `docs/security-proof.md`.
4. Size budget and CSP checks green (`scripts/check.py`, `scripts/test_privacy_static.py`).
