# Unlock with Face ID, fingerprint or passcode: design (slice ZT-UNLOCK)

Status: DESIGN ONLY, 2026-12-08. No code changed in this slice. Build slices are in `docs/PLAN.md`
under "Unlock with a passkey (ZT-U)". Owner decisions needed are on the owner desk
(`reports/owner-desk-2026-12-08.md`, section "ZimplyTax ZT-UNLOCK").

## In plain words (for the owner)
- Today your saved answers are locked with a passcode only. Every time you open them you type it.
- The plan: after you have saved with your passcode, the app offers "Next time, open with Face ID
  or fingerprint". If you say yes, your phone or computer makes a passkey for ZimplyTax. From then
  on you open your answers with a glance or a touch, the same way you unlock the phone.
- The passcode never goes away. It is the spare key. If the passkey is deleted, if you open the
  app in a browser that cannot do this, or if Face ID fails, you type the passcode as today.
- Nothing leaves your device. The passkey only unlocks a key that is kept, locked, on the device.
- It only appears where the browser can really do it safely. Where it cannot, the app does not
  pretend: it asks for the passcode as today.
- One honest trade: anyone who holds your unlocked phone AND knows your phone's own passcode could
  open your saved answers this way. Today they would also need your ZimplyTax passcode. That is
  decision 1 on the owner desk.

## Owner idea and where this design departs from the reading
Owner's words (2026-12-08): "use passcode, face idea or what ever is the easiest for the user and
the most secure as possible for all the most sesetive info". The week master read this as: unlock
with the device's own Face ID, fingerprint or device passcode where the device offers it, with a
strong passcode (at least 12 characters) as the fallback.

This design keeps that reading, with four departures:
1. **The passcode is mandatory, not only a fallback.** Every vault keeps a passcode slot. A passkey
   is an added, optional way in. Reason: with no server, the passcode is the only recovery when a
   passkey is deleted, when a browser lacks the feature, and for the backup file. Every leader
   studied keeps a non-passkey path (section 3).
2. **"Where the device offers it" becomes "where the browser offers PRF".** A phone can have Face ID
   while its browser cannot turn a passkey into a key (section 4). There the app offers nothing
   extra. It never shows a Face ID prompt that does not really protect the data (section 6, option C).
3. **The device passcode comes with the package and cannot be switched off.** A web page can ask
   for "user verification", and the phone decides whether that is a face, a finger or the phone's
   own PIN. The page cannot demand a face only (section 4, fact F15). This is the trade above.
4. **A Home Screen install is a separate place.** On iPhone the installed app keeps its own storage,
   so a save made in a Safari tab is not visible in the installed app (fact F9). Each place gets its
   own vault and its own "use Face ID" step; the backup file moves answers between them.

## 1. How the vault works today (read from the code at c28a4bd)
Files: `site/js/lib/crypto.js`, `site/js/lib/vault.js`, `site/js/lib/idb.js`, `site/js/lib/saved.js`,
`site/js/screens/save.js`. `docs/storage.md` agrees with the code.

- **One key, made from the passcode.** `crypto.js` turns the passcode (NFKC-normalised) into an
  AES-256-GCM key with PBKDF2-HMAC-SHA256, 600,000 rounds and a 16-byte random salt (`deriveKey`,
  `newSession`). The key is non-extractable and lives only in memory for the visit.
- **There is no separate data key.** The answers are encrypted directly with the passcode key. A
  second way in is therefore impossible without a format change: there is no key a passkey could
  wrap.
- **The envelope** (`seal`): `{ app: "zimplytax", v: 1, kdf: "PBKDF2-SHA256", iter, salt, iv, ct }`,
  a fresh 12-byte nonce per save, additional data `zimplytax:v1:<iter>`. `parseEnvelope` refuses
  any other `v`; a higher `v` gives the error "newer".
- **Where it lives** (`idb.js`): IndexedDB database `zimplytax`, store `vault`, one record `answers`.
  "Delete everything" deletes the whole database.
- **Autosave** (`saved.js`): after a save or an unlock in this visit, every change is re-encrypted
  400 ms later with the key in memory. Lock forgets the key. A `BroadcastChannel` (`zimplytax-vault`)
  message `{ type: "wiped" }` makes other tabs drop their key and stop autosave.
- **Backup file** (`exportText`, `importText`): a fresh v1 envelope under a passcode typed for the
  file. Opening a backup never unlocks the vault, so it never starts autosave.
- **Passcode rule** (`checkPasscode`): at least `MIN_PASSCODE` characters; 8 at c28a4bd, raised to 12
  by slice ZT-P12 (owner decision 2026-12-08), built in parallel with this design.
