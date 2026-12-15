import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { conversations, messages, type NewMessage } from "@/db/schema";

// Messages are scoped through their conversation: check it with findConversationOfUser
// before calling anything here.

export type MessageChanges = Partial<Pick<NewMessage, "status" | "content" | "parts" | "metadata">>;

// Oldest first, the order the chat shows and the model reads them.
export async function listMessagesOfConversation(conversationId: string) {
  return db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt));
}

// What the model reads word for word; older messages live on in conversations.summary.
export async function listUnsummarizedMessagesOfConversation(conversationId: string) {
  return db
    .select()
    .from(messages)
    .where(and(eq(messages.conversationId, conversationId), eq(messages.isSummarized, false)))
    .orderBy(asc(messages.createdAt));
}

export async function findMessageOfConversation(messageId: string, conversationId: string) {
  const [message] = await db
    .select()
    .from(messages)
    .where(and(eq(messages.id, messageId), eq(messages.conversationId, conversationId)))
    .limit(1);
  return message ?? null;
}

// Also moves the conversation to the top of the sidebar; both writes or neither.
export async function createMessage(newMessage: NewMessage) {
  const [[message]] = await db.batch([
    db.insert(messages).values(newMessage).returning(),
    db
      .update(conversations)
      .set({ lastMessageAt: new Date() })
      .where(eq(conversations.id, newMessage.conversationId)),
  ]);
  return message;
}

// Finishing a streamed answer: status, final content and parts. null when not in this conversation.
export async function updateMessageOfConversation(
  messageId: string,
  conversationId: string,
  changes: MessageChanges,
) {
  const [message] = await db
    .update(messages)
    .set(changes)
    .where(and(eq(messages.id, messageId), eq(messages.conversationId, conversationId)))
    .returning();
  return message ?? null;
}

// false when not in this conversation.
export async function deleteMessageOfConversation(messageId: string, conversationId: string) {
  const deleted = await db
    .delete(messages)
    .where(and(eq(messages.id, messageId), eq(messages.conversationId, conversationId)))
    .returning({ id: messages.id });
  return deleted.length > 0;
}
