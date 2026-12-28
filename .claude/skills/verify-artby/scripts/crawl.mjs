// Opens every page as a guest and as the admin, on a computer and on a phone, and reports
// script errors, failed requests, broken images and sideways scrolling. Screenshots: .verify/crawl
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = process.env.VERIFY_ROOT;
const { chromium, devices } = createRequire(path.join(root, "package.json"))(
  "@playwright/test",
);
const out = path.join(root, ".verify/crawl");
fs.mkdirSync(out, { recursive: true });

const GUEST = [
  "/",
  "/galeria",
  "/galeria?status=sold",
  "/galeria/1",
  "/galeria/2",
  "/contacto",
  "/cuenta/ingresar",
  "/cuenta/registro",
  "/galeria/99999",
  "/no-existe",
];
const ADMIN = [
  "/admin",
  "/admin/artworks",
  "/admin/site-settings",
  "/admin/orders",
  "/admin/orders?status=archived",
  "/admin/orders/1",
  "/admin/settings",
];
const EXPECT_404 = new Set(["/galeria/99999", "/no-existe"]);

const browser = await chromium.launch();
let problems = 0;

async function crawl(device, role, routes) {
  const context = await browser.newContext({
    ...devices[device],
    baseURL: process.env.BASE_URL,
  });
  const page = await context.newPage();
  if (role === "admin") {
    await page.goto("/api/auth/signin?callbackUrl=%2Fadmin%2Fartworks");
    await page.fill('input[name="email"]', "admin@artbyveromiller.com");
    await page.fill('input[name="password"]', "changeme123");
    await page.click('button:has-text("Sign in with Credentials")');
    await page.waitForURL("**/admin/**");
  }
  let found = [];
  page.on("pageerror", (error) => found.push(`script: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") found.push(`console: ${message.text()}`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && !response.request().isNavigationRequest())
      found.push(`${response.status()} ${response.url()}`);
  });
  for (const route of routes) {
    found = [];
    const response = await page.goto(route);
    await page.waitForLoadState("networkidle");
    const wanted = EXPECT_404.has(route) ? 404 : 200;
    if (response.status() !== wanted) found.push(`status ${response.status()}`);
    if (wanted === 404)
      found = found.filter((entry) => !entry.includes("status of 404"));
    found.push(
      ...(await page.evaluate(async () => {
        const issues = [];
        const { scrollWidth, clientWidth } = document.documentElement;
        if (scrollWidth > clientWidth)
          issues.push(`scrolls sideways by ${scrollWidth - clientWidth}px`);
        for (const image of document.images) {
          image.loading = "eager";
          await image.decode().catch(() => issues.push(`image ${image.src}`));
        }
        return issues;
      })),
    );
    const name = `${role}-${device}-${route}`.replace(/[^a-z0-9]+/gi, "_");
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
    problems += found.length;
    console.log(found.length ? "FAIL" : "ok  ", device, role, route);
    for (const entry of new Set(found)) console.log("       ", entry);
  }
  await context.close();
}

await Promise.all(
  ["Desktop Chrome", "Pixel 7"].flatMap((device) => [
    crawl(device, "guest", GUEST),
    crawl(device, "admin", ADMIN),
  ]),
);
await browser.close();
process.exit(problems ? 1 : 0);
