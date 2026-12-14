import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Add it to your .env file.");
}

// HTTP driver: no db.transaction(); switch to drizzle-orm/neon-serverless if needed
const neonClient = neon(process.env.DATABASE_URL);

export const db = drizzle({ client: neonClient, schema, casing: "snake_case" }); // casing must match drizzle.config.ts
