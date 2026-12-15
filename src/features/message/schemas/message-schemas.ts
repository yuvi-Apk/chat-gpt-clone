import { z } from "zod";

export const MAX_MESSAGE_LENGTH = 32_000; // characters

export const messageIdSchema = z.uuid();

export const messageContentSchema = z
  .string()
  .trim()
  .min(1, "Message cannot be empty")
  .max(MAX_MESSAGE_LENGTH);
