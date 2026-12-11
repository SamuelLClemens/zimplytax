// Offline shell. The registering page passes ?v=<manifest version>, which names the cache,
// so every new release installs a fresh cache and removes the old ones.
const PREFIX = "zimplytax-";
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const CACHE = PREFIX + VERSION;
const SKIP = ["asset-manifest.json", "sw.js"];
// The picture reader (js/vendor/) is about 14 MB: not precached, kept after its first use so it
// works offline. The PDF library is the one exception: it is kept at install (see PDF_LIB). The folder name carries the version, so this cache never goes stale.
const VENDOR = "zimplytax-vendor";
const PDF_LIB = "js/vendor/pdf-lib-1.17.1/pdf-lib.esm.min.js";

const HEX = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
async function sha256(buf) { return HEX(await crypto.subtle.digest("SHA-256", buf)); }

// The release id is a hash of every path and full file hash (scripts/build-manifest.py version_of).
async function versionOf(files, vendor) {
  const join = (o) => Object.keys(o).sort().map((k) => k + o[k]).join("");
  const text = join(files) + "|" + join(vendor);
  return (await sha256(new TextEncoder().encode(text))).slice(0, 10);
}

// Fetch one file fresh and return its bytes only when they match the manifest hash.
async function fetchVerified(url, want) {
  const res = await fetch(new Request(url, { cache: "reload" }));
  if (!res.ok) throw new Error("integrity: " + url + " HTTP " + res.status);
  const buf = await res.arrayBuffer();
  if ((await sha256(buf)) !== want) throw new Error("integrity: " + url + " does not match the release manifest");
  // The body is already decoded, so the encoding and length headers of the wire copy are dropped.
  const headers = new Headers(res.headers);
  headers.delete("content-encoding");
  headers.delete("content-length");
  return new Response(buf, { status: 200, statusText: res.statusText, headers });
}

// Install is all or nothing. Every file is fetched and hash-checked first; only when all match is
// anything stored. A mismatch throws, this worker never installs, and the previous worker and its
// cache keep serving (activate removes old caches only after a successful install).
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const res = await fetch("asset-manifest.json", { cache: "no-store" });
    if (!res.ok) throw new Error("integrity: manifest HTTP " + res.status);
    const manifest = await res.json();
    const files = manifest.files || {};
    const vendorHashes = manifest.vendor || {};
    if (manifest.version !== VERSION) throw new Error("integrity: manifest is release " + manifest.version + ", worker is " + VERSION);
    if ((await versionOf(files, vendorHashes)) !== manifest.version) throw new Error("integrity: manifest does not match its own release id");
    const paths = Object.keys(files).filter((p) => p !== "sw.js");
    if (!files["index.html"]) throw new Error("integrity: manifest has no index.html");
    const checked = await Promise.all(paths.map(async (p) => [p, await fetchVerified(p, files[p])]));
    const pdf = vendorHashes[PDF_LIB] ? await fetchVerified(PDF_LIB, vendorHashes[PDF_LIB]).catch((err) => { if (String(err.message).startsWith("integrity:")) throw err; return null; }) : null;
    const cache = await caches.open(CACHE);
    try {
      for (const [p, r] of checked) {
        await cache.put(new Request(p), r.clone());
        if (p === "index.html") await cache.put(new Request("./"), r.clone());
      }
    } catch (err) {
      await caches.delete(CACHE);
      throw err;
    }
    // The PDF library (about 0.5 MB) is needed to make the forms, so it is kept at install time. A copy
    // that does not match its hash fails the install; one that could not be fetched is only not stored.
    if (pdf) {
      try { await (await caches.open(VENDOR)).put(new Request(PDF_LIB), pdf); } catch (err) { /* first use will cache it */ }
    }
    await takeOverUnlessWorkIsOpen();
  })());
});

// A new release takes over at once, unless an open page reports typed or unsaved work: then it waits, and
// the page's own "Update now" tap sends zt-skip-waiting. A page that never answers (an older release that
// has no such handler, or none open) counts as having nothing to protect, so old installs still update.
const ASK_MS = 1500;
async function takeOverUnlessWorkIsOpen() {
  let windows = [];
  try { windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true }); } catch (err) { windows = []; }
  if (!windows.length) { await self.skipWaiting(); return; }
  const dirty = await new Promise((resolve) => {
    let waiting = windows.length;
    const timer = setTimeout(() => resolve(false), ASK_MS);
    for (const w of windows) {
      try {
        const ch = new MessageChannel();
        ch.port1.onmessage = (e) => {
          if (e.data && e.data.dirty) { clearTimeout(timer); resolve(true); return; }
          if (--waiting === 0) { clearTimeout(timer); resolve(false); }
        };
        w.postMessage({ type: "zt-update-ready" }, [ch.port2]);
      } catch (err) { waiting -= 1; }
    }
    if (waiting <= 0) { clearTimeout(timer); resolve(false); }
  });
  if (!dirty) await self.skipWaiting();
}

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "zt-skip-waiting") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((n) => n.startsWith(PREFIX) && n !== CACHE && n !== VENDOR)
      .map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (SKIP.some((name) => url.pathname.endsWith("/" + name))) return;
  if (url.pathname.includes("/js/vendor/")) {
    event.respondWith((async () => {
      const cache = await caches.open(VENDOR);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      // The PDF library is stored only by the hash-checked install, never from a first-use fetch.
      if (res.ok && !url.pathname.endsWith("/" + PDF_LIB)) await cache.put(req, res.clone());
      return res;
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (err) {
      if (req.mode === "navigate") {
        const shell = await cache.match("./");
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
