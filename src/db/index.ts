import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Add it to your .env file.");
}

// Neon over HTTP: fast for one-off queries in server actions and route handlers.
// For interactive transactions (db.transaction), switch to drizzle-orm/neon-serverless.
const sql = neon(process.env.DATABASE_URL);

// casing must match drizzle.config.ts: createdAt in TS -> created_at in Postgres.
export const db = drizzle({ client: sql, schema, casing: "snake_case" });
