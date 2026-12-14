import { index, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { createTable } from "../helpers/create-table";
import { users } from "./users";

// One row per sign-in on one device. Logout sets revokedAt, so access tokens of that
// session stop working on the next request. updatedAt doubles as "last rotated at".
export const sessions = createTable(
  "sessions",
  {
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    refreshTokenHash: text().notNull(), // SHA-256, never the token itself
    previousRefreshTokenHash: text(), // the token just replaced; tells a racing tab from a stolen copy
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    revokedAt: timestamp({ withTimezone: true }),
    deviceUserAgent: text(),
    deviceIp: text(),
  },
  (table) => [index().on(table.userId)],
);

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
