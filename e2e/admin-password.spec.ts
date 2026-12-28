import { expect, type Page, test } from "@playwright/test";
import { signInAsAdmin } from "./fixtures/auth";
import { ADMIN_PASSWORD, PASSWORD_ADMIN_EMAIL } from "./fixtures/constants";

const NEW_PASSWORD = "una-contraseña-nueva";

async function submit(page: Page, passwords: [string, string, string]) {
  const [current, next, repeated] = passwords;
  await page.getByLabel("Contraseña actual").fill(current);
  await page.getByLabel("Contraseña nueva", { exact: true }).fill(next);
  await page.getByLabel("Repetí la contraseña nueva").fill(repeated);
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
}

test("changing the admin password signs out every other session", async ({
  page,
  browser,
}) => {
  const email = PASSWORD_ADMIN_EMAIL;
  const other = await (await browser.newContext()).newPage();
  await signInAsAdmin(other, { email });
  await signInAsAdmin(page, { email });
  await page.goto("/admin/settings");

  await submit(page, ["not-the-password", NEW_PASSWORD, NEW_PASSWORD]);
  await expect(
    page.getByText("La contraseña actual no es correcta."),
  ).toBeVisible();
  await submit(page, [ADMIN_PASSWORD, NEW_PASSWORD, "otra-cosa"]);
  await expect(
    page.getByText("Las contraseñas nuevas no coinciden."),
  ).toBeVisible();
  await submit(page, [ADMIN_PASSWORD, "corta", "corta"]);
  await expect(
    page.getByText("La contraseña nueva necesita al menos 8 caracteres."),
  ).toBeVisible();
  await other.goto("/admin/orders");
  await expect(other.getByRole("heading", { name: "Pedidos" })).toBeVisible();

  await submit(page, [ADMIN_PASSWORD, NEW_PASSWORD, NEW_PASSWORD]);
  await expect(page.getByText("Contraseña actualizada.")).toBeVisible();
  await expect(page.getByLabel("Contraseña actual")).toHaveValue("");

  await page.goto("/admin/orders");
  await expect(page.getByRole("heading", { name: "Pedidos" })).toBeVisible();
  await other.goto("/admin/orders");
  await other.waitForURL("**/api/auth/signin**");

  await other.locator('input[name="email"]').fill(email);
  await other.locator('input[name="password"]').fill(ADMIN_PASSWORD);
  await other.getByRole("button", { name: "Sign in with Credentials" }).click();
  await other.waitForURL("**error=CredentialsSignin**");
  await signInAsAdmin(other, { email, password: NEW_PASSWORD });
  await other.context().close();
});
