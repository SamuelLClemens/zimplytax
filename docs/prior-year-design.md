# Last year's forms: remember and help year over year: design (slice ZT-PRIOR)

Status: DESIGN ONLY, 2026-12-08. No code changed in this slice. Build slices are in `docs/PLAN.md`
under "Last year's forms (ZT-PY)". Choices for the owner are on the owner desk
(`reports/owner-desk-2026-12-08.md`, section "ZimplyTax ZT-PRIOR").

## In plain words (for the owner)
- Next year, the user can start from last year instead of from nothing. The app shows each thing it
  remembers ("From your 2026 return") and the user keeps, changes or removes each one. Nothing from
  last year is used until the user has seen it and said yes.
- The best way to bring last year back is the locked file ZimplyTax already makes (the backup file).
  The app reads it back exactly, with no new tools. At the end of each year the app will say "Keep
  this file for next year".
- The user can also bring a PDF or a photo of a return filed in an earlier year, made by ZimplyTax,
  by another tax program or by an accountant. The app reads it on the user's own phone or computer.
  The file never leaves the device. Reading a PDF or a photo is less exact, so the user checks every
  number, like the W-2 photo today.
- The app keeps only the few answers and numbers that help next year. It never keeps the file
  itself, and never keeps a Social Security number, a name, an address or a bank account number,
  even when the file shows them.
- What it keeps is locked with the user's passcode, the same lock as today (and Face ID later, when
  the unlock design ships). "Delete this year" and "Delete everything" stay one tap away.
- Honest limits: a browser add-on that may read every website can also read ZimplyTax; a phone left
  unlocked with ZimplyTax open is open; a forgotten passcode cannot be reset (section 5).

## 0. Owner's words and how this design reads them
Owner's words (2026-12-08): "make site be able to let users upload previously filed forms and
remember and have have info for next year for helping the user year over year and remember what to
put for next year and make it easier for the user but it all has. tostay as secure and safe as is
possible with such sensative info".

