# Handoff: 2026-12-04

## Shipped
- T6 W-2 photo | PR 10 (merge 886c692): screen `#/w2` (`js/screens/w2.js`), reader loader `js/lib/ocr.js`, pure parser `js/lib/w2.js` (OCR words to boxes 1, 2, 4, 6), button on the wages question. Tesseract.js 7.0.0 self-hosted in `site/js/vendor/tesseract-7.0.0/`, pinned by `SHA256SUMS` (guard `vendor`) and listed in `docs/PLAN.md`.
- Earlier: T5 interview (PR 8), T3 and T4 engine, G5 live (PRs 3 to 9).

## How it works
- Lazy: no reader file is requested until a picture is chosen. `build-manifest.py` skips `js/vendor/`; `sw.js` caches it on first use in `zimplytax-vendor`.
- Reader runs in sparse-text mode (page segmentation 11); default mode skipped the number cells.
- Confirm screen per box with a crop; empty or misread boxes are typed. "I will type the numbers myself" uses the same screens. A second W-2 is added to the first.
- Proof files: `scripts/make_sample_w2.py` (fictional picture), `scripts/fixtures/`, `scripts/test_w2.js`, `scripts/verify_w2.py`.

## Verified
- `check.py` all ok (new check `vendor`); `jsc -m` test_w2, test_interview, test_engine, test_feie, test_optimize: ALL PASS.
- `python3 -I scripts/verify_w2.py site OUT` (headless Chrome, 375 and 1440): 60 checks ALL PASS; sample reads 120000, 5000, 7440, 1740; net log (workers included): only same-origin. `verify_interview.py` ALL PASS.

## Not done / known issues
- Only a synthetic W-2 was tested. Real photos (skew, glare, crumpled paper, other layouts) are untested; the confirm screens are the safety net. First load downloads about 14 MB (reader plus English data).
- Answers are in memory only (T8 saves). Boxes 3 and 5 are not read (not needed by the engine).
- `git push` of the 14 MB commit failed once ("hung up") until `http.postBuffer` was raised in this clone.
- Another session switched this shared checkout to `main` mid-slice; the commit was moved to the branch before pushing. Check `git branch --show-current` before every commit.
- Standing owner rule: merge own PRs with `gh pr merge N --squash --delete-branch` once green; worked for PR 10.

## Open decisions (need the owner)
1. G2 tax professional name (before T7) | recommended: pick now
2. G3 final 2026 IRS PDFs (scheduled task pulls them Mondays in Jan and Feb) | recommended: keep

## Next session prompt
> Model: Sonnet. Effort: medium.
> Open in: /Users/zim/Claude Code/ZimplyTax
> Read CLAUDE.md and docs/HANDOFF.md. Run /slice for slice T7 (filled forms) only if G3 final PDFs exist; otherwise T8 (encrypted save, export, import; Opus reviews the crypto).
> Done when: see the slice entry in docs/PLAN.md.
