# Performance and delivery (ZT-D6, 2026-12-20)

## Measured (first load, cold cache)
`python3 -I scripts/measure_vitals.py SITE_A SITE_B 5` (tool sandbox off, one Chrome at a time). Phone 375 px, 4x CPU
slowdown, 150 ms round trip, 1.6 Mbit/s, fresh profile per run, runs interleaved A, B, A, B. Release 29afe16cdf (A) against the
same files plus the new `_headers` rules (B), 5 runs each.

| Metric | A median (noise) | B median (noise) | Reading |
|---|---|---|---|
| FCP | 1,000 ms (32) | 980 ms (48) | inside the noise |
| LCP | 1,792 ms (140) | 1,684 ms (108) | inside the noise |
| TBT | 82 ms (82) | 92 ms (92) | inside the noise, single runs from 0 to 406 |
| CLS | 0 | 0 | measured, no shift |

Noise is the median absolute deviation of each side. No speed claim: the change touches response headers, not the first load.

## Cache-Control (site/_headers, Cloudflare Pages)
- Measured live before this slice: `sw.js` answered `public, max-age=14400, must-revalidate` (a 4 hour browser copy).
- Now `/`, `/index.html`, `/sw.js`, `/asset-manifest.json` send `no-cache` (always revalidate), so a release is seen at once.
- `/js/vendor/*` sends `public, max-age=31536000, immutable`: the folder names carry the version and `SHA256SUMS` pins the bytes.
- Everything else keeps the Pages default. Guard: `check_cache_rules` in `scripts/check.py`. Live check: `scripts/uptime_check.py` (HEAD only).
- Hosting settings were not touched. The rules take effect on the next Pages deploy.

## Budget guard
`check_budget` in `scripts/check.py`: precached files total, `app.css`, `tokens.css`, `index.html`, one form PDF. Current precache is
1.75 MB (1.2 MB of it the ten form PDFs), ceiling 2.0 MB.
2026-12-24: the Form 6251 PDF (101 KB) took the total to 2,098 KB; ceiling raised to 2.2 MB, because the form must work offline.

## Not done, and why
- Per-form lazy PDFs: the ten PDFs are 1.2 of the 1.75 MB, but the product promise is a full offline run after one visit and the install
  is all or nothing by hash. Making them lazy breaks the offline proof. They download in the install, after the page has drawn, so they
  do not enter LCP. Reopen only with a design that keeps the offline promise (for example a "get the forms for offline" step).
- Trim critical CSS: `app.css` is 26 KB (about 6 KB compressed), same origin, one request. A split adds a request and a second copy to keep in step.
  Not worth it inside the measured noise.
- Offline OCR download (plan only): the picture reader is about 14 MB, kept after first use. A button "Get the picture reader for offline"
  could fetch it on demand into the existing vendor cache. Needs the owner's wording and a proof of the install path.
- pdf-lib plan (only): it is already kept at install (0.5 MB, hash checked). Replacing it with a smaller filler is not planned.