- **No recovery.** The save screen says "I cannot reset the passcode. If you forget it, delete the
  save and start again."
- **Headers** (`site/_headers`): `connect-src 'self'`; no rule touches WebAuthn. `Permissions-Policy`
  turns off camera, microphone, geolocation, payment and usb and does not name the WebAuthn features,
  whose default is the page itself (fact F14).

Found in passing (not part of unlock, written into `docs/PLAN.md` so it is not lost): a save made in
a Safari tab on iPhone or Mac can be deleted by Safari after 7 days of Safari use without a visit
(fact F10). The app does not warn about this today and does not call `navigator.storage.persist()`.

## 2. Terms
- **Passkey**: a key pair the device makes for one website. The private half stays in the device's
  secure hardware or in the person's own password manager (iCloud Keychain, Google Password Manager).
  Using it needs a face, finger or device PIN. It works only on the website it was made for.
- **WebAuthn**: the browser feature that makes and uses passkeys (`navigator.credentials`).
- **PRF extension**: a WebAuthn add-on. The passkey turns a value the site gives (a "salt") into a
  secret 32-byte answer. Same passkey and same salt give the same answer; nobody without the passkey
  can compute it. That answer can become an encryption key. Under the hood it is CTAP2 `hmac-secret`.
- **Data key (DEK)**: a random 256-bit key that encrypts the answers. **Wrapping key (KEK)**: a key
  that encrypts the data key. Each way in (passcode, each passkey) has its own KEK and its own
  wrapped copy of the same data key. This is called a key slot.

## 3. Leaders studied, and what is taken from each
| Leader | What they do | Fallback and recovery | Taken for ZimplyTax |
|---|---|---|---|
| Bitwarden | "Log in with passkeys" with encryption: the PRF answer decrypts a key that decrypts the vault key. Only where browser and authenticator both do PRF; up to 5 passkeys [S6][S7][S4] | The master password stays; without PRF you type it [S6] | The whole shape: PRF answer wraps a key that unwraps the data key; up to 5 passkeys; an honest "not supported here" state; master secret always kept |
| 1Password | Passkey unlock keeps a separate device key that encrypts account data; PRF described as a possible future [S17][S18] | Recovery codes, trusted devices [S17] | A recovery path must exist before the passkey path ships |
| Dashlane | Passwordless accounts use device keys plus biometrics or PIN [S19] | A recovery key made in advance [S19] | Tell people plainly what happens if they lose the device |
| Apple iCloud Keychain, Google Password Manager | Passkeys sync end-to-end encrypted [S22][S23][S46] | Escrow guarded by a device passcode with a small guess limit [S21][S22] | Synced passkeys are acceptable: the provider cannot read them, and no tax data is in them |
| Native banking and password apps | Key in the Secure Enclave or Android Keystore, released only after a biometric check; device PIN allowed as fallback [S20][S21] | PIN or password; Face ID "does not replace" the passcode [S21] | A web page cannot use the Keystore or Secure Enclave directly; WebAuthn PRF is the web's way to the same hardware. Also taken: lock when the app is left (section 7.6) |
| PayPal and other web sign-in | Passkeys for sign-in, checked by their server [S24] | Password or one-time code | Not usable here: ZimplyTax has no server, so a sign-in check proves nothing (section 6, option C) |
| Yubico, W3C explainer, Corbado | Use envelope encryption: one data key, one wrapped copy per authenticator [S15][S16][S4] | "A robust recovery strategy is non-negotiable" [S16] | Slot design (section 7) and "build recovery before the feature" |

Each row describes the leader mostly from that leader's own pages (Dashlane and PayPal one source
each, 1Password two of its own), so the descriptions of what each leader does are ESTIMATED by the
three-source rule. Nothing in the design depends on one leader's details; the design rests on the
facts in section 4.

Not found: a public source on how a specific bank's app limits failed attempts. Left out.

## 4. Facts this design rests on
Rule: a fact counts as SOURCED with at least 3 independent sources that agree. Otherwise it is
ESTIMATED, with the reasoning. Sources are listed in section 12. Checked 2026-12-08.

