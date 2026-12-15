import type { Conversation } from "@/db/schema";

// What the UI renders. The owner's id and the model's summary stay on the server.
export type ConversationDto = Omit<Conversation, "userId" | "summary">;

export function toConversationDto(conversation: Conversation): ConversationDto {
  return {
    id: conversation.id,
    title: conversation.title,
    model: conversation.model,
    systemPrompt: conversation.systemPrompt,
    isPinned: conversation.isPinned,
    isArchived: conversation.isArchived,
    lastMessageAt: conversation.lastMessageAt,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  };
}
