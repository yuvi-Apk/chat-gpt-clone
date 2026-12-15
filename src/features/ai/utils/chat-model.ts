import "server-only";

import { createAnthropic, type AnthropicLanguageModelOptions } from "@ai-sdk/anthropic";

import { env } from "@/config/env";

// One provider for the app; the key comes from env, not process.env.
const anthropic = createAnthropic({ apiKey: env.ANTHROPIC_API_KEY });

export const DEFAULT_CHAT_MODEL = "claude-opus-5-5";

// Thinking counts toward this, so leave room beyond the visible reply.
export const MAX_REPLY_TOKENS = 32_000;

export const CHAT_INSTRUCTIONS = `You are a helpful assistant in a chat app. Answer clearly and directly.
Use Markdown when it helps: lists, tables, and fenced code blocks with a language tag.`;

// Opus 5.5 always thinks adaptively; effort is the dial. "low" keeps chat replies quick.
// "summarized" streams a readable summary of the reasoning instead of a silent pause.
// fallbacks: "default" lets the API retry a safety-classifier decline on a fallback model.
export const CHAT_PROVIDER_OPTIONS = {
  anthropic: {
    effort: "low",
    thinking: { type: "adaptive", display: "summarized" },
    fallbacks: "default",
  } satisfies AnthropicLanguageModelOptions,
};

// conversation.model overrides the default (null = default)
export function getChatModel(modelId: string | null) {
  return anthropic(modelId ?? DEFAULT_CHAT_MODEL);
}
