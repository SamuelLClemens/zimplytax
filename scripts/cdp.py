"""Minimal stdlib DevTools client plus headless Chrome launcher (no websocket package needed).
Copy of the local audit driver, kept in the repo so CI runs the browser proofs. Chrome path: env ZT_CHROME, else the
first installed of the usual locations (macOS app, Linux google-chrome / chromium)."""
import base64
import json
import os
import shutil
import socket
import struct
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

def _find_chrome():
    if os.environ.get("ZT_CHROME"):
        return os.environ["ZT_CHROME"]
    for c in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "google-chrome", "google-chrome-stable", "chromium", "chromium-browser"):
        p = c if c.startswith("/") and os.path.exists(c) else shutil.which(c)
        if p:
            return p
    raise FileNotFoundError("no Chrome found: set ZT_CHROME")


CHROME = _find_chrome()
CACHE_DIR = Path(tempfile.gettempdir()) / "zimplytax-proofs"


class CDP:
    def __init__(self, ws_url):
        host_port, path = ws_url[len("ws://"):].split("/", 1)
        host, port = host_port.rsplit(":", 1)
        self.sock = socket.create_connection((host, int(port)), timeout=300)
        key = base64.b64encode(os.urandom(16)).decode()
        req = (
            f"GET /{path} HTTP/1.1\r\nHost: {host_port}\r\nUpgrade: websocket\r\n"
            f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode())
        data = b""
        while b"\r\n\r\n" not in data:
            data += self.sock.recv(4096)
        head, self.buf = data.split(b"\r\n\r\n", 1)
        if b" 101 " not in head.split(b"\r\n")[0]:
            raise RuntimeError(head.decode(errors="replace"))
        self.next_id = 0
        self.events = []

    def _read(self, n):
        while len(self.buf) < n:
            chunk = self.sock.recv(1 << 20)
            if not chunk:
                raise ConnectionError("DevTools connection closed")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def _send(self, payload, opcode=0x1):
        n = len(payload)
        if n < 126:
            head = struct.pack(">BB", 0x80 | opcode, 0x80 | n)
        elif n < 65536:
            head = struct.pack(">BBH", 0x80 | opcode, 0x80 | 126, n)
        else:
            head = struct.pack(">BBQ", 0x80 | opcode, 0x80 | 127, n)
        mask = os.urandom(4)
        self.sock.sendall(head + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(payload)))

    def _message(self):
        parts = []
        while True:
            b1, b2 = self._read(2)
            n = b2 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._read(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._read(8))[0]
            mask = self._read(4) if b2 & 0x80 else None
            payload = self._read(n)
            if mask:
                payload = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
            if b1 & 0x0F == 0x9:
                self._send(payload, 0xA)
                continue
            if b1 & 0x0F == 0x8:
                raise ConnectionError("DevTools closed the connection")
            parts.append(payload)
            if b1 & 0x80:
                return json.loads(b"".join(parts))

    def call(self, method, **params):
        self.next_id += 1
        mid = self.next_id
        self._send(json.dumps({"id": mid, "method": method, "params": params}).encode())
        while True:
            message = self._message()
            if message.get("id") == mid:
                if "error" in message:
                    raise RuntimeError(f"{method}: {message['error']}")
                return message.get("result", {})
            self.events.append(message)

    def value(self, expression, wait=False):
        result = self.call("Runtime.evaluate", expression=expression, returnByValue=True, awaitPromise=wait)
        if "exceptionDetails" in result:
            return {"__exception": result["exceptionDetails"].get("text"), "detail": str(result["exceptionDetails"])[:300]}
        return result.get("result", {}).get("value")

    def sleep(self, ms):
        """Wait inside the page so DevTools events keep flowing into self.events."""
        try:
            self.value(f"new Promise(r => setTimeout(r, {int(ms)}))", wait=True)
        except RuntimeError as e:
            # A page that reloads or navigates while the wait is pending (an update, a route change) cancels it
            # with "Inspected target navigated or closed". That is the flaky CI failure of 2026-12-11 (verify_shell
            # line 111): the wait was cancelled by the reload it was waiting for. Finish the wait outside the page.
            if "navigated or closed" not in str(e):
                raise
            time.sleep(int(ms) / 1000)


