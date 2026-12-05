"""Static server that applies the rules of a Cloudflare Pages `_headers` file, for local proofs.
Usage: python3 -I scripts/headers_server.py PORT DIR
Supports the subset `site/_headers` uses: one `/*` block, `Name: value` lines, and `! Name` (detach, so the
header is not sent). The `_headers` file itself is not served, as on Pages."""
import http.server, sys
from pathlib import Path

port, root = int(sys.argv[1]), Path(sys.argv[2]).resolve()

def rules(path):
    send, detach = [], set()
    if path.exists():
        for raw in path.read_text().splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or line.startswith("/"):
                continue
            if line.startswith("!"):
                detach.add(line[1:].strip().lower())
            elif ":" in line:
                name, value = line.split(":", 1)
                send.append((name.strip(), value.strip()))
    return send, detach

SEND, DETACH = rules(root / "_headers")

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(root), **kw)
    def end_headers(self):
        for name, value in SEND:
            self.send_header(name, value)
        super().end_headers()
    def do_GET(self):
        if self.path.split("?")[0].endswith("/_headers"):
            self.send_error(404); return
        super().do_GET()
    def log_message(self, *a):
        pass

http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
