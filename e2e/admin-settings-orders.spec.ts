import { expect, test, type Locator, type Page } from "@playwright/test";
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

test("a heavy sideways phone photo is framed before it is published", async ({
  page,
}) => {
  const cover = page.getByAltText("Vero Miller pintando");
  await page.goto("/");
  const publishedBefore = await cover.getAttribute("src");

  await page.goto("/admin/site-settings");
  const photo = await phonePhoto(page);
  expect(photo.length).toBeGreaterThan(4.5 * 1024 * 1024);
  const pickPhoto = () =>
    page.locator('input[type="file"]').first().setInputFiles({
      name: "foto.jpg",
      mimeType: "image/jpeg",
      buffer: photo,
    });
  const dialog = page.getByRole("dialog");

  await pickPhoto();
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
  await page.goto("/");
  await expect(cover).toHaveAttribute("src", publishedBefore!);

  await page.goto("/admin/site-settings");
  await pickPhoto();
  const frame = dialog.getByLabel(/Mover la imagen en computadora/);
  await expect
    .poll(() =>
      frame
        .locator("img")
        .evaluate((img: HTMLImageElement) => [
          img.naturalWidth,
          img.naturalHeight,
        ]),
    )
    .toEqual([2160, 2880]);

  // Far enough to reach the photo's top edge.
  await frame.hover();
  await page.mouse.down();
  await page.mouse.move(700, 2000, { steps: 4 });
  await page.mouse.up();
  await dialog.getByLabel("Zoom en celular").fill("2");
  await dialog.getByRole("button", { name: "Usar esta imagen" }).click();
  await expect(page.getByText("Portada actualizada.")).toBeVisible();
  await expect(dialog).toBeHidden();

  await page.goto("/");
  await expect(cover).not.toHaveAttribute("src", publishedBefore!);
  await expect(cover).toHaveCSS("object-position", "50% 0%");
  // This grey photo is too dark for the brown link under the tagline.
  await expect(page.locator('[data-fade="bottom"]')).toBeVisible();
  await expect(cover).toHaveCSS("scale", "1");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(cover).toHaveCSS("object-position", "50% 50%");
  await expect(cover).toHaveCSS("scale", "2");
  // Leaving while the phone-sized photo is still loading would jam that size in
  // Next's local image optimizer for every later test.
  await expect
    .poll(() =>
      cover.evaluate(
        (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
      ),
    )
    .toBe(true);
});

test("the published cover can be reframed without uploading it again", async ({
  page,
}) => {
  await page.goto("/admin/site-settings");
  await page.getByRole("button", { name: "Ajustar encuadre" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Zoom en computadora").fill("1.5");
  await dialog.getByRole("button", { name: "Guardar encuadre" }).click();
  await expect(page.getByText("Portada actualizada.")).toBeVisible();

  await page.goto("/");
  await expect(page.getByAltText("Vero Miller pintando")).toHaveCSS(
    "scale",
    "1.5",
  );
});

test("the hero has the shape of its preview on every common screen", async ({
  page,
}) => {
  const shape = (locator: Locator) =>
    locator.evaluate((element) => element.clientWidth / element.clientHeight);

  await page.goto("/admin/site-settings");
  await page.getByRole("button", { name: "Ajustar encuadre" }).first().click();
  const preview = (name: string) =>
    page.getByRole("dialog").getByRole("application", { name });
  const computer = await shape(preview("computadora"));
  const phone = await shape(preview("celular"));

  await page.goto("/");
  const hero = page.getByAltText("Vero Miller pintando").locator("..");
  for (const [width, height, expected] of [
    [375, 667, phone],
    [390, 844, phone],
    [430, 932, phone],
    [1024, 768, computer],
    [1280, 720, computer],
    [1440, 780, computer],
    [1900, 930, computer],
    [2560, 1300, computer],
  ]) {
    await page.setViewportSize({ width, height });
    const actual = await shape(hero);
    expect(actual / expected, `${width}x${height}`).toBeCloseTo(1, 1.5);
  }
});

test("the about photo is framed before it is published, then reframed", async ({
  page,
}) => {
  const photo = page.locator("#sobre-vero img");
  await page.goto("/");
  const publishedBefore = await photo.getAttribute("src");
  await expect(photo).toHaveCSS("object-position", "50% 0%");

  await page.goto("/admin/site-settings");
  await page
    .locator('input[type="file"]')
    .nth(1)
    .setInputFiles("public/seed/about-artist-image.png");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Zoom en computadora y celular").fill("2");
  await dialog.getByLabel(/Mover la imagen/).hover();
  await page.mouse.down();
  await page.mouse.move(-2000, -2000, { steps: 4 });
  await page.mouse.up();
  await dialog.getByRole("button", { name: "Usar esta imagen" }).click();
  await expect(page.getByText("Foto actualizada.")).toBeVisible();

  await page.goto("/");
  await expect(photo).not.toHaveAttribute("src", publishedBefore!);
  await expect(photo).toHaveCSS("object-position", "100% 100%");
  await expect(photo).toHaveCSS("scale", "2");

  await page.goto("/admin/site-settings");
  await page.getByRole("button", { name: "Ajustar encuadre" }).nth(1).click();
  await dialog.getByLabel("Zoom en computadora y celular").fill("1");
  await dialog.getByRole("button", { name: "Guardar encuadre" }).click();
  await expect(page.getByText("Foto actualizada.")).toBeVisible();
  await page.goto("/");
  await expect(photo).toHaveCSS("scale", "1");
});

test("a bright cover is published without a fade", async ({ page }) => {
  await page.goto("/admin/site-settings");
  const white = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 900;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#eee";
    context.fillRect(0, 0, 1600, 900);
    return canvas.toDataURL("image/jpeg").split(",")[1];
  });
  await page
    .locator('input[type="file"]')
    .first()
    .setInputFiles({
      name: "clara.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from(white, "base64"),
    });
  await page.getByRole("button", { name: "Usar esta imagen" }).click();
  await expect(page.getByText("Portada actualizada.")).toBeVisible();

  await page.goto("/");
  await expect(page.locator('[data-fade="top"]')).toBeHidden();
  await expect(page.locator('[data-fade="bottom"]')).toBeHidden();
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
