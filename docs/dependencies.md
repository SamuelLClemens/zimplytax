# Dependencies: age and known problems (ZT-M6, read 2026-12-15)

ZimplyTax has no package manager at run time. Four pieces of third-party code are copied into `site/js/vendor/` and pinned by SHA-256 (`scripts/check.py`, check `vendor`; hashes in `docs/PLAN.md`). Nothing is loaded from another host.

| Piece | Pinned | Published | Newest on npm (2026-12-15) | Age of the pin | Known advisories |
|---|---|---|---|---|---|
| tesseract.js | 7.0.0 | 2025-12-15 | 7.0.0 | 1 year, newest | none returned |
| tesseract.js-core | 7.0.0 | 2025-12-15 | 7.0.0 exists (the registry `latest` tag still reads 6.1.2, a tag lag, not a newer release) | 1 year | none returned |
| @tesseract.js-data/eng | 1.0.0 | 2023-09-04 | 1.0.0 | 3 years, newest (data file, no code) | none returned |
| pdf-lib | 1.17.1 | 2021-11-06 | 1.17.1 (package last touched 2022-05-12) | 5 years, newest but unmaintained | none returned |

How this was read: npm registry package pages (`registry.npmjs.org/<name>`) for versions and dates, and the registry bulk advisory endpoint (`/-/npm/v1/security/advisories/bulk`) for the four exact versions; it answered an empty list. This is ONE source for advisories, so "no known advisory" is ESTIMATED, not proven.

Risk note (plain words): pdf-lib is the one piece that is old and no longer updated. It runs only on the device, on PDFs this app ships and on answers the person typed; it never opens a file from the internet. The exposure is low, and the plan is to watch for a maintained fork rather than change a working form filler before the tax review (G2).

Re-read this table whenever a vendored file changes, and at least every 6 months (next: 2027-06-15).
