/** Empties the disposable database, applies every migration and seeds the e2e fixtures. */
import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";
import ws from "ws";
import { seedTestData } from "../../../../e2e/fixtures/seed";

neonConfig.webSocketConstructor = ws;

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (new URL(url).hostname !== "localhost") {
    throw new Error("Refusing to reset a database that is not on localhost.");
  }
  const pool = new Pool({ connectionString: url });
  await pool.query("drop schema if exists public cascade");
  await pool.query("drop schema if exists drizzle cascade");
  await pool.query("create schema public");
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  await pool.end();
  await seedTestData(url);
  console.log("seeded");
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
