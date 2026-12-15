"use client";

import { MessageSquareOff } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Skeleton } from "@/components/ui/skeleton";
import { ChatComposer } from "@/features/message/components/chat-composer";
import { MessageItem } from "@/features/message/components/message-item";
import { useCreateMessage, useMessages } from "@/features/message/hooks/use-messages";
import { showErrorToast } from "@/lib/show-error-toast";

import { useConversation } from "../hooks/use-conversations";

type ConversationViewProps = {
  conversationId: string;
};

export function ConversationView({ conversationId }: ConversationViewProps) {
  const conversationQuery = useConversation(conversationId);
  const messagesQuery = useMessages(conversationId);
  const createMessage = useCreateMessage(conversationId);

  if (conversationQuery.isError) return <ConversationNotFound />;

  function sendMessage(content: string) {
    return createMessage.mutateAsync(content, {
      onError: (error) => showErrorToast("Couldn't send your message", error),
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MessageScrollerProvider autoScroll defaultScrollPosition="end">
        <MessageScroller className="flex-1">
          <MessageScrollerViewport aria-label="Messages">
            <MessageScrollerContent className="mx-auto w-full max-w-3xl gap-7 px-4 pt-6 pb-10 sm:px-6">
              {messagesQuery.isPending ? (
                <MessagesSkeleton />
              ) : (
                messagesQuery.data?.map((message) => (
                  <MessageScrollerItem
                    key={message.id}
                    messageId={message.id}
                    scrollAnchor={message.role === "user"}
                  >
                    <MessageItem message={message} conversationId={conversationId} />
                  </MessageScrollerItem>
                ))
              )}
              {createMessage.isPending && (
                <MessageScrollerItem messageId="sending" scrollAnchor>
                  <MessageItem
                    message={{
                      id: "sending",
                      role: "user",
                      status: "pending",
                      content: createMessage.variables,
                    }}
                    conversationId={conversationId}
                    isSending
                  />
                </MessageScrollerItem>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton className="rounded-full shadow-md" />
        </MessageScroller>
      </MessageScrollerProvider>

      <div className="shrink-0 bg-linear-to-t from-background from-60% to-transparent px-3 pt-2 pb-3 sm:px-6 sm:pb-5">
        <ChatComposer onSend={sendMessage} isSending={createMessage.isPending} autoFocus />
      </div>
    </div>
  );
}

function MessagesSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-hidden="true">
      <Skeleton className="ml-auto h-11 w-2/5 rounded-3xl" />
      <div className="flex gap-3">
        <Skeleton className="size-7 rounded-lg" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
      <Skeleton className="ml-auto h-11 w-1/3 rounded-3xl" />
    </div>
  );
}

function ConversationNotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <MessageSquareOff className="size-8 text-muted-foreground/70" />
      <h1 className="text-lg font-semibold">This chat doesn&apos;t exist</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        It may have been deleted, or the link is wrong.
      </p>
      <Link href="/" className={buttonVariants({ className: "mt-2" })}>
        Start a new chat
      </Link>
    </div>
  );
}