| # | Fact | Sources | Status |
|---|---|---|---|
| F1 | Safari 18 (iOS 18, iPadOS 18, macOS 15, released 2024-09-16) added the WebAuthn PRF extension, working with iCloud Keychain passkeys | S1, S2, S3, S4 | SOURCED |
| F2 | Early Safari 18 builds had PRF bugs: empty PRF in the cross-device (QR code) flow, data-loss bugs said fixed in 18.4 | S4, S8 | ESTIMATED: two sources; the build must test on current iOS and use a cross-device flow never |
| F3 | Chromium browsers (Chrome, Edge) ship PRF on desktop and Android; Bitwarden's PRF unlock works there | S5, S6, S7, S4 | SOURCED. First milestone 116: ESTIMATED (S4 and user reports only; chromestatus page not readable) |
| F4 | Google Password Manager passkeys on Android return PRF | S4, S9; S5 warns "some passkey providers on Android 14 may not support it" | ESTIMATED: two sources agree; the build must detect, not assume |
| F5 | Windows Hello returns PRF only after the February 2026 update on Windows 11 24H2 or 25H2, with Chrome or Edge 147 or later; Windows 10 has known PRF issues | S4, S12, S6 (Windows 10 only) | ESTIMATED: two sources for the update |
| F6 | Firefox: PRF on desktop (Windows from 135, macOS from 139) and Android from 149 | S10, S11, S4 | ESTIMATED: sources disagree on desktop versions |
| F7 | Some passkey providers return PRF only on a later `get()`, not when the passkey is made; third-party managers on iOS may not return PRF at all | S13, S4 | ESTIMATED. The design does not depend on it: it always does a `get()` after `create()` |
| F8 | WebAuthn and PRF inside an iPhone Home Screen app (standalone mode) | S41 (reports of failures on iOS 18.6.2, not reproduced on iOS 26.2), S42 (vendor demo says it works), S40 (silent) | ESTIMATED, unknown. Slice ZT-U0 measures it on a real iPhone before anything is built |
| F9 | An iPhone Home Screen app has its own storage, separate from the Safari tab of the same site | S29, S25 | ESTIMATED: both from WebKit (primary, one organisation) |
| F10 | Safari deletes all script-written storage, IndexedDB included, after 7 days of Safari use without a visit to the site; Home Screen apps are exempt | S25, S26, S27 | ESTIMATED by the strict rule: three sources but two organisations (WebKit, MDN); WebKit is the primary source |
| F11 | `navigator.storage.persist()` asks the browser not to evict the site's data under storage pressure; Chrome and Safari decide without a prompt, Firefox asks the person | S27, S30, S28 | SOURCED. Whether it also lifts Safari's 7-day rule: unknown |
| F12 | A passkey is bound to its RP ID, which must equal the site's host or a registrable suffix of it. An RP ID of `zimpost.com` would let every `*.zimpost.com` page use the same passkey | S31, S32, S34 | SOURCED |
| F13 | Using one passkey on a different domain needs "Related Origin Requests", supported in Chrome and Safari, not Firefox | S33, S34, S1 | SOURCED |
| F14 | The `publickey-credentials-get` and `-create` permissions default to the page itself (`self`) | S35 | ESTIMATED: one organisation; harmless either way |
| F15 | `userVerification: "required"` makes the call fail if the device cannot verify the person; a device PIN or passcode can satisfy it when Face ID or Touch ID fails or is not set up | S31, S40, S47, S20 | SOURCED for "fails if not possible" and "PIN can satisfy it"; the exact retry count before the PIN appears: unknown |
| F16 | PRF needs the person's action (a face, finger or PIN) each time; a page cannot run it silently | S15, S31, S6 | SOURCED |
| F17 | Envelope encryption (one data key, one wrapped copy per authenticator) is the recommended way to use PRF, so several passkeys and a recovery secret can open the same data | S15, S16, S4, S6 | SOURCED |
| F18 | OWASP: Argon2id first choice; PBKDF2-HMAC-SHA256 at 600,000 rounds where Argon2id is not available | S36 | ESTIMATED: one organisation (the project already relies on it) |
| F19 | Browsers' WebCrypto has no Argon2 today; it is only proposed in a WICG draft that is not a W3C standard | S39, S38, S48 | SOURCED |
| F20 | HKDF, `wrapKey` and `unwrapKey` exist in WebCrypto in every current major browser | S39, S49 | ESTIMATED: one organisation's data (MDN); widely used, but the build adds a capability check |
| F21 | NIST SP 800-63B-4 (final, July 2025): a password used as the only factor must be at least 15 characters; 8 when it is one factor of several | S37 | ESTIMATED: one primary source |
| F22 | iCloud Keychain and Google Password Manager sync passkeys end-to-end encrypted, with recovery guarded by a device passcode or PIN | S22, S23, S46 | SOURCED |
| F23 | The Chrome DevTools virtual authenticator has a `hasPrf` option, so PRF can be tested in headless Chrome | S14 | ESTIMATED: the protocol definition itself, one source; slice ZT-U3 proves it by running |
| F24 | A site can read whether a passkey is synced (the backup flags BE and BS in the authenticator data) but cannot require a device-only passkey from iCloud Keychain or Google Password Manager | S32 | ESTIMATED: spec only; the build records the flags and shows them, it does not block on them |