def _wait_for(self, expression, timeout=60, step=0.1):
    """Poll a page expression (a promise is awaited) until it is truthy. A navigation in the middle of a poll is not
    an error, it just means the page is not ready yet. Returns True, or False when the time ran out."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            if self.value(expression, wait=True) is True:
                return True
        except (RuntimeError, ConnectionError) as e:
            if "navigated" not in str(e) and "Cannot find context" not in str(e) and "context was destroyed" not in str(e):
                raise
        time.sleep(step)
    return False


def _go(self, url=None, reload=False, ready="true", timeout=120):
    """Navigate (or reload) and wait on state, not on a fixed sleep: the old document is marked first, so the wait
    cannot be satisfied by it; then the new one must be complete and satisfy `ready` (a page expression)."""
    try:
        self.value("window.__zt_old = 1")
    except (RuntimeError, ConnectionError):
        pass
    same_document = False
    if not reload:
        try:
            same_document = self.value("location.href.split('#')[0]") == url.split("#")[0]
        except (RuntimeError, ConnectionError):
            pass
    if reload:
        self.call("Page.reload")
    else:
        self.call("Page.navigate", url=url)
    # a change of the hash only keeps the same document, so there is no new one to wait for
    gone = "true" if same_document else "typeof window.__zt_old === 'undefined'"
    if not self.wait_for(f"document.readyState === 'complete' && {gone} && ({ready})", timeout):
        raise TimeoutError(f"page not ready after {timeout}s: {url or 'reload'}")


CDP.wait_for = _wait_for
CDP.go = _go


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def wait_http(url, timeout=30):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2) as r:
                return r.read()
        except OSError:
            time.sleep(0.3)
    raise TimeoutError(url)


def start_chrome(profile=None, extra=None):
    port = free_port()
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    own_profile = profile is None
    profile = profile or tempfile.mkdtemp(prefix="prof-", dir=str(CACHE_DIR))
    args = [
        CHROME, "--headless=new", "--no-sandbox", f"--remote-debugging-port={port}",
        f"--user-data-dir={profile}", "--no-first-run", "--no-default-browser-check",
        "--hide-scrollbars", "--force-color-profile=srgb",
    ] + (extra or [])
    chrome = subprocess.Popen([*args, "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    wait_http(f"http://127.0.0.1:{port}/json/version")
    req = urllib.request.Request(f"http://127.0.0.1:{port}/json/new?about:blank", method="PUT")
    with urllib.request.urlopen(req, timeout=10) as r:
        target = json.loads(r.read())
    return chrome, profile, own_profile, CDP(target["webSocketDebuggerUrl"])


def stop_chrome(chrome, profile, own_profile, grace=120):
    """Ask Chrome to quit and give it time to flush: with --log-net-log it writes a file of tens of MB on the way
    out, and a kill after a few seconds leaves that file cut in the middle of an event (audit ZT-A9)."""
    chrome.terminate()
    try:
        chrome.wait(timeout=grace)
    except Exception:
        chrome.kill()
        chrome.wait()
        print("WARNING: Chrome did not quit within %ss and was killed; its net log may be cut" % grace, flush=True)
    if own_profile:
        shutil.rmtree(profile, ignore_errors=True)


def read_netlog(path):
    """Events of a Chrome net log written after stop_chrome. A complete file parses as it is. Only if Chrome had to be
    killed is the last event cut: whole trailing events are dropped and a warning is printed, never silently."""
    text = Path(path).read_text(errors="replace")
    if not text.rstrip().endswith("}"):
        text = text.rstrip().rstrip(",") + "]}"
    dropped = 0
    for _ in range(500):
        try:
            events = json.loads(text).get("events", [])
            if dropped:
                print("WARNING: net log was cut; dropped %d trailing events" % dropped, flush=True)
            return events
        except json.JSONDecodeError:
            cut = text.rstrip().rstrip(",").rfind("},\n")
            if cut < 0:
                raise
            text = text[:cut + 1] + "]}"
            dropped += 1
    raise ValueError("net log could not be repaired")


def shot(cdp, path, width, height):
    clip = {"x": 0, "y": 0, "width": width, "height": height, "scale": 1}
    Path(path).write_bytes(base64.b64decode(cdp.call("Page.captureScreenshot", format="png", clip=clip)["data"]))
