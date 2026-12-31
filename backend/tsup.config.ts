import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/server.ts", "src/migrate.ts"],
  format: "esm",
  target: "node22",
  clean: true,
  // The shared package is TypeScript source, so bundle it.
  noExternal: ["@tripmate/shared"],
  // Only used for local development, never in production.
  external: ["@electric-sql/pglite"],
});
