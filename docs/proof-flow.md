# Proof ZT-M1: task flow on a phone (2026-12-14)

Script: `python3 -I scripts/measure_flow.py site OUT` (tool sandbox off). Local server with the real headers, Chrome 375 x 812 mobile emulation, an invented person (single, W-2 120,000 US dollars, lives in Israel, one fictional bank account). Tap rule is written at the top of the script. The time is machine time, not a human duration.

| Measure | Value |
|---|---|
| First screen drawn | 378 ms, one button ("Let's start"), practice banner visible |
| Taps from landing to the first question | 1 (63 ms) |
| Questions answered in the full run | 29 |
| Typed fields (numbers) | 18 |
| Taps from landing to the downloaded forms | 65 (counted by the rule, ESTIMATED to within a few taps because the calendar and accounts screens count three taps each) |
| Machine time, landing to forms ready | 4.9 s |
| Wrong input ("abc" in wages) | explains in words ("Please type a number, like 1200. Type 0 if there is none.") and keeps the typed text |
| Cold deep link `#/interview/wages` | stays on that question |
| Back | proven in `verify_interview.py` (every CI run) |

Reading: the app adds no waiting; the cost is the number of questions. Many typed answers are "0". That is the lever for C11 (slice ZT-M8: let a group of money questions with a zero default share one screen).
