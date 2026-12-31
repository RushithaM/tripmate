import { existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

// Works from src/db (development) and from dist (production).
export const migrationsFolder = [
  new URL("../../drizzle", import.meta.url),
  new URL("../drizzle", import.meta.url),
]
  .map((url) => fileURLToPath(url))
  .find((path) => existsSync(path))!;

/** The real database: Supabase Postgres. */
export async function connectPostgres(url: string) {
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  // Supabase's connection pooler doesn't support prepared statements.
  const client = postgres(url, { prepare: false, max: 5 });
  return { db: drizzle(client, { schema }) as Db, close: () => client.end() };
}

/** A small Postgres that runs inside Node, for development and tests. */
export async function connectLocal(dataDir?: string) {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return { db: db as unknown as Db, close: () => client.close() };
}
