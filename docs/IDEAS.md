# Ideas

Planned work is in `docs/PLAN.md`.

## Suggestions saved 2026-12-22 (not decisions)

From a tool and idea review. None is planned. What other apps do, and what each tool sends over the network, is
ESTIMATED. Nothing was installed. Check licence and fit again before using a tool.

- "Gather these papers first" list.
- "Where your federal tax went" receipt.
- "Does this app fit you" screen (as IRS Direct File does).
- "How we got this number": tap a figure to see the steps.
- Proof of mailing note: date and tracking number, saved only if chosen.
- Read the question aloud, local device voice only.
- Tools: Tax-Calculator (CC0, second opinion on test figures, check it covers the forms). Study only: IRS Direct File (CC0).
- A plain "What leaves your device" table.
- A "Report a wrong fact" button (to a dedicated address, never a personal one).

Already covered elsewhere: PDF.js, and the "what changed since your last visit" line.

## Council ideas saved 2026-12-23 (not decisions)

In the order to take them up. None is planned until the owner says so.

1. ZT-SCOPE: one findings list, a calm stop, one check before printing, a retry for "Failed to fetch".
2. ZT-CASES: ten worked cases for the reviewer.
3. Start page, round two.
4. ZT-TRACE: tap a figure to see how it was reached.
5. What-if view.
6. "I am not sure" on every question.
7. Side-by-side years.
8. Sample numbers.
9. Timeline and money pictures.
10. Life events.

Closed by ZT-SCOPE (2026-12-23): the owner decided that other income warns and does not block printing; the
forms screen and its printout now carry the warnings; the Hebrew pages print whole (headless Chrome).

Still open after ZT-SCOPE: the downloaded IRS PDF files carry no warning. Printing is not checked in a real
print dialog.

Found while building ZT-SCOPE (2026-12-24), not built:
- W-2 screen: a reader failure that arrives after the person left the screen still scrolls the open screen to
  the top (`site/js/screens/w2.js`; stop the handler when its screen is gone).
- W-2 reader: the stall limit starts after the first reader script loads, so a hang there shows no message.
- W-2 reader: the 90 second limit is not tried on a slow link; it may report a failure that a retry clears.
