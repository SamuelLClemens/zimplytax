// Passcode encryption for saved answers (slice T8). WebCrypto only: PBKDF2-SHA256 turns the passcode
// into an AES-256-GCM key; every encryption uses a fresh random 96-bit nonce. The passcode and the key
// are never written anywhere. A wrong passcode and a damaged file look the same (the GCM tag fails).
export const FORMAT = 1;
export const KDF_ITERATIONS = 1000000;    // new and re-saved records (owner decision 2026-12-20; before that 600000). Each record stores its own count, so older saves still open.
export const MIN_ITERATIONS = 100000;     // refuse a file that asks for less (weak) ...
export const MAX_ITERATIONS = 2000000;    // ... or for so much that opening it would freeze the tab
export const MAX_CIPHERTEXT_BYTES = 1000000;
const SALT_BYTES = 16;
const IV_BYTES = 12;
// Created on first use so this file also loads where TextEncoder is missing (plain jsc runs the pure tests).
const enc = { encode: (s) => new TextEncoder().encode(s) };
const dec = { decode: (b) => new TextDecoder("utf-8", { fatal: true }).decode(b) };

export class VaultError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

function subtle() {
  const c = globalThis.crypto;
  if (!c || !c.subtle || !c.getRandomValues) throw new VaultError("unsupported", "This browser cannot encrypt here.");
  return c;
}

export function toB64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

export function fromB64(text, expectedLength) {
  if (typeof text !== "string" || text.length > 2 * MAX_CIPHERTEXT_BYTES || !/^[A-Za-z0-9+/]*={0,2}$/.test(text)) {
    throw new VaultError("format", "Not a ZimplyTax file.");
  }
  let bin;
  try { bin = atob(text); } catch (e) { throw new VaultError("format", "Not a ZimplyTax file."); }
  if (expectedLength !== undefined && bin.length !== expectedLength) throw new VaultError("format", "Not a ZimplyTax file.");
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function randomBytes(n) {
  const out = new Uint8Array(n);
  subtle().getRandomValues(out);
  return out;
}

export async function deriveKey(passcode, salt, iterations) {
  const c = subtle();
  if (!Number.isInteger(iterations) || iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) {
    throw new VaultError("format", "Not a ZimplyTax file.");
  }
  const base = await c.subtle.importKey("raw", enc.encode(String(passcode).normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return c.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, base,
    { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

function aad(iterations) { return enc.encode("zimplytax:v" + FORMAT + ":" + iterations); }

// A session is { key, salt, iterations }: what is needed to save again without asking for the passcode.
export async function newSession(passcode) {
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey(passcode, salt, KDF_ITERATIONS);
  return { key, salt, iterations: KDF_ITERATIONS };
}

export async function seal(session, value) {
  const c = subtle();
  const iv = randomBytes(IV_BYTES);
  const plain = enc.encode(JSON.stringify(value));
  const ct = new Uint8Array(await c.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad(session.iterations) }, session.key, plain));
  if (ct.length > MAX_CIPHERTEXT_BYTES) throw new VaultError("format", "Too much to save.");
  return { app: "zimplytax", v: FORMAT, kdf: "PBKDF2-SHA256", iter: session.iterations,
    salt: toB64(session.salt), iv: toB64(iv), ct: toB64(ct) };
}

// Checks the shape of an envelope before any expensive work. Returns the decoded parts.
export function parseEnvelope(env) {
  if (!env || typeof env !== "object" || Array.isArray(env)) throw new VaultError("format", "Not a ZimplyTax file.");
  if (env.app !== "zimplytax" || env.kdf !== "PBKDF2-SHA256") throw new VaultError("format", "Not a ZimplyTax file.");
  if (env.v !== FORMAT) {
    throw new VaultError(Number.isInteger(env.v) && env.v > FORMAT ? "newer" : "format",
      Number.isInteger(env.v) && env.v > FORMAT ? "This file is from a newer version." : "Not a ZimplyTax file.");
  }
  if (!Number.isInteger(env.iter) || env.iter < MIN_ITERATIONS || env.iter > MAX_ITERATIONS) throw new VaultError("format", "Not a ZimplyTax file.");
  const salt = fromB64(env.salt, SALT_BYTES);
  const iv = fromB64(env.iv, IV_BYTES);
  const ct = fromB64(env.ct);
  if (ct.length < 17 || ct.length > MAX_CIPHERTEXT_BYTES) throw new VaultError("format", "Not a ZimplyTax file.");
  return { salt, iv, ct, iterations: env.iter };
}

// Opens an envelope with a key already in memory (no passcode needed). Used to re-encrypt a save under a new passcode.
export async function openWithSession(env, session) {
  const p = parseEnvelope(env);
  let plain;
  try {
    plain = await subtle().subtle.decrypt({ name: "AES-GCM", iv: p.iv, additionalData: aad(p.iterations) }, session.key, p.ct);
  } catch (e) {
    throw new VaultError("bad", "Wrong passcode, or the file was changed.");
  }
  try { return JSON.parse(dec.decode(plain)); } catch (e) { throw new VaultError("bad", "Wrong passcode, or the file was changed."); }
}

// Opens an envelope. Throws VaultError "bad" for a wrong passcode or a changed file.
export async function open(env, passcode) {
  const p = parseEnvelope(env);
  const key = await deriveKey(passcode, p.salt, p.iterations);
  let plain;
  try {
    plain = await subtle().subtle.decrypt({ name: "AES-GCM", iv: p.iv, additionalData: aad(p.iterations) }, key, p.ct);
  } catch (e) {
    throw new VaultError("bad", "Wrong passcode, or the file was changed.");
  }
  let value;
  try { value = JSON.parse(dec.decode(plain)); } catch (e) { throw new VaultError("bad", "Wrong passcode, or the file was changed."); }
  return { value, session: { key, salt: p.salt, iterations: p.iterations } };
}