What the facts mean in practice (ESTIMATED, from F1 to F8): on a current iPhone, iPad or Mac in
Safari, and on Android in Chrome with Google Password Manager, a passkey can unlock the vault. On
Windows it works only on an updated Windows 11 with a recent Chrome or Edge. Firefox is uneven. The
Home Screen app on iPhone is unknown until measured. The design therefore detects the feature
every time and never assumes it.

## 5. What must never happen
1. **Data loss.** No change may make saved answers unreadable. Concretely: the passcode slot is
   always present; a passkey slot is removed only after a successful unlock; a failed passkey never
   deletes or rewrites anything; old v1 saves and v1 backup files still open; migrations are
   additive (`MIGRATIONS` in `vault.js`); old code must not overwrite a newer save (section 7.5).
2. **A weaker key than today.** The answers stay under AES-256-GCM. The passcode slot keeps
   PBKDF2-SHA256 at 600,000 rounds or more and the 12-character minimum. The data key is 256 random
   bits from `crypto.getRandomValues`. The raw PRF answer is never used as a key directly (HKDF
   first). No unwrapped key is ever written to storage. No "remember me" key in IndexedDB.
3. **A secret leaving the device.** No new network call of any kind; `connect-src 'self'` and the
   `scripts/check.py` network guard stay. The data key, the PRF answer and the passcode exist only
   in memory. The only thing that may leave the device is the passkey itself, inside the person's
   own end-to-end encrypted password manager sync (F22), which holds no tax data (owner decision 2).
4. **A fake lock.** No Face ID prompt that the data does not depend on (option C below).
5. **A passkey that other sites can use.** The RP ID is the exact host (`zimplytax.zimpost.com`),
   never `zimpost.com` (F12).
6. **Personal data in the passkey.** The passkey's user name is "ZimplyTax saved answers" and its
   user id is 16 random bytes. No name, email or SSN goes into WebAuthn.

## 6. Options compared, and the threat table
- **A. Passcode only (today).**
- **B. Passcode slot plus PRF passkey slots (recommended).** The data key is wrapped once by the
  passcode key and once per passkey.
- **C. "Biometric gate" (rejected).** Keep a non-extractable key in IndexedDB and show a WebAuthn
  prompt before using it. With no server, nobody checks the WebAuthn answer: any script on the page,
  or anyone who copies the browser profile, uses the stored key without the prompt. It looks secure
  and is not.
- **D. largeBlob (rejected for now).** Store the data key inside the authenticator with the
  largeBlob extension. Support is uneven and sources conflict for iPhone and Android (ESTIMATED:
  research of 2026-12-08 found fewer than 3 agreeing sources), and the blob is readable by the site after any verified
  sign-in, so it adds nothing over B. Revisit only if PRF disappears somewhere largeBlob remains.

| Threat | A. Passcode only | B. Passcode + passkey | C. Biometric gate |
|---|---|---|---|
| A copy of the stored save is taken off the device (backup, malware, disk image) and guessed at offline | Protected only by passcode strength (PBKDF2, 600,000 rounds) | Passkey slot cannot be guessed (secret is in the device hardware or password manager); the passcode slot is still the weak point, so passcode strength still matters | Not protected: the key is in the copy |
| Someone holds the unlocked phone and knows the phone's PIN | Protected (also needs the ZimplyTax passcode) | NOT protected: the PIN satisfies the passkey (F15). Owner decision 1 | Not protected |
| Someone watches the ZimplyTax passcode being typed | Exposed at every unlock | Less exposed: the passcode is typed rarely | Exposed |
| A copycat website | Has no saved data (data is only on the device); a typed passcode alone opens nothing | Passkey does not work on another site (F12) | Same as A |
| Another page under `zimpost.com` | Cannot read this site's storage | Protected only because the RP ID is the exact host (section 5.5) | Same as A |
| Bad script running inside ZimplyTax (supply chain, injection) | Can read answers once unlocked; can capture the typed passcode | Can read answers once unlocked; can ask for a passkey prompt but needs the person's face or finger each time (F16). CSP and vendor hashes stay the defence | Uses the stored key with no prompt at all |
| Locked phone lost or stolen | Device lock plus passcode | Device lock plus Face ID or PIN; see the PIN row | Device lock only |
| Forgotten ZimplyTax passcode | Answers lost (delete and start again) | Passkey still opens them, then a new passcode can be set (section 7.4) | Depends on the gate |
| Passkey deleted, new phone without sync, or a browser without PRF | Not applicable | Passcode opens them | Locked out or bypassed |
| Device lost or broken | Answers on it are gone; only a backup file helps | Same: the save is on that device only. Backup file still the recovery | Same |
| Safari deletes storage after 7 days without a visit (F10) | Lost unless a backup file exists | Same | Same |
| Apple or Google account taken over | Not applicable | The attacker could get the synced passkey but still needs the device that holds the save | Not applicable |

