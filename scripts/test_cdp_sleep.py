"""Proof of the cause of the flaky browser proofs (ZT-P3, 2026-12-12): a wait inside the page (CDP.sleep) is cancelled
with "Inspected target navigated or closed" when the page navigates while the wait is pending, which is exactly
what the update and reload steps of verify_shell.py do. Old behaviour: RuntimeError. Fixed behaviour: the wait
finishes and the proof goes on. Needs Chrome; run locally (python3 -I scripts/test_cdp_sleep.py)."""
import subprocess, sys, tempfile, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http

# A page that reloads itself 700 ms after loading, once per navigation (what the update step does).
tmp = tempfile.mkdtemp()
Path(tmp, "r.html").write_text("<!doctype html><script>setTimeout(() => location.reload(), 700)</script>")
port = free_port()
server = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1", "--directory", tmp],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
NAV = f"http://127.0.0.1:{port}/r.html"
wait_http(NAV)
chrome, prof, own, c = start_chrome()
try:
    c.call("Runtime.enable"); c.call("Page.enable")
    c.call("Page.navigate", url=NAV); time.sleep(0.3)   # the page is loaded; it reloads itself at 700 ms
    t0 = time.time()
    raised = None
    try:
        c.sleep(1200)           # pending while the page navigates after 700 ms
    except RuntimeError as e:
        raised = str(e)
    waited = time.time() - t0
    # The unfixed form, for the record: the raw in-page wait raises.
    c.call("Page.navigate", url=NAV); time.sleep(0.3)
    raw = None
    try:
        c.value("new Promise(r => setTimeout(r, 1200))", wait=True)
    except RuntimeError as e:
        raw = str(e)
finally:
    stop_chrome(chrome, prof, own); server.terminate()
ok_fixed = raised is None and waited >= 1.0
ok_raw = raw is not None and "navigated or closed" in raw
print(("PASS" if ok_raw else "FAIL"), "the raw in-page wait is cancelled by a navigation:", raw)
print(("PASS" if ok_fixed else "FAIL"), f"CDP.sleep survives the navigation and waits {waited:.2f} s (raised: {raised})")
print("ALL PASS" if ok_raw and ok_fixed else "FAILED")
sys.exit(0 if ok_raw and ok_fixed else 1)
