import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";

import { findConversationOfUser } from "@/db/queries/conversations";
import { listMessagesOfConversation } from "@/db/queries/messages";
import {
  ConversationNotFound,
  ConversationView,
} from "@/features/conversation/components/conversation-view";
import { conversationIdSchema } from "@/features/conversation/schemas/conversation-schemas";
import { toConversationDto } from "@/features/conversation/utils/conversation-dto";
import { conversationQueryKeys } from "@/features/conversation/utils/conversation-query-keys";
import { toMessageDto } from "@/features/message/utils/message-dto";
import { messageQueryKeys } from "@/features/message/utils/message-query-keys";
import { getCurrentUser } from "@/lib/auth/current-user";

// The conversation and its messages load here, in parallel and in the same round trip as the
// page, then seed TanStack Query: the client's hooks find them cached instead of calling two
// Server Actions one after the other. Wrapped in Suspense by loading.tsx.
export default async function ConversationPage({ params }: PageProps<"/c/[conversationId]">) {
  const parsedConversationId = conversationIdSchema.safeParse((await params).conversationId);
  if (!parsedConversationId.success) return <ConversationNotFound />; // not a uuid: Postgres would throw
  const conversationId = parsedConversationId.data;
  const user = await getCurrentUser();

  const [conversation, messages] = await Promise.all([
    findConversationOfUser(conversationId, user.id),
    listMessagesOfConversation(conversationId),
  ]);
  // checked before any message is sent to the client: messages are scoped through it
  if (!conversation) return <ConversationNotFound />;

  const queryClient = new QueryClient();
  queryClient.setQueryData(conversationQueryKeys.detail(conversation.id), toConversationDto(conversation));
  queryClient.setQueryData(messageQueryKeys.ofConversation(conversation.id), messages.map(toMessageDto));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      {/* key: a fresh view (composer, edit state) per conversation */}
      <ConversationView key={conversation.id} conversationId={conversation.id} />
    </HydrationBoundary>
  );
}