Reading of the table: B is stronger than A against the theft of a stored copy and against watching
the passcode, equal for device loss and storage deletion, better for a forgotten passcode, and
weaker against a person who has the phone and its PIN. The same trade is made by every leader in
section 3 that accepts a device PIN.

## 7. Design (option B)

### 7.1 Envelope v2 (format change)
```text
{ app: "zimplytax", v: 2,
  slots: [
    { kind: "passcode", kdf: "PBKDF2-SHA256", iter, salt, iv, wrapped },
    { kind: "passkey", id: <slot id, 8 random bytes>, cred: <credential id>, prfSalt: <32 random bytes>,
      iv, wrapped, label, addedAt, synced: <BS flag> }
    ... at most 5 passkey slots ],
  iv, ct }
```
- `ct` is the content `{ schema, savedAt, answers }` (unchanged) under the data key, AES-256-GCM,
  fresh 12-byte nonce each save, additional data `zimplytax:v2`.
- Each `wrapped` is the 32 raw data-key bytes encrypted with that slot's KEK (AES-256-GCM, fresh
  nonce), additional data `zimplytax:v2:slot:<kind>:<slot id or "passcode">:<credential id>`, so a
  wrapped copy cannot be moved to another slot.
- Passcode KEK: PBKDF2-SHA256, 600,000 rounds, 16-byte salt, as today, from the NFKC passcode.
- Passkey KEK: HKDF-SHA256 over the 32-byte PRF answer, salt = the slot's `prfSalt`, info
  `zimplytax:v2:passkey-kek`, to a non-extractable AES-256-GCM key.
- Limits checked before any work, as `parseEnvelope` does today: exactly one passcode slot, at most
  5 passkey slots, every field length fixed, unknown fields refused, iteration bounds as today.
- Version 1 envelopes still open (read path kept). The first save after an unlock of a v1 save
  writes v2. Backup files stay v1 (section 7.7).

### 7.2 Keys in memory
- At first save: 32 random bytes become the data key; they are wrapped under the passcode KEK, then
  imported as a non-extractable AES-GCM key; the raw bytes are overwritten.
- At unlock: the data key is unwrapped straight into a non-extractable key (`unwrapKey`), so script
  on the page cannot read its bytes later.
- Adding a passkey needs the raw data key, so it asks for the passcode again (or a passkey, section
  7.4). This also means a person who walks up to an unlocked screen cannot add their own passkey
  without the passcode. Bitwarden asks for the master password in the same place [S6].

### 7.3 Adding a passkey ("Next time, open with Face ID or fingerprint")
1. Offer it only when `PublicKeyCredential` exists and a platform authenticator is reported
   (`isUserVerifyingPlatformAuthenticatorAvailable()`); never on a page without HTTPS.
2. Ask for the passcode; unwrap the raw data key from the passcode slot.
3. `navigator.credentials.create()` with `rp: { id: location.hostname, name: "ZimplyTax" }`, random
   16-byte user id, user name "ZimplyTax saved answers", ES256 then RS256, `userVerification:
   "required"`, `residentKey: "preferred"`, `hints: ["client-device"]`, `extensions: { prf: {} }`.
   The challenge is 32 random bytes (nothing checks it; it is required by the API).
4. If `getClientExtensionResults().prf.enabled` is not true: say "This browser cannot use Face ID
   for your saved answers. Your passcode still works." and stop. The new passkey cannot be removed
   by a page; the text tells the person they may delete it from their passwords list.
5. Always run `navigator.credentials.get()` with that credential and `prf: { evalByCredential:
   { <id>: { first: prfSalt } } }` (F7: works whether or not `create()` returned PRF). Check that
   the PRF answer is 32 bytes and that the user-verified flag is set in the authenticator data.
6. Derive the KEK, wrap the data key, add the slot, save. Show "Done. Next time, tap Open with Face
   ID." Record the synced flag (F24) and show it in plain words in the passkey list.

