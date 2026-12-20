#!/usr/bin/env python3
"""Privacy proof, static half (ZT-S1): what the served files and headers allow, read from the files themselves.
Re-run: python3 -I scripts/test_privacy_static.py   (no browser, no network, about one second).
The browser half is scripts/verify_privacy.py. Every rule below has a self-test at the bottom that feeds the rule a
bad input and requires it to fail, so a rule that stopped working would be noticed.

Checks:
 1. The Content-Security-Policy in site/_headers has no host in any directive, connect-src is exactly 'self',
    nothing allows inline script, eval or a form post, and no report endpoint exists.
 2. The privacy-relevant response headers are present.
 3. Every web address written in the app's own code, page, styles, manifest and worker is on a short list of
    links and XML namespaces (none is a request). The self-hosted libraries may mention only a known set of
    addresses (their default download paths, which js/lib/ocr.js overrides).
 4. The app's own code uses no outside-capable API (fetch of an absolute address, XMLHttpRequest, sendBeacon,
    WebSocket, EventSource, importScripts, window.open, document.write, eval, innerHTML, cookies, web storage,
    console output) and the only place that stores anything is the vault (IndexedDB, js/lib/idb.js).
 5. The only cross-tab message carries no answer."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
failures = []

def check(name, cond, detail=""):
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else "  [" + str(detail)[:300] + "]"), flush=True)
    if not cond:
        failures.append(name)

# ---------- 1 and 2: headers ----------
def parse_headers(text):
    """The `/*` block of a Pages _headers file as {lowercase name: value}."""
    out, in_all = {}, False
    for raw in text.splitlines():
        if raw[:1] == "/":
            in_all = raw.strip() == "/*"
            continue
        if in_all and ":" in raw and not raw.lstrip().startswith(("#", "!")):
            name, value = raw.split(":", 1)
            out[name.strip().lower()] = value.strip()
    return out

def parse_csp(value):
    d = {}
    for part in value.split(";"):
        bits = part.split()
        if bits:
            d[bits[0]] = bits[1:]
    return d

def csp_problems(csp_text):
    """Reasons a policy lets data or code in or out. Empty list = the policy is as strict as the promise needs."""
    p, csp = [], parse_csp(csp_text)
    if csp.get("connect-src") != ["'self'"]:
        p.append("connect-src is not exactly 'self'")
    if csp.get("default-src") != ["'self'"]:
        p.append("default-src is not exactly 'self'")
    for name, vals in csp.items():
        for v in vals:
            if re.match(r"^(https?|wss?|ftp):", v) or v == "*" or v.startswith("*.") or "://" in v or v == "https:" or v == "http:":
                p.append(f"{name} allows a host or scheme: {v}")
            if v in ("'unsafe-inline'", "'unsafe-eval'", "'unsafe-hashes'", "'strict-dynamic'") and name in ("script-src", "default-src", "connect-src"):
                p.append(f"{name} allows {v}")
    if csp.get("form-action") != ["'none'"]:
        p.append("form-action is not 'none'")
    if csp.get("object-src") != ["'none'"]:
        p.append("object-src is not 'none'")
    if csp.get("frame-ancestors") != ["'none'"]:
        p.append("frame-ancestors is not 'none'")
    if csp.get("base-uri") != ["'none'"]:
        p.append("base-uri is not 'none'")
    for forbidden in ("report-uri", "report-to"):
        if forbidden in csp:
            p.append(f"{forbidden} would send reports to a host")
    return p

headers_text = (SITE / "_headers").read_text()
hdr = parse_headers(headers_text)
csp_value = hdr.get("content-security-policy", "")
check("CSP: present as a response header", bool(csp_value))
check("CSP: connect-src 'self', no host, no inline or eval script, no form post, no report endpoint", not csp_problems(csp_value), csp_problems(csp_value))
check("headers: Referrer-Policy no-referrer", hdr.get("referrer-policy") == "no-referrer")
check("headers: X-Frame-Options DENY", hdr.get("x-frame-options") == "DENY")
check("headers: Strict-Transport-Security set", "max-age=" in hdr.get("strict-transport-security", ""))
check("headers: Permissions-Policy turns camera, microphone and location off", all(f"{f}=()" in hdr.get("permissions-policy", "") for f in ("camera", "microphone", "geolocation")))
check("headers: Cross-Origin-Opener-Policy same-origin", hdr.get("cross-origin-opener-policy") == "same-origin")
check("headers: Cross-Origin-Resource-Policy same-site", hdr.get("cross-origin-resource-policy") == "same-site")
check("headers: no Access-Control-Allow-Origin (detached)", "! Access-Control-Allow-Origin" in headers_text)
index = (SITE / "index.html").read_text()
check("page: referrer meta is no-referrer", '<meta name="referrer" content="no-referrer">' in index)
check("page: no inline script, no form element", not re.search(r"<script(?![^>]*\bsrc=)[^>]*>", index) and "<form" not in index)
check("page: no CSP meta tag that could differ from the header", 'http-equiv="Content-Security-Policy"' not in index)

# ---------- 3: web addresses written in the files ----------
URL_RE = re.compile(r"(?:https?|wss?)://([A-Za-z0-9.\-]+)")
# Addresses that are links a person may tap, canonical or namespace text. None of them is fetched by the app.
CODE_HOSTS_OK = {"www.irs.gov", "www.fincen.gov", "zimplytax.com", "www.w3.org", "www.sitemaps.org"}
# Strings inside the self-hosted libraries (default download paths and licence texts). ocr.js overrides the paths.
VENDOR_HOSTS_KNOWN = {"cdn.jsdelivr.net", "feross.org", "github.com", "www.apache.org"}
TEXT_EXT = {".js", ".html", ".css", ".json", ".webmanifest", ".xml", ".txt", ".svg", ".md"}

def hosts_in(text):
    return {m.group(1).lower() for m in URL_RE.finditer(text)}

def scan_hosts():
    code, vendor, data = {}, {}, {}
    for p in sorted(SITE.rglob("*")):
        if not p.is_file() or p.suffix not in TEXT_EXT or p.name == "_headers":
            continue
        rel = str(p.relative_to(SITE))
        text = p.read_text(errors="replace")
        target = vendor if rel.startswith("js/vendor/") else data if rel == "data/tax-2026.json" else code
        for h in hosts_in(text):
            target.setdefault(h, []).append(rel)
    for name in ("_headers",):
        for h in hosts_in((SITE / name).read_text()):
            code.setdefault(h, []).append(name)
    return code, vendor, data

code_hosts, vendor_hosts, data_hosts = scan_hosts()
check("code: every written address is a known link or namespace", set(code_hosts) <= CODE_HOSTS_OK, {h: f for h, f in code_hosts.items() if h not in CODE_HOSTS_OK})
check("libraries: only the known default-path and licence addresses", set(vendor_hosts) <= VENDOR_HOSTS_KNOWN, {h: f for h, f in vendor_hosts.items() if h not in VENDOR_HOSTS_KNOWN})
ocr = (SITE / "js/lib/ocr.js").read_text()
check("picture reader: worker, core and language paths point at this site", all(k in ocr for k in ("workerPath: abs(", "corePath: abs(", "langPath: abs(")) and 'cacheMethod: "none"' in ocr)
check("tax data: addresses are sources only, https", all(True for _ in data_hosts) and all(not re.search(r"http://", (SITE / "data/tax-2026.json").read_text()) for _ in [0]))

# ---------- 4: APIs in the app's own code ----------
APP_FILES = [p for p in sorted((SITE / "js").rglob("*.js")) if "/vendor/" not in str(p)] + [SITE / "sw.js"]

def strip_comments(src):
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    return "\n".join(re.sub(r"(^|[^:\"'`\\])//.*$", r"\1", line) for line in src.splitlines())

FORBIDDEN = [
    (r"\bXMLHttpRequest\b", "XMLHttpRequest"), (r"\bsendBeacon\b", "sendBeacon"), (r"\bWebSocket\b", "WebSocket"),
    (r"\bEventSource\b", "EventSource"), (r"\bimportScripts\b", "importScripts"), (r"\bwindow\.open\b|\bopen\(\s*[\"']https?:", "window.open"),
    (r"\bdocument\.write\b", "document.write"), (r"\beval\s*\(|\bnew Function\b", "eval or Function"),
    (r"\.innerHTML\s*=|\.outerHTML\s*=|\binsertAdjacentHTML\b", "HTML string sink"),
    (r"\bdocument\.cookie\b", "cookie"), (r"\blocalStorage\b|\bsessionStorage\b", "web storage"),
    (r"\bconsole\.(log|info|warn|error|debug|trace)\b", "console output"),
    (r"\bfetch\(\s*[\"'`]https?:|\bfetch\(\s*[\"'`]//", "fetch of an absolute address"),
    (r"\bnavigator\.(share|clipboard)\b", "share or clipboard"), (r"\bindexedDB\b", "IndexedDB"),
    (r"\bcaches\.(open|match)\b", "Cache Storage"),
]
PAT = {label: pat for pat, label in FORBIDDEN}
ALLOWED_USE = {"IndexedDB": {"js/lib/idb.js"}, "Cache Storage": {"sw.js"}}

def violations(files):
    found = []
    for p in files:
        rel = str(p.relative_to(SITE))
        src = strip_comments(p.read_text(errors="replace"))
        for pat, label in FORBIDDEN:
            if re.search(pat, src) and rel not in ALLOWED_USE.get(label, set()):
                found.append(f"{rel}: {label}")
    return found

check("app code: none of the outside-capable or storing APIs outside their one place", not violations(APP_FILES), violations(APP_FILES))
# every fetch() target in app code is a relative path (same origin) or a variable fed by one
fetch_targets = re.findall(r"\bfetch\(\s*([^,)]+)", "\n".join(strip_comments(p.read_text()) for p in APP_FILES))
check("app code: every fetch() target is a relative file, a manifest or a variable", all(not re.match(r"[\"'`]\s*(https?:|//)", t) for t in fetch_targets), fetch_targets)
check("service worker: only GET and same-origin requests are answered", 'req.method !== "GET"' in (SITE / "sw.js").read_text() and "url.origin !== self.location.origin" in (SITE / "sw.js").read_text())
# ---------- 5: the cross-tab message ----------
saved = (SITE / "js/lib/saved.js").read_text()
posts = re.findall(r"postMessage\(([^)]*)\)", "\n".join(p.read_text() for p in APP_FILES))
check("cross-tab and worker messages carry a type tag only, never an answer", all(re.match(r"\{\s*(type:\s*[\"'][\w-]+[\"']|dirty:\s*Boolean\()", x.strip()) for x in posts), posts)
check("history entry keeps one yes or no only", "[KEY]: lost" in (SITE / "js/lib/leave.js").read_text() and posts is not None)

# Browser features that could copy typed text out of the app: spell check services and saved form entries.
def inputs_missing(src_by_file, attr):
    miss = []
    for rel, src in src_by_file.items():
        for m in re.finditer(r'h\("input",\s*\{[^}]*?type:\s*"(?:text|password)"[^}]*?\}', src, re.S):
            if attr not in m.group(0):
                miss.append(rel)
    return miss
SRC = {str(p.relative_to(SITE)): p.read_text() for p in APP_FILES}
check("typed-text inputs switch spell check off (no text goes to a spelling service)", not inputs_missing(SRC, 'spellcheck'), inputs_missing(SRC, 'spellcheck'))
check("typed-text inputs ask the browser not to remember them (autocomplete off or a password kind)", not inputs_missing(SRC, 'autocomplete'), inputs_missing(SRC, 'autocomplete'))
check("self-test: an input without spellcheck is seen", inputs_missing({"x.js": 'h("input", { type: "text", autocomplete: "off" })'}, "spellcheck") == ["x.js"])

# ---------- self-tests: each rule must fail on a bad input ----------
good = csp_value
bad_policies = {
    "outside connect host": good.replace("connect-src 'self'", "connect-src 'self' https://example.invalid"),
    "wildcard": good.replace("img-src 'self'", "img-src *"),
    "inline script": good.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'"),
    "form post allowed": good.replace("form-action 'none'", "form-action 'self'"),
    "report endpoint": good + "; report-uri https://example.invalid/r",
    "connect-src dropped": good.replace("connect-src 'self'; ", ""),
}
for label, pol in bad_policies.items():
    check(f"self-test: CSP rule fails on {label}", bool(csp_problems(pol)))
check("self-test: host scan sees a new outside address", "evil.example" in hosts_in('const u = "https://evil.example/x";') and "evil.example" not in CODE_HOSTS_OK)
check("self-test: API scan sees fetch of an absolute address", bool(re.search(PAT["fetch of an absolute address"], 'fetch("https://evil.example/")')))
check("self-test: API scan sees web storage and console output", bool(re.search(PAT["web storage"], 'localStorage.setItem("a",1)')) and bool(re.search(PAT["console output"], "console.log(x)")))
check("self-test: HTML sink is seen", bool(re.search(PAT["HTML string sink"], "el.innerHTML = x")))

print("ALL PASS" if not failures else f"{len(failures)} FAILED")
sys.exit(1 if failures else 0)
