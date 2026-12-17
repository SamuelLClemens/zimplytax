# Round two, 2026-12-17: two new angles and the order of work
Scored from the 2026-12-17 walk of both invented persons at 375 px (evidence in `docs/AUDIT-2026-12-17.md`), not from tests with real people.

| Angle | Score | Evidence | What lifts it |
|---|---|---|---|
| Fun and delight | 5 | The bear changes mood in 3 places (explain bubble, forms ready, forms problem) and confetti plays on 3 screens, all at the end. 15 question pages in a row have no reward. The confetti falls over the result text and follows the person to the next screen | ZT-JOY |
| Psychology: motivation, friction, trust, habit | 4 | Trust is strong (no outside request, practice banner). Motivation is weak: the total moves from "1 of 9" to "6 of 13" to "15 of 15", so the end moves away. Friction: a page with five fields under "One at a time". Habit: saving was offered on 2 screens only, and a reload lost everything in silence (fixed by ZT-KEEP) | ZT-HONEST, then ZT-JOY |

**Scored again after the four slices (`docs/AUDIT-2026-12-17-b.md`): fun 7, psychology 6.**
- Fun 5 to 7: a walking bear, five stops and true praise on the way, and the confetti no longer covers text. Not higher: nobody has tried it yet.
- Psychology 4 to 6: the end no longer moves away, and people are warned before a loss. Not higher: confetti falls on an amount to pay, the W-2 page asks five amounts at once, and the last screens disagree about filing (counsel).

Order, lowest scores first among those that need no owner step: ZT-KEEP (C5, 4), ZT-HONEST (C11, C12, C16 and psychology), ZT-FIT (C2, C6, C8), ZT-JOY, then audit again. C10 (2) needs people, not code.

## ZT-JOY: small rewards along the way, never over the text (fun, psychology, C15). SHIPPED 2026-12-17
Built: `site/js/lib/trail.js` (trail and praise), `joy.*` strings, `"hard": true` in `interview.json` marks the hard pages, `.choice.settle`. Proof: `scripts/verify_joy.py`. The plan it followed:
- The questions form 4 or 5 named stops. The bear stands on a small trail and walks to the next stop when one is finished, with one short line of true praise.
- Yes or no and choice answers react to the tap (press, then a soft settle). Motion uses the tokens in `docs/DESIGN.md`.
- The bear helps with a tax question: its mood and one line change with the explain bubble of the hard pages (tax home, days test, foreign tax credit).
- Reduced motion gets a still version that shows the same stop and the same words.
- No streaks, no points, no countdown, no pressure: people do taxes once a year, and the app never promises a refund.
- Done when: a CI proof at 375 px sees the bear at each stop in both languages, no moving piece overlaps text, nothing animates under reduced motion, and layout shift stays under 0.1.
- Leaders and what was taken:
  - TurboTax, celebration of key steps and plain words: [Intuit design blog](https://design.intuit.com/behavioral-science-should-be-in-your-designer-toolkit/), [Appcues on TurboTax](https://goodux.appcues.com/blog/turbotaxs-task-wrap-up), [Appcues analysis](https://appcues.com/blog/how-turbotax-makes-a-dreadful-user-experience-a-delightful-one). Pages opened 2026-12-17. ESTIMATED: two publishers.
  - Duolingo, a character that marks a milestone: [Duolingo blog](https://blog.duolingo.com/streak-milestone-design-animation), [Apple](https://developer.apple.com/news/?id=jhkvppla), [Appcues on Duolingo](https://goodux.appcues.com/blog/duolingo-user-onboarding). Pages opened 2026-12-17: the owl changes on a milestone, moves when an answer is right, waves at the start. Not taken: streaks.
  - People speed up as the end comes near: [Columbia, Kivetz and others](https://business.columbia.edu/insights/chazen-global-insights/goal-gradient-hypothesis-resurrected-purchase-acceleration), [Nunes and Dreze](https://www.econbiz.de/Record/the-endowed-progress-effect-how-artificial-advancement-increases-effort/10012776821). ESTIMATED for this app: no source tested a total that grows.
  - Length of motion, 100 to 500 ms, shorter when it happens often: [Nielsen Norman Group](https://www.nngroup.com/articles/animation-duration/). Walk 500 ms, tap 250 ms. ESTIMATED: one source read. Motion off for people who ask for less: [W3C](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).
