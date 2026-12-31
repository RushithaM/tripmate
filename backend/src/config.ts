import { z } from "zod";

const env = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().min(1).optional(),
  SUPABASE_URL: z.url().optional(),
  /** Opens private file storage. Without it everything works except files. */
  SUPABASE_SECRET_KEY: z.string().trim().min(1).optional(),
  RENDER: z.string().optional(), // Render sets this on every service
});

export type Config = z.infer<typeof env>;

export function loadConfig(source: NodeJS.ProcessEnv = process.env): Config {
  const config = env.parse(source);
  // The local database and the test login must never run on the internet.
  const live = config.NODE_ENV === "production" || config.RENDER !== undefined;
  if (live && (!config.DATABASE_URL || !config.SUPABASE_URL)) {
    throw new Error("DATABASE_URL and SUPABASE_URL are required in production");
  }
  return config;
}
