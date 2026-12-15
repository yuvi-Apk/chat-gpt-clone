"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { setPendingFirstMessage } from "@/features/ai/utils/pending-first-messages";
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
import type { ConversationDto } from "../utils/conversation-dto";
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

// The home page's first message: a new conversation, then open it. The chat page sends the
// text, so Claude's answer streams there.
export function useStartConversation() {
  const queryClient = useQueryClient();
  const router = useRouter();

  // variables: the first message's text, used once the conversation exists
  return useMutation<ConversationDto, Error, string>({
    mutationFn: () => runAction(createConversationAction),
    onSuccess: (conversation, content) => {
      setPendingFirstMessage(conversation.id, content);
      router.push(`/c/${conversation.id}`);
      return queryClient.invalidateQueries({ queryKey: conversationQueryKeys.lists() });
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
