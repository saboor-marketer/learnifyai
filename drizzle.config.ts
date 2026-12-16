import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Vercel's CLI writes .env.local; the local sandbox uses .env. Loading
// .env.local first means a production database pulled from Vercel wins.
config({ path: ".env.local", quiet: true });
config({ quiet: true });

// Drizzle Kit needs a direct (unpooled) connection for DDL, while the
// running app should use the pooled DATABASE_URL. Neon and most other
// Vercel Marketplace Postgres providers supply both.
const url =
  process.env.DATABASE_URL_UNPOOLED ??
  process.env.DIRECT_DATABASE_URL ??
  process.env.DATABASE_URL;

if (!url) {
  throw new Error(
    "Set DATABASE_URL_UNPOOLED (preferred) or DATABASE_URL before running Drizzle Kit.",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url },
});
