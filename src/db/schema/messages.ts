import { boolean, index, jsonb, pgEnum, text, uuid } from "drizzle-orm/pg-core";

import { createTable } from "../helpers/create-table";
import { conversations } from "./conversations";

export const messageRole = pgEnum("message_role", ["user", "assistant", "system", "tool"]);

// pending: saved before the stream finishes, so a refresh mid-answer still shows it
export const messageStatus = pgEnum("message_status", ["pending", "complete", "error"]);

export const messages = createTable(
  "messages",
  {
    conversationId: uuid()
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: messageRole().notNull(),
    status: messageStatus().notNull().default("complete"),
    content: text().notNull(), // plain text, for search and titles
    parts: jsonb(), // structured parts: text, reasoning, tool calls, files
    metadata: jsonb(), // e.g. model used, token counts
    // folded into conversations.summary: the model reads the summary, the UI still shows it
    isSummarized: boolean().notNull().default(false),
  },
  (table) => [index().on(table.conversationId, table.createdAt.desc())],
);

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
export type MessageRole = (typeof messageRole.enumValues)[number];
export type MessageStatus = (typeof messageStatus.enumValues)[number];
