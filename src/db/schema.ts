import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Starter table so the setup can be tested end to end.
// The real chat schema is designed in chapter 4.
export const users = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull().unique(),
  name: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
