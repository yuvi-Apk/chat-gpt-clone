import { z } from "zod";

import { MAX_MESSAGE_LENGTH } from "@/features/message/schemas/message-schemas";

// Body of POST /api/chat: only the new user message, never the history (the server loads it).
// Message ids are uuids made on the client, so a retry saves the same row once.
export const chatRequestSchema = z.object({
  id: z.uuid(), // conversationId
  message: z.object({
    id: z.uuid(),
    role: z.literal("user"),
    parts: z
      .array(
        z.object({
          type: z.literal("text"),
          text: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
        }),
      )
      .min(1),
  }),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
