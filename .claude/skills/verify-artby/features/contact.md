# Contact and VIP list

A visitor writes to Vero or leaves an email to hear about new Artworks.

## Sub-features

- `contact`: name, email and message, delivered by email.
- `vip`: email saved to the subscriber list.

## How to get to it (user POV)

- `/contacto`, from the header or footer.
- The form at the bottom of the homepage.

## Driving it with Playwright

Preconditions: the baseline in [README](./README.md).

- **Both forms.** `pw public-forms`.
- **Delivery.** `.verify/emails.jsonl` has "Nuevo mensaje de contacto de Visitante E2E", with the visitor's address as `reply_to`.
- **VIP row.** `docker exec verify-artby-pg psql -U postgres -c 'select * from subscribers'`.

## Gotchas

- The contact test skips itself when `RESEND_BASE_URL` is unset, as in CI.
