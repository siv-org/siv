#!/usr/bin/env bash
# Regenerate Lighthouse accessibility HTML + PDF reports for /accessibility-reports.
# Also writes reports-meta.json (scores + date) so the page stays in sync.
# Usage: bash src/accessibility-reports/generate-reports.sh
# Requires network + Chrome. Optional: A11Y_BASE_URL, CHROME_PATH
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/public/accessibility-reports"
META="$ROOT/src/accessibility-reports/reports-meta.json"
mkdir -p "$OUT"

CHROME="${CHROME_PATH:-}"
if [[ -z "$CHROME" ]]; then
  for candidate in \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    "/Applications/Chromium.app/Contents/MacOS/Chromium" \
    "$(command -v google-chrome 2>/dev/null || true)" \
    "$(command -v chromium 2>/dev/null || true)"; do
    if [[ -n "$candidate" && -x "$candidate" ]]; then
      CHROME="$candidate"
      break
    fi
  done
fi
if [[ -z "$CHROME" ]]; then
  echo "Chrome not found. Set CHROME_PATH=/path/to/chrome" >&2
  exit 1
fi

BASE="${A11Y_BASE_URL:-https://siv.org}"
AUTH=$(curl -s -X POST "$BASE/api/demo/mint-auth-token" \
  -H 'Content-Type: application/json' \
  -d '{"method":"plurality"}' | node -e 'const d=JSON.parse(require("fs").readFileSync(0,"utf8")); if(!d.auth) process.exit(1); console.log(d.auth)')

SCORES_JSON='{}'
run_one() {
  local name="$1" url="$2"
  echo "→ $name ($url)"
  npx -y lighthouse "$url" \
    --only-categories=accessibility \
    --output=html --output=json \
    --output-path="$OUT/$name" \
    --chrome-flags="--headless=new --no-sandbox" \
    --quiet >/dev/null
  mv "$OUT/$name.report.html" "$OUT/$name.html"
  local score
  score=$(node -e "console.log(Math.round(require('$OUT/$name.report.json').categories.accessibility.score*100))")
  rm -f "$OUT/$name.report.json"
  "$CHROME" --headless=new --no-sandbox --disable-gpu \
    --print-to-pdf="$OUT/$name.pdf" --no-pdf-header-footer \
    "file://$OUT/$name.html" >/dev/null 2>&1
  SCORES_JSON=$(node -e "const s=JSON.parse(process.argv[1]); s[process.argv[2]]=+process.argv[3]; console.log(JSON.stringify(s))" "$SCORES_JSON" "$name" "$score")
  echo "  $name: $score/100"
}

run_one homepage "$BASE/"
run_one demo "$BASE/demo"
run_one vote "$BASE/election/demo-shared-v4-plurality/vote?auth=${AUTH}&demo=1"
run_one vote-submitted "$BASE/election/demo-shared-v4-plurality/vote?auth=preview-submission"

node -e '
const scores = JSON.parse(process.argv[1])
const date = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
require("fs").writeFileSync(process.argv[2], JSON.stringify({ date, scores }, null, 2) + "\n")
console.log("\nWrote", process.argv[2])
console.log(JSON.stringify({ date, scores }, null, 2))
' "$SCORES_JSON" "$META"
