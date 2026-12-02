#!/usr/bin/env bash
# Draait de proeven tegen de Firebase-emulators.
#   ./test/draai.sh regels   alleen de beveiligingsregels (snel)
#   ./test/draai.sh e2e      de hele app in een echte browser
#   ./test/draai.sh          allebei
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
WAT="${1:-alles}"
PROJECT=vonkenboek-test

if [[ "$WAT" == "migratie" || "$WAT" == "alles" ]]; then
  echo "== Omzetting Supabase naar Firestore =="
  node test/migratie.test.mjs
fi

draai() { npx --yes firebase-tools@15 emulators:exec --project "$PROJECT" "$@"; }

if [[ "$WAT" == "regels" || "$WAT" == "alles" ]]; then
  echo "== Beveiligingsregels =="
  draai --only firestore "node test/regels.test.mjs"
fi

if [[ "$WAT" == "e2e" || "$WAT" == "alles" ]]; then
  echo "== De app end-to-end =="
  draai --only auth,firestore "test/met-dev-server.sh"
fi
