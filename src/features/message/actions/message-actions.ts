"use server";

import * as conversationQueries from "@/db/queries/conversations";
import * as messageQueries from "@/db/queries/messages";
import { DEFAULT_CONVERSATION_TITLE, type Message } from "@/db/schema";
import { conversationIdSchema } from "@/features/conversation/schemas/conversation-schemas";
import { actionHandler } from "@/lib/actions/action-handler";
import { ApiError } from "@/lib/api/api-error";
import { requireActionUser } from "@/lib/auth/current-user";

import { messageContentSchema, messageIdSchema } from "../schemas/message-schemas";

// Call these from Client Components through runAction (src/lib/api-client.ts).
// Only the user's own messages; the assistant's answers are written by the chat route.

export type MessageDto = Omit<Message, "metadata" | "updatedAt">; // metadata is server-side bookkeeping

const TITLE_FROM_MESSAGE_MAX_LENGTH = 48; // characters

function toMessageDto(message: Message): MessageDto {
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

// The conversation, when it is the signed-in user's. Messages are scoped through it.
async function getConversationOfActionUser(conversationId: string) {
  const user = await requireActionUser();
  const conversation = await conversationQueries.findConversationOfUser(
    conversationIdSchema.parse(conversationId),
    user.id,
  );
  if (!conversation) throw ApiError.notFound("Conversation not found");
  return conversation;
}

function toTitleFromMessage(content: string) {
  return content.length > TITLE_FROM_MESSAGE_MAX_LENGTH
    ? `${content.slice(0, TITLE_FROM_MESSAGE_MAX_LENGTH)}…`
    : content;
}

export const listMessagesAction = actionHandler(
  async (conversationId: string): Promise<MessageDto[]> => {
    const conversation = await getConversationOfActionUser(conversationId);
    const messages = await messageQueries.listMessagesOfConversation(conversation.id);
    return messages.map(toMessageDto);
  },
);

// Saves the user's message; the first one also names a still-untitled conversation.
export const createMessageAction = actionHandler(
  async (conversationId: string, content: string): Promise<MessageDto> => {
    const conversation = await getConversationOfActionUser(conversationId);
    const trimmedContent = messageContentSchema.parse(content);

    const message = await messageQueries.createMessage({
      conversationId: conversation.id,
      role: "user",
      status: "complete",
      content: trimmedContent,
      parts: [{ type: "text", text: trimmedContent }],
    });

    if (conversation.title === DEFAULT_CONVERSATION_TITLE) {
      await conversationQueries.updateConversationOfUser(conversation.id, conversation.userId, {
        title: toTitleFromMessage(trimmedContent),
      });
    }

    return toMessageDto(message);
  },
);

// Edit one of the user's own messages.
export const updateMessageAction = actionHandler(
  async (conversationId: string, messageId: string, content: string): Promise<MessageDto> => {
    const conversation = await getConversationOfActionUser(conversationId);
    const parsedMessageId = messageIdSchema.parse(messageId);
    const trimmedContent = messageContentSchema.parse(content);

    const existingMessage = await messageQueries.findMessageOfConversation(
      parsedMessageId,
      conversation.id,
    );
    if (!existingMessage) throw ApiError.notFound("Message not found");
    if (existingMessage.role !== "user") throw ApiError.forbidden("Only your own messages can be edited");

    const message = await messageQueries.updateMessageOfConversation(parsedMessageId, conversation.id, {
      content: trimmedContent,
      parts: [{ type: "text", text: trimmedContent }],
    });
    if (!message) throw ApiError.notFound("Message not found");
    return toMessageDto(message);
  },
);

export const deleteMessageAction = actionHandler(
  async (conversationId: string, messageId: string): Promise<{ messageId: string }> => {
    const conversation = await getConversationOfActionUser(conversationId);

    const isDeleted = await messageQueries.deleteMessageOfConversation(
      messageIdSchema.parse(messageId),
      conversation.id,
    );
    if (!isDeleted) throw ApiError.notFound("Message not found");
    return { messageId };
  },
);
