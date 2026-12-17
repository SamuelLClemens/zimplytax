# Saving answers (slice T8)

Saving is opt-in. Nothing is written until the person chooses a passcode on `#/save`.

## What is stored
- IndexedDB database `zimplytax` (version 1), object store `vault`, one record under key `answers`.
- The record is an envelope: `{ app: "zimplytax", v: 1, kdf: "PBKDF2-SHA256", iter, salt, iv, ct }`.
  Only the envelope is stored. The passcode and the derived key are never written anywhere; the key
  (non-extractable) lives in memory for the visit so autosave can re-encrypt without asking again.
- Plain content inside the ciphertext: `{ schema: 1, savedAt, answers }`.

## Crypto (`site/js/lib/crypto.js`, WebCrypto only)
- PBKDF2-HMAC-SHA256, 600,000 iterations (OWASP 2023 guidance), 16-byte random salt, to AES-256-GCM.
- Fresh random 12-byte nonce on every encryption. Additional data binds the format and iteration count
  (`zimplytax:v1:<iter>`).
- A file asking for fewer than 100,000 or more than 2,000,000 iterations is refused before any work.
- A wrong passcode and a changed file give the same answer ("bad"), so the screen cannot be used to
  tell them apart.

## Rules the code keeps
- Restored data goes through `cleanAnswers`: plain objects only, bounded depth and size, key names
  `[A-Za-z][A-Za-z0-9_]*`, and `__proto__`, `constructor`, `prototype` refused (no prototype pollution).
- Migrations are additive: `MIGRATIONS[n]` in `vault.js` turns schema n into n+1; a newer schema is
  refused, never guessed at.
- Opening a backup file never starts saving: it does not unlock the vault, so autosave stays off.
- Autosave (`js/lib/saved.js`) runs only after a save or unlock in this visit.
- A queued write uses the key that is open when its turn comes. An autosave during a passcode change therefore uses
  the new key, and one that waits behind a lock or a delete stores nothing.
- The browser asks before a reload or a closed tab while answers on screen are not in the saved copy, or while a field
  holds text that was not sent (`js/lib/leave.js`). It only asks after the person has touched the page, and Safari on a
  phone may not ask at all. The listener is attached only while something is at risk.
- To say "your earlier answers were not kept" after such a reload, the tab's own history entry holds one yes or no
  (`history.state.ztUnsaved`), yes only when answers were unsaved. Never an answer, and nothing in `sessionStorage` or `localStorage`.
- "Save and continue later" keeps the valid values typed on the page in memory and opens `#/save?back=<question id>`.
  The save screen accepts only an id that exists in the question graph.
- "Delete everything" deletes the whole database, empties the answers on screen and drops the key.
- Looking for a save never creates the database (`idb.js` checks `indexedDB.databases()` first).

## Tests
- `python3 -I scripts/verify_keep.py site OUT` (CI, 375 px): the reload question, the sentence after it, the save link
  on every question page, and the passcode change with an autosave running.
- `node scripts/test_store.js` (CI): round trip, wrong passcode, every envelope field tampered,
  hostile files, export and import on a fresh store, delete. Plain `jsc -m` has no WebCrypto and runs
  only the pure cases.
- `python3 -I scripts/verify_store.py . OUT` (this machine, needs the tool sandbox off): the same
  cases inside headless Chrome plus the real screens at 375 and 1440 px and a net log.
