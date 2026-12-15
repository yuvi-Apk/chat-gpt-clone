"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { createMessageAction } from "@/features/message/actions/message-actions";
import { messageQueryKeys } from "@/features/message/utils/message-query-keys";
import { runAction } from "@/lib/api-client";

import {
  createConversationAction,
  deleteConversationAction,
  getConversationAction,
  listConversationsAction,
  updateConversationAction,
} from "../actions/conversation-actions";
import type {
  CreateConversationInput,
  ListConversationsInput,
  UpdateConversationInput,
} from "../schemas/conversation-schemas";
import { conversationQueryKeys } from "../utils/conversation-query-keys";

// Errors arrive as ApiClientError: show `error.message` in the caller's onError.

// The sidebar by default; { isArchived: true } for the archive.
export function useConversations(input?: ListConversationsInput) {
  return useQuery({
    queryKey: conversationQueryKeys.list(input),
    queryFn: () => runAction(listConversationsAction, input),
  });
}

export function useConversation(conversationId: string | undefined) {
  return useQuery({
    queryKey: conversationQueryKeys.detail(conversationId ?? ""),
    queryFn: () => runAction(getConversationAction, conversationId!),
    enabled: Boolean(conversationId),
  });
}

// Navigate in the caller's onSuccess: mutate(input, { onSuccess: (c) => router.push(...) }).
export function useCreateConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input?: CreateConversationInput) => runAction(createConversationAction, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: conversationQueryKeys.lists() }),
  });
}

// The home page's first message: a new conversation holding it, then open it.
export function useStartConversation() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async (content: string) => {
      const conversation = await runAction(createConversationAction);
      await runAction(createMessageAction, conversation.id, content);
      return conversation;
    },
    onSuccess: (conversation) => {
      router.push(`/c/${conversation.id}`);
      return queryClient.invalidateQueries({ queryKey: conversationQueryKeys.all });
    },
  });
}

// Rename, pin or archive.
export function useUpdateConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      conversationId,
      changes,
    }: {
      conversationId: string;
      changes: UpdateConversationInput;
    }) => runAction(updateConversationAction, conversationId, changes),
    onSuccess: (conversation) => {
      queryClient.setQueryData(conversationQueryKeys.detail(conversation.id), conversation);
      return queryClient.invalidateQueries({ queryKey: conversationQueryKeys.lists() });
    },
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (conversationId: string) => runAction(deleteConversationAction, conversationId),
    onSuccess: ({ conversationId }) => {
      queryClient.removeQueries({ queryKey: conversationQueryKeys.detail(conversationId) });
      queryClient.removeQueries({ queryKey: messageQueryKeys.ofConversation(conversationId) });
      return queryClient.invalidateQueries({ queryKey: conversationQueryKeys.lists() });
    },
  });
}
