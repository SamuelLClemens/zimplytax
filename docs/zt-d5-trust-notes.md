# ZT-D5: trust and sources (2026-12-20)

Research input, not tax or legal advice. The owner decides every wording of legal weight.

## What changed
- Source guard (`scripts/check_sources.py`, already counts publishers per figure): a row with fewer than 3 publishers now also needs a plain reason of at least 30 characters. Test case added.
- `taxTable` and `housingLimitsIsrael` stay at one publisher each and stay labelled ESTIMATED, with the reason and the search done on 2026-12-20 recorded in `docs/source-register.json`. Free sources read: KPMG, Bloomberg Tax, Law360, Orbitax, Tax Notes coverage of Notice 2026-25. None printed the three Israeli amounts in a readable page (two PDFs unreadable or encrypted, one 403). Three agreeing publishers are required, so no label was removed.
- W-2 reader: a line on the "Do these look right?" screen says to check every line against the W-2 before use and before signing (`w2.checkLines`, English and Hebrew).
- Passcode minimum: already 12 characters for every new or changed passcode (`MIN_PASSCODE` in `site/js/lib/vault.js`, owner decision 2026-12-08, covered by `scripts/test_store.js`). No change.
- Vault migration fixture: `scripts/fixtures/vault-schema1.json` is a frozen schema 1 saved copy (invented answers, throwaway passcode). `scripts/test_vault_fixture.js` opens it with the current code and checks that every older schema has a migration step. Run in CI.
- Privacy phrases narrowed to what the headers prove (CSP `connect-src 'self'`, `form-action 'none'`, no server functions): "Nothing you type leaves your device" became "Your answers stay on your device"; "cannot send them" became a description of the browser rule; "never uploaded" became "does not upload it".

## Wording left to the owner (legal weight, no advice given)
See the newest `reports/owner-desk-*.md`, section ZT-D5. Phrases still absolute, by key: `failure.kept`, `w2.lead`, `q.wages.explain`, `keep.forms_intro`, `result.calText`, `disclaimer.p3` ("never sends").
