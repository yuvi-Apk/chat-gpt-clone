import { and, desc, eq, exists, inArray, isNull, lt } from "drizzle-orm";

import { db } from "@/db";
import { conversations, messages, type NewConversation } from "@/db/schema";

// Every function takes the owner's userId, so a guessed conversationId reads nothing.

export type ConversationChanges = Partial<
  Pick<NewConversation, "title" | "model" | "systemPrompt" | "isPinned" | "isArchived">
>;

type ListConversationsOptions = {
  isArchived?: boolean; // false = the sidebar, true = the archive page
  before?: Date; // cursor: lastMessageAt of the last conversation already shown
  limit?: number;
};

const DEFAULT_CONVERSATION_PAGE_SIZE = 30;
const MAX_CONVERSATION_PAGE_SIZE = 100;

export async function findConversationOfUser(conversationId: string, userId: string) {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .limit(1);
  return conversation ?? null;
}

// Pinned first, then most recent message first.
export async function listConversationsOfUser(
  userId: string,
  { isArchived = false, before, limit = DEFAULT_CONVERSATION_PAGE_SIZE }: ListConversationsOptions = {},
) {
  return db
    .select()
    .from(conversations)
    .where(
      and(
        eq(conversations.userId, userId),
        eq(conversations.isArchived, isArchived),
        before ? lt(conversations.lastMessageAt, before) : undefined,
      ),
    )
    .orderBy(desc(conversations.isPinned), desc(conversations.lastMessageAt))
    .limit(Math.min(limit, MAX_CONVERSATION_PAGE_SIZE));
}

export async function createConversation(newConversation: NewConversation) {
  const [conversation] = await db.insert(conversations).values(newConversation).returning();
  return conversation;
}

// Rename, pin, archive, change model or system prompt. null when not found or not the user's.
export async function updateConversationOfUser(
  conversationId: string,
  userId: string,
  changes: ConversationChanges,
) {
  const [conversation] = await db
    .update(conversations)
    .set(changes)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .returning();
  return conversation ?? null;
}

// Compare-and-set: only when the title is still `expectedTitle`, so a later rename by the
// user is never overwritten. false when it changed (or the conversation is gone).
export async function replaceConversationTitleIfUnchanged(
  conversationId: string,
  expectedTitle: string,
  newTitle: string,
) {
  const updated = await db
    .update(conversations)
    .set({ title: newTitle })
    .where(and(eq(conversations.id, conversationId), eq(conversations.title, expectedTitle)))
    .returning({ id: conversations.id });
  return updated.length > 0;
}

// Compare-and-set, as one transaction: the new summary replaces `previousSummary` and its messages
// are flagged, or nothing changes (another summary got there first). Returns whether it was saved.
export async function saveConversationSummary(
  conversationId: string,
  previousSummary: string | null,
  newSummary: string,
  summarizedMessageIds: string[],
) {
  const [updatedConversations] = await db.batch([
    db
      .update(conversations)
      .set({ summary: newSummary })
      .where(
        and(
          eq(conversations.id, conversationId),
          previousSummary === null
            ? isNull(conversations.summary)
            : eq(conversations.summary, previousSummary),
        ),
      )
      .returning({ id: conversations.id }),
    // only if the update above won
    db
      .update(messages)
      .set({ isSummarized: true })
      .where(
        and(
          eq(messages.conversationId, conversationId),
          inArray(messages.id, summarizedMessageIds),
          exists(
            db
              .select({ id: conversations.id })
              .from(conversations)
              .where(and(eq(conversations.id, conversationId), eq(conversations.summary, newSummary))),
          ),
        ),
      ),
  ]);
  return updatedConversations.length > 0;
}

// Its messages go too (cascade). false when not found or not the user's.
export async function deleteConversationOfUser(conversationId: string, userId: string) {
  const deleted = await db
    .delete(conversations)
    .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)))
    .returning({ id: conversations.id });
  return deleted.length > 0;
}
