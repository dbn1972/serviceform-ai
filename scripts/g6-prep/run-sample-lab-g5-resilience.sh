#!/usr/bin/env bash
# SF-114 — SAMPLE_LAB G5 + resilience execute + TSB publish-path seal prove.
# Sets lab READY flags only for this evidence run. Does NOT claim G6 / CERTIFIED / DigiLocker REAL.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
EVIDENCE="$ROOT/evidence/SF-114-G5-RESILIENCE-TSB"
mkdir -p "$EVIDENCE/junit" "$EVIDENCE/logs" "$EVIDENCE/results"

export SF_M10_G5_PERF_READY=1
export SF_M10_RESILIENCE_READY=1
unset SF_M10_UX4G_READY || true

SHA="$(git rev-parse HEAD)"
echo "$SHA" > "$EVIDENCE/code-sha.txt"
date -u +%Y-%m-%dT%H:%M:%SZ > "$EVIDENCE/ran-at-utc.txt"

echo "== SAMPLE_LAB G5 hold + execute =="
pnpm exec vitest run --config tests/performance/m10/vitest.config.ts \
  2>&1 | tee "$EVIDENCE/logs/g5-execute.log"
if [[ -f evidence/SF-M10-G6-PREREQ/junit/g5-hold.xml ]]; then
  cp evidence/SF-M10-G6-PREREQ/junit/g5-hold.xml "$EVIDENCE/junit/g5-execute.xml"
fi

echo "== SAMPLE_LAB resilience hold + execute =="
pnpm exec vitest run --config tests/resilience/m10/vitest.config.ts \
  2>&1 | tee "$EVIDENCE/logs/resilience-execute.log"
if [[ -f evidence/SF-M10-G6-PREREQ/junit/resilience-hold.xml ]]; then
  cp evidence/SF-M10-G6-PREREQ/junit/resilience-hold.xml "$EVIDENCE/junit/resilience-execute.xml"
fi

echo "== TSB lab seal unit =="
( cd packages/m10-sample-lab && pnpm exec vitest run test/tsb-seal-catalogue.test.ts ) \
  2>&1 | tee "$EVIDENCE/logs/tsb-seal-unit.log"

echo "== API TSB seal lab =="
pnpm --filter @serviceform/api exec vitest run test/tsb-seal-lab.test.ts \
  2>&1 | tee "$EVIDENCE/logs/tsb-seal-api.log"

echo "== G6 connector hold (DigiLocker still deferred) =="
pnpm exec vitest run --config tests/integration/m10/vitest.config.ts \
  tests/integration/m10/g6-connector-hold.test.ts \
  2>&1 | tee "$EVIDENCE/logs/g6-connector-hold.log"

echo "== Capture structured harness results =="
"$ROOT/apps/api/node_modules/.bin/tsx" "$ROOT/scripts/g6-prep/capture-sample-lab-results.ts" "$EVIDENCE/results"

echo "CERTIFIED=false G6=false DigiLocker=DEFERRED — see $EVIDENCE/EVIDENCE.md"
