import { text } from "drizzle-orm/pg-core";

import { createTable } from "../helpers/create-table";

// Created on first Google sign-in.
export const users = createTable("users", {
  googleAccountId: text().notNull().unique(), // Google "sub"; stays the same if the Google email changes
  email: text().notNull().unique(), // lowercase
  name: text().notNull(),
  avatarUrl: text(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
