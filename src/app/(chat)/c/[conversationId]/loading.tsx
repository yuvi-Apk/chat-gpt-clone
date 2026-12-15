import { ConversationViewSkeleton } from "@/features/conversation/components/conversation-view";

// Prefetched with the sidebar links, so switching chats shows this at once.
export default function ConversationLoading() {
  return <ConversationViewSkeleton />;
}
