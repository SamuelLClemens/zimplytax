// Tests for the hash-checked install in site/sw.js (slice ZT-P6): a matching release installs, a
// tampered or incomplete one never stores anything and leaves the previous copy serving, and an old
// install updates to a new release. The worker source is run as it ships, against in-memory
// stand-ins for fetch, caches and crypto, so the same file runs under node (CI) and jsc (local).
// Fictional file contents only. Run: `node scripts/test_sw_install.js` from the repo root.
const isJsc = typeof read === 'function' && typeof process === 'undefined';
const out = (s) => (isJsc ? print(s) : console.log(s));
let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}
async function loadText(path) {
  if (isJsc) return read(path);
  const fs = await import('node:fs');
  return fs.readFileSync(path, 'utf8');
}

// ---- pure SHA-256 (so no WebCrypto is needed) ----
const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
function sha256Bytes(bytes) {
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const len = bytes.length, padded = new Uint8Array(((len + 9 + 63) >> 6) << 6);
  padded.set(bytes); padded[len] = 0x80;
  const bits = len * 8;
  for (let i = 0; i < 8; i++) padded[padded.length - 1 - i] = i < 4 ? (bits >>> (8 * i)) & 255 : 0;
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const w = new Array(64);
  for (let o = 0; o < padded.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (padded[o+4*i] << 24) | (padded[o+4*i+1] << 16) | (padded[o+4*i+2] << 8) | padded[o+4*i+3];
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i-15], 7) ^ rotr(w[i-15], 18) ^ (w[i-15] >>> 3);
      const s1 = rotr(w[i-2], 17) ^ rotr(w[i-2], 19) ^ (w[i-2] >>> 10);
      w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
