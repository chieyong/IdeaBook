#!/usr/bin/env bash
# Start de dev-server tegen de emulators en draait daar de browserproeven op.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
npx vite --mode emulator --port 5179 --strictPort > /tmp/vonkenboek-e2e-vite.log 2>&1 &
PID=$!
for _ in $(seq 1 40); do curl -sf -o /dev/null http://127.0.0.1:5179/ && break; sleep 1; done
node test/e2e.test.mjs
UITKOMST=$?
kill $PID 2>/dev/null
exit $UITKOMST
