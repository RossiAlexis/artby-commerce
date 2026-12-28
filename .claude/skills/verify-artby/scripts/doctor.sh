#!/usr/bin/env bash
# Read-only: is this stack ours, complete and worth driving?
source "$(dirname "$0")/env.sh"
failed=0
check() { if eval "$2" >/dev/null 2>&1; then echo "ok    $1"; else echo "FAIL  $1"; failed=1; fi; }
check "next was started by up.sh" 'kill -0 "$(cat "$VERIFY_DIR/next.pid")"'
check "service stand-ins are running" 'kill -0 "$(cat "$VERIFY_DIR/services.pid")"'
check "database is seeded" 'docker exec verify-artby-pg psql -U postgres -tAc "select 1 from artworks limit 1" | grep -q 1'
check "app shows this database" 'curl -s "$BASE_URL/galeria?status=all" | grep -q "Acuarela del Río E2E"'
exit $failed
