// The saved-answers vault (slice T8). Logic only: the place where bytes are kept is a "backend"
// ({ get, put, del, wipe }) so tests can use memory and the app uses IndexedDB (js/lib/idb.js).
// Saving is opt-in. Nothing here is called until the person chooses a passcode.
import { VaultError, newSession, seal, open, openWithSession, parseEnvelope, KDF_ITERATIONS, MAX_CIPHERTEXT_BYTES } from "./crypto.js";

export const SCHEMA = 1;                 // version of the plain content inside the envelope
// Owner decision 2026-12-08: new and changed passcodes need at least 12 characters. A save made earlier with a
// shorter passcode still opens (unlock never checks length); the person is then offered a change, never forced.
export const MIN_PASSCODE = 12;
const SLOT = "answers";
const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);

// Additive migrations: MIGRATIONS[n] turns schema n content into schema n+1 content. Never remove a field.
const MIGRATIONS = {};

export function checkPasscode(passcode, confirm) {
  if (typeof passcode !== "string" || passcode.length < MIN_PASSCODE) {
    throw new VaultError("weak", "Use at least " + MIN_PASSCODE + " characters.");
  }
  if (confirm !== undefined && confirm !== passcode) throw new VaultError("mismatch", "The two passcodes are not the same.");
}

function isPlain(v) {
  if (v === null || typeof v !== "object" || Array.isArray(v)) return false;
  const p = Object.getPrototypeOf(v);
  return p === Object.prototype || p === null;
}

function okValue(v, depth) {
  if (typeof v === "boolean") return true;
  if (typeof v === "number") return Number.isFinite(v) && Math.abs(v) <= 1e11;   // same ceiling as a typed amount (interview.js MAX_AMOUNT)
  if (typeof v === "string") return v.length <= 500;
  if (depth >= 3) return false;
  if (Array.isArray(v)) return v.length <= 400 && v.every((x) => okValue(x, depth + 1));
  if (isPlain(v)) {
    const keys = Object.keys(v);
    return keys.length <= 20 && keys.every((k) => /^[A-Za-z][A-Za-z0-9_]{0,31}$/.test(k) && !BAD_KEYS.has(k) && okValue(v[k], depth + 1));
  }
  return false;
}

// Returns a clean copy of the answers or throws "format". Rejects anything that is not plain data.
export function cleanAnswers(raw) {
  if (!isPlain(raw)) throw new VaultError("format", "Not a ZimplyTax file.");
  const keys = Object.keys(raw);
  if (keys.length > 200) throw new VaultError("format", "Not a ZimplyTax file.");
  const out = {};
  for (const k of keys) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(k) || BAD_KEYS.has(k) || !okValue(raw[k], 0)) {
      throw new VaultError("format", "Not a ZimplyTax file.");
    }
    out[k] = JSON.parse(JSON.stringify(raw[k]));
  }
  if (JSON.stringify(out).length > 200000) throw new VaultError("format", "Not a ZimplyTax file.");
  return out;
}

export function migrate(content) {
  if (!isPlain(content) || !Number.isInteger(content.schema) || content.schema < 1) throw new VaultError("format", "Not a ZimplyTax file.");
  if (content.schema > SCHEMA) throw new VaultError("newer", "This file is from a newer version.");
  let c = content;
  while (c.schema < SCHEMA) {
    const step = MIGRATIONS[c.schema];
    if (!step) throw new VaultError("format", "Not a ZimplyTax file.");
    c = step(c);
  }
  return { schema: c.schema, savedAt: typeof c.savedAt === "string" ? c.savedAt.slice(0, 40) : "", answers: cleanAnswers(c.answers) };
}

