---
name: verify-artby
description: Drive the real Art by Vero Miller shop and its admin in a browser, on a disposable local stack, to prove a change works for a visitor, a customer or the admin. Use when asked to verify, smoke-test, demo or screenshot this app, before merging a user-facing change, or when `pnpm test` / `pnpm test:e2e` cannot run because the Neon keys are missing.
---

# Verify Art by Vero Miller

The stack is a Docker Postgres, local stand-ins for Neon's websocket, Vercel Blob and Resend, and `next dev` on port 3100. It cannot reach production: `scripts/env.sh` overrides every service setting in `.env.local`.

Run every command from the repo root. Needs Docker running, Node 22, `pnpm install`, and once `pnpm exec playwright install chromium`.

## Launch

```sh
.claude/skills/verify-artby/scripts/up.sh      # prints READY http://localhost:3100
source .claude/skills/verify-artby/scripts/env.sh
```

`up.sh` starts from an empty database, applies every migration and seeds `e2e/fixtures/seed.ts`. It refuses to start if port 443, 55432, 55480 or 3100 is taken. Only one stack can run at a time, because 443 is fixed by the Neon driver.

## Doctor

```sh
.claude/skills/verify-artby/scripts/doctor.sh  # every line must say ok
```

Run it first whenever something looks off.

## Drive

Read [`features/README.md`](features/README.md), then the file for the flow you changed.

```sh
K=.claude/skills/verify-artby/scripts
node $K/crawl.mjs                                             # every page, guest and admin, computer and phone
npx playwright test -c $K/playwright.config.ts                # all flows
npx playwright test -c $K/playwright.config.ts -g "gift"      # one flow
npx vitest run --config $K/vitest.config.ts                   # unit and database tests
npx next build                                                # not `pnpm build`, which also migrates
```

The Playwright suite buys and deletes seeded Artworks, so it passes once per launch. Run `npx tsx $K/seed.ts` before running it again. Vitest uses its own database and can run alongside.

For anything the suite does not cover, write a short Playwright script against `$BASE_URL`. Find controls by role and Spanish label. Sign in with `e2e/fixtures/auth.ts` and the credentials in `e2e/fixtures/constants.ts`.

## Evidence

Everything lands in `.verify/`, which is ignored by git and survives cleanup.

- `crawl/*.png`: a screenshot per page, role and device. Look at them; the crawler cannot see an ugly page.
- `playwright/`: a trace for each failed test.
- `emails.jsonl`: every email the app sent, one JSON object per line with `to`, `subject` and `html`.
- `next.log`: server errors.

Prove the action and its result. After a purchase, check the Order in the admin and both emails, not only the thank-you message.

## Cleanup

```sh
.claude/skills/verify-artby/scripts/down.sh
```

It stops only what `up.sh` started. Run it after a failed launch too.

## What this does not prove

- Real Neon, Vercel Blob, Resend delivery or Google sign-in.
- Vercel's image service. Locally Next's own optimizer resizes photos.
- Deleting replaced photos from Blob. Local uploads have no `https://` URL, so the app skips it.
- Payment. The app does not charge yet.
