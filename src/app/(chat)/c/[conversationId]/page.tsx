import { Suspense } from "react";

import { ConversationView } from "@/features/conversation/components/conversation-view";

// params are request data under Cache Components, so they're read inside Suspense.
export default function ConversationPage({ params }: PageProps<"/c/[conversationId]">) {
  return (
    <Suspense>
      <ConversationPageContent params={params} />
    </Suspense>
  );
}

async function ConversationPageContent({ params }: Pick<PageProps<"/c/[conversationId]">, "params">) {
  const { conversationId } = await params;
  // key: a fresh view (composer, edit state) per conversation
  return <ConversationView key={conversationId} conversationId={conversationId} />;
}