Three parts: bring in (last year's forms), remember (keep a little from each year, locked), and help
(start next year from it). Four departures from a literal reading, each for security:
1. **"Upload" means "open on this device".** Nothing is uploaded anywhere; ZimplyTax has no server
   (CLAUDE.md, decision T5). The screen says "Add last year's return" and "This file stays on your
   device", so nobody thinks it was sent.
2. **The app's own locked file comes first.** It is exact, already encrypted, already hardened
   (`vault.importText`, `cleanAnswers`) and needs no new library. Reading PDFs and photos comes after
   it, in smaller steps, and PDF text reading needs a new library only if the owner chooses it
   (choice 2).
3. **The app keeps values, never documents.** A filed return holds far more than the app needs
   (names, Social Security numbers, address, bank routing numbers). Only the values in section 3 are
   kept; the rest is never stored, not even locked.
4. **Nothing is reused silently.** Every carried value is shown, labelled with where it came from,
   and needs the user's yes before the engine uses it (section 3.3).

## 1. What the user can bring in
### 1.1 Forms ZimplyTax produces today
Read from `site/forms/2026/` and `site/data/form-maps.json` at 6f48721: Form 1040, Schedules 1, 1-A, 2,
3, B and 8812, Form 2555, Form 1116 (2025 edition until the 2026 edition exists) and Form 8959 (2025
edition). Form 8938 is computed but its PDF waits for an owner decision; FBAR gets a worksheet of values
only. The download is one combined PDF, `zimplytax-2026-practice-forms.pdf`, and **its form fields are
flattened** (`site/js/forms/fill.js`, `copy.getForm().flatten()`): the values are drawn on the page as
text, not kept as form fields. pdf-lib, the only PDF library in the app, cannot read drawn text back.

### 1.2 Common forms it does not produce
W-2 (an input, read by the photo reader today), Schedules A, C, D, E and SE, Form 8949, Form 1040-X,
Form 8833 (treaty position), Form 8621 (foreign funds), Form 3520, Form 5471, Form 1040-NR, state
returns, the FBAR (filed online with FinCEN; the user keeps a confirmation), and the Israeli annual
salary statement (Form 106) and assessment. Most of these are out of scope for v1 (`docs/PLAN.md`
"Out of scope"). They still help: if last year's return held one of them, the app can say "Last
year's return had a Schedule C. ZimplyTax does not handle that yet" before the user spends an hour
(slice ZT-PY5). The app reads only which forms are present, not their values.

### 1.3 What can be read, and how reliably, entirely in the browser
| Source | How the user has it | What can be read | How, in the browser | Reliability |
|---|---|---|---|---|
| A. ZimplyTax backup file (`.json`, encrypted) | "Download a backup" on the save screen (slice T8) | Every answer of that year, exactly | Existing `vault.importText` with the file's passcode; AES-GCM refuses any changed byte | Exact. Needs the passcode of that file |
| B. ZimplyTax forms PDF (flattened) | "Download my forms" | Every value the app drew, at positions the app itself chose | Text extraction with positions (needs pdf.js, section 2) matched to the 2026 field rectangles; or a photo of the page through the existing reader (row F) | High if unchanged: the app knows where it wrote each value (ESTIMATED until the ZT-PY7 spike) |
| C. An IRS fillable PDF filled in by hand and saved with its fields | Filled in Acrobat or a similar program, not printed to PDF | Field values | Existing pdf-lib (`readBack` in `fill.js`) with a field map for that year's edition | Exact when the map for that edition exists; field names change every year (CLAUDE.md), so maps are kept per year |
| D. A PDF made by another tax program or an accountant | Saved from TurboTax, H&R Block, TaxAct, FreeTaxUSA, a CPA | Line values, if the PDF has a text layer | Text extraction with positions (pdf.js), anchored on printed line numbers and labels | Medium. Layouts differ by program and year. Every value confirmed by the user |
| E. IRS tax return transcript | IRS Individual Online Account, "Get Transcript" | Labelled line items of the filed return (section 6, facts) | Text extraction (pdf.js); labelled lines are easier than form layouts | Medium to high (ESTIMATED until a fictional sample is tested) |
| F. A photo or scan of the paper pages | Phone camera, scanner | Line values on 1040, 1116, 2555 | Existing Tesseract.js reader (as the W-2 photo, slice T6), with a confirm screen per value | Lowest. Every value confirmed, as for the W-2 today |
| G. A scanned PDF (pictures inside a PDF) | Scanner apps | As F | Needs pdf.js to turn pages into pictures for the reader; without it, the app asks for photos instead | As F |

Not read at all: Hebrew documents (no Hebrew reader data is shipped), password-protected PDFs (the
app asks the user to save an unprotected copy instead of asking for the PDF password), and anything
that is not a PDF, JPEG, PNG or ZimplyTax backup (checked by the first bytes, not the file name).

### 1.4 When this is useful
ZimplyTax supports tax year 2026 only. So:
- **This season (tax year 2026):** the user's earlier returns (2025 and before) were made elsewhere.
  Useful now: rows C to G, to fill the Form 1116 carryover question (`ftcCarryover`), to warn about
  forms ZimplyTax does not handle, and to suggest stable answers (filing status, which test).
- **Next season (tax year 2027):** needs the 2027 version of the app (figures, forms, engine). Then
  row A gives an exact start from 2026. The "Keep this file for next year" step (slice ZT-PY1) is
  worth shipping now so the 2026 users have the file next year.
- **The device save alone will often not last a year.** In a Safari tab, Safari may delete a site's
  storage after 7 days of Safari use without a visit (`docs/unlock-design.md` fact F10, ESTIMATED;
  slice ZT-KEEP). The backup file is therefore the main way across years; the device save is a
  convenience.

## 2. Hard constraints
1. **No server, no upload.** The file is chosen with `<input type="file">` and read with the File
   API inside the page; its bytes are never passed to `fetch` or any other network call (fact P5).
   `connect-src 'self'` and the network guard in `scripts/check.py` stay as they are.
2. **No new third-party host.** Any library is self-hosted in `site/js/vendor/`, pinned by SHA-256 in
   its `SHA256SUMS` (checked by `check.py`, check `vendor`), loaded only when the user opens a PDF,
   and cached in the `zimplytax-vendor` cache like the photo reader.
3. **No new data collection.** Nothing about an import is counted, logged or sent. No analytics.
4. **The content security policy stays as strict as it is.** No `unsafe-eval`, no new host, no
   inline script. `script-src 'self' 'wasm-unsafe-eval'` and `worker-src 'self' blob:` already exist
   for the photo reader and are enough.
5. **The file is hostile until proven otherwise.** Section 5.3.

### 2.1 Library options
| Option | What it adds | Size | Licence | Risk | Verdict |
|---|---|---|---|---|---|
| None (rows A, C, F) | Backup file (existing code), fillable PDF fields (pdf-lib, already pinned), photos (Tesseract.js, already pinned) | 0 new bytes | as today | pdf-lib's last release is 1.17.1 (2021, fact P3): parsing a hostile PDF with an unmaintained parser is a risk, so it runs in a Worker with caps (section 5.3) | **First.** Covers the exact path and the photo path |
| pdf.js (`pdfjs-dist`, Mozilla), release 6.5.438 of 2026-11-01 (fact P1) | Text with positions (rows B, D, E), pages to pictures (row G) | Measured in 6.5.438: `pdf.min.mjs` 474,284 bytes plus `pdf.worker.min.mjs` 1,271,915 bytes, about 1.7 MB; optional WebAssembly decoders 96 to 469 KB each (fact P1) | Apache-2.0 (fact P1) | CVE-2024-4367: a crafted font made pdf.js up to 4.1.392 run the file's code in the page, fixed in 4.2.67 (fact P2). The current release no longer has the old `isEvalSupported` switch and its built files contain no `new Function` (fact P1, ESTIMATED); this CSP has no `unsafe-eval`, which blocks that path anyway (fact P2). A hostile file can still exhaust memory (fact P4) | **Later, owner choice 2.** Text only, in a Worker, never the viewer, the annotation layer or the scripting sandbox (`pdf.sandbox`); a spike first proves it runs under this exact CSP with a same-origin-only net log |
| MuPDF.js | Text and rendering | ESTIMATED: several MB of WebAssembly | AGPL or commercial (ESTIMATED, one source: the vendor) | A licence that may require publishing the app's source on terms the owner has not chosen | Rejected for now |
| A home-made PDF text reader | Text only | small | own | A new parser for a hostile format, written from scratch, is the riskiest choice | Rejected |

## 3. What is remembered and what is asked again
### 3.1 The 36 interview answers (from `site/data/interview.json`)
| Kind | Answers | Next year |
|---|---|---|
| Stable, offered as a suggestion | `status`, `citizenship`, `taxHomeForeign`, `test`, `claimHousing`, `housingLocation`, `lastState`, `foreignTrust`, `spouseValidSsn`, `accounts` (bank name and country only) | Shown pre-filled with "From your 2026 return"; the user keeps, changes or removes each |
| Shown as a hint only, never pre-filled | `qualifyingChildren`, `otherDependents`, `taxpayerAge65`, `spouseAge65`, `taxpayerBlind`, `spouseBlind`, `spouseHasPay`, `canBeClaimedAsDependent` | Asked again; the screen shows "Last year: 2" beside the question. Children turn 17 and ages change |
| Asked again every year, nothing shown | `wages`, `federalWithholding`, `socialSecurityTaxWithheld`, `medicareTaxWithheld`, `medicareWages`, `qualifiedTipsOrOvertime`, `taxableInterest`, `estimatedTaxPayments`, `usDays`, `travelDaysLost`, `qualifyingDays`, `totalWorkdays`, `usWorkdays`, `housingExpenses`, `israeliTax`, the balances in `accounts`, `testPpt`, `stateNote` | Blank. These belong to one year only |

### 3.2 Numbers that carry over (results, not answers)
These come from last year's result, not from an answer. Each is a tax rule, so each needs the
owner's bar of 10 independent sources in `docs/tax-rules-2026.md` before the engine uses it (Part A,
`docs/PLAN.md`). The facts below are design inputs only, not shipped figures.
| Number | Where it comes from | Used for | Rule status |
|---|---|---|---|
| Unused foreign tax, by year and category | Form 1116 result (`carryoverOut` in `optimize.js` today, one number) | Next year's `ftcCarryover`; unused foreign tax carries back 1 year and forward 10, tracked on Schedule B of Form 1116, so it must be kept by year | Fact T10, SOURCED (3 of 10) |
| Last year's Form 2555, and whether the choice to exclude was revoked | Last year's method (A, B or C in `optimize.js`) | Form 2555 lines 6a to 6d ask for the last year filed and any revocation; the choice stays until revoked; after a revocation, a new choice needs IRS approval for 5 years | Facts T11 (ESTIMATED, 2), T12 (ESTIMATED, 2), T13 (read from the 2026 form itself) |
| Last year's total tax | Form 1040 total tax line | Telling the user how much to pay during the year to avoid a penalty (100% of last year's tax, 110% above a set income) | Fact T14, SOURCED (3 of 10) |
| Overpayment applied to next year | Form 1040 line for the amount applied to next year's estimated tax | Counted as a payment next year | Fact T15, ESTIMATED (1) |
| Forms present last year that ZimplyTax does not handle | The form list of an imported return | A warning at the start (1.2) | Not a figure |

