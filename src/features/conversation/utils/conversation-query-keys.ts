import type { ListConversationsInput } from "../schemas/conversation-schemas";

// TanStack Query keys. Invalidate `all` to refetch every list and detail at once.
export const conversationQueryKeys = {
  all: ["conversations"] as const,
  lists: () => [...conversationQueryKeys.all, "list"] as const,
  list: (input?: ListConversationsInput) => [...conversationQueryKeys.lists(), input ?? {}] as const,
  detail: (conversationId: string) => [...conversationQueryKeys.all, "detail", conversationId] as const,
};
