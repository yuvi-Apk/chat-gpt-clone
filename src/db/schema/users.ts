import { text } from "drizzle-orm/pg-core";

import { createTable } from "../helpers/create-table";

// Starter table; the chat schema comes in chapter 4.
export const users = createTable("users", {
  email: text().notNull().unique(),
  name: text(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