const toBytes = (s) => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
const hashOf = (s) => sha256Bytes(toBytes(s));
check('sha256 stand-in matches the known value for "abc"', hashOf('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

// ---- stand-ins for the worker globals ----
const ORIGIN = 'https://app.test/';
class MHeaders {
  constructor(init) { this.m = new Map(); if (init) { const src = init.m ? [...init.m] : Object.entries(init); for (const [k, v] of src) this.m.set(k.toLowerCase(), v); } }
  get(k) { return this.m.has(k.toLowerCase()) ? this.m.get(k.toLowerCase()) : null; }
  delete(k) { this.m.delete(k.toLowerCase()); }
}
class MResponse {
  constructor(body, init = {}) { this.bytes = body instanceof Uint8Array ? body : new Uint8Array(body || 0); this.status = init.status || 200; this.statusText = init.statusText || ''; this.headers = new MHeaders(init.headers); }
  get ok() { return this.status >= 200 && this.status < 300; }
  async json() { return JSON.parse(TextDecoderLite(this.bytes)); }
  async arrayBuffer() { return this.bytes.slice().buffer; }
  clone() { return new MResponse(this.bytes, { status: this.status, statusText: this.statusText, headers: this.headers }); }
}
class MRequest {
  constructor(input, init = {}) { const u = typeof input === 'string' ? input : input.url; this.url = u === './' ? ORIGIN : (u.startsWith('http') ? u : ORIGIN + u); this.cache = init.cache; this.method = 'GET'; }
}
class MCaches {
  constructor() { this.stores = new Map(); }
  async open(name) {
    if (!this.stores.has(name)) this.stores.set(name, new Map());
    const m = this.stores.get(name);
    return { put: async (req, res) => { m.set(req.url, res); }, match: async (req) => m.get(typeof req === 'string' ? new MRequest(req).url : req.url), keys: async () => [...m.keys()] };
  }
  async keys() { return [...this.stores.keys()]; }
  async delete(name) { return this.stores.delete(name); }
}
// A release is a set of files; the manifest is built the same way scripts/build-manifest.py builds it.
function makeRelease(files, vendor) {
  const fh = {}, vh = {};
  for (const [k, v] of Object.entries(files)) fh[k] = hashOf(v);
  for (const [k, v] of Object.entries(vendor)) vh[k] = hashOf(v);
  const join = (o) => Object.keys(o).sort().map((k) => k + o[k]).join('');
  const version = hashOf(join(fh) + '|' + join(vh)).slice(0, 10);
  return { version, files: fh, vendor: vh, served: { ...files, ...vendor }, manifestText: JSON.stringify({ version, files: fh, vendor: vh }) };
}
const PDF = 'js/vendor/pdf-lib-1.17.1/pdf-lib.esm.min.js';
const baseFiles = (tag) => ({ 'index.html': '<html>' + tag + '</html>', 'sw.js': 'worker', 'js/app.js': 'app ' + tag, 'data/tax-2026.json': '{"tag":"' + tag + '"}' });
const REL1 = makeRelease(baseFiles('one'), { [PDF]: 'pdf library bytes' });
const REL2 = makeRelease(baseFiles('two'), { [PDF]: 'pdf library bytes' });

const src = await loadText('site/sw.js');
const world = { caches: new MCaches(), network: {} };   // network: path -> string, or a MResponse
function serve(release, tamper = {}, drop = []) {
  const net = { 'asset-manifest.json': release.manifestText, ...release.served, ...tamper };
  for (const d of drop) delete net[d];
  world.network = net;
}
async function fetchStandIn(input) {
  const req = typeof input === 'string' ? new MRequest(input) : input;
  const path = req.url === ORIGIN ? 'index.html' : req.url.slice(ORIGIN.length);
  const body = world.network[path];
  if (body === undefined) return new MResponse(toBytes('not found'), { status: 404 });
  return new MResponse(toBytes(body), { headers: { 'content-encoding': 'gzip', 'content-length': '1' } });
}
// Runs the shipped worker for one release URL and returns its event handlers.
const timers = new Map(); let timerId = 0;   // fake clock: the test fires the 1.5 s wait by hand
const fakeSetTimeout = (f) => { timers.set(++timerId, f); return timerId; };
const fakeClearTimeout = (id) => { timers.delete(id); };
function startWorker(version, openWindows = []) {
  const handlers = {}; let skipped = false;
  const selfObj = { location: { href: ORIGIN + 'sw.js?v=' + version }, addEventListener: (n, f) => { handlers[n] = f; }, skipWaiting: async () => { skipped = true; }, clients: { claim: async () => {}, matchAll: async (o) => { world.matchAllOptions = o; return openWindows; } } };
  class MChannel { constructor() { const a = { onmessage: null }, b = { postMessage: (d) => { if (a.onmessage) a.onmessage({ data: d }); } }; this.port1 = a; this.port2 = b; } }
  class MURL { constructor(h) { const q = h.split('?')[1] || ''; this.searchParams = { get: (k) => { const m = q.split('&').map((p) => p.split('=')).find((p) => p[0] === k); return m ? m[1] : null; } }; } }
  const crypto = { subtle: { digest: async (_alg, buf) => { const hex = sha256Bytes(new Uint8Array(buf)); const o = new Uint8Array(32); for (let i = 0; i < 32; i++) o[i] = parseInt(hex.slice(2 * i, 2 * i + 2), 16); return o.buffer; } } };
  const TE = class { encode(s) { return toBytes(s); } };
  new Function('self', 'caches', 'fetch', 'crypto', 'Request', 'Response', 'Headers', 'URL', 'TextEncoder', 'MessageChannel', 'setTimeout', 'clearTimeout', src)(selfObj, world.caches, fetchStandIn, crypto, MRequest, MResponse, MHeaders, MURL, TE, MChannel, fakeSetTimeout, fakeClearTimeout);
  return { selfObj, skipped: () => skipped, async fire(name) { let p; handlers[name]({ waitUntil: (x) => { p = x; } }); await p; }, handlers };
}
async function install(release, version, openWindows) {
  const w = startWorker(version || release.version, openWindows);
  try { await w.fire('install'); return { ok: true, w }; } catch (e) { return { ok: false, err: String(e.message || e), w }; }
}
const cacheNames = async () => (await world.caches.keys()).sort();
async function cachedText(cacheName, path) {
  const c = await world.caches.open(cacheName);
  const r = await c.match(path === './' ? './' : path);
  return r ? TextDecoderLite(r.bytes) : null;
}
function TextDecoderLite(b) { let s = ''; for (const x of b) s += String.fromCharCode(x); return s; }

// 1. A matching release installs: every file stored, "./" is the verified index.html, worker takes over.
serve(REL1);
let r = await install(REL1);
check('matching release installs', r.ok, r.err);
check('matching release: skipWaiting called', r.w.skipped());
check('matching release: cache named for the release, plus the vendor cache', JSON.stringify(await cacheNames()) === JSON.stringify(['zimplytax-' + REL1.version, 'zimplytax-vendor'].sort()), JSON.stringify(await cacheNames()));
const c1 = 'zimplytax-' + REL1.version;
check('matching release: stored bytes equal the shipped bytes', (await cachedText(c1, 'js/app.js')) === 'app one');
check('matching release: "./" is the verified index.html', (await cachedText(c1, './')) === '<html>one</html>');
check('matching release: worker file itself is not cached', (await cachedText(c1, 'sw.js')) === null);
check('matching release: PDF library kept in the vendor cache', (await cachedText('zimplytax-vendor', PDF)) === 'pdf library bytes');
check('wire headers dropped from stored copies', (await (await world.caches.open(c1)).match('js/app.js')).headers.get('content-encoding') === null);
await r.w.fire('activate');
check('first activation keeps its own cache', (await cacheNames()).includes(c1));

// 2. A tampered file: nothing is stored for the new release and the working copy stays.
serve(REL2, { 'js/app.js': 'app two but changed in transit' });
r = await install(REL2);
check('tampered file: install is refused', !r.ok && /integrity: js\/app.js does not match/.test(r.err), r.err);
check('tampered file: no worker takeover', !r.w.skipped());
check('tampered file: no cache for the new release', !(await cacheNames()).includes('zimplytax-' + REL2.version), JSON.stringify(await cacheNames()));
check('tampered file: previous release still stored whole', (await cachedText(c1, 'js/app.js')) === 'app one' && (await cachedText(c1, './')) === '<html>one</html>');
const w1 = startWorker(REL1.version);
check('tampered file: old worker still answers from the old cache', (await (await world.caches.open(c1)).match('js/app.js')) !== null && w1.handlers.fetch !== undefined);

// 3. Other ways a release can be wrong: each refuses and stores nothing.
serve(REL2, { 'index.html': '<html>injected</html>' });
r = await install(REL2);
check('tampered index.html is refused', !r.ok && /index\.html does not match/.test(r.err), r.err);
serve(REL2, {}, ['data/tax-2026.json']);
r = await install(REL2);
check('missing file (404) is refused', !r.ok && /HTTP 404/.test(r.err), r.err);
serve(REL2, { [PDF]: 'pdf library swapped' });
r = await install(REL2);
check('tampered PDF library is refused', !r.ok && /pdf-lib/.test(r.err), r.err);
check('tampered PDF library: vendor cache still holds the good copy', (await cachedText('zimplytax-vendor', PDF)) === 'pdf library bytes');
serve(REL1);
r = await install(REL2, REL2.version);   // worker for release two, but the server still serves release one
check('manifest from another release is refused', !r.ok && /manifest is release/.test(r.err), r.err);
const lying = { ...REL2, manifestText: JSON.stringify({ version: REL2.version, files: { ...REL2.files, 'js/app.js': hashOf('other') }, vendor: REL2.vendor }) };
serve(lying);
r = await install(lying);
check('manifest that does not match its own release id is refused', !r.ok && /own release id/.test(r.err), r.err);
check('after every refusal only the old caches exist', JSON.stringify(await cacheNames()) === JSON.stringify([c1, 'zimplytax-vendor'].sort()), JSON.stringify(await cacheNames()));

// 4. An old copy updates: the new release installs, then activation removes the old cache and keeps the vendor cache.
serve(REL2);
r = await install(REL2);
check('old install updates to the new release', r.ok, r.err);
const c2 = 'zimplytax-' + REL2.version;
check('both caches exist until the new worker activates', JSON.stringify(await cacheNames()) === JSON.stringify([c1, c2, 'zimplytax-vendor'].sort()), JSON.stringify(await cacheNames()));
await r.w.fire('activate');
check('activation removes the old release cache, keeps vendor', JSON.stringify(await cacheNames()) === JSON.stringify([c2, 'zimplytax-vendor'].sort()), JSON.stringify(await cacheNames()));
check('new release serves new bytes', (await cachedText(c2, 'js/app.js')) === 'app two' && (await cachedText(c2, './')) === '<html>two</html>');

// 5. Activation removes only this app's own release caches: a cache of anything else stays.
await (await world.caches.open('other-app-cache')).put(new MRequest('x'), new MResponse(toBytes('keep me')));
await (await world.caches.open('zimplytax-0000000000')).put(new MRequest('x'), new MResponse(toBytes('old')));
await r.w.fire('activate');
check('activation deletes an old zimplytax-<release> cache', !(await cacheNames()).includes('zimplytax-0000000000'), JSON.stringify(await cacheNames()));
check('activation never touches a cache the app does not own', (await cacheNames()).includes('other-app-cache'), JSON.stringify(await cacheNames()));
await world.caches.delete('other-app-cache');

// 6. Takeover waits for unsaved work. A page answers {dirty} on the channel it is handed.
const win = (answer) => ({ postMessage: (msg, ports) => { if (answer !== null && msg.type === 'zt-update-ready') ports[0].postMessage({ dirty: answer }); } });
serve(REL1);
r = await install(REL1, REL1.version, [win(true)]);
check('open page with unsaved work: install succeeds but the worker does not take over', r.ok && !r.w.skipped(), r.err);
check('the page lookup includes pages not yet controlled by the new worker', world.matchAllOptions && world.matchAllOptions.includeUncontrolled === true);
r.w.handlers.message({ data: { type: 'zt-skip-waiting' } });
check('the page asking (Update now) lets it take over', r.w.skipped());
r = await install(REL1, REL1.version, [win(false), win(false)]);
check('open pages with nothing unsaved: takes over at once', r.ok && r.w.skipped(), r.err);
r = await install(REL1, REL1.version, [win(false), win(true)]);
check('one of two open pages has unsaved work: waits', r.ok && !r.w.skipped(), r.err);
r = await install(REL1, REL1.version, []);
check('no page open: takes over', r.ok && r.w.skipped(), r.err);
{
  const w = startWorker(REL1.version, [win(null)]);
  let p; w.handlers.install({ waitUntil: (x) => { p = x; } });
  for (let i = 0; i < 400 && timers.size === 0; i++) await new Promise((res) => (typeof setTimeout === 'function' ? setTimeout(res, 5) : res()));
  check('an older page that never answers: the worker is still waiting for its answer', timers.size === 1 && !w.skipped());
  for (const f of [...timers.values()]) f();
  await p;
  check('an older page that never answers does not block the update (so old installs still update)', w.skipped());
}
r = await install(REL1, REL1.version, [win(true)]);
r.w.handlers.message({ data: { type: 'something-else' } });
check('an unrelated message does not trigger takeover', !r.w.skipped());

out(failures === 0 ? 'ALL OK' : failures + ' FAILED');
if (isJsc) { if (failures) throw new Error('failed'); } else if (failures) process.exit(1);
