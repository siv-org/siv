#!/usr/bin/env bash
# Regenerate Lighthouse accessibility HTML + PDF reports for /accessibility-reports.
# Usage: bash src/accessibility-reports/generate-reports.sh
# Requires network + Chrome. Afterward, update dates/scores in AccessibilityReportsPage.tsx if needed.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/public/accessibility-reports"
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
  echo "  $name: $score/100"
}

run_one homepage "$BASE/"
run_one demo "$BASE/demo"
run_one vote "$BASE/election/demo-shared-v4-plurality/vote?auth=${AUTH}&demo=1"

echo
echo "Done. If scores/dates changed, update REPORTS in src/accessibility-reports/AccessibilityReportsPage.tsx"
