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

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const res = await fetch("asset-manifest.json", { cache: "no-store" });
    const manifest = await res.json();
    const urls = ["./", ...Object.keys(manifest.files).filter((p) => p !== "sw.js")];
    const cache = await caches.open(CACHE);
    await cache.addAll(urls.map((u) => new Request(u, { cache: "reload" })));
    // The PDF library (about 0.5 MB) is needed to make the forms, so it is kept at install time, not on
    // first use: the forms must work offline even if the person never made them while online. A failure
    // here must not stop the install, so the library then falls back to first-use caching below.
    try {
      const vendor = await caches.open(VENDOR);
      await vendor.add(new Request(PDF_LIB, { cache: "reload" }));
    } catch (err) { /* first use will cache it */ }
    await self.skipWaiting();
  })());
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
      if (res.ok) await cache.put(req, res.clone());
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
