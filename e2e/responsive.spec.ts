import { expect, test } from "@playwright/test";
import { ARTWORK } from "./fixtures/constants";
import { signInAsAdmin } from "./fixtures/auth";

test("admin sidebar collapses into a hamburger menu on mobile", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "mobile-only assertion");

  await signInAsAdmin(page);
  await page.goto("/admin/artworks");

  await expect(page.getByRole("link", { name: "Obras" })).toBeHidden();

  await page.getByRole("button", { name: "Abrir menú" }).click();
  // Scoped to the open sheet — the desktop <aside> (display:none here) still
  // renders the same "Ajustes" text node, which a plain page-wide getByText
  // would also match since it isn't restricted to the accessibility tree.
  const menu = page.getByRole("dialog");
  await expect(menu.getByRole("link", { name: "Obras" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Mi sitio" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Pedidos" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Ajustes" })).toBeVisible();
  await expect(
    menu.getByRole("button", { name: "Cerrar sesión" }),
  ).toBeVisible();

  await menu.getByRole("link", { name: "Ajustes" }).click();
  await page.waitForURL("**/admin/settings");
});

test("the artwork edit modal renders full-bleed on mobile", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "mobile-only assertion");

  await signInAsAdmin(page);
  await page.goto("/admin/artworks");
  await page
    .locator("div.overflow-hidden.rounded-lg.bg-white", {
      hasText: ARTWORK.display.title,
    })
    .getByRole("button", { name: "Editar" })
    .click();

  const dialog = page.locator('[data-slot="dialog-content"]');
  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  // >= 95%, not exact — a hairline ring/border legitimately shaves a few CSS
  // px off the measured box even when the modal is genuinely full-bleed.
  // Retried because the box is smaller while the open animation runs.
  await expect(async () => {
    const box = await dialog.boundingBox();
    expect(box!.width).toBeGreaterThan(viewport!.width * 0.95);
    expect(box!.x).toBeLessThanOrEqual(2);
  }).toPass({ timeout: 5_000 });
});

test("the public site's mobile nav still opens", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile-only assertion");

  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menú" }).click();
  await expect(page.getByRole("link", { name: "Galería" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Contacto" })).toBeVisible();
});

test("a guest can buy an Artwork on a phone", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile-only assertion");

  await page.goto("/galeria?status=available");
  await page.getByText(ARTWORK.phoneCheckout.title).click();
  await page.getByRole("button", { name: "Comprar" }).click();

  await page.locator("#checkout-name").fill("Cliente Móvil E2E");
  await page.locator("#checkout-email").fill("phone-e2e@example.com");
  await page.locator("#checkout-city").fill("Rosario");
  await page.locator("#checkout-country").fill("Argentina");
  await page.locator("#checkout-address").fill("Calle Falsa 123");
  await page.getByRole("button", { name: "Confirmar compra" }).click();
  await expect(page.getByText("¡Gracias por tu compra!")).toBeVisible();
});

test("photos can be removed without a mouse", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile-only assertion");

  await signInAsAdmin(page);
  await page.goto("/admin/artworks");
  await page.getByRole("button", { name: "+ Agregar obra" }).first().click();
  await page.setInputFiles('input[type="file"]', "public/seed/art-work-1.png");
  const remove = page.getByRole("button", { name: "Quitar foto" });
  await expect(remove).toHaveCSS("opacity", "1");
  await remove.tap();
  await expect(remove).toHaveCount(0);
});
