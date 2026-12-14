# Proof ZT-M4: first screen against a leader at 375 px (2026-12-14)

Script: `python3 -I scripts/measure_leader.py URL OUT_PREFIX` (tool sandbox off). Same Chrome, 375 x 812, same ten readings from the page, no sign-in, no typing.
Files: `docs/proof-m4/zimplytax-375.{json,png}`, `docs/proof-m4/turbotax-375.{json,png}`, `docs/proof-m4/freetaxusa-375.json`.

## Who was compared
- FreeTaxUSA (the named leader): its landing page answered with a Cloudflare bot check ("Just a moment", "One more step"). It was not bypassed. Nothing of FreeTaxUSA could be read, so it is NOT scored.
- TurboTax landing page (`turbotax.intuit.com`, public, no check): measured instead, as the second named leader in the plan.
- Limit: this compares the first screen only. The leaders' interview screens need an account, so they are not compared.

## Ten points (the thresholds were fixed by Claude from common accessibility and mobile guidance, after a first look at both pages; they are not an external standard)
| # | Point | Rule | ZimplyTax | TurboTax |
|---|---|---|---|---|
| 1 | No sideways scroll | scrollWidth <= 375 | yes (375) | yes (375) |
| 2 | Readable body text | body font >= 16 px | yes (17) | yes (16) |
| 3 | Clear headline | h1 >= 28 px | yes (28) | yes (32) |
| 4 | Big main button | height >= 44 px | yes (52) | yes (48) |
| 5 | Readable main button | contrast >= 4.5 | yes (7.39) | yes (4.83) |
| 6 | Main button without scrolling | bottom edge <= 812 px | yes (550; was 1,011 before this PR) | yes (353) |
| 7 | No small tap target on the first screen | 0 targets under 44 px tall | yes (0) | no (6) |
| 8 | Few words on the first screen | <= 60 words | no (74) | yes (43) |
| 9 | Calm type | <= 2 font families | yes (1) | yes (2) |
| 10 | Draws fast | load event <= 2 s, machine time | yes (0.29 s) | no (5.8 s) |

Result: ZimplyTax 9 of 10 (8 of 10 before the fix of point 6 in this PR); TurboTax 8 of 10.

## What was found and fixed
- Point 6 was a real miss: "Let's start" sat at 959 px, below the 812 px first screen, under three explanation cards. Fixed in `site/js/screens/welcome.js`: the button and the "Saved before?" link now follow the lead sentence directly (button bottom at 550 px).
- Point 8 stays open (74 words, the first two explanation cards are still on the first screen). Fix needs shorter card text in every language; backlog ZT-M10.

## Extra facts read in the same runs (not part of the ten)
- Hosts the first load contacted: ZimplyTax 1 (itself); TurboTax 64 other hosts, 443 requests. 
