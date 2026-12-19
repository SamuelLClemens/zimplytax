#!/usr/bin/env python3
"""Tests of scripts/uptime_check.py against a local server (no outside network)."""
import http.server, importlib.util, json, os, subprocess, sys, tempfile, threading
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("uptime_check", HERE / "uptime_check.py")
uc = importlib.util.module_from_spec(spec); spec.loader.exec_module(uc)

GOOD_MANIFEST = json.dumps({"version": "99bec40a18", "files": {"index.html": "a", "sw.js": "b"}})
STATE = {"mode": "good"}


class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_HEAD(self):
        mode = STATE["mode"]
        self.send_response(200)
        if mode != "noheaders":
            self.send_header("X-Frame-Options", "DENY")
            self.send_header("Content-Security-Policy", "default-src 'self'; connect-src 'self'")
            self.send_header("Strict-Transport-Security", "max-age=15552000")
            self.send_header("Cache-Control", "public, max-age=31536000" if mode == "longcache" and self.path != "/js/x" else "no-cache")
        self.end_headers()

    def do_GET(self):
        mode = STATE["mode"]
        if mode == "down":
            self.send_response(503); self.end_headers(); return
        page = self.path in ("/", "/index.html")
        if page:
            body = b"<html><title>ZimplyTax</title></html>" if mode != "wrongpage" else b"<html>parked domain</html>"
        else:
            body = GOOD_MANIFEST.encode() if mode != "badmanifest" else b"not json"
            if mode == "nomanifest":
                self.send_response(404); self.end_headers(); return
        self.send_response(200); self.send_header("Content-Length", str(len(body))); self.end_headers()
        self.wfile.write(body)


srv = http.server.HTTPServer(("127.0.0.1", 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_port}/"
fails = []

def expect(name, cond):
    print(("ok   " if cond else "FAIL ") + name)
    if not cond: fails.append(name)

def check(mode):
    STATE["mode"] = mode
    return uc.check_site(BASE, attempts=2, pause=0)

expect("healthy site gives no failures", check("good") == [])
f = check("down")
expect("HTTP 503 fails both checks", len(f) == 2 and "503" in f[0])
f = check("noheaders")
expect("missing security headers fail, one line each", len(f) == 6 and any("x-frame-options" in x for x in f))
f = check("longcache")
expect("a cacheable start page, worker and manifest fail", len(f) == 3 and all("cache-control" in x for x in f))
expect("wrong page content fails the start page only", len(check("wrongpage")) == 1)
expect("header rules are skipped when the page itself failed", len(check("down")) == 2)
expect("invalid manifest JSON fails", any("not valid JSON" in x for x in check("badmanifest")))
expect("missing manifest (404) fails", any("404" in x for x in check("nomanifest")))
expect("manifest without version is rejected", uc.judge_manifest(200, '{"files":{"index.html":"a","sw.js":"b"}}') is not None)
expect("manifest without sw.js is rejected", uc.judge_manifest(200, '{"version":"99bec40a18","files":{"index.html":"a"}}') is not None)
expect("no response (status 0) fails", uc.judge_start_page(0, "URLError") is not None)

# Retry: first answer bad, second good, so the check passes.
calls = {"n": 0}
orig = uc.fetch
def flaky(url, timeout=0):
    calls["n"] += 1
    return (503, "") if calls["n"] == 1 else (200, "<html>ZimplyTax</html>")
uc.fetch = flaky
expect("one blip is retried and passes", uc.run_check("x", uc.judge_start_page, attempts=3, pause=0) is None)
uc.fetch = orig

# Unreachable host: closed port gives status 0, not an exception.
srv.shutdown(); srv.server_close()
expect("unreachable host fails without raising", len(uc.check_site(BASE, attempts=1, pause=0)) == 2)

# Command line: exit code 1 and a report file on failure.
with tempfile.TemporaryDirectory() as d:
    rep = os.path.join(d, "r.txt")
    r = subprocess.run([sys.executable, "-I", str(HERE / "uptime_check.py"), BASE, "--report", rep],
                       capture_output=True, text=True, timeout=120)
    expect("command line exits 1 on failure", r.returncode == 1)
    expect("report file starts with FAIL", Path(rep).read_text().startswith("FAIL"))

sys.exit(1 if fails else 0)
