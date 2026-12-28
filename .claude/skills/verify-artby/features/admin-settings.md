# Site and shop settings

The admin edits the site's texts, frames the hero and "Sobre mí" photos before publishing them, and sets shop policy.

## Sub-features

- `texts`: announcement, tagline, bio, messages.
- `hero-photo`: one framing for computers, one for phones, and a fade only where the text needs it.
- `about-photo`: one framing for every screen.
- `reframe`: change a framing without uploading again.
- `ajustes`: notification email, shipping policy, Instagram, language.
- `password`: changing it signs out every other admin session. `pw admin-password`.

## How to get to it (user POV)

- `/admin/site-settings` ("Mi sitio"): "Cambiar imagen", "Cambiar foto", "Ajustar encuadre".
- `/admin/settings` ("Ajustes").

## Driving it with Playwright

Preconditions: the baseline in [README](./README.md).

- **All of it.** `pw admin-settings-orders`.
- **Look.** Compare the frames in the dialog with `/` at 1440 and 390 px wide. The photo must sit in the same place.

## Gotchas

- These tests share one settings row, so they run in order.
- A page closed while a photo is loading can jam that size in Next's local optimizer: `/_next/image` never answers. Restart the stack. Vercel is not affected.
- A cover that was never framed shows the full fade.
