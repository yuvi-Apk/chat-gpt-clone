import { z } from "zod";

// Server Actions take any POST body, so every argument is parsed before use.

export const MAX_CONVERSATION_TITLE_LENGTH = 200;

export const conversationIdSchema = z.uuid();

const titleSchema = z.string().trim().min(1).max(MAX_CONVERSATION_TITLE_LENGTH);

export const listConversationsSchema = z
  .strictObject({
    isArchived: z.boolean().optional(),
    before: z.date().optional(), // lastMessageAt of the last conversation already shown
    limit: z.int().min(1).max(100).optional(),
  })
  .optional();

export const createConversationSchema = z
  .strictObject({
    title: titleSchema.optional(),
  })
  .optional();

export const updateConversationSchema = z
  .strictObject({
    title: titleSchema.optional(),
    isPinned: z.boolean().optional(),
    isArchived: z.boolean().optional(),
  })
  .refine((changes) => Object.values(changes).some((value) => value !== undefined), {
    message: "Nothing to change",
  });

export type ListConversationsInput = z.infer<typeof listConversationsSchema>;
export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type UpdateConversationInput = z.infer<typeof updateConversationSchema>;