### 3.3 Review before use: never silent
- **One screen, "Check what I remember from 2026".** Each carried item shows its value, where it came
  from ("your ZimplyTax file", "PDF page 2, line 24", "photo 1"), and three buttons: Keep, Change,
  Remove. A photo value also shows the cropped picture it was read from, as the W-2 confirm screen does.
- **Nothing is used until kept.** An item not yet kept stays blank in the interview. The engine
  receives only kept items. Each kept item records its source (`from: "backup" | "pdf" | "photo" |
  "typed"`) so the review screen before the forms can list "These came from last year" again.
- **Values from the app's own backup file** may be kept with one "Keep all of these" button after the
  full list is shown, because they are the user's own confirmed answers (owner choice 3). Values read
  from a PDF or a photo are always kept one by one.
- **Changed circumstances are asked first.** Before the list: "Did anything big change since last
  year: married, divorced, a child, moved, new job?" A yes opens the matching items for editing first.
- **The explain bubble** on each carried item: "You told me this last year. Things change. Check it is
  still true for 2027."
- **Never kept from any import:** names, Social Security numbers or ITINs, dates of birth, address,
  phone, email, bank account and routing numbers, employer numbers, signatures, preparer details, the
  IP PIN, and the file or photo itself. The reader returns only the allowlisted values in 3.1 and 3.2;
  everything else it saw is dropped with the Worker (5.3).

## 4. Storage
### 4.1 Same lock, same key model
- Kept years live inside the same encrypted record as today (`docs/storage.md`): IndexedDB
  `zimplytax`, store `vault`, record `answers`. No second database, no second key.
- The key model is the one of `docs/unlock-design.md` section 7: a random data key encrypts the
  content; the passcode slot (PBKDF2-SHA256, 600,000 rounds, 12 characters or more) and later up to 5
  passkey slots each wrap that data key. Prior years add no slot and no new secret.
- Nothing about prior years is ever written outside the ciphertext: no year list, no "has prior year"
  flag, no file name in clear.

### 4.2 Additive content change (schema 1 to 2)
The plain content inside the ciphertext is `{ schema: 1, savedAt, answers }` today. Schema 2 adds two
fields and removes none:
```text
{ schema: 2, savedAt, answers,                       // unchanged
  taxYear: 2026,                                     // new: the year `answers` belongs to
  prior: [ { taxYear: 2026, closedAt,                // new: at most N earlier years (owner choice 1)
             kept: { <stable answers of 3.1> },
             carry: { ftcByYear: [...], f2555: {...}, totalTax, appliedNextYear },
             absentForms: ["f1040sc", ...],
             source: "backup" | "pdf" | "photo" | "typed" } ] }
```
- `MIGRATIONS[1]` in `vault.js` adds `taxYear: 2026` and `prior: []`. Schema 1 saves and schema 1
  backup files open unchanged.
