import { timestamp, uuid } from "drizzle-orm/pg-core";

// Functions, so each table gets fresh column builders. createTable adds both.

export const id = () => ({
  id: uuid().primaryKey().defaultRandom(),
});

export const timestamps = () => ({
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
