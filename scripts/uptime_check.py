#!/usr/bin/env python3
"""Uptime check of the live ZimplyTax site (slice ZT-P9).

Fetches the start page and the release manifest and checks that each answers HTTP 200 with the
expected content, then reads (HEAD, no body) the security and Cache-Control headers that site/_headers promises. Each fetch is tried up to ATTEMPTS times so one network blip does not open an
issue. Uses only the Python standard library and sends no cookies, no identifiers and no body.

Usage: python3 scripts/uptime_check.py [BASE_URL] [--report FILE]
Exit code 0 when healthy, 1 when any check failed. The report (plain text) names each failure.
"""
import json, re, sys, time, urllib.error, urllib.request

DEFAULT_BASE = "https://zimplytax.com/"
ATTEMPTS = 3
PAUSE_SECONDS = 5
TIMEOUT_SECONDS = 20
MAX_BYTES = 2_000_000
VERSION_RE = re.compile(r"^[0-9a-f]{10}$")


def fetch(url, timeout=TIMEOUT_SECONDS):
    """Return (status, body_text). Status 0 means no answer. Never raises."""
    req = urllib.request.Request(url, headers={"User-Agent": "zimplytax-uptime-check"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read(MAX_BYTES).decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception as e:  # DNS failure, timeout, TLS error
        return 0, type(e).__name__


def fetch_headers(url, timeout=TIMEOUT_SECONDS):
    """Read-only HEAD request. Return (status, {lowercase name: value}). Status 0 means no answer. Never raises."""
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "zimplytax-uptime-check"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, {k.lower(): v for k, v in r.getheaders()}
    except urllib.error.HTTPError as e:
        return e.code, {}
    except Exception:
        return 0, {}


# Live header rules (ZT-D6): what site/_headers promises. Each entry: path, header, substring that must be present.
HEADER_RULES = (
    ("", "x-frame-options", "DENY"),
    ("", "content-security-policy", "connect-src 'self'"),
    ("", "strict-transport-security", "max-age="),
    ("", "cache-control", "no-cache"),
    ("sw.js", "cache-control", "no-cache"),
    ("asset-manifest.json", "cache-control", "no-cache"),
)


def judge_headers(status, headers, header, needle):
    if status != 200:
        return None   # the page checks above already report an answer that is not 200
    if needle not in headers.get(header, ""):
        return f"header {header} lacks '{needle}' (has: {headers.get(header, 'nothing')[:80]})"
    return None


def check_headers(base, attempts=ATTEMPTS, pause=PAUSE_SECONDS):
    failures, seen = [], {}
    for path, header, needle in HEADER_RULES:
        problem = "no attempt made"
        for n in range(attempts):
            if path not in seen or n:
                seen[path] = fetch_headers(base + path)
            problem = judge_headers(*seen[path], header, needle)
            if problem is None:
                break
            if n + 1 < attempts:
                time.sleep(pause)
        if problem:
            failures.append(f"{problem} ({base + path})")
    return failures


def judge_start_page(status, body):
    if status != 200:
        return f"start page answered HTTP {status or 'no response'}"
    if "ZimplyTax" not in body or "<html" not in body.lower():
        return "start page answered 200 but does not look like the ZimplyTax page"
    return None


def judge_manifest(status, body):
    if status != 200:
        return f"release manifest answered HTTP {status or 'no response'}"
    try:
        data = json.loads(body)
    except ValueError:
        return "release manifest is not valid JSON"
    if not isinstance(data, dict) or not VERSION_RE.match(str(data.get("version", ""))):
        return "release manifest has no valid version"
    files = data.get("files")
    if not isinstance(files, dict) or "index.html" not in files or "sw.js" not in files:
        return "release manifest does not list index.html and sw.js"
    return None


def run_check(url, judge, attempts=ATTEMPTS, pause=PAUSE_SECONDS):
    problem = "no attempt made"
    for n in range(attempts):
        status, body = fetch(url)
        problem = judge(status, body)
        if problem is None:
            return None
        if n + 1 < attempts:
            time.sleep(pause)
    return problem


def check_site(base, attempts=ATTEMPTS, pause=PAUSE_SECONDS):
    """Return a list of failure sentences (empty list means healthy)."""
    base = base if base.endswith("/") else base + "/"
    failures = []
    for label, path, judge in (("start page", "", judge_start_page),
                               ("release manifest", "asset-manifest.json", judge_manifest)):
        problem = run_check(base + path, judge, attempts, pause)
        if problem:
            failures.append(f"{problem} ({base + path})")
    if not failures:   # header rules only when both files answered, so one outage gives one report
        failures += check_headers(base, attempts, pause)
    return failures


def main(argv):
    args = argv[1:]
    report = None
    if "--report" in args:
        i = args.index("--report")
        report = args[i + 1]
        del args[i:i + 2]
    base = args[0] if args else DEFAULT_BASE
    failures = check_site(base)
    text = "ok: start page and release manifest answer correctly, headers as promised\n" if not failures else \
        "FAIL:\n" + "".join(f"- {f}\n" for f in failures)
    sys.stdout.write(text)
    if report:
        with open(report, "w", encoding="utf-8") as fh:
            fh.write(text)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