### 7.4 Opening
- If the save has passkey slots and the browser has WebAuthn: the first button is "Open with Face ID
  or fingerprint" (the words follow the device: "Touch ID", "fingerprint", or "your device"). One
  `get()` lists every passkey slot's credential and PRF salt. The answer tells which credential was
  used; that slot's KEK unwraps the data key.
- Any failure (cancelled, no PRF answer, unwrap fails) shows the passcode field with "Use your
  passcode instead". Nothing is deleted or rewritten on failure.
- "Forgot your passcode?" appears only when a passkey slot exists: open with the passkey, then
  choose a new passcode; the raw data key is unwrapped with `decrypt` for this one step and wrapped
  under the new passcode KEK.
- No lock-out counter is needed for the passkey (the device limits attempts). The passcode keeps
  its cost of 600,000 rounds per try.

### 7.5 Protection against old code overwriting a new save
Risk: a tab still running an older release, already unlocked, autosaves a v1 envelope over a v2
save. That drops the passkey slots (and, as today, the newest edits of another tab).
1. One release before v2 ships (slice ZT-U1), the writer reads the stored record before each `put`
   and refuses to write over a record with a higher `v`, showing "This save was changed by a newer
   ZimplyTax. Reload to continue."
2. When v2 code writes v2 for the first time, it posts `{ type: "wiped" }` on the existing
   `zimplytax-vault` channel. Every release since T8 already answers that message by dropping its key
   and stopping autosave (`saved.js`), without deleting anything. Then it posts a new
   `{ type: "upgraded" }` message for code from ZT-U1 on.
3. If both fail, the old tab writes a v1 envelope under the passcode it was unlocked with. Usually
   that is still the current passcode, so the answers still open and only the passkey needs adding
   again. The exception: if the passcode was changed through a passkey (section 7.4) while that old
   tab stayed unlocked, the old tab writes under the OLD passcode and drops the passkey, and a
   person who had forgotten the old passcode loses the answers. Therefore the passcode change
   (slice ZT-U5) ships only after ZT-U1 has been live for at least 30 days, and it posts the lock
   message and re-reads the stored record (its `v` and slots) right before it writes.
4. Checked 2026-12-08: the only listener on `zimplytax-vault` is `site/js/lib/saved.js`, and it only
   clears the autosave timer and locks. No screen shows "deleted" text on that message, so reusing
   it does not tell anyone their save was deleted.

### 7.6 Locking
- Lock (forget the data key) as today on the Lock button. New: lock when the page has been hidden
  for a set time (owner decision 4), after the pending autosave is written. Unlock is cheap with a
  passkey, so a shorter time costs little. Banking apps lock when left (section 3).
- "Delete everything" also removes the passkey slots (they are in the same record). The passkeys
  stay in the person's password manager and are useless without the record; the text says they may
  delete "zimplytax.zimpost.com" from their passwords list.

### 7.7 Backup file
- Stays a v1, passcode-only envelope, so it opens in every version and on any device or browser.
- Not chosen: a backup that a synced passkey can open on a new phone. It would tie the backup to one
  password manager and one web address (F12, F13). Can be revisited after zimplytax.com.

### 7.8 Home Screen install
- iPhone: the installed app and the Safari tab are separate places with separate saves (F9). The
  same synced passkey can be added to both (each vault gets its own slot and salt).
- The installed app is exempt from Safari's 7-day deletion (F10), so it is the safer place to keep a
  save on iPhone. The save screen should say so in Safari (slice ZT-KEEP in `docs/PLAN.md`).
- Whether Face ID works inside the installed app is unknown (F8). Slice ZT-U0 measures it. If it does
  not work there, the installed app shows the passcode only, with no broken button.
- Android: installed apps run on Chrome; expected to match Chrome (ESTIMATED, no source states it);
  ZT-U0 measures it.

### 7.9 Moving to zimplytax.com
A new address is a new origin with new storage (CLAUDE.md). The passkey is tied to the old host
(F12). The move already goes by the encrypted backup file; after import the person adds Face ID
again. Related Origin Requests (F13) are not used: they would need a file on the old domain and do
not move the storage anyway.

### 7.10 Headers and guards
- No CSP change: WebAuthn needs no network. `connect-src 'self'` stays.
- Add `publickey-credentials-get=(self), publickey-credentials-create=(self)` to `Permissions-Policy`
  in `site/_headers` (states the default on purpose; Chrome reads it, others ignore it, F14).
- `scripts/check.py`: a new check that `rp` is built from `location.hostname` only and that no code
  path writes an unwrapped key or raw PRF bytes to storage (string checks on the new module).

