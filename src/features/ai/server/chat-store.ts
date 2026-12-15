import "server-only";

import { isTextUIPart, type UIMessage } from "ai";

import * as conversationQueries from "@/db/queries/conversations";
import * as messageQueries from "@/db/queries/messages";
import { DEFAULT_CONVERSATION_TITLE, type Conversation, type MessageStatus } from "@/db/schema";
import { toTitleFromMessage } from "@/features/conversation/utils/title-from-message";

import { toUIMessages, type ChatUIMessage } from "../utils/to-ui-message";

// Bridges our messages table and the AI SDK's UIMessage. Callers have already checked that the
// conversation belongs to the signed-in user (findConversationOfUser).

// Plain text of a message, for the content column (search, titles).
export function getMessageText(message: Pick<UIMessage, "parts">) {
  return message.parts.filter(isTextUIPart).map((part) => part.text).join("");
}

// The messages the model reads word for word; older ones are in conversation.summary.
export async function loadUnsummarizedChatMessages(conversationId: string): Promise<ChatUIMessage[]> {
  return toUIMessages(await messageQueries.listUnsummarizedMessagesOfConversation(conversationId));
}

type SavedUserMessage = {
  // set when this message named a still-untitled conversation: a quick title from its text,
  // for generateConversationTitle to replace
  placeholderTitle: string | null;
};

// Idempotent: a retried request carries the same message id, so it's saved once.
// The first message also names a still-untitled conversation.
export async function saveUserMessageOnce(
  conversation: Conversation,
  message: UIMessage,
): Promise<SavedUserMessage> {
  const existingMessage = await messageQueries.findMessageOfConversation(message.id, conversation.id);
  if (existingMessage) return { placeholderTitle: null };

  const content = getMessageText(message);
  await messageQueries.createMessage({
    id: message.id,
    conversationId: conversation.id,
    role: "user",
    status: "complete",
    content,
    parts: message.parts,
  });

  if (conversation.title !== DEFAULT_CONVERSATION_TITLE) return { placeholderTitle: null };

  const placeholderTitle = toTitleFromMessage(content);
  await conversationQueries.updateConversationOfUser(conversation.id, conversation.userId, {
    title: placeholderTitle,
  });
  return { placeholderTitle };
}

// Called once the stream ends; an aborted or failed answer keeps what arrived, marked "error".
export async function saveAssistantMessage(
  conversationId: string,
  message: UIMessage,
  status: Extract<MessageStatus, "complete" | "error">,
) {
  await messageQueries.createMessage({
    id: message.id,
    conversationId,
    role: "assistant",
    status,
    content: getMessageText(message),
    parts: message.parts,
  });
}
