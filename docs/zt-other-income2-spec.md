# ZT-OTHER-INCOME2: help with other income (step 1 built as ZT-DIV-1, step 2 not built)

Owner, 2026-12-25 (CEO form): the app should "know what to do with that and help them".
**Decided 2026-12-28** (form in the CEO chat, relayed to this project): "Step 1 plus dividends". Plan: `docs/zt-dividends-plan.md`.
Today: one yes or no question per person. "Yes" warns that the return is incomplete and asks for a professional.

The form names were checked on 2026-12-28: sources in the last section of `docs/tax-rules-2026.md`. The words that ship are in
`site/data/i18n/`, keys `bring.*`, and are more careful than this table.

## Step 1: say which kind, and what to do (no tax figure)
"Yes" opens one list with check boxes. Each kind gets one plain card: what it is, which papers to collect, which form it
usually belongs to, and "I do not work this out yet" or the step that does.

| Kind | Form to name | Later step |
|---|---|---|
| Dividends | Schedule B, part II | 2 |
| Shares or funds sold | Form 8949, Schedule D | 3 |
| Israeli mutual fund or ETF | Form 8621 | Professional only |
| Rent | Schedule E | Professional first |
| Own business or freelance | Schedule C, Schedule SE | Professional first |
| Pension or National Insurance | Form 1040, treaty article | Professional first |
| Share of a company or partnership | Form 5471 or 8865 | Professional only |
| I am not sure | none | Card with questions to ask |

- The warning, and the stops for Forms 6251 and 8960, stay until every kind the person ticked is worked out.
- The cards print as one page, "What to bring to a professional". Nothing leaves the device.
- Old saves: a stored "yes" stays "yes" and asks the new list once. Nothing typed is lost.
- "No" changes no figure. Both people of a couple get their own list.

## Step 2: dividends
Correction, 2026-12-28: this page said the app already handles passive Form 1116. It does not: `js/tax/ftc.js` works out
the general category only, and Schedule B Part I (interest) only. The step is therefore larger than "small". The plan has
the size, the figures and the stops.

## Step 3: shares sold
Medium: purchase date, cost, sale and exchange rate per sale. Same proof as step 2.

## Decision
The owner chose steps 1 and 2 on 2026-12-28 (relayed). The recommendation had been step 1 only. Step 3 is not decided.

Whether naming forms and papers needs a legal or professional check is a question for Omer Hanegbi or Omri Siri.
