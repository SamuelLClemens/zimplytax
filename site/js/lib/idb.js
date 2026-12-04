// IndexedDB backend for the vault: database "zimplytax", one store "vault". Only the encrypted
// envelope is stored. "wipe" deletes the whole database.
import { VaultError } from "./crypto.js";

const DB = "zimplytax";
const STORE = "vault";
const VERSION = 1;     // raise only with an additive upgrade in onupgradeneeded

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new VaultError("unsupported", "This browser cannot save here.")); return; }
    let req;
    try { req = indexedDB.open(DB, VERSION); } catch (e) { reject(new VaultError("unsupported", "This browser cannot save here.")); return; }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new VaultError("unsupported", "This browser cannot save here."));
    req.onblocked = () => reject(new VaultError("unsupported", "Close other ZimplyTax tabs and try again."));
  });
}

async function run(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(new VaultError("io", "Saving failed."));
      tx.onabort = () => reject(new VaultError("io", "Saving failed."));
    });
  } finally { db.close(); }
}

// Looking must not create anything: if the database does not exist yet, there is nothing saved.
async function exists() {
  if (typeof indexedDB === "undefined") throw new VaultError("unsupported", "This browser cannot save here.");
  if (typeof indexedDB.databases !== "function") return true;   // older browsers: opening is the only way to look
  try { return (await indexedDB.databases()).some((d) => d.name === DB); } catch (e) { return true; }
}

export const idbBackend = {
  get: async (k) => ((await exists()) ? run("readonly", (s) => s.get(k)) : undefined),
  put: (k, v) => run("readwrite", (s) => s.put(v, k)),
  del: (k) => run("readwrite", (s) => s.delete(k)),
  wipe: () => new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { resolve(); return; }
    const req = indexedDB.deleteDatabase(DB);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(new VaultError("unsupported", "Could not delete."));
    // onblocked is not success: the delete finishes (onsuccess) once other connections close, and ours always close after use.
  }),
};
