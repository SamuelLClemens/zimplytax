#!/usr/bin/env bash
# Proves the secret scan can fail. Usage: scripts/test_secret_scan.sh /path/to/gitleaks
# The fake key is made at run time in a temporary folder, so no key-like text is ever committed.
set -euo pipefail
G="${1:?path to gitleaks}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
T="$(mktemp -d)"
trap 'rm -rf "$T"' EXIT
scan() { "$G" dir --no-banner --redact --log-level=error --config="$ROOT/.gitleaks.toml" . >/dev/null 2>&1; }
mkdir -p "$T/site"
cd "$T"
hex="$(openssl rand -hex 32)"
printf '{\n  "css/tokens.css": "%s"\n}\n' "$hex" > site/asset-manifest.json
scan || { echo "FAIL: the manifest checksum line is reported" >&2; exit 1; }
fake="gh""p_$(openssl rand -base64 60 | tr -dc 'A-Za-z0-9' | cut -c1-36)"
printf 'const t = "%s";\n' "$fake" > planted.js
if scan; then echo "FAIL: a planted fake key was not reported" >&2; exit 1; fi
rm planted.js
printf '{\n  "api_token": "%s"\n}\n' "$fake" > site/asset-manifest.json
if scan; then echo "FAIL: a key inside the manifest was not reported" >&2; exit 1; fi
# The exception must cover only the css/tokens.css key, not any checksum-shaped value in the manifest.
printf '{\n  "api_token": "%s"\n}\n' "$(printf 'fixed-word' | openssl dgst -sha256 | awk '{print $NF}')" > site/asset-manifest.json
if scan; then echo "FAIL: a 64-hex token under another key was not reported" >&2; exit 1; fi
echo "PASS: checksum line allowed, planted keys reported"
