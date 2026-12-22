import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Add it to .env.local (and to Vercel).");
  // The HTTP driver: one fetch per query, no pool to manage on serverless.
  return drizzle(neon(url), { schema });
}

export type Db = ReturnType<typeof connect>;

let db: Db | null = null;

/** The shared Drizzle client, created on first use so builds work without a database. */
export function getDb(): Db {
  db ??= connect();
  return db;
}
