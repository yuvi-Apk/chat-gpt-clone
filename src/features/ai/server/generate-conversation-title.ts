import "server-only";

import { generateText } from "ai";

import { replaceConversationTitleIfUnchanged } from "@/db/queries/conversations";
import { MAX_CONVERSATION_TITLE_LENGTH } from "@/features/conversation/schemas/conversation-schemas";

import { TITLE_MODEL, TITLE_PROVIDER_OPTIONS, getChatModel } from "../utils/chat-model";

const TITLE_INSTRUCTIONS = `You name chat conversations for a sidebar.
Read the user's first message and reply with a short title for the conversation: 3 to 6 words,
in the language of the message, Title Case for English. Name the topic; don't answer the message.
Reply with the title only: no quotes, no ending punctuation, no emoji, no prefix like "Title:".`;

const TITLE_INPUT_MAX_LENGTH = 2_000; // characters of the message the model reads; the topic is near the start
const TITLE_MAX_LENGTH = 60; // characters shown

// Replaces the placeholder title (the message cut to 48 characters) with one written by Claude.
// Best effort: on any failure the placeholder stays. Skipped when the user renamed meanwhile.
export async function generateConversationTitle(
  conversationId: string,
  firstMessageText: string,
  placeholderTitle: string,
) {
  try {
    const { text } = await generateText({
      model: getChatModel(TITLE_MODEL),
      instructions: TITLE_INSTRUCTIONS,
      prompt: firstMessageText.slice(0, TITLE_INPUT_MAX_LENGTH),
      maxOutputTokens: 60,
      providerOptions: TITLE_PROVIDER_OPTIONS,
    });

    const title = cleanTitle(text);
    if (!title || title === placeholderTitle) return;
    await replaceConversationTitleIfUnchanged(conversationId, placeholderTitle, title);
  } catch (error) {
    console.error("Generating a conversation title failed", error);
  }
}

// Models sometimes wrap the title in quotes or add a full stop anyway.
function cleanTitle(text: string) {
  const title = text
    .split("\n")[0]
    .replace(/^title:\s*/i, "")
    .replace(/^["'“”‘’`*]+|["'“”‘’`*]+$/g, "")
    .replace(/[.!?。]+$/, "")
    .trim();
  return title.slice(0, Math.min(TITLE_MAX_LENGTH, MAX_CONVERSATION_TITLE_LENGTH));
}