- `cleanAnswers` gets a sibling `cleanPrior`: plain objects only, at most N entries, `taxYear` an
  integer between 2020 and the current year, every key from an allowlist, every number finite and
  bounded, every string short and from an allowlist (state codes, form ids). Same refusal of
  `__proto__`, `constructor`, `prototype`.
- An older app that meets schema 2 refuses it with "This file is from a newer version" (existing
  `migrate` code). It never guesses and never overwrites.

### 4.3 Old code must not overwrite new data
Risk: a tab still running an older release, already unlocked, autosaves schema 1 content over a
schema 2 save and drops `prior`. The writer guard of slice ZT-U1 compares the envelope `v` only, which
does not change here. Therefore:
- ZT-U2 (envelope v2) adds the content schema as a clear field of the envelope, bound into the
  additional data of AES-GCM so it cannot be changed without detection. The writer guard then refuses
  to write over a record whose content schema is higher than its own.
- Slice ZT-PY2 (schema 2) ships only after ZT-U1 and ZT-U2 are live. It touches `vault.js` like ZT-U2,
  so the two are stacked, never parallel.
- The existing `zimplytax-vault` channel message makes other tabs lock before the first schema 2
  write, as in `docs/unlock-design.md` 7.5.

### 4.4 Updates never lose input
- The review screen counts as unsaved input (`dirty.js`): no automatic reload while it is open.
- An import that is half done is kept in memory only; reloading drops it, and the original file is
  still on the user's disk, so nothing the user typed is lost except the ticks on the review screen.
  The review screen keeps its ticks in the vault only after "Save".
- Storage changes are additive only (4.2); no field is renamed or removed.

### 4.5 Deletion that really deletes
- **"Delete 2026"** removes that entry from `prior` and writes the record again at once.
- **"Delete everything"** stays as today: the whole database is deleted, the key is dropped from
  memory, and other tabs lock (`screens/save.js`, `vault.deleteAll`).
- **The honest limit.** A browser keeps its storage in database files on disk; deleted data can stay
  in those files until the browser compacts them (fact P7). ZimplyTax cannot wipe the disk. What it
  guarantees: every byte it ever wrote is ciphertext under the user's passcode, and the passcode and
  keys are never written. So a leftover copy is as strong as the passcode, and with the device's own
  disk encryption (on by default on iPhone, FileVault on Mac) it is also locked while the device is
  off. Destroying the key is the accepted way to erase encrypted data: NIST calls it cryptographic erase
  (fact P7; NIST SP 800-88 Revision 2 of September 2025 replaced Revision 1). Chrome keeps IndexedDB in
  a log-style store where old records can be recovered until it compacts (fact P7, ESTIMATED), which is
  why the honest promise is about ciphertext, not about the disk.
- **What the app cannot delete:** backup files the user downloaded, PDFs and photos the user chose
  (they stay where the user keeps them), and the browser's own download list. The delete screen says
  so in one line.
- **During an import, no copy is made:** the file's bytes live only in the Worker that reads it; the
  Worker is ended after reading; no object URL outlives the review screen (`URL.revokeObjectURL`);
  nothing goes to Cache Storage, `localStorage` or `sessionStorage`; the service worker never sees
  the file (it is not a network request).

## 5. Threat model in plain words
### 5.1 Table
| Threat | Protected | Not protected |
|---|---|---|
| **Shared computer** (someone uses the same browser later) | Saved years are locked by the passcode. The app locks after a time in the background (unlock decision 4). The app keeps no copy of the chosen file | The PDF or photo the user chose stays in their Downloads or Photos; the app cannot delete it and says so. A screen left unlocked is open |
| **Stolen or lost device** | The device lock, then the ZimplyTax passcode. A thief who copies the storage must guess the passcode, and each guess costs 600,000 rounds of PBKDF2. No key is stored | A short or reused passcode. A device taken while unlocked with ZimplyTax open |
| **Malicious file** (a PDF made to attack readers) | Read in a Worker with no page access, a size cap, a page cap and a time limit (5.3); no PDF script runs; no PDF content is put into the page as HTML; only allowlisted numbers and codes come back, checked again in the page; the CSP stops the Worker and the page from sending anything out with `fetch` | A flaw in the browser itself. A flaw in the reader library could still lie about numbers, which the review screen shows before use |
| **Browser add-on** (extension) that may read all websites | Nothing in a web page can stop it (fact P6). The app tells the user to use a browser profile or window without add-ons for taxes | Everything shown or typed in ZimplyTax while it is unlocked |
| **Lost passcode** | A passkey slot, once the unlock design ships, can open the save and set a new passcode. Prior-year values can be read again from last year's PDF, transcript or photo | Without a passkey and without last year's documents, saved years are gone. No company can reset it, by design |
| **Copycat website** asking for last year's return | Real ZimplyTax only reads files on the device; a copycat has no saved data | A user who opens a fake site and gives it a file. The app's pages say the only address is zimplytax.com |
| **Poisoned library update** | Every library file is pinned by SHA-256 and checked in CI; no CDN; loaded only when used | A pinned version that already had a hidden flaw (5.3 limits the harm) |

