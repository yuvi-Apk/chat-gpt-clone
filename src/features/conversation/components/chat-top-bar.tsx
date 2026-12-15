"use client";

import { SquarePen } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

import { useConversation } from "../hooks/use-conversations";

export function ChatTopBar() {
  const { conversationId } = useParams<{ conversationId?: string }>();
  const { state, isMobile } = useSidebar();
  const isSidebarHidden = isMobile || state === "collapsed";

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-1 bg-background/85 px-3 backdrop-blur supports-backdrop-filter:bg-background/70">
      <SidebarTrigger className="size-8" />
      {isSidebarHidden && (
        <Link
          href="/"
          aria-label="New chat"
          className={buttonVariants({ variant: "ghost", size: "icon", className: "size-8" })}
        >
          <SquarePen />
        </Link>
      )}
      <div className="min-w-0 flex-1 px-2">
        {conversationId ? <ConversationTitle conversationId={conversationId} /> : null}
      </div>
    </header>
  );
}

function ConversationTitle({ conversationId }: { conversationId: string }) {
  const { data: conversation, isPending } = useConversation(conversationId);
  if (isPending) return <Skeleton className="h-4 w-40" />;
  if (!conversation) return null;
  return <h1 className="truncate text-sm font-medium text-foreground/90">{conversation.title}</h1>;
}
