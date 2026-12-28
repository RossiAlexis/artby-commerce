# Verification map

What a user can do in the shop and in the admin, and how to prove each part works.

## Baseline

- `up.sh` printed READY and `doctor.sh` is all ok.
- `source .claude/skills/verify-artby/scripts/env.sh` ran in this shell.
- Commands below shorten `npx playwright test -c .claude/skills/verify-artby/scripts/playwright.config.ts` to `pw`.
- Each seeded Artwork belongs to one test. `e2e/fixtures/constants.ts` says which.

## Features

- [Browse the gallery](./browse.md): homepage, filters, Artwork page, missing pages.
- [Buy an Artwork](./buy.md): cart, 15-minute Reservation, checkout, gift, emails.
- [Customer account](./account.md): sign-up, sign-in, order history, privacy.
- [Contact and VIP list](./contact.md): the two public forms.
- [Manage Artworks](./admin-artworks.md): create, edit, photos, sold/visible/featured, delete.
- [Manage Orders](./admin-orders.md): ship, deliver, archive.
- [Site and shop settings](./admin-settings.md): texts, hero and "Sobre mí" photos with framing, Ajustes.