### 5.2 Leaving through navigation
The CSP stops `fetch` and similar calls, but it does not stop a script in the page from changing the
page address and putting data in it (ESTIMATED: the CSP rule that would have covered this,
`navigate-to`, was dropped from the CSP drafts; not confirmed by 3 sources in this slice). This is why
the reader runs in a Worker, which cannot change the page address, and why only allowlisted values
come back from it.

### 5.3 How a file is read (all readers)
1. Check the first bytes: `%PDF-`, JPEG, PNG, or a ZimplyTax envelope (`{"app":"zimplytax"`). Anything
   else: "This is not a file I can read."
2. Caps before reading: at most 20 MB, at most 40 pages, at most 60 seconds (ESTIMATED limits, set from
   real returns in the slice; a full 1040 with schedules is well under 40 pages). A small PDF can
   expand to gigabytes when unpacked (fact P4) and a Worker has no memory limit of its own (fact P8),
   so the time limit and `terminate()` are the real stop, not the file size.
3. Start a dedicated Worker from a same-origin file, pass the bytes to it (transferred, not copied),
   and end it with `terminate()` when it answers or the time is up (fact P8).
4. The Worker returns at most a small list `{ key, value, page, line }` where `key` is from the
   allowlist of 3.1 and 3.2. The page checks it again: numbers parsed strictly as whole dollars or
   cents and bounded; codes from fixed lists; anything else dropped.
5. pdf.js settings (if chosen): release 4.2.67 or later (fact P2), text only through
   `getTextContent()`, no viewer, no annotation layer, no scripting sandbox file shipped, no fonts or
   files fetched from anywhere but the same origin, no rendering into the page. The spike checks each
   of these under the real CSP before any build (fact P1 is ESTIMATED until then).
6. Text from a file is only ever shown with `textContent`, never `innerHTML`.
7. Password-protected or broken PDFs: a plain message, never a crash, never a retry loop.

### 5.4 What is not in scope
A compromised operating system or browser; someone watching the screen; the user's own copies of
files. The app says these plainly on the privacy screen.

## 6. Leaders studied, and what is taken from each
Fact numbers refer to section 7. A leader's public practice is a reference for design, not legal advice.

### 6.1 Tax products: carry-forward (TurboTax, H&R Block, TaxAct, FreeTaxUSA, Credit Karma)
What they do:
- All four large products accept a PDF of last year's Form 1040 made by another product (fact T1). A
  returning customer of the same product gets last year carried over automatically (fact T4).
- They disagree about scans: H&R Block accepts a scanned paper return, TurboTax says a scan may not be
  accepted, TaxAct needs a PDF with a text layer (fact T2). Reading text from a real PDF works; reading
  pictures is the weak path.
- What comes across is the basics: name, address, dependents, filing status, last year's income figures.
  No vendor page read says that carryovers (foreign tax credit, capital loss) come across from another
  product's PDF; one vendor says such an import brings "limited information" (fact T3).
- They show what was imported before going on (H&R Block "View Summary"), and Credit Karma tells users to
  check every pre-filled field (fact T4). Two of them overwrite what the user already typed (fact T4).
- None of the pages read says whether the PDF is uploaded to the vendor's servers (fact T5). Online
  products are server products by nature.

Taken: last year's 1040 PDF from any product as a source (rows D and E of 1.3); text first, pictures
second; a review screen of everything imported. Done differently: the file stays on the device; an import
never overwrites typed answers (it fills only empty ones, and the review screen shows any clash); the
carry numbers that the products leave out (foreign tax by year, Form 2555 history) are the ones this
app asks for most clearly, because they matter most for a US person abroad.

### 6.2 Password managers: a local locked vault (Bitwarden, 1Password, KeePassXC)
What they do:
- Bitwarden encrypts on the device before anything leaves it. A key made from the master password
  protects a random key that encrypts the data, so a password change re-locks one key, not all data
  (fact L1). Its encrypted export is locked with a password; its plain exports carry a warning to delete
  them after use (fact L1).
- Bitwarden's vault timeout "locks" by default (data stays, unlock again) or "logs out" (data removed);
  a "never" setting keeps the key on the device unprotected (fact L2).
- 1Password adds a second secret, the Secret Key, that the company never holds and cannot recover
  (fact L3).
- KeePassXC keeps the whole vault as one encrypted file the user owns and backs up (fact L7).

Taken: the random data key wrapped by a passcode key (already the plan in `docs/unlock-design.md`); the
locked export file as the portable copy across years (the backup file); lock on idle; a plain warning that
nobody can recover a lost passcode. Not taken: a "never lock" setting; a plain-text export.

### 6.3 Signal: keep almost nothing
What it does:
- Signal's published answers to court orders show it could hand over only the time an account was made
  and the time it last connected (fact L4). Holding nothing is its protection.
- Signal Desktop stored the key for its local database in a plain file next to the database (reported in
  2018 and again in 2024); the fix moved the key into the system keychain (fact L5). Signal's position: an
  app cannot fully protect against a fully compromised device (fact L5).
- Signal's 2025 secure backups use a 64-character recovery key made on the device; Signal cannot recover
  it, and losing it means the backup cannot be read (fact L6).

Taken: keep only the allowlisted values, never the document or identity data (3.3); never store a key
beside the data (the passcode is never stored; a passkey slot keeps its secret in the authenticator);
say plainly that a compromised device or browser add-on is out of reach (5.1, 5.4); one tap deletes a
year or everything (4.5).