## 8. Words on screen (draft, simple enough for a five-year-old)
- Offer: "Want to open your answers with your face or finger next time? Your passcode still works too."
- Button: "Open with Face ID" / "Open with fingerprint" / "Open with this device".
- Fallback: "Use your passcode instead".
- Not available: "This browser cannot use Face ID for your saved answers. Your passcode works."
- The honest line (owner decision 1): "Anyone who knows your phone's passcode can open your answers
  this way."
- Explain bubble: "Your phone keeps a special key for ZimplyTax. Only your face, finger or phone
  passcode can use it. It never leaves your phone, except inside your own Apple or Google password
  backup, which is locked too."

## 9. Tests the build must have
- `scripts/test_store.js`: v1 still opens; v2 round trip; every slot field tampered gives "bad";
  slot swap refused; 6 passkey slots refused; two passcode slots refused; old-writer guard.
- New browser proof `scripts/verify_passkey.py` using the CDP virtual authenticator with `hasPrf`
  and `isUserVerified` (F23): add, open, cancel, wrong credential, remove, delete everything, at
  375 and 1440 px, light and dark; the net log shows same-origin requests only.
- A real-device table (owner's phone plus any devices at hand): iPhone Safari tab, iPhone Home
  Screen app, Android Chrome, Android installed app, Mac Safari and Chrome, Windows Chrome.

## 10. Same pattern for the other projects (nothing read or changed there)
- **be4now:** Fits only if be4now keeps sensitive data encrypted on the device with no server key.
  To check first: which data is most sensitive, where it is kept (its legal point L1 is still open),
  and whether a server holds a copy. If a server holds it, passkeys are for sign-in (server checked)
  and PRF is only for end-to-end encrypted parts.
- **Better Volunteer:** It has accounts and a server, so passkeys there are mainly a sign-in method,
  checked by the server, not this design. The PRF pattern would matter only for data the server must
  not read, such as a Signal-style end-to-end encrypted chat (the owner's other idea of
  2026-12-08). To check: what sign-in it has today, whether any data is meant to be unreadable by
  the server, and the RP ID per country site (the Israeli site has its own host).
- **Zimpost:** To check first whether it keeps any sensitive personal data at all. If it is a public
  site without accounts, there is nothing to unlock and the pattern does not apply. If it gains a
  private area, the same rules hold: passcode or account always kept, passkey added, exact-host RP ID.

## 11. Open questions for the build (not owner decisions)
- Exact Chrome milestone for PRF (F3) and Firefox desktop versions (F6): needed only for wording,
  since the code detects the feature.
- Does `persist()` lift Safari's 7-day rule (F11)? Measure with a long test or leave the warning in.

## 12. Sources (read 2026-12-08)
- S1 Apple, Safari 18 release notes: https://developer.apple.com/documentation/safari-release-notes/safari-18-release-notes
- S2 WebKit, "WebKit Features in Safari 18.0" (2024-09-16), "adds support for the WebAuthn prf extension": https://webkit.org/blog/15865/webkit-features-in-safari-18-0/
- S3 Chromium source commit, "As of macOS 15 and iOS 18, iCloud Keychain supports the PRF extension": https://chromium.googlesource.com/chromium/src/+/7fe5155fed538b1d2317c516ddc633ee7fa206ef
- S4 Corbado, "Passkeys and WebAuthn PRF for End-to-End Encryption" (modified 2026-09-29): https://www.corbado.com/blog/passkeys-prf-webauthn
- S5 Chromium blink-dev, "Intent to Ship: WebAuthn PRF extension" (2023-04-29): https://groups.google.com/a/chromium.org/g/blink-dev/c/iTNOgLwD2bI
- S6 Bitwarden help, "Log in and unlock with passkeys": https://bitwarden.com/help/login-with-passkeys/
- S7 Bitwarden blog, "PRF WebAuthn and its role in passkeys" (2025-02-05): https://bitwarden.com/blog/prf-webauthn-and-its-role-in-passkeys/
- S8 Apple Developer Forums 774112, PRF in Safari's cross-device flow: https://developer.apple.com/forums/thread/774112
- S9 W3C public-webauthn list, Google engineer on Google Password Manager PRF (2023-10): https://lists.w3.org/Archives/Public/public-webauthn/2023Oct/0126.html
- S10 Mozilla Bugzilla 1863819 (PRF meta bug): https://bugzilla.mozilla.org/show_bug.cgi?id=1863819
- S11 Mozilla Bugzilla 1958716 (Android PRF, fixed in 149): https://bugzilla.mozilla.org/show_bug.cgi?id=1958716
- S12 Bitwarden community, PRF with Windows Hello (build 26200.7840): https://community.bitwarden.com/t/encryption-prf-via-windows-hello-passkey/94236
- S13 MDN, WebAuthn extensions: https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API/WebAuthn_extensions
- S14 Chrome DevTools Protocol definition, WebAuthn `VirtualAuthenticatorOptions.hasPrf`: https://raw.githubusercontent.com/ChromeDevTools/devtools-protocol/master/json/browser_protocol.json
- S15 W3C WebAuthn PRF explainer: https://github.com/w3c/webauthn/blob/main/explainers/prf-extension.md
- S16 Yubico, "Developer's Guide to PRF": https://developers.yubico.com/WebAuthn/Concepts/PRF_Extension/Developers_Guide_to_PRF.html
- S17 1Password blog, passkey unlock beta (2023-12-14): https://1password.com/blog/unlock-1password-individual-passkey-beta
- S18 1Password blog, encrypting data with passkeys (2024-07-18): https://1password.com/blog/encrypt-data-saved-passkeys
- S19 Dashlane, "No more master password": https://www.dashlane.com/blog/no-more-master-password
- S20 Android developers, biometric authentication: https://developer.android.com/training/sign-in/biometric-auth
- S21 Apple Platform Security guide: https://support.apple.com/guide/security/sec067eb0c9e
- S22 Apple, iCloud data security overview: https://support.apple.com/en-us/102195
- S23 Google Security Blog, security of passkeys in Google Password Manager (2022-10-12): https://security.googleblog.com/2022/10/SecurityofPasskeysintheGooglePasswordManager.html
- S24 PayPal help, passkeys: https://www.paypal.com/us/cshelp/article/help997
- S25 WebKit, "Full Third-Party Cookie Blocking and More" (2020-03-24): https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
- S26 WebKit, Tracking Prevention: https://webkit.org/tracking-prevention/
- S27 MDN, storage quotas and eviction criteria: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- S28 WebKit, "Updates to Storage Policy" (2023-08-10): https://webkit.org/blog/14403/updates-to-storage-policy/
- S29 WebKit Bugzilla 181849, Home Screen apps "isolated entities without shared state": https://bugs.webkit.org/show_bug.cgi?id=181849
- S30 web.dev, persistent storage: https://web.dev/articles/persistent-storage
- S31 MDN, PublicKeyCredentialCreationOptions: https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredentialCreationOptions
- S32 W3C, Web Authentication Level 3: https://www.w3.org/TR/webauthn-3/
- S33 web.dev, Related Origin Requests: https://web.dev/articles/webauthn-related-origin-requests
- S34 passkeys.dev, related origins (2026-02-05): https://passkeys.dev/docs/advanced/related-origins/
- S35 MDN, Permissions-Policy publickey-credentials-get: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/publickey-credentials-get
- S36 OWASP Password Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- S37 NIST SP 800-63B-4 (final 2025-07-31): https://pages.nist.gov/800-63-4/sp800-63b.html
- S38 WICG, Modern Algorithms in the Web Cryptography API (draft 2026-10-23): https://wicg.github.io/webcrypto-modern-algos/
- S39 MDN, SubtleCrypto deriveKey: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey
- S40 passkeys.dev, iOS reference (2025-10-31): https://passkeys.dev/docs/reference/ios
- S41 Apple Developer Forums 815784, passkeys from Home Screen shortcuts: https://developer.apple.com/forums/thread/815784
- S42 Progressier, passkeys in installed web apps (vendor demo): https://progressier.com/pwa-capabilities/biometric-authentication-with-passkeys
- S43 Google, passkey support on Android and Chrome: https://developers.google.com/identity/passkeys/supported-environments
- S44 FIDO Alliance, WebAuthn Level 3 a W3C Recommendation: https://fidoalliance.org/webauthn-level-3-is-now-a-w3c-recommendation/
- S45 web.dev, WebAuthn user verification: https://web.dev/articles/webauthn-user-verification
- S46 heise online, Google Password Manager passkey sync: https://heise.de/-9912792
- S47 WebKit Bugzilla 213610, passcode fallback after biometric failures: https://bugs.webkit.org/show_bug.cgi?id=213610
- S48 Node.js, Web Crypto API (Argon2 in active development, not in browsers): https://nodejs.org/api/webcrypto.html
- S49 MDN browser-compat-data, SubtleCrypto: https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/SubtleCrypto.json

Method note: research of 2026-12-08 by page reads and searches. Where a page could not be read in
full (chromestatus, parts of the Apple forums), the fact relying on it is ESTIMATED.
