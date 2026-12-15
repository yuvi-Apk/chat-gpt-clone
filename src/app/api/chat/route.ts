import { convertToModelMessages, streamText, validateUIMessages } from "ai";
import { after } from "next/server";

import { findConversationOfUser } from "@/db/queries/conversations";
import { chatRequestSchema } from "@/features/ai/schemas/chat-request-schema";
import { getMessageText, loadChatMessages, saveAssistantMessage, saveUserMessageOnce } from "@/features/ai/server/chat-store";
import { generateConversationTitle } from "@/features/ai/server/generate-conversation-title";
import {
  CHAT_INSTRUCTIONS,
  CHAT_PROVIDER_OPTIONS,
  MAX_REPLY_TOKENS,
  getChatModel,
} from "@/features/ai/utils/chat-model";
import { ApiError } from "@/lib/api/api-error";
import { apiHandler } from "@/lib/api/api-handler";
import { requireUser } from "@/lib/auth/current-user";

// POST /api/chat  { id: conversationId, message: the new user message }
// Streams Claude's answer as an AI SDK UI message stream. Failures before the stream starts
// (auth, body, ownership) leave as the usual JSON error body via apiHandler.
export const POST = apiHandler(async (request) => {
  // 1-2, 4. who is calling: TOKEN_EXPIRED (client refreshes and retries) or UNAUTHORIZED
  const user = await requireUser(request);

  // 3. the body: a conversation id and one user message
  const { id: conversationId, message: newMessage } = chatRequestSchema.parse(await request.json());

  // 5. the conversation must be this user's
  const conversation = await findConversationOfUser(conversationId, user.id);
  if (!conversation) throw ApiError.notFound("Conversation not found");

  // 6-7. history from the database, plus the new message saved once (a retry sends the same id)
  const { placeholderTitle } = await saveUserMessageOnce(conversation, newMessage);

  // first message: Claude names the conversation in parallel with the answer, so the title is
  // ready long before the stream ends. after() only keeps the work alive past the response.
  if (placeholderTitle) {
    const titlePromise = generateConversationTitle(
      conversation.id,
      getMessageText(newMessage),
      placeholderTitle,
    );
    after(() => titlePromise);
  }

  const savedMessages = await loadChatMessages(conversation.id);
  const isNewMessageInHistory = savedMessages.some((message) => message.id === newMessage.id);
  const messages = await validateUIMessages({
    messages: isNewMessageInHistory ? savedMessages : [...savedMessages, newMessage],
  });

  // 8. stream the answer
  const result = streamText({
    model: getChatModel(conversation.model),
    instructions: CHAT_INSTRUCTIONS,
    messages: await convertToModelMessages(messages),
    maxOutputTokens: MAX_REPLY_TOKENS,
    providerOptions: CHAT_PROVIDER_OPTIONS,
  });

  // runs the model to the end even if the browser goes away, so onEnd still saves the answer
  void result.consumeStream();

  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    generateMessageId: () => crypto.randomUUID(), // our ids are uuids
    // 9. save the answer; a cut-off one keeps what arrived, marked "error"
    onEnd: async ({ responseMessage, outcome }) => {
      if (responseMessage.parts.length === 0) return;
      try {
        await saveAssistantMessage(
          conversation.id,
          responseMessage,
          outcome.status === "completed" ? "complete" : "error",
        );
      } catch (error) {
        console.error("Saving the assistant message failed", error);
      }
    },
    // the real error goes to the log; the browser gets a fixed message
    onError: (error) => {
      console.error("Chat stream failed", error);
      return "The answer stopped because of an error. Please try again.";
    },
  });
});
