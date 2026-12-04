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
- "Delete everything" deletes the whole database, empties the answers on screen and drops the key.
- Looking for a save never creates the database (`idb.js` checks `indexedDB.databases()` first).

## Tests
- `node scripts/test_store.js` (CI): round trip, wrong passcode, every envelope field tampered,
  hostile files, export and import on a fresh store, delete. Plain `jsc -m` has no WebCrypto and runs
  only the pure cases.
- `python3 -I scripts/verify_store.py . OUT` (this machine, needs the tool sandbox off): the same
  cases inside headless Chrome plus the real screens at 375 and 1440 px and a net log.