## 7. Facts this design rests on
Bar: the owner's rule of 2026-12-08 asks for 10 independent sources per figure; the older rule asks
for at least 3. Status here: **SOURCED** means 3 or more independent organisations agree (the count
is given, "of 10"), **ESTIMATED** means fewer, with the reason. No fact below reaches 10. None of them
is a tax figure that ships: carry rules T10 to T15 go into `docs/tax-rules-2026.md` and the engine
only after they reach the owner's bar (slice ZT-PY4). Sources marked (snippet) were seen in a search
result, not read in full. Research done 2026-12-08 by three read-only research passes, checked here.

| # | Fact | Status |
|---|---|---|
| T1 | TurboTax Online, H&R Block, TaxAct and FreeTaxUSA accept a PDF of last year's Form 1040 made by another product | SOURCED, 4 of 10 (two pages read, TaxAct and FreeTaxUSA from snippets) [S1-S4] |
| T2 | Scanned returns: H&R Block accepts a scanned PDF; TurboTax says a scan may not be accepted; TaxAct needs a PDF with text, under 500 KB | SOURCED, 3 of 10 (vendors differ, which is the point) [S1-S3] |
| T3 | Carryovers (losses, foreign tax credit) do not reliably come across from another product's PDF; TaxAct calls it "limited information" | ESTIMATED, 2 (a community post and one vendor) [S3, S5] |
| T4 | Products show what was imported (H&R Block "View Summary"); Credit Karma says to check every pre-filled field; TurboTax and TaxAct imports overwrite entered data; same-product returning users get last year carried automatically | SOURCED, 4 of 10 [S1-S3, S6] |
| T5 | No vendor page read says whether the PDF is uploaded and kept | ESTIMATED: absence in 2 pages, not a statement [S1, S3] |
| T6 | The IRS return transcript shows most line items of the original return with its forms and schedules, omits later changes, and is not a copy of the return | SOURCED, 3 of 10 [S7, S8, S6, S9] |
| T7 | Transcripts mask identity data (SSN and account numbers show the last 4 digits, names the first 4 characters, street address the first 6) and show money amounts in full | ESTIMATED, 2 organisations with a link (IRS, Intuit); a TaxSlayer page agreed by snippet, no URL recorded [S10, S11, S12] |
| T8 | Return transcripts cover the current year and 3 earlier years | ESTIMATED, 2 (one search summary said a different number) [S7, S8] |
| T9 | The online transcript can be downloaded; whether as a PDF with selectable text is not stated | ESTIMATED, 1 [S13] |
| T10 | Unused foreign tax carries back 1 year and forward 10; Schedule B (Form 1116) reconciles the carryover; the carryover enters Form 1116 line 10 | SOURCED, 2 read (IRS: S14, S15) plus TaxSlayer by snippet with a link (S17): 3 of 10; Thomson Reuters and MyExpatTaxes agreed by snippet, no URL recorded [S16, S18] |
| T11 | The choice to exclude foreign earned income stays in effect for later years until revoked | ESTIMATED, 2 organisations with a link (IRS, Cornell LII); MyExpatTaxes agreed by snippet, no URL recorded [S19, S20, S21] |
| T12 | After a revocation, the same choice cannot be made again for 5 tax years without IRS approval | ESTIMATED, 2 organisations (IRS and Cornell LII, which republishes the regulation), all consistent [S19, S20, S22] |
| T13 | Form 2555 lines 6a to 6d ask for the last year Form 2555 or 2555-EZ was filed, and whether and when an exclusion was revoked | Read from the form itself, `site/forms/2026/f2555.pdf` page 1 (primary, 1 source) [S23] |
| T14 | Estimated tax safe harbor: pay the smaller of 90% of this year's tax or 100% of last year's (110% if last year's AGI was over $150,000, $75,000 married filing separately) | SOURCED, 3 of 10 with links (IRS S24 and S25 read, Cornell LII S26 by snippet, Credit Karma S6); Thomson Reuters agreed by snippet, no URL recorded [S27] |
| T15 | An overpayment can be applied to next year's estimated tax; on a timely return it counts as paid on April 15 | ESTIMATED, 1 [S25] |
| L1 | Bitwarden encrypts on the device; a password-derived key protects a random key that encrypts the data; it offers a password-locked export and warns that plain exports should be deleted after use | ESTIMATED, 1 to 2 (vendor pages, one snippet from ghacks) [S28, S29, S30] |
| L2 | Bitwarden vault timeout locks (data stays) or logs out (data removed); "never" leaves the key on the device unprotected | ESTIMATED, 1 (vendor) [S31] |
| L3 | 1Password's Secret Key and account password together unlock; 1Password keeps no copy and cannot recover it | ESTIMATED, 1 (vendor) [S32] |
| L4 | Signal's published answers to court orders contained only account creation time and last connection time | ESTIMATED, 1 read with a link (Signal); Malwarebytes and ACLU agreed by snippet, no URL recorded [S33, S34, S35] |
| L5 | Signal Desktop kept its database key in a plain file beside the database (2018, 2024); the 2024 fix uses the system keychain; Signal says no app can fully protect a compromised device | SOURCED, 4 for the key and the fix; the quote is 1 [S36, S37, S38, S39] |
| L6 | Signal secure backups (2025) use a 64-character recovery key made on the device that Signal cannot recover | ESTIMATED, 2 with links (Signal read, Freedom of the Press Foundation by snippet); BleepingComputer agreed by snippet, no URL recorded [S40, S41, S42] |
| L7 | KeePassXC keeps the vault as one encrypted file the user owns and backs up | ESTIMATED, 0 read: the guide sections were not reached; widely known [S43] |
| P1 | pdf.js 6.5.438 (2026-11-01), Apache-2.0; sizes as in 2.1; ships optional WebAssembly; its built files no longer contain the `isEvalSupported` option or `new Function` | ESTIMATED, 1 (measured from the npm package; not run under this CSP) [S44] |
| P2 | CVE-2024-4367: pdf.js up to 4.1.392 ran code from a crafted font through the Function constructor; fixed in 4.2.67; a CSP without eval blocks it | SOURCED, 3 [S45, S46, S47] |
| P3 | pdf-lib's last release is 1.17.1 (2021-11-06), MIT; no advisory found for it | ESTIMATED, 2 (npm, GitHub) for the date; the "no advisory" part is also ESTIMATED [S48, S49] |
| P4 | A small compressed PDF stream can expand to gigabytes (decompression bomb) | SOURCED, 3 (snippets) [S50, S51, S52] |
| P5 | Files chosen with the File API are read inside the page; sending them anywhere needs a separate network call | SOURCED, 3 (paraphrase; none says it in one sentence) [S53, S54, S55] |
| P6 | Browser add-ons with access to a site read and change its page; a hijacked add-on update (Cyberhaven, December 2024) read data from pages | Page access: ESTIMATED, 2 (Google, Mozilla). Incident: SOURCED, 3 with links (TechCrunch, Security Affairs, Island, by snippet) [S56, S57, S58, S59, S60] |
| P7 | Cryptographic erase: destroying the key makes the data unrecoverable (NIST; SP 800-88 Rev. 2 of September 2025 replaced Rev. 1); Chrome's IndexedDB store can keep old records until compaction | ESTIMATED: NIST is 1 organisation (the defining one); the Chrome part is from forensic sources by snippet and not tested [S61, S62, S63, S64] |
| P8 | `Worker.terminate()` stops a dedicated Worker at once; there is no standard memory limit for a Worker | ESTIMATED, 1 with a link (MDN); W3Schools and the workerpool README agreed, no URL recorded [S65, S66, S67]; the memory part ESTIMATED |
| P9 | A page CSP does not stop a script from navigating the page to another address (the `navigate-to` rule was dropped) | ESTIMATED, 0 sources read in this slice |

## 8. Build slices
In `docs/PLAN.md`, section "Last year's forms (ZT-PY)".

## 9. Choices for the owner
Written to `reports/owner-desk-2026-12-08.md`, section "ZimplyTax ZT-PRIOR". Legal points for the
consultation at the end, listed without a view:
- L-PY1: keeping several years of a person's tax answers on their own device: any duty for the app
  (notice, how long to keep)?
- L-PY2: reading PDFs made by other tax programs or downloaded from the IRS: any limit in those
  programs' terms?
- L-PY3: the wording of responsibility when a user keeps a value the app carried from last year.
- L-PY4: on a joint return, one spouse's device keeps the other spouse's answers: anything needed
  from the other spouse?
- L-PY5 (from Part A): whether 10 independent sources per figure can stand in for a professional
  review.

## 10. Sources
Read or seen 2026-12-08. (snippet) means seen in a search result only.
- S1 TurboTax: https://ttlc.intuit.com/turbotax-support/en-us/help-article/import-export-data-files/transfer-last-year-return-turbotax-online/L279eUvY2_US_en_US
- S2 H&R Block: https://resource-center.hrblock.com/support/software/while-filing-software-return/import-last-years-tax-return/
- S3 TaxAct (snippet): https://www.taxact.com/support/933
- S4 FreeTaxUSA (snippet): https://www.freetaxusa.com/answer/6257/How-do-I-make-the-most-out-of-importing-my-2024-return/
- S5 Intuit community post on losses not carried from a PDF (snippet, no URL recorded)
- S6 Credit Karma: https://www.creditkarma.com/tax/library/free-filing/can-free-tax-software-import-last-years-return-from-another-provider/ and (snippet) https://www.creditkarma.com/tax/library/tax-filing-basics/what-is-tax-transcript/
- S7 IRS, transcript types: https://www.irs.gov/individuals/transcript-types-and-ways-to-order-them
- S8 IRS newsroom: https://www.irs.gov/newsroom/tax-transcripts-know-the-different-types-and-how-to-get-them
- S9 FreshBooks (snippet): https://www.freshbooks.com/hub/taxes/what-is-a-tax-transcript
- S10 IRS, about transcripts: https://www.irs.gov/individuals/about-tax-transcripts
- S11 Intuit ProConnect: https://accountants.intuit.com/taxprocenter/tax-law-and-news/tax-transcripts-get-a-makeover/
- S12 TaxSlayer support page on transcripts (snippet, no URL recorded)
- S13 IRS Get Transcript: https://www.irs.gov/individuals/get-transcript
- S14 IRS Instructions for Form 1116: https://www.irs.gov/instructions/i1116
- S15 IRS Publication 514: https://www.irs.gov/publications/p514
- S16 Thomson Reuters UltraTax help (snippet, no URL recorded)
- S17 TaxSlayer (snippet): https://support.taxslayer.com/hc/en-us/articles/360015712132
- S18 MyExpatTaxes (snippet, no URL recorded)
- S19 IRS Instructions for Form 2555: https://www.irs.gov/instructions/i2555
- S20 26 CFR 1.911-7, Cornell LII: https://www.law.cornell.edu/cfr/text/26/1.911-7
- S21 MyExpatTaxes (snippet, no URL recorded)
- S22 IRS Publication 54: https://www.irs.gov/publications/p54
- S23 Form 2555 in this repository: `site/forms/2026/f2555.pdf` (from irs.gov, SHA-256 in `docs/PLAN.md`)
- S24 IRS Instructions for Form 2210: https://www.irs.gov/instructions/i2210
- S25 IRS Publication 505: https://www.irs.gov/publications/p505
- S26 26 U.S.C. 6654, Cornell LII (snippet): https://www.law.cornell.edu/uscode/text/26/6654
- S27 Thomson Reuters UltraTax help (snippet, no URL recorded)
- S28 Bitwarden encryption: https://bitwarden.com/help/what-encryption-is-used/
- S29 Bitwarden export: https://bitwarden.com/help/export-your-data/
- S30 Bitwarden KDF (snippet): https://bitwarden.com/help/kdf-algorithms/ and ghacks.net (snippet)
- S31 Bitwarden vault timeout: https://bitwarden.com/help/vault-timeout/
- S32 1Password Secret Key: https://support.1password.com/secret-key-security/
- S33 Signal, government requests: https://signal.org/bigbrother/
- S34 Malwarebytes on the 2021 Signal subpoena (snippet, no URL recorded)
- S35 ACLU on the Signal gag order (snippet, no URL recorded)
- S36 BleepingComputer: https://www.bleepingcomputer.com/news/security/signal-downplays-encryption-key-flaw-fixes-it-after-x-drama/
- S37 Security Affairs, 2018 (snippet): https://securityaffairs.com/77340
- S38 9to5Mac (snippet): https://9to5mac.com/2024/07/12/signal-encryption-key-vulnerability/
- S39 Signal Desktop pull request 6849 (snippet): https://github.com/signalapp/Signal-Desktop/pull/6849
- S40 Signal blog: https://signal.org/blog/introducing-secure-backups/
- S41 Freedom of the Press Foundation (snippet): https://freedom.press/digisec/blog/signals-new-secure-backup-feature/
- S42 BleepingComputer on secure backups, 2025 (snippet, no URL recorded)
- S43 KeePassXC user guide (table of contents only): https://keepassxc.org/docs/KeePassXC_UserGuide
- S44 npm registry, pdfjs-dist: https://registry.npmjs.org/pdfjs-dist/latest (package 6.5.438 measured)
- S45 GitHub advisory: https://github.com/advisories/GHSA-wgrm-67xf-hhpq
- S46 Codean Labs: https://codeanlabs.com/blog/research/cve-2024-4367-arbitrary-js-execution-in-pdf-js/
- S47 Mozilla advisory: https://www.mozilla.org/en-US/security/advisories/mfsa2024-21/
- S48 npm registry, pdf-lib: https://registry.npmjs.org/pdf-lib/latest
- S49 GitHub, pdf-lib: https://github.com/Hopding/pdf-lib
- S50 Black Hat USA 2020, Mueller (snippet): https://i.blackhat.com/USA-20/Thursday/us-20-Mueller-Portable-Document-Flaws-101.pdf
- S51 GitLab advisory (snippet): https://advisories.gitlab.com/npm/@pdfme/pdf-lib/GHSA-vrqm-gvq7-rrwh/
- S52 Wiz (snippet): https://www.wiz.io/vulnerability-database/cve/ghsa-vrqm-gvq7-rrwh
- S53 MDN: https://developer.mozilla.org/en-US/docs/Web/API/File_API/Using_files_from_web_applications
- S54 web.dev: https://web.dev/articles/read-files
- S55 W3C File API: https://www.w3.org/TR/FileAPI/
- S56 Chrome content scripts: https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
- S57 MDN content scripts: https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Content_scripts
- S58 TechCrunch on Cyberhaven (snippet): https://techcrunch.com/2024/12/27/cyberhaven-says-it-was-hacked-to-publish-a-malicious-update-to-its-chrome-extension/
- S59 Security Affairs (snippet): https://securityaffairs.com/172491/uncategorized/chrome-browser-extensions-compromise.html
- S60 Island and SecurityWeek (snippets): https://www.island.io/info/cyberhaven-and-extension-takeover-incident
- S61 NIST glossary, cryptographic erase: https://csrc.nist.gov/glossary/term/cryptographic_erase
- S62 NIST SP 800-88 Rev. 2: https://csrc.nist.gov/pubs/sp/800/88/r2/final
- S63 MDN deleteDatabase: https://developer.mozilla.org/en-US/docs/Web/API/IDBFactory/deleteDatabase
- S64 Forensic sources on Chrome IndexedDB (snippets): DFRWS (Jeong, Lee, Park); https://github.com/dg-ghub/ccl_chrome_indexeddb
- S65 MDN Worker.terminate: https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate
- S66 W3Schools Web Workers (no URL recorded)
- S67 workerpool README (no URL recorded)
