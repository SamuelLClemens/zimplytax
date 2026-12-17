# Hebrew and right to left (slice ZT-A2, 2026-12-10)

## Status: machine draft, not reviewed
`site/data/i18n/he.json` was drafted by a language model (Haiku, four chunks, 685 keys). No person who reads Hebrew and knows
US tax wording has read it. It carries tax meaning (what to enter, limits, deadlines, the practice and estimate notes), so it must
not be shown to the public as if it were checked. Known gaps in a machine draft: wording of terms of art, gender forms, numbers
spelled out as words (for example "12 months" written as a word), and "$" amounts written as "X dollars".
The disclaimer and privacy texts are legal wording: Omer Hanegbi or Omri Siri decide them (organization rule), not this repo.

## Live as a labelled draft (owner decision 2026-12-14: "we can add the hebrew we will check it, but make it live")
A footer link ("עברית" in English, "English" in Hebrew) switches language and keeps the screen; asking first when typed answers are unsaved. Every Hebrew screen shows a second banner under the practice banner: the Hebrew text is a draft, no native reader has checked it, the English text is the reference. The owner names a native reader later; remove the banner only after that review. Legal and tax wording questions go to Omer Hanegbi or Omri Siri.

## What a visitor sees (before 2026-12-14: Hebrew was hidden behind `?lang=he`; the rest of this section is the old state)
- English is the default for everyone. The browser language is never read. Nothing is stored (no storage schema change).
- Hebrew loads only from an address with `?lang=he` (for example `https://zimplytax.pages.dev/?lang=he#/`). There is no visible switch,
  no `hreflang` and no sitemap entry. The page then gets `<html lang="he" dir="rtl">`.
- Owner question (desk, "ZimplyTax ZT-A2"): may Hebrew be offered before a human review? Until the owner says yes, nothing offers it.
- Offline: the worker ignores the query string for pages and precaches `data/i18n/he.json` with every other file (`sw.js` unchanged).

## How the words are held
- Every word the page shows is a key in `site/data/i18n/<lang>.json`. `t("key", { name: value })` replaces `{name}`.
- Question text (`q.<id>.title|short|explain|example|body`, `q.<id>.o.<value>`) moved out of `data/interview.json`, which now holds
  structure only. `applyQuestionText` (in `js/lib/interview.js`) puts the words back when the graph loads.
- The tax engine holds no words. It returns codes: flags are `{ code, level }` (words `flag.<CODE>`), options carry `labelKey` and
  `reasonKey`, `explanation` is a list of `{ key, params }`, a bad period is `{ ok: false, key, params }`. `js/lib/engine-text.js`
  turns those into text. Amounts stay in US format (`$12,000`) in every language.
- Not translated on purpose: the text written into the official IRS PDFs (`js/forms/f2555-text.js`) and the IRS form names from
  `data/form-maps.json`. The IRS mailing addresses are in the strings files and are the same English text in both.
- `index.html` keeps its English text (so the first paint and the preloads of PR 78 are unchanged); `data-i18n` attributes let
  `app.js` swap them only for Hebrew. The no-script notice stays English.

## Guards (`scripts/check.py`, from `scripts/check_i18n.py`)
- `strings`: a literal in `site/js` that reads like prose fails the check. Allowed, with a reason written next to each entry in
  the script: developer `Error` texts (vault, crypto, idb never reach the screen: `save.js` shows `save.err.<code>`), the PDF text
  file, two bracket-table self-check messages, one status code of the picture reader. Run on `origin/main` (247fd2d) the same
  guard reports 353 literals.
- `i18n-parity`: same key set in `en.json` and `he.json`, same `{placeholders}` per key, no empty value, no em dash, and every
  `t("...")` key used in code exists.

## Proof (`scripts/verify_i18n.py`)
Records every screen at 375 and 1440 px in English and Hebrew: words, no sideways scroll, no element outside the window. Compares
the English words before and after this slice (`--compare`). Figures are in `docs/proof-zt-a2.md`.

## First paint and dates (ZT-FIT, 2026-12-17)
- `site/js/lang.js` is a plain script in the head. For `?lang=he` it sets `lang` and `dir` and hides the English words of `index.html` (their space stays) until `app.js` has the Hebrew file; after 4 seconds they show anyway. If the file fails, the page returns to English.
- The draft banner sits in `index.html`, in Hebrew, shown only for `lang="he"`. Change it together with `page.hebrewDraft` (`verify_fit.py` compares them).
- Dates: `longDate("2026-06-30")` in `js/lib/i18n.js`. The date a person types stays `2025-07-01` in every language.
