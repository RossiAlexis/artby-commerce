# Manage Orders

The admin sees each Order, moves it from paid to shipped to delivered, and archives it.

## Sub-features

- `list`: active and archived.
- `detail`: buyer, address, gift, Artworks.
- `status`: ship, deliver, archive.

## How to get to it (user POV)

- `/admin/orders`. On a phone, Orders are cards that open a sheet.

## Driving it with Playwright

Preconditions: the baseline in [README](./README.md).

- **Whole life of an Order.** `pw shopping -g "gift purchase"`.
- **Detail.** `pw admin-settings-orders -g "Orders list"`.

## Gotchas

- Status only moves forward. Changing it sends no email.
- Seeded Orders have no address, so "Envío" shows only commas.
