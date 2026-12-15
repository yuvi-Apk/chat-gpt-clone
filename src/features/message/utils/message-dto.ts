import type { Message } from "@/db/schema";

// What the UI renders; metadata and isSummarized are server-side bookkeeping.
export type MessageDto = Omit<Message, "metadata" | "isSummarized" | "updatedAt">;

export function toMessageDto(message: Message): MessageDto {
  return {
    id: message.id,
    conversationId: message.conversationId,
    role: message.role,
    status: message.status,
    content: message.content,
    parts: message.parts,
    createdAt: message.createdAt,
  };
}
