import { index, text } from "drizzle-orm/pg-core";

import { createTable } from "../helpers/create-table";

// Created on first Google sign-in. googleAccountId is who the user is; email is only contact
// info and not unique: Google can hand an address to a new account (new "sub") while an
// older row still holds it, and that must not block sign-in.
export const users = createTable(
  "users",
  {
    googleAccountId: text().notNull().unique(), // Google "sub"; stays the same if the Google email changes
    email: text().notNull(), // lowercase
    name: text().notNull(),
    avatarUrl: text(),
  },
  (table) => [index().on(table.email)],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