export function createVault(backend, now = () => new Date().toISOString(), onWipe = () => {}) {
  let session = null;
  let shortPasscode = false;       // the open save is protected by a passcode below the current minimum
  let chain = Promise.resolve();   // writes run one after another, so the last call is always the stored copy

  // Stores the answers under `next` (a new key, which then becomes the open one) or under the key that is open when
  // the write's turn comes, not when it was asked for: a passcode change or a lock may have run in between.
  // Resolves to false when there is no open key any more, and stores nothing.
  function write(next, answers) {
    const run = chain.then(async () => {
      const sess = next || session;
      if (!sess) return false;
      const env = await seal(sess, { schema: SCHEMA, savedAt: now(), answers: cleanAnswers(answers) });
      if (!next && session !== sess) return false;   // locked or deleted while sealing
      await backend.put(SLOT, env);
      if (next) { session = next; shortPasscode = false; }
      return true;
    });
    chain = run.catch(() => {});
    return run;
  }

  // A save made with an older (lower) iteration count is stored again at the current count, right after it was
  // opened with its passcode (the passcode is not kept, so this is the only moment the new key can be made).
  // The old copy stays until the new one has been written, read back and opened with the new key; on any failure
  // it is put back and the old key stays in use, so opening never fails because of this step.
  function upgrade(passcode, oldEnv, content) {
    const run = chain.then(async () => {
      const old = session;
      try {
        const next = await newSession(passcode);
        const env = await seal(next, { schema: SCHEMA, savedAt: content.savedAt || now(), answers: content.answers });
        const same = (v) => JSON.stringify(cleanAnswers(v.answers)) === JSON.stringify(content.answers);
        if (!same(await openWithSession(env, next))) return;
        try {
          await backend.put(SLOT, env);
          if (!same(await openWithSession(await backend.get(SLOT), next))) throw new VaultError("io", "Saving failed.");
        } catch (e) {
          try { await backend.put(SLOT, oldEnv); } catch (e2) { /* the old key still opens whatever is stored */ }
          return;
        }
        if (session === old) session = next;
      } catch (e) { /* keep the old key and the old copy */ }
    });
    chain = run.catch(() => {});
    return run;
  }

  return {
    isUnlocked: () => session !== null,
    // Throws "io" when the store cannot be read, so a save that exists is never reported as missing.
    async hasSaved() {
      try { return (await backend.get(SLOT)) !== undefined; }
      catch (e) { if (e && e.code === "unsupported") return false; throw e; }
    },
    // First save: derive a key from the new passcode and store.
    async save(passcode, confirm, answers) {
      checkPasscode(passcode, confirm);
      await write(await newSession(passcode), answers);
    },
    // Save again with the key already in memory (after save or unlock). Returns false, and stores nothing, when locked.
    resave: (answers) => write(null, answers),
    // Open the saved copy. Throws "bad" for a wrong passcode, "none" when nothing is saved.
    async unlock(passcode) {
      const env = await backend.get(SLOT);
      if (env === undefined) throw new VaultError("none", "Nothing is saved on this device.");
      const { value, session: s } = await open(env, passcode);
      const content = migrate(value);
      session = s;
      shortPasscode = typeof passcode !== "string" || passcode.length < MIN_PASSCODE;
      if (s.iterations < KDF_ITERATIONS) await upgrade(passcode, env, content);
      return content;
    },
    // True after an unlock with a passcode shorter than the minimum: the screen then offers a change.
    needsStrongerPasscode: () => session !== null && shortPasscode,
    // Re-encrypts the saved copy under a new passcode. The old copy stays stored until the new one has been
    // written, read back and opened with the new passcode; if any step fails the old copy is put back.
    // Needs the vault unlocked: the stored records are read with the key in memory, so none can be lost.
    changePasscode(newPasscode, confirm) {
      const run = chain.then(async () => {
        if (!session) throw new VaultError("locked", "Open your saved answers first.");
        checkPasscode(newPasscode, confirm);
        const oldEnv = await backend.get(SLOT);
        if (oldEnv === undefined) throw new VaultError("none", "Nothing is saved on this device.");
        const content = migrate(await openWithSession(oldEnv, session));
        const next = await newSession(newPasscode);
        const env = await seal(next, { schema: SCHEMA, savedAt: now(), answers: content.answers });
        const same = (v) => JSON.stringify(cleanAnswers(v.answers)) === JSON.stringify(content.answers);
        if (!same((await open(env, newPasscode)).value)) throw new VaultError("io", "Saving failed.");
        try {
          await backend.put(SLOT, env);
          const back = await backend.get(SLOT);
          if (!same((await open(back, newPasscode)).value)) throw new VaultError("io", "Saving failed.");
        } catch (e) {
          try { await backend.put(SLOT, oldEnv); } catch (e2) { /* the original error is the one to report */ }
          throw e instanceof VaultError ? e : new VaultError("io", "Saving failed.");
        }
        session = next;
        shortPasscode = false;
      });
      chain = run.catch(() => {});
      return run;
    },
    // A backup file: a fresh envelope under the given passcode, as text.
    async exportText(passcode, confirm, answers) {
      checkPasscode(passcode, confirm);
      const sess = await newSession(passcode);
      const env = await seal(sess, { schema: SCHEMA, savedAt: now(), answers: cleanAnswers(answers) });
      return JSON.stringify(env);
    },
    // Reads a backup file's text. Does not change the saved copy or the unlocked state.
    async importText(text, passcode) {
      if (typeof text !== "string" || text.length > 2 * MAX_CIPHERTEXT_BYTES) throw new VaultError("format", "Not a ZimplyTax file.");
      let env;
      try { env = JSON.parse(text); } catch (e) { throw new VaultError("format", "Not a ZimplyTax file."); }
      parseEnvelope(env);
      const { value } = await open(env, passcode);
      return migrate(value);   // no session: opening a backup must never start saving by itself
    },
    async deleteAll() {
      session = null; shortPasscode = false;
      await chain;              // let a write in flight finish first, so it cannot land after the delete
      session = null; shortPasscode = false;   // a first save that was in flight has just opened its key: drop it too
      await backend.wipe();
      onWipe();                 // tells other tabs to drop their key (see saved.js)
    },
    lock() { session = null; shortPasscode = false; },
  };
}

// A backend that keeps everything in memory. Used by tests and as the fallback when IndexedDB is missing.
export function memoryBackend() {
  const m = new Map();
  return {
    async get(k) { return m.get(k); },
    async put(k, v) { m.set(k, JSON.parse(JSON.stringify(v))); },
    async del(k) { m.delete(k); },
    async wipe() { m.clear(); },
    _dump() { return JSON.stringify([...m.entries()]); },
  };
}
