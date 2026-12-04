# Roadmap after v1 (owner request, 2026-12-04)

Order set by the owner. Each phase starts only when the one before it is accepted. The rule for all
of it: correct first, complete second. No figure, rule, form or penalty ships without a primary
source; anything unread is labelled UNVERIFIED in `docs/tax-rules-2026.md` and is not shipped.
Every form a person needs is filled from the interview answers, with no hand work except what the
"What I left blank for you" list names.

## Phase 0: finish v1 and audit everything (before anything below)
1. Merge the open form-gap work (T11) and keep `docs/HANDOFF.md` current.
2. Full audit for the first user (US citizen or green card holder in Israel, W-2): every line of
   every form against the IRS form and instructions; every figure against its source; every
   interview question against the forms it feeds; every screen at 375 and 1440 px, light and dark;
   the privacy proof (same-origin network log); offline run. Output: `docs/audit-v1.md` listing
   what was checked, what was found and what is UNVERIFIED.
3. Missing forms for this user, from the audit (known today: Form 8938 is a check and worksheet
   only, FBAR is a worksheet only, Form 1116 is the 2025 edition until the 2026 form is posted).
4. Reviewers: G2 (tax professional or named reviewer of the golden returns) and G1 (legal) are
   still open. Legal, disclaimer and penalty-wording questions go to Omer Hanegbi or Omri Siri.

## Phase 1: late filing and penalties
Trigger: the person files after THEIR deadline. For a US citizen living in Israel the deadline is
not April 15. Current understanding, to be re-sourced in the slice: automatic extension to June 15
for people abroad, October 15 with Form 4868, interest from April 15 on unpaid tax ([ABROAD]).
The trigger must come from the answers (tax home abroad, test passed, tax year, and the date they
are filing), never from a guess.

Needs a decision before building (asked of the owner): "a year late" means filing a PRIOR tax year.
That needs the forms, figures and engine for that year (2025 first), not only a late-filing screen.

Scope to source one item at a time, never from memory:
- failure-to-file and failure-to-pay penalties and how they interact; the minimum penalty; interest;
  the rule that no penalty applies where no tax is owed or a refund is due; reasonable cause.
- late FBAR and late Form 8938 consequences; late Forms 2555 and 1116 elections and what a late
  election means for the FEIE; IRS procedures for people abroad (for example the streamlined
  foreign offshore procedures) and who qualifies.
- what changes in the filled forms, where to mail a late return, and what to attach.
- a screen that says in plain words what being late means for this person, with amounts only when
  the inputs allow an exact figure; otherwise a range with its reasoning, labelled ESTIMATED.
Wording of any penalty text is reviewed by Omer Hanegbi or Omri Siri before it ships.

## Phase 2: the other states
Florida exists today (no income tax). Then the rest of the 50 states and the District of Columbia.
Per state, from the state's own forms and instructions: residency rules for a person abroad,
treatment of the FEIE (several states do not follow the federal exclusion), credit for foreign
tax, due dates and extensions for people abroad, the state forms and how they are filled, and
whether a state return is needed at all. One slice per small group of states, with its own
golden returns and sources. A state with an unread rule shows a warning, never a guess.

## Phase 3: Israeli taxes
Israeli return and its interaction with the US return (credits, treaty, the foreign tax paid that
feeds Form 1116). Hebrew interface (strings already live in `data/i18n/`). Needs an Israeli tax
professional as reviewer before launch. Sources: Israel Tax Authority forms and the US-Israel
treaty text.

## Phase 4: US residents and other citizens
Taxes for people living in the US, and US citizens in other situations: more income types
(1099s, investments, self-employment, retirement), itemized deductions, more schedules and forms,
and state returns by default. Larger interview, more golden returns, same sourcing rule.

## Hard rules for every phase
- Branch, PR, golden tests that can fail, `check.py`, PDF read-back in headless Chrome, privacy
  proof. Nothing is merged with a failing check.
- Practice banner stays until G1 and G2 are signed. This roadmap does not change that.
- Anything that reads as legal advice or a promise of a refund is routed to Omer Hanegbi or Omri
  Siri before it ships.
