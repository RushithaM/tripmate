import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { migrationsFolder } from "./db/client";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is missing");

const client = postgres(url, { prepare: false, max: 1 });
await migrate(drizzle(client), { migrationsFolder });
await client.end();
console.log("Database is up to date");
