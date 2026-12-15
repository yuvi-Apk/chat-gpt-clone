import "server-only";

import { generateText } from "ai";

import { findConversationOfUser, saveConversationSummary } from "@/db/queries/conversations";
import { listUnsummarizedMessagesOfConversation } from "@/db/queries/messages";
import type { Message } from "@/db/schema";

import { SUMMARY_MODEL, SUMMARY_PROVIDER_OPTIONS, getChatModel } from "../utils/chat-model";

// Every SUMMARY_BATCH_SIZE messages, the oldest ones the model still reads word for word are
// folded, with the previous summary, into a new summary. The newest RECENT_MESSAGES_KEPT always
// stay word for word, so the model never loses the exchange it is in the middle of.
const SUMMARY_BATCH_SIZE = 10;
const RECENT_MESSAGES_KEPT = 4;
const MESSAGE_INPUT_MAX_LENGTH = 4_000; // characters of each message the summarizer reads
const SUMMARY_MAX_TOKENS = 1_024;

const SUMMARY_INSTRUCTIONS = `You keep the memory of a chat between a user and an AI assistant.
You get the current summary (empty at first) and the messages that came after it. Write the
updated summary: the assistant will continue the chat from it, without the original messages.

Keep: the user's goals, facts about them and their preferences, decisions made, the key points of
answers given (names, numbers, commands, code identifiers), and open questions or unfinished tasks.
Drop: greetings, filler, and details that later messages replaced.

Write in the language of the chat, as short paragraphs or bullet points, at most 400 words.
Reply with the summary only.`;

// Runs after each answer. Best effort: on failure the messages stay unsummarized and the next
// answer tries again. userId scopes the read, like every conversation query.
export async function summarizeConversationIfDue(conversationId: string, userId: string) {
  try {
    const unsummarizedMessages = await listUnsummarizedMessagesOfConversation(conversationId);
    if (unsummarizedMessages.length < SUMMARY_BATCH_SIZE + RECENT_MESSAGES_KEPT) return;

    const messagesToSummarize = unsummarizedMessages.slice(
      0,
      findFirstKeptMessageIndex(unsummarizedMessages),
    );
    if (messagesToSummarize.length === 0) return;

    const conversation = await findConversationOfUser(conversationId, userId);
    if (!conversation) return;

    const { text } = await generateText({
      model: getChatModel(SUMMARY_MODEL),
      instructions: SUMMARY_INSTRUCTIONS,
      prompt: buildSummaryPrompt(conversation.summary, messagesToSummarize),
      maxOutputTokens: SUMMARY_MAX_TOKENS,
      providerOptions: SUMMARY_PROVIDER_OPTIONS,
    });

    const newSummary = text.trim();
    if (!newSummary) return;
    await saveConversationSummary(
      conversation.id,
      conversation.summary,
      newSummary,
      messagesToSummarize.map((message) => message.id),
    );
  } catch (error) {
    console.error("Summarizing the conversation failed", error);
  }
}

// Everything before the newest RECENT_MESSAGES_KEPT is summarized (exactly one batch in a normal
// chat; more for a long chat from before summaries). The kept part starts at a user message,
// because the model's messages must open with one.
function findFirstKeptMessageIndex(unsummarizedMessages: Message[]) {
  let firstKeptIndex = unsummarizedMessages.length - RECENT_MESSAGES_KEPT;
  while (firstKeptIndex > 0 && unsummarizedMessages[firstKeptIndex].role !== "user") {
    firstKeptIndex -= 1;
  }
  return firstKeptIndex;
}

function buildSummaryPrompt(previousSummary: string | null, messages: Message[]) {
  const transcript = messages
    .map((message) => {
      const speaker = message.role === "user" ? "User" : "Assistant";
      return `${speaker}: ${message.content.slice(0, MESSAGE_INPUT_MAX_LENGTH)}`;
    })
    .join("\n\n");

  return `<current_summary>
${previousSummary ?? ""}
</current_summary>

<new_messages>
${transcript}
</new_messages>`;
}
