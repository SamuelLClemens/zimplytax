# ZT-TRACE: tap a figure to see how it was reached (2026-12-28)

Owner order of 2026-12-25: tax correctness, phone test, ZT-TRACE, start page.
No tax figure changes. `site/js/tax/` is not touched.

## What the person sees
On the result screen, right under "Best way for you", one closed line: "How I got this number".
Opening it shows the running sum of the winning way, one row per total: label and amount. Tapping a row opens its sum:
the start amount, what was added or taken away, a plain sentence where needed, and the form line that holds the total.
Rows where nothing happens are left out. Native `details` and `summary`: keyboard, screen readers and offline work without code.

## Steps (all from `win.result.lines`, `win.net`, `form8959`, `form8960`)
| Step | Sum | Total | Left out when |
|---|---|---|---|
| income | 1z + 2b + 8 (the exclusion, negative) | 11b | never |
| taxable | 11b - 12e - 13a, not below 0 | 15 | never |
| tax | 16 + 17 | 18 | never |
| credits | 18 - 19 - 20, not below 0 | 22 | 19 and 20 are both 0 |
| total | 22 + Form 8959 line 18 + Form 8960 line 17 | 24c | line 23 is 0 |
| paid | 25a + 25c + 26 + 28 - 32b | 33 | never |
| back or owe | 33 - 24c, or 24c - 33 when tax is larger (as on the form) | 35a or 37 | never |

Parts of 0 are left out, except the first part of a step. The final row has the same amount as the headline.
Note on "tax" when pay is left out (the Foreign Earned Income Tax Worksheet ran): the rest is taxed at the rates that apply
above the pay left out. Note where a sum stops at 0: it cannot go below zero.

## Files
- `site/js/lib/trace.js`: `traceSteps(option)` (pure, keys and numbers, no words) and `traceBox(option, warned)` (the DOM).
- `site/js/screens/result.js`: one call. `site/css/app.css`: a few lines. `en.json` and `he.json`: keys `trace.*`.
- `scripts/test_trace.js` and `scripts/verify_trace.py`, both in `.github/workflows/guards.yml`.

## Done when
1. `test_trace.js`: for every usable option of every person in `cases.json`, a grid of answers and the hand-checked minimum tax
   return: the parts add up to the form line (never to the trace's own sum); `taxable`, `credits`, `total` and the last step
   start from a total that a row shows; the last total is the headline; the set of engine lines is pinned; lines the trace
   does not show are 0; and every part, note and way was reached at least once.
2. Real screen, 375 and 1440 px, English and Hebrew, light and dark: closed at first, opens by tap and by keyboard, rows
   44 px or more, no sideways scroll, contrast 4.5 to 1, amounts read left to right in Hebrew.
3. All other proofs stay green. `docs/PLAN.md` and `docs/IDEAS.md` say it shipped.

## Not in this slice
Links from a part to its question, the trace on the forms screen, the inside of Form 2555, Form 1116 and Form 6251.

## Attack on the plan (fresh helper and advisor, 2026-12-28), all checked against `federal.js`
1. "Each step starts from the total before it" was false for `tax` and `paid`: the rule now names the steps it holds for.
2. `net` against the trace's own sum was circular: each total is compared with its form line, and the line set is pinned.
3. Lines 28 and 32b hid behind 32c: both are parts now.
4. The grid missed branches: the test fails when a part, note or way never ran.
5. A total that leaves a tax out would look complete: when a "stop" or "total" warning shows, the open trace points to it, and
   the labels say "income I counted" and "all the tax I counted".
6. Labels: line 33 is "payments and money credited to you"; line 25c is "Medicare tax taken from pay above the usual 1.45%".
