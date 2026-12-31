import { buildApp } from "./app";
import { devAuth, supabaseAuth } from "./auth";
import { loadConfig } from "./config";
import { connectLocal, connectPostgres } from "./db/client";

const config = loadConfig();

const { db, close } = config.DATABASE_URL
  ? await connectPostgres(config.DATABASE_URL)
  : await connectLocal(".data/db");
const auth = config.SUPABASE_URL ? supabaseAuth(config.SUPABASE_URL) : devAuth();

const app = await buildApp({
  db,
  auth,
  logger: {
    // A share link opens the trip, so keep it out of the logs.
    serializers: {
      req: (req) => ({ method: req.method, url: req.url.replace(/^\/join\/[^/?]+/, "/join/…") }),
    },
  },
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await app.close();
    await close();
    process.exit(0);
  });
}

await app.listen({ port: config.PORT, host: "0.0.0.0" });
