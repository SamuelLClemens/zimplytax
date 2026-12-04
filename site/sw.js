// Offline shell. The registering page passes ?v=<manifest version>, which names the cache,
// so every new release installs a fresh cache and removes the old ones.
const PREFIX = "zimplytax-";
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const CACHE = PREFIX + VERSION;
const SKIP = ["asset-manifest.json", "sw.js"];
// The picture reader (js/vendor/) is about 14 MB: not precached, kept after its first use so it
// works offline. The folder name carries the version, so this cache never goes stale.
const VENDOR = "zimplytax-vendor";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const res = await fetch("asset-manifest.json", { cache: "no-store" });
    const manifest = await res.json();
    const urls = ["./", ...Object.keys(manifest.files).filter((p) => p !== "sw.js")];
    const cache = await caches.open(CACHE);
    await cache.addAll(urls.map((u) => new Request(u, { cache: "reload" })));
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
