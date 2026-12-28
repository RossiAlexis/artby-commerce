# Buy an Artwork

A visitor reserves a one-of-a-kind Artwork, fills in the shipping form and gets an Order. No payment is taken yet.

## Sub-features

- `cart`: add, remove, total.
- `reservation`: nobody else can take an Artwork while it is in a cart.
- `checkout`: from the cart or straight from "Comprar".
- `gift`: recipient and message.
- `emails`: one to the buyer, one to the admin.

## How to get to it (user POV)

- Artwork page: "Agregar al carrito" or "Comprar".
- The cart icon in the header, then "Finalizar compra".

## Driving it with Playwright

Preconditions: the baseline in [README](./README.md).

- **Two visitors.** `pw shopping -g "another until it is removed"`.
- **Gift, followed into the admin.** `pw shopping -g "gift purchase"`.
- **Guest and phone.** `pw public-storefront responsive -g "guest can buy"`.
- **Emails.** `node -e 'for (const l of require("fs").readFileSync(".verify/emails.jsonl","utf8").trim().split("\n")) { const m = JSON.parse(l); console.log(m.to, "|", m.subject) }'` lists a "Confirmación de tu compra" to the buyer and a "Nueva Orden" to the admin for each purchase.

## Gotchas

- "Es un regalo" on the Artwork page does nothing, on purpose (CONTEXT.md). The working one is in checkout.
- A failed email never fails the purchase. Check `emails.jsonl`, not the thank-you message.
- A Reservation expires after 15 minutes. `lib/db/cart.test.ts` covers that without waiting.
