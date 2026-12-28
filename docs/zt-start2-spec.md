# ZT-START2: the start page names the task

Source: comparison of 2026-12-23 (HQ) and `docs/IDEAS.md` item 3. The start page scored 78, the target is 85.

| Before | After | Why |
|---|---|---|
| Headline "Hi, I'm Zimberly!" | "Fill in your US tax return, from Israel"; the greeting is a small line above it | A first visitor reads what the app does |
| Two facts and a privacy link | "Stays on your device." and "I tell you what I cannot do."; printing and signing moved into the line under the headline | Says the limit before the first question |
| "Made for Americans who live in Israel and get a W-2 from a US job." | "For Americans in Israel with a W-2 from a US job." | Fewer words |

The first version had 78 words on the first phone screen; `verify_return` allows 60. The words were cut, the limit was not
changed. The privacy link left because the footer has the same link.

Done when
1. The headline names the task in English and Hebrew, one filled button, 60 words or fewer on the first phone screen.
2. No sideways scroll at 375 and 1440 px, in light and dark. The start button shows without scrolling at 375 x 812.
3. `verify_start`, `verify_return`, `verify_i18n`, `verify_a11y_tree` and `verify_polish` pass.
4. Fresh eyes score the page against the same rubric as the 78. No score is claimed before that.

Not in this slice: a sample return (it needs invented answers that can never mix with real ones; `docs/IDEAS.md`), a new look, new fonts.
