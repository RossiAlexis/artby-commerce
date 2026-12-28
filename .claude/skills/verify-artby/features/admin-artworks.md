# Manage Artworks

The admin adds Artworks with photos, edits them, and decides what the public sees.

## Sub-features

- `create`, `edit`, `delete`.
- `photos`: add, reorder by dragging, remove.
- `flags`: sold, visible, featured.
- `delete-blocked`: an Artwork with an Order can only be hidden.

## How to get to it (user POV)

- `/admin` or `/admin/artworks`, then "+ Agregar obra", "Editar" or "Eliminar".

## Driving it with Playwright

Preconditions: the baseline in [README](./README.md).

- **All of it.** `pw admin-artworks`.
- **Removing a photo on a phone.** `pw responsive -g "without a mouse"`.

## Gotchas

- Reordering photos has no browser test. Check it by hand when you touch it.
