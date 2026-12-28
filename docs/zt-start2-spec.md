# ZT-START2: the start page names the task

Source: comparison of 2026-12-23 (HQ) and `docs/IDEAS.md` item 3. The start page scored 78, the target is 85.

| Before | After | Why |
|---|---|---|
| Headline "Hi, I'm Zimberly!" | "Fill in your US tax return, from Israel"; the greeting is a small line above it | A first visitor reads what the app does |
| Two facts and a privacy link | "Stays on your device."; printing and signing moved into the lead | The strongest promise stands alone |
| "Made for Americans who live in Israel and get a W-2 from a US job." | "Free for Americans with a W-2, tax year 2026.", directly under the headline | A visitor sees at once whether the page is for them |
| Language link in the footer | Language link at the top of every screen | A Hebrew reader did not see it on the first phone screen |
| A form drawn with grey bars only | The same form with its number, 1040 | It is recognisably the US form |

The first version had 78 words on the first phone screen; `verify_return` allows 60. The words were cut, the limit was not
changed. A fresh critic scored that version 70 (speed not proven); the last three rows of the table answer that critique. "Stays on your device." is itself the link
to the privacy screen, because two critics missed a visible one.

A second fresh critic scored the shorter version 64 (target 85, not reached): it could not check keyboard, screen reader,
motion or CI, and it counted a slow first load. That load was as slow on the version before (first paint 6.6 s before, 6.3 s
after, on a heavily loaded Mac), so the page did not get slower; its true speed on a phone is unknown. Two blind critics who
saw both versions side by side, in opposite order, preferred this one. Built after that (`feat/zt-ready`): the
line above the button names what to have ready (the W-2, days in the US, Israeli tax), taken from the questions of the
interview. The greeting left the page to pay for the words (limit 60).
A third critic, who did not know which was which, scored it 67 and the live page 63: better, and still below 85. Its note
that "US days, Israeli tax" is cryptic is fixed. Open: "Americans" may lose green card holders, and no line says "sign and mail".

Done when
1. The headline names the task in English and Hebrew, one filled button, 60 words or fewer on the first phone screen.
2. No sideways scroll at 375 and 1440 px, in light and dark. The start button shows without scrolling at 375 x 812.
3. `verify_start`, `verify_return`, `verify_i18n`, `verify_a11y_tree` and `verify_polish` pass.
4. Fresh eyes score the page against the same rubric as the 78. No score is claimed before that.

Not in this slice: a sample return (it needs invented answers that can never mix with real ones; `docs/IDEAS.md`), a new look, new fonts.
