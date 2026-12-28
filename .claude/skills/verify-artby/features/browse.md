# Browse the gallery

A visitor sees the hero, the featured Artworks and the gallery, filters it, and opens an Artwork.

## Sub-features

- `home`: hero photo with its framing, featured Artworks, "Sobre Vero".
- `gallery-filter`: Todas, Disponibles, Vendidas.
- `artwork`: photos, details, price, buy buttons or the sold message.
- `missing`: a Spanish not-found page with a way back.

## How to get to it (user POV)

- `/`, the "Galería" and "Sobre Vero" links, "Ver galería" on the hero, or an Artwork card.
- On a phone, the "Abrir menú" button.

## Driving it with Playwright

Preconditions: the baseline in [README](./README.md).

- **All of it.** `pw public-storefront responsive`. Filters change the list and the URL; a sold Artwork has no buy button.
- **Every page on both screens.** `node .claude/skills/verify-artby/scripts/crawl.mjs` exits 0. Then look at `.verify/crawl/guest-*.png`.

## Gotchas

- The gallery defaults to Disponibles, so a sold Artwork is missing from `/galeria`.
- The language and currency labels in the header do nothing, on purpose (CONTEXT.md).
