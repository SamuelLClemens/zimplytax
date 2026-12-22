#!/usr/bin/env python3
"""Regenerate site/asset-manifest.json from the files the service worker precaches.

The service worker reads the manifest's `version` (a hash of all file hashes) as its cache
name, so any content change ships to returning users automatically. Never bump by hand.
scripts/check.py imports compute() from this file, so the guard and the builder cannot drift.
"""
import datetime, hashlib, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"              # Cloudflare Pages output directory: the only published folder
MANIFEST = SITE / "asset-manifest.json"
RELEASE = SITE / "js" / "release.js"   # the date in the footer; rewritten only when a shipped file changes
INCLUDE = ["index.html", "sw.js", "css", "js", "data", "forms", "manifest.webmanifest", "icons"]
EXCLUDE_SUFFIX = {".map"}
EXCLUDE_NAME = {".DS_Store"}
EXCLUDE_DIR = "js/vendor/"   # picture reader: lazy, cached on first use (sw.js), pinned by SHA256SUMS

# Kept at install in the long-lived vendor cache, so it is hash-checked too (full SHA-256).
VENDOR_FILES = ["js/vendor/pdf-lib-1.17.1/pdf-lib.esm.min.js"]

def files(site=SITE):
    for item in INCLUDE:
        p = site / item
        if p.is_file():
            yield p
        elif p.is_dir():
            yield from (f for f in sorted(p.rglob("*"))
                        if f.is_file() and f.suffix not in EXCLUDE_SUFFIX and f.name not in EXCLUDE_NAME
                        and not str(f.relative_to(site)).startswith(EXCLUDE_DIR))

def version_of(files_map, vendor_map):
    """The release id: a hash of every path and full file hash. sw.js recomputes it at install."""
    text = "".join(f"{k}{v}" for k, v in sorted(files_map.items())) + "|" + "".join(f"{k}{v}" for k, v in sorted(vendor_map.items()))
    return hashlib.sha256(text.encode()).hexdigest()[:10]

def compute(site=SITE):
    """Full SHA-256 per file: the service worker stores a file only when its bytes match."""
    hashes = {str(f.relative_to(site)): hashlib.sha256(f.read_bytes()).hexdigest() for f in files(site)}
    vendor = {v: hashlib.sha256((site / v).read_bytes()).hexdigest() for v in VENDOR_FILES}
    return {"version": version_of(hashes, vendor), "files": hashes, "vendor": vendor}

def main():
    try:
        old = json.loads(MANIFEST.read_text())["version"]
    except (OSError, ValueError, KeyError):   # missing, or left with merge conflict marks: write it afresh
        old = None
    m = compute()
    if m["version"] != old:
        RELEASE.write_text("// Written by scripts/build-manifest.py: the day this release was built. Do not edit.\n"
                           f'export const RELEASE_DATE = "{datetime.date.today().isoformat()}";\n')
        m = compute()
    MANIFEST.write_text(json.dumps(m, indent=1) + "\n")
    print(f"site/asset-manifest.json: {len(m['files'])} files, version {m['version']}")

if __name__ == "__main__":
    main()
