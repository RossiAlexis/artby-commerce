#!/usr/bin/env bash
# Starts Postgres, the service stand-ins and `next dev`, all disposable. Ready when it prints READY.
set -euo pipefail
source "$(dirname "$0")/env.sh"
cd "$VERIFY_ROOT"

for port in 443 55432 55480 "$VERIFY_PORT"; do
  if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Port $port is taken. Run down.sh if it is ours; otherwise leave it alone." >&2
    exit 1
  fi
done

mkdir -p "$VERIFY_DIR"
rm -f "$VERIFY_DIR/emails.jsonl"
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=localhost \
  -keyout "$VERIFY_DIR/key.pem" -out "$VERIFY_DIR/cert.pem" 2>/dev/null

docker run -d --name verify-artby-pg -e POSTGRES_PASSWORD=pw \
  -e POSTGRES_HOST_AUTH_METHOD=password \
  -e POSTGRES_INITDB_ARGS="--auth-host=password" \
  -p 127.0.0.1:55432:5432 postgres:18 >/dev/null
nohup node "$VERIFY_SKILL/scripts/services.mjs" >"$VERIFY_DIR/services.log" 2>&1 &
echo $! >"$VERIFY_DIR/services.pid"

# TCP, not the socket: the image's init phase answers on the socket first.
for _ in $(seq 60); do
  docker exec verify-artby-pg pg_isready -q -h 127.0.0.1 && break
  sleep 0.5
done
npx tsx "$VERIFY_SKILL/scripts/seed.ts"

nohup npx next dev -p "$VERIFY_PORT" >"$VERIFY_DIR/next.log" 2>&1 &
echo $! >"$VERIFY_DIR/next.pid"
for _ in $(seq 60); do
  curl -sf -o /dev/null "$BASE_URL/" && { echo "READY $BASE_URL"; exit 0; }
  sleep 0.5
done
echo "The app did not answer. See $VERIFY_DIR/next.log" >&2
exit 1
