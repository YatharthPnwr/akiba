import { defineConfig } from "drizzle-kit";

// drizzle-kit doesn't read .env.local on its own.
try {
  process.loadEnvFile(".env.local");
} catch {
  // No local env file: rely on the environment (e.g. CI or Vercel).
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  // Migrations use the direct connection; the app uses the pooled DATABASE_URL.
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "" },
});
