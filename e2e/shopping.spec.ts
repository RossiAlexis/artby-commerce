import { expect, type Page, test } from "@playwright/test";
import { signInAsAdmin, signUpCustomer } from "./fixtures/auth";
import { ARTWORK } from "./fixtures/constants";

async function openArtwork(page: Page, title: string) {
  await page.goto("/galeria?status=available");
  await page.getByText(title).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

test("an Artwork in one visitor's cart cannot be taken by another until it is removed", async ({
  page,
  browser,
}) => {
  const { title } = ARTWORK.contested;
  const other = await (await browser.newContext()).newPage();
  const add = (visitor: Page) =>
    visitor.getByRole("button", { name: "Agregar al carrito" });

  await openArtwork(page, title);
  await openArtwork(other, title);
  await add(page).click();
  await expect(page.getByText("Ya está en tu carrito")).toBeVisible();

  await add(other).click();
  await expect(
    other.getByText("Esta obra ya no está disponible para reservar."),
  ).toBeVisible();

  await page.getByRole("button", { name: /^Carrito/ }).click();
  await page
    .getByRole("button", { name: `Quitar ${title} del carrito` })
    .click();
  await expect(page.getByText("Tu carrito está vacío.")).toBeVisible();

  await add(other).click();
  await expect(other.getByText("Ya está en tu carrito")).toBeVisible();
  await other.context().close();
});

test("a refused checkout keeps what the buyer typed", async ({
  page,
  context,
}) => {
  const { title } = ARTWORK.refusedCheckout;
  await openArtwork(page, title);
  await page.getByRole("button", { name: "Comprar" }).click();

  const checkout = page.getByRole("dialog");
  const typed = {
    "#checkout-name": "Compradora E2E",
    "#checkout-email": "refused-e2e@example.com",
    "#checkout-city": "Rosario",
    "#checkout-country": "Argentina",
    "#checkout-address": "Calle 1",
    "#checkout-gift-recipient": "Lucía",
    "#checkout-gift-message": "Feliz cumpleaños",
  };
  await checkout.getByText("Es un regalo").click();
  for (const [field, value] of Object.entries(typed)) {
    await checkout.locator(field).fill(value);
  }

  // The same visitor empties the cart in another tab.
  const otherTab = await context.newPage();
  await otherTab.goto("/");
  await otherTab.getByRole("button", { name: /^Carrito/ }).click();
  await otherTab
    .getByRole("button", { name: `Quitar ${title} del carrito` })
    .click();
  await expect(otherTab.getByText("Tu carrito está vacío.")).toBeVisible();

  await checkout.getByRole("button", { name: "Confirmar compra" }).click();
  await expect(checkout.getByText("Tu carrito está vacío.")).toBeVisible();
  for (const [field, value] of Object.entries(typed)) {
    await expect(checkout.locator(field)).toHaveValue(value);
  }
});

test("a gift purchase reaches the admin, who ships, delivers and archives it", async ({
  page,
}) => {
  const { title } = ARTWORK.giftCheckout;
  await openArtwork(page, title);
  await page.getByRole("button", { name: "Comprar" }).click();

  const checkout = page.getByRole("dialog");
  await checkout.locator("#checkout-name").fill("Regaladora E2E");
  await checkout.locator("#checkout-email").fill("gift-e2e@example.com");
  await checkout.locator("#checkout-city").fill("Toronto");
  await checkout.locator("#checkout-country").fill("Canadá");
  await checkout.locator("#checkout-address").fill("1 Queen St");
  await checkout.getByText("Es un regalo").click();
  await checkout.locator("#checkout-gift-recipient").fill("Lucía");
  await checkout.locator("#checkout-gift-message").fill("Feliz cumpleaños");
  await checkout.getByRole("button", { name: "Confirmar compra" }).click();
  await expect(page.getByText("¡Gracias por tu compra!")).toBeVisible();

  await signInAsAdmin(page);
  await page.goto("/admin/orders");
  const row = page.locator("tr", { hasText: title });
  await row.getByRole("link", { name: /^#\d+$/ }).click();
  await expect(page.getByText("1 Queen St, Toronto, Canadá")).toBeVisible();
  await expect(page.getByText("Lucía")).toBeVisible();
  await expect(page.getByText("Feliz cumpleaños")).toBeVisible();

  await page.goto("/admin/orders");
  await row.getByRole("button", { name: "Marcar como enviado" }).click();
  await row.getByRole("button", { name: "Marcar como entregado" }).click();
  await row.getByRole("button", { name: "Archivar" }).click();
  await expect(row).toBeHidden();
  await page.getByRole("tab", { name: "Archivados" }).click();
  await expect(row).toBeVisible();
});

test("sign-in and sign-up explain what went wrong", async ({ page }) => {
  const email = `errors-e2e-${test.info().workerIndex}@example.com`;
  const password = "correcthorse4";
  await signUpCustomer(page, { email, password });
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.waitForURL("/");

  await page.goto("/cuenta/registro");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(
    page.getByText("Ya existe una cuenta con ese correo."),
  ).toBeVisible();

  await page.goto("/cuenta/ingresar");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill("wrong-password");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(
    page.getByText("Correo o contraseña incorrectos."),
  ).toBeVisible();

  await page.locator("#email").fill(email.toUpperCase());
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await page.waitForURL("**/cuenta");
});

test("a Customer sees neither someone else's Order nor the admin", async ({
  page,
}) => {
  await signUpCustomer(page, {
    email: `privacy-e2e-${test.info().workerIndex}@example.com`,
    password: "correcthorse5",
  });

  // Order 1 is seeded for another buyer.
  await page.goto("/cuenta/pedidos/1");
  await expect(
    page.getByRole("heading", { name: "No encontramos esta página" }),
  ).toBeVisible();
  await expect(page.getByText(ARTWORK.sold.customerName)).toHaveCount(0);

  await page.goto("/admin/orders");
  await expect(page).toHaveURL(/\/api\/auth\/signin/);
});

test("/admin opens the Artworks list, and signing out closes the admin", async ({
  page,
}) => {
  await signInAsAdmin(page);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/artworks$/);

  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.waitForURL("/");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/api\/auth\/signin/);
});
