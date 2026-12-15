"use client";

import { useChat } from "@ai-sdk/react";
import { useQueryClient } from "@tanstack/react-query";
import { DefaultChatTransport } from "ai";
import { useState } from "react";

import { toast } from "@/components/ui/toast";
import { conversationQueryKeys } from "@/features/conversation/utils/conversation-query-keys";
import { messageQueryKeys } from "@/features/message/utils/message-query-keys";
import { fetchWithSessionRefresh } from "@/lib/api-client";

import type { ChatUIMessage } from "../utils/to-ui-message";

type UseConversationChatOptions = {
  conversationId: string;
  initialMessages: ChatUIMessage[];
};

// useChat wired to POST /api/chat. The server keeps the history, so only the new message is sent.
export function useConversationChat({ conversationId, initialMessages }: UseConversationChatOptions) {
  const queryClient = useQueryClient();
  // one transport for the hook's lifetime
  const [transport] = useState(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        fetch: fetchWithSessionRefresh,
        prepareSendMessagesRequest: ({ id, messages }) => ({
          body: { id, message: messages.at(-1) },
        }),
      }),
  );

  return useChat<ChatUIMessage>({
    id: conversationId,
    messages: initialMessages,
    transport,
    generateId: () => crypto.randomUUID(), // the server saves user messages under this id
    onFinish: () => {
      // new title, new order in the sidebar, fresh history for the next visit
      void queryClient.invalidateQueries({ queryKey: conversationQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: messageQueryKeys.ofConversation(conversationId) });
    },
    onError: (error) => {
      toast.add({ title: "Couldn't get a reply", description: readChatErrorMessage(error), type: "error" });
    },
  });
}

// A failure before streaming arrives as our JSON error body; show its message, not the JSON.
function readChatErrorMessage(error: Error) {
  try {
    const body = JSON.parse(error.message) as { message?: unknown };
    if (typeof body.message === "string") return body.message;
  } catch {
    // not JSON: a stream error, already a readable sentence
  }
  return error.message || "Please try again.";
}
