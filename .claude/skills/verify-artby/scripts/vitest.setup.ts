import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";
import ws from "ws";

neonConfig.webSocketConstructor = ws;

/** A second database in the same Postgres, so unit tests never touch the app's rows. */
export default async function setup() {
  const base = new Pool({ connectionString: process.env.DATABASE_URL });
  await base.query("drop database if exists vitest with (force)");
  await base.query("create database vitest");
  await base.end();

  const url = "postgresql://postgres:pw@localhost/vitest";
  process.env.DATABASE_URL = url;
  process.env.DIRECT_URL = url;
  const pool = new Pool({ connectionString: url });
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  await pool.end();
}
