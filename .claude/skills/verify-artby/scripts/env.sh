# Settings for the disposable verification stack. Source it; it holds no real secret.
# Every value overrides .env.local, so nothing here can reach Neon, Vercel Blob or Resend.
export VERIFY_ROOT="$(git rev-parse --show-toplevel)"
export VERIFY_SKILL="$VERIFY_ROOT/.claude/skills/verify-artby"
export VERIFY_DIR="$VERIFY_ROOT/.verify"
export VERIFY_PORT="${VERIFY_PORT:-3100}"
export BASE_URL="http://localhost:$VERIFY_PORT"
export DATABASE_URL="postgresql://postgres:pw@localhost/postgres"
export DIRECT_URL="$DATABASE_URL"
# The Neon driver only speaks TLS websockets; services.mjs answers with a self-signed certificate.
export NODE_TLS_REJECT_UNAUTHORIZED=0 NODE_NO_WARNINGS=1
export AUTH_SECRET=verify-only AUTH_TRUST_HOST=true AUTH_URL="$BASE_URL"
export AUTH_GOOGLE_ID= AUTH_GOOGLE_SECRET=
export RESEND_API_KEY=re_fake RESEND_BASE_URL=http://localhost:55480/resend
export EMAIL_FROM=tienda@example.com ADMIN_EMAIL=admin-inbox@example.com
export VERCEL_OIDC_TOKEN= BLOB_STORE_ID= BLOB_READ_WRITE_TOKEN=vercel_blob_rw_fakestore_fake
export VERCEL_BLOB_API_URL=http://localhost:55480 VERCEL_BLOB_RETRIES=0
export NEXT_TELEMETRY_DISABLED=1
