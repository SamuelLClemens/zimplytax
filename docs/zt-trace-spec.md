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
| paid | 25a + 25c + 26 + 32c | 33 | never |
| final | 33 - 24c | net (line 35a or 37) | never |

Parts of 0 are left out, except the first part of a step. The final row has the same amount as the headline.
Note on "tax" when pay is left out (the Foreign Earned Income Tax Worksheet ran): the rest is taxed at the rates that apply
above the pay left out. Note where a sum stops at 0: it cannot go below zero.

## Files
- `site/js/lib/trace.js`: `traceSteps(option)` (pure, keys and numbers, no words) and `traceBox(option)` (the DOM).
- `site/js/screens/result.js`: one call. `site/css/app.css`: a few lines. `en.json` and `he.json`: keys `trace.*`.
- `scripts/test_trace.js` and `scripts/verify_trace.py`, both in `.github/workflows/guards.yml`.

## Done when
1. For every usable option of every person in `cases.json` and a grid of incomes, statuses, children, exclusion, credit, Medicare
   and net investment income cases: each step's parts add up to its total (with the stop at 0), each step starts from the
   total before it, and the last total is `net`. A new line in the engine that the trace does not know breaks the test.
2. Real screen, 375 and 1440 px, English and Hebrew, light and dark: closed at first, opens by tap and by keyboard, rows
   44 px or more, no sideways scroll, contrast 4.5 to 1, amounts read left to right in Hebrew.
3. All other proofs stay green. `docs/PLAN.md` and `docs/IDEAS.md` say it shipped.

## Not in this slice
Links from a part to its question, the trace on the forms screen, the inside of Form 2555, Form 1116 and Form 6251.
