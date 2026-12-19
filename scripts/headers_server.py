"""Static server that applies the rules of a Cloudflare Pages `_headers` file, for local proofs.
Usage: python3 -I scripts/headers_server.py PORT DIR [HEADERS_FILE]   (default: DIR/_headers)
Supports the subset `site/_headers` uses: path blocks (`/*`, `/sw.js`, `/js/vendor/*`), `Name: value` lines, and `! Name` (detach, so the
header is not sent). The `_headers` file itself is not served, as on Pages."""
import fnmatch, http.server, sys
from pathlib import Path

port, root = int(sys.argv[1]), Path(sys.argv[2]).resolve()
HEADERS = Path(sys.argv[3]).resolve() if len(sys.argv) > 3 else root / "_headers"

def rules(path):
    """Return a list of (pattern, send, detach) blocks. A pattern line starts with `/` and `*` matches anything."""
    blocks, cur = [], None
    if path.exists():
        for raw in path.read_text().splitlines():
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            if raw[:1] == "/":
                cur = (line, [], set())
                blocks.append(cur)
            elif cur is None:
                continue
            elif line.startswith("!"):
                cur[2].add(line[1:].strip().lower())
            elif ":" in line:
                name, value = line.split(":", 1)
                cur[1].append((name.strip(), value.strip()))
    return blocks

if not HEADERS.exists():
    sys.exit("headers file not found: %s (a proof without the real headers is not allowed)" % HEADERS)
BLOCKS = rules(HEADERS)

def headers_for(url_path):
    """Headers that apply to one path: every matching block adds its lines (as Cloudflare Pages does)."""
    out = []
    for pattern, send, _detach in BLOCKS:
        if fnmatch.fnmatchcase(url_path, pattern):
            out.extend(send)
    return out

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(root), **kw)
    def end_headers(self):
        for name, value in headers_for(self.path.split("?")[0]):
            self.send_header(name, value)
        super().end_headers()
    def do_GET(self):
        if self.path.split("?")[0].endswith("/_headers"):
            self.send_error(404); return
        super().do_GET()
    def log_message(self, *a):
        pass

http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
