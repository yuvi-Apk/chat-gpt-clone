export const messageQueryKeys = {
  all: ["messages"] as const,
  ofConversation: (conversationId: string) => [...messageQueryKeys.all, conversationId] as const,
};
