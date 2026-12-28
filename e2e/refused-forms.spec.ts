import { expect, type Page, test } from "@playwright/test";
import { signInAsAdmin } from "./fixtures/auth";
import { ADMIN_EMAIL } from "./fixtures/constants";

/**
 * Every form keeps what was typed when it is refused. Checkout has its own
 * test in shopping.spec.ts. Values pass the browser's checks, not the app's.
 */
async function expectKept(
  page: Page,
  typed: Record<string, string>,
  { submit, refusal }: { submit: string; refusal: string },
) {
  for (const [field, value] of Object.entries(typed)) {
    await page.locator(field).fill(value);
  }
  await page.getByRole("button", { name: submit, exact: true }).click();
  await expect(page.getByText(refusal)).toBeVisible();
  for (const [field, value] of Object.entries(typed)) {
    await expect(page.locator(field)).toHaveValue(value);
  }
}

test("sign-in keeps the email and password", async ({ page }) => {
  await page.goto("/cuenta/ingresar");
  await expectKept(
    page,
    { "#email": "nobody-e2e@example.com", "#password": "wrong-password" },
    { submit: "Ingresar", refusal: "Correo o contraseña incorrectos." },
  );
});

test("sign-up keeps every field", async ({ page }) => {
  await page.goto("/cuenta/registro");
  await expectKept(
    page,
    {
      "#name": "Clienta E2E",
      "#email": ADMIN_EMAIL,
      "#password": "correcthorse4",
    },
    { submit: "Crear cuenta", refusal: "Ya existe una cuenta con ese correo." },
  );
});

test("the VIP list keeps the email", async ({ page }) => {
  await page.goto("/");
  await expectKept(
    page,
    { 'input[placeholder="Tu email"]': "vip@sin-dominio" },
    { submit: "Sumarme", refusal: "Ingresá un email válido." },
  );
});

test("contact keeps every field", async ({ page }) => {
  await page.goto("/contacto");
  await expectKept(
    page,
    {
      "#name": "Visitante E2E",
      "#email": "visitante@dominio.x",
      "#message": "Hola, me interesa una obra.",
    },
    {
      submit: "Enviar mensaje",
      refusal: "Completa tu nombre, email y mensaje.",
    },
  );
});

test("Mi sitio keeps every field", async ({ page }) => {
  await signInAsAdmin(page);
  await page.goto("/admin/site-settings");
  await expectKept(
    page,
    {
      "#heroTagline": " ",
      "#announcementBar": "Anuncio sin guardar",
      "#aboutDescription": "Una biografía larga que todavía no se guardó.",
    },
    {
      submit: "Guardar cambios",
      refusal: "Revisá los campos: falta completar alguno.",
    },
  );
});

test("a new Artwork keeps every field", async ({ page }) => {
  await signInAsAdmin(page);
  await page.goto("/admin/artworks");
  await page.getByRole("button", { name: "+ Agregar obra" }).first().click();
  await expectKept(
    page,
    {
      "#form-title": " ",
      "#form-medium": "Óleo sobre lienzo",
      "#form-year": "2023",
      'input[name="width"]': "30",
      'input[name="height"]': "40",
      "#form-price": "199.00",
      "#form-description": "Una descripción larga.",
    },
    {
      submit: "Guardar obra",
      refusal: "Revisá los campos: falta completar alguno.",
    },
  );
});
