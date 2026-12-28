import { expect, test, type Page } from "@playwright/test";
import { ARTWORK } from "./fixtures/constants";
import { signInAsAdmin } from "./fixtures/auth";

// These tests save the same Site Settings row, so they take turns.
test.describe.configure({ mode: "default" });

test.beforeEach(async ({ page }) => {
  await signInAsAdmin(page);
});

test("admin edits Mi sitio and the change reflects on the public site", async ({
  page,
}) => {
  const newTagline = `Tagline editado por E2E ${test.info().workerIndex}`;

  await page.goto("/admin/site-settings");
  await page.locator("#heroTagline").fill(newTagline);
  await page.locator("#aboutTitle").fill("Vero Miller (E2E)");
  await page.locator("#instagramUrl").fill("https://instagram.com/e2e-test");
  await page.locator("#contactEmail").fill("e2e-contact@artbyveromiller.com");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(
    page.getByRole("button", { name: "Guardar cambios" }),
  ).toBeEnabled();

  await page.goto("/");
  await expect(page.getByText(newTagline)).toBeVisible();
});

test("admin saves Ajustes and the Instagram handle shows on Contacto", async ({
  page,
}) => {
  const handle = `e2eajustes${test.info().workerIndex}`;

  await page.goto("/admin/settings");
  await expect(page.getByRole("heading", { name: "Ajustes" })).toBeVisible();
  await page
    .locator("#notificationEmail")
    .fill("ajustes-e2e@artbyveromiller.com");
  await page.locator("#instagramHandle").fill(`@${handle}`);
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();

  await page.goto("/contacto");
  await expect(page.getByRole("link", { name: `@${handle}` })).toBeVisible();
});

test("admin can view the Orders list and open a single Order's detail", async ({
  page,
}) => {
  const { customerName, title, priceCents } = ARTWORK.sold;
  const amount = `USD ${priceCents / 100}`;

  await page.goto("/admin/orders");
  const row = page.locator("tr", { hasText: ARTWORK.sold.customerName });
  await expect(row).toBeVisible();
  await expect(row.getByText(title)).toBeVisible();
  await expect(row.getByText(amount)).toBeVisible();

  await row.getByRole("link", { name: /^#\d+$/ }).click();
  await page.waitForURL(/\/admin\/orders\/\d+$/);

  await expect(page.getByText(customerName)).toBeVisible();
  await expect(page.getByText(ARTWORK.sold.customerEmail)).toBeVisible();
  await expect(page.getByText(title)).toBeVisible();
  await expect(page.getByText(amount).first()).toBeVisible();
});

// EXIF block whose only entry is Orientation = 6: "rotate 90° to display",
// which is how phones store a photo taken upright.
const EXIF_ROTATED = Buffer.from(
  "ffe10022457869660000" +
    "4d4d002a00000008" +
    "0001011200030000000100060000" +
    "00000000",
  "hex",
);

/** A noisy sideways JPEG, so it is heavy like a real camera photo. */
async function phonePhoto(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 4032;
    canvas.height = 3024;
    const context = canvas.getContext("2d")!;
    const pixels = context.createImageData(canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i++) {
      pixels.data[i] = i % 4 === 3 ? 255 : 90 + Math.random() * 60;
    }
    context.putImageData(pixels, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
  });
  const jpeg = Buffer.from(base64, "base64");
  return Buffer.concat([jpeg.subarray(0, 2), EXIF_ROTATED, jpeg.subarray(2)]);
}

test("a heavy sideways phone photo becomes an upright cover with a chosen focal point", async ({
  page,
}) => {
  await page.goto("/admin/site-settings");
  const preview = page.locator('[data-preview="Computadora"]');
  const before = await preview.getAttribute("src");
  const photo = await phonePhoto(page);
  expect(photo.length).toBeGreaterThan(4.5 * 1024 * 1024);

  await page
    .locator('input[type="file"]')
    .first()
    .setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(preview).not.toHaveAttribute("src", before!, {
    timeout: 20_000,
  });
  await expect
    .poll(() =>
      preview.evaluate((img: HTMLImageElement) => [
        img.naturalWidth,
        img.naturalHeight,
      ]),
    )
    .toEqual([2160, 2880]);

  const picker = page.getByRole("button", {
    name: "Elegir la parte importante de la imagen",
  });
  const box = (await picker.boundingBox())!;
  await picker.click({ position: { x: box.width / 2, y: box.height * 0.2 } });
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();

  await page.goto("/");
  await expect(page.getByAltText("Vero Miller pintando")).toHaveCSS(
    "object-position",
    /^(49|50|51)% (19|20|21)%$/,
  );
});

test("an unreadable image shows a message and keeps the page working", async ({
  page,
}) => {
  await page.goto("/admin/site-settings");
  await page
    .locator('input[type="file"]')
    .first()
    .setInputFiles({
      name: "rota.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("not an image"),
    });
  await expect(page.getByText("No pudimos leer esa imagen.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cambiar imagen" }),
  ).toBeEnabled();
});
