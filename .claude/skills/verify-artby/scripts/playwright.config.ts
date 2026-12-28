import path from "node:path";
import { defineConfig } from "@playwright/test";
import base from "../../../../playwright.config";

const root = path.resolve(__dirname, "../../../..");

/** The repo's e2e suite against the stack that up.sh started, without Neon. */
export default defineConfig({
  ...base,
  testDir: path.join(root, "e2e"),
  outputDir: path.join(root, ".verify/playwright"),
  globalSetup: undefined,
  workers: 4,
  use: { ...base.use, baseURL: process.env.BASE_URL },
});
