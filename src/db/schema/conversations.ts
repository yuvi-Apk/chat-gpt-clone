import { boolean, index, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { createTable } from "../helpers/create-table";
import { users } from "./users";

export const DEFAULT_CONVERSATION_TITLE = "New Chat"; // replaced by the first message

// One chat thread. lastMessageAt orders the sidebar; updatedAt also moves on rename or pin.
export const conversations = createTable(
  "conversations",
  {
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text().notNull().default(DEFAULT_CONVERSATION_TITLE),
    model: text(), // e.g. openai/gpt-4.1; null = the app's default model
    systemPrompt: text(),
    summary: text(), // running summary of its isSummarized messages; null = none yet
    isPinned: boolean().notNull().default(false),
    isArchived: boolean().notNull().default(false),
    lastMessageAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // sidebar: a user's chats, newest first; pinned ones on top
    index().on(table.userId, table.lastMessageAt.desc()),
    index().on(table.userId, table.isPinned, table.lastMessageAt.desc()),
  ],
);

export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;
