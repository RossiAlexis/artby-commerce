import path from "node:path";
import { defineConfig } from "vitest/config";
import base from "../../../../vitest.config";

const root = path.resolve(__dirname, "../../../..");

/** The repo's vitest suite against the local Postgres, without Neon. */
export default defineConfig({
  ...base,
  root,
  test: {
    ...base.test,
    globalSetup: [path.join(__dirname, "vitest.setup.ts")],
  },
});
