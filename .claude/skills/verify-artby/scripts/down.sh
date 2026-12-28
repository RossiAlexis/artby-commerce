#!/usr/bin/env bash
# Stops only what up.sh started. Evidence in .verify/ stays.
source "$(dirname "$0")/env.sh"
for name in next services; do
  file="$VERIFY_DIR/$name.pid"
  [ -f "$file" ] || continue
  pid="$(cat "$file")"
  pkill -P "$pid" 2>/dev/null
  kill "$pid" 2>/dev/null
  rm -f "$file"
done
docker rm -f verify-artby-pg >/dev/null 2>&1
rm -rf "$VERIFY_ROOT/public/zz-blob-test"
rm -f "$VERIFY_DIR/key.pem" "$VERIFY_DIR/cert.pem"
echo "stopped"
