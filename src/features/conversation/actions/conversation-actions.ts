"use server";

import * as conversationQueries from "@/db/queries/conversations";
import type { Conversation } from "@/db/schema";
import { actionHandler } from "@/lib/actions/action-handler";
import { ApiError } from "@/lib/api/api-error";
import { requireActionUser } from "@/lib/auth/current-user";

import {
  conversationIdSchema,
  createConversationSchema,
  listConversationsSchema,
  updateConversationSchema,
  type CreateConversationInput,
  type ListConversationsInput,
  type UpdateConversationInput,
} from "../schemas/conversation-schemas";

// Call these from Client Components through runAction (src/lib/api-client.ts).
// Every action scopes by the signed-in user, never by an id from the client.

// what the UI renders; the owner's id stays on the server
export type ConversationDto = Omit<Conversation, "userId">;

function toConversationDto(conversation: Conversation): ConversationDto {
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

export const listConversationsAction = actionHandler(
  async (input?: ListConversationsInput): Promise<ConversationDto[]> => {
    const user = await requireActionUser();
    const options = listConversationsSchema.parse(input);

    const conversations = await conversationQueries.listConversationsOfUser(user.id, options);
    return conversations.map(toConversationDto);
  },
);

export const getConversationAction = actionHandler(
  async (conversationId: string): Promise<ConversationDto> => {
    const user = await requireActionUser();

    const conversation = await conversationQueries.findConversationOfUser(
      conversationIdSchema.parse(conversationId),
      user.id,
    );
    if (!conversation) throw ApiError.notFound("Conversation not found");
    return toConversationDto(conversation);
  },
);

export const createConversationAction = actionHandler(
  async (input?: CreateConversationInput): Promise<ConversationDto> => {
    const user = await requireActionUser();
    const { title } = createConversationSchema.parse(input) ?? {};

    // no title: the column default, replaced by the first message
    const conversation = await conversationQueries.createConversation({ userId: user.id, title });
    return toConversationDto(conversation);
  },
);

// Rename, pin or archive.
export const updateConversationAction = actionHandler(
  async (conversationId: string, changes: UpdateConversationInput): Promise<ConversationDto> => {
    const user = await requireActionUser();

    const conversation = await conversationQueries.updateConversationOfUser(
      conversationIdSchema.parse(conversationId),
      user.id,
      updateConversationSchema.parse(changes),
    );
    if (!conversation) throw ApiError.notFound("Conversation not found");
    return toConversationDto(conversation);
  },
);

export const deleteConversationAction = actionHandler(
  async (conversationId: string): Promise<{ conversationId: string }> => {
    const user = await requireActionUser();

    const isDeleted = await conversationQueries.deleteConversationOfUser(
      conversationIdSchema.parse(conversationId),
      user.id,
    );
    if (!isDeleted) throw ApiError.notFound("Conversation not found");
    return { conversationId };
  },
);
