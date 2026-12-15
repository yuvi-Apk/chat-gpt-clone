"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { conversationQueryKeys } from "@/features/conversation/utils/conversation-query-keys";
import { runAction } from "@/lib/api-client";

import {
  createMessageAction,
  deleteMessageAction,
  listMessagesAction,
  updateMessageAction,
} from "../actions/message-actions";
import { messageQueryKeys } from "../utils/message-query-keys";

// Errors arrive as ApiClientError: show `error.message` in the caller's onError.

export function useMessages(conversationId: string | undefined) {
  return useQuery({
    queryKey: messageQueryKeys.ofConversation(conversationId ?? ""),
    queryFn: () => runAction(listMessagesAction, conversationId!),
    enabled: Boolean(conversationId),
  });
}

export function useCreateMessage(conversationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: string) => runAction(createMessageAction, conversationId, content),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: messageQueryKeys.ofConversation(conversationId) }),
        // the first message renames the conversation and every message reorders the sidebar
        queryClient.invalidateQueries({ queryKey: conversationQueryKeys.all }),
      ]),
  });
}

export function useUpdateMessage(conversationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ messageId, content }: { messageId: string; content: string }) =>
      runAction(updateMessageAction, conversationId, messageId, content),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: messageQueryKeys.ofConversation(conversationId) }),
  });
}

export function useDeleteMessage(conversationId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (messageId: string) => runAction(deleteMessageAction, conversationId, messageId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: messageQueryKeys.ofConversation(conversationId) }),
  });
}
