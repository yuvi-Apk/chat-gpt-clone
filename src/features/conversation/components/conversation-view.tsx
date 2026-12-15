"use client";

import { MessageSquareOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo } from "react";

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
import { useConversationChat } from "@/features/ai/hooks/use-conversation-chat";
import { takePendingFirstMessage } from "@/features/ai/utils/pending-first-messages";
import { toUIMessages, type ChatUIMessage } from "@/features/ai/utils/to-ui-message";
import { ChatComposer } from "@/features/message/components/chat-composer";
import { MessageItem } from "@/features/message/components/message-item";
import { useMessages } from "@/features/message/hooks/use-messages";

import { useConversation } from "../hooks/use-conversations";

type ConversationViewProps = {
  conversationId: string;
};

// Loads the saved history once, then hands the conversation to useChat for streaming.
export function ConversationView({ conversationId }: ConversationViewProps) {
  const conversationQuery = useConversation(conversationId);
  const messagesQuery = useMessages(conversationId);

  if (conversationQuery.isError || messagesQuery.isError) return <ConversationNotFound />;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {messagesQuery.data ? (
        <ChatThread conversationId={conversationId} savedMessages={messagesQuery.data} />
      ) : (
        <ConversationLoadingState />
      )}
    </div>
  );
}

// Also the route's loading.tsx, shown the moment a chat is clicked.
export function ConversationViewSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ConversationLoadingState />
    </div>
  );
}

function ConversationLoadingState() {
  return (
    <>
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 sm:px-6">
        <MessagesSkeleton />
      </div>
      <ComposerDock>
        <ChatComposer onSend={async () => {}} isSending placeholder="Loading…" />
      </ComposerDock>
    </>
  );
}

type ChatThreadProps = {
  conversationId: string;
  savedMessages: Parameters<typeof toUIMessages>[0];
};

function ChatThread({ conversationId, savedMessages }: ChatThreadProps) {
  // only the first load seeds useChat; after that it owns the messages
  const initialMessages = useMemo(() => toUIMessages(savedMessages), []); // eslint-disable-line react-hooks/exhaustive-deps
  const { messages, sendMessage, status, stop, setMessages } = useConversationChat({
    conversationId,
    initialMessages,
  });

  const isBusy = status === "submitted" || status === "streaming";
  const lastMessage = messages.at(-1);

  // the first message typed on the home page
  useEffect(() => {
    const pendingText = takePendingFirstMessage(conversationId);
    if (pendingText) void sendMessage({ text: pendingText });
  }, [conversationId, sendMessage]);

  function replaceMessageText(messageId: string, content: string) {
    setMessages((currentMessages: ChatUIMessage[]) =>
      currentMessages.map((message) =>
        message.id === messageId ? { ...message, parts: [{ type: "text", text: content }] } : message,
      ),
    );
  }

  return (
    <>
      <MessageScrollerProvider autoScroll defaultScrollPosition="end">
        <MessageScroller className="flex-1">
          <MessageScrollerViewport aria-label="Messages">
            <MessageScrollerContent className="mx-auto w-full max-w-3xl gap-7 px-4 pt-6 pb-10 sm:px-6">
              {messages.map((message) => (
                <MessageScrollerItem
                  key={message.id}
                  messageId={message.id}
                  scrollAnchor={message.role === "user"}
                >
                  <MessageItem
                    message={message}
                    conversationId={conversationId}
                    isStreaming={status === "streaming" && message.id === lastMessage?.id && message.role === "assistant"}
                    onEditSaved={replaceMessageText}
                  />
                </MessageScrollerItem>
              ))}
              {/* sent, nothing back yet: a placeholder answer */}
              {status === "submitted" && lastMessage?.role === "user" && (
                <MessageScrollerItem messageId="waiting-for-answer">
                  <MessageItem
                    message={{ id: "waiting-for-answer", role: "assistant", parts: [] }}
                    conversationId={conversationId}
                    isStreaming
                    onEditSaved={replaceMessageText}
                  />
                </MessageScrollerItem>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton className="rounded-full shadow-md" />
        </MessageScroller>
      </MessageScrollerProvider>

      <ComposerDock>
        <ChatComposer
          onSend={(content) => sendMessage({ text: content })}
          isSending={isBusy}
          onStop={isBusy ? () => void stop() : undefined}
          autoFocus
        />
      </ComposerDock>
    </>
  );
}

function ComposerDock({ children }: { children: React.ReactNode }) {
  return (
    <div className="shrink-0 bg-linear-to-t from-background from-60% to-transparent px-3 pt-2 pb-3 sm:px-6 sm:pb-5">
      {children}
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

export function ConversationNotFound() {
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
