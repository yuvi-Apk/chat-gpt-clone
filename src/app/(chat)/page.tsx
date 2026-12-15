import { Suspense } from "react";

import {
  NewChatGreeting,
  NewChatGreetingSkeleton,
} from "@/features/conversation/components/new-chat-greeting";
import { NewChatView } from "@/features/conversation/components/new-chat-view";

// proxy.ts keeps signed-out visitors away; the greeting reads the session, so it streams in.
export default function HomePage() {
  return (
    <NewChatView
      greeting={
        <Suspense fallback={<NewChatGreetingSkeleton />}>
          <NewChatGreeting />
        </Suspense>
      }
    />
  );
}
