import "server-only";

import { createAnthropic, type AnthropicLanguageModelOptions } from "@ai-sdk/anthropic";

import { env } from "@/config/env";

// One provider for the app; the key comes from env, not process.env.
const anthropic = createAnthropic({ apiKey: env.ANTHROPIC_API_KEY });

// Haiku: the fastest and cheapest current Claude, plenty for everyday chat.
export const DEFAULT_CHAT_MODEL = "claude-haiku-5-5";

// Thinking counts toward this, so leave room beyond the visible reply.
export const MAX_REPLY_TOKENS = 32_000;

export const CHAT_INSTRUCTIONS = `You are a helpful assistant in a chat app. Answer clearly and directly.
Use Markdown when it helps: lists, tables, and fenced code blocks with a language tag.`;

// Haiku 5.5 thinks adaptively; effort is the dial (its default is "medium"). "low" keeps chat
// replies quick. "summarized" streams a readable summary of the reasoning instead of a silent pause.
// No `fallbacks`: Haiku 5.5 has no server-side refusal fallback.
export const CHAT_PROVIDER_OPTIONS = {
  anthropic: {
    effort: "low",
    thinking: { type: "adaptive", display: "summarized" },
  } satisfies AnthropicLanguageModelOptions,
};

// Conversation titles: a tiny task, so no thinking (Haiku 5.5 allows "disabled" up to "high" effort).
export const TITLE_MODEL = "claude-haiku-5-5";

export const TITLE_PROVIDER_OPTIONS = {
  anthropic: {
    effort: "low",
    thinking: { type: "disabled" },
  } satisfies AnthropicLanguageModelOptions,
};

// Rolling conversation summaries: condensing, not reasoning, so no thinking either.
export const SUMMARY_MODEL = "claude-haiku-5-5";

export const SUMMARY_PROVIDER_OPTIONS = TITLE_PROVIDER_OPTIONS;

// The summary of older messages rides in the instructions; the recent ones follow as messages.
export function buildChatInstructions(conversationSummary: string | null) {
  if (!conversationSummary) return CHAT_INSTRUCTIONS;
  return `${CHAT_INSTRUCTIONS}

Earlier messages of this chat are no longer shown to you word for word. This is a summary of them:
<conversation_summary>
${conversationSummary}
</conversation_summary>`;
}

// conversation.model overrides the default (null = default)
export function getChatModel(modelId: string | null) {
  return anthropic(modelId ?? DEFAULT_CHAT_MODEL);
}
