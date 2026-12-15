import type { UIMessage } from "ai";

import type { Message, MessageStatus } from "@/db/schema";

export type ChatMessageMetadata = {
  status?: MessageStatus; // "error": the answer was cut off
};

export type ChatUIMessage = UIMessage<ChatMessageMetadata>;

type StoredMessage = Pick<Message, "id" | "role" | "status" | "content" | "parts">;

// A saved row as the AI SDK's message. Rows saved before parts existed get one text part.
// null for roles the chat doesn't show (system, tool).
export function toUIMessage(message: StoredMessage): ChatUIMessage | null {
  if (message.role !== "user" && message.role !== "assistant") return null;
  const storedParts = message.parts as UIMessage["parts"] | null;
  return {
    id: message.id,
    role: message.role,
    metadata: { status: message.status },
    parts:
      Array.isArray(storedParts) && storedParts.length > 0
        ? storedParts
        : [{ type: "text", text: message.content }],
  };
}

export function toUIMessages(messages: StoredMessage[]): ChatUIMessage[] {
  return messages.flatMap((message) => toUIMessage(message) ?? []);
}
