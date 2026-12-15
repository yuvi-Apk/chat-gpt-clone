"use client";

import { MessagesSquare, SearchX } from "lucide-react";
import { usePathname } from "next/navigation";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";

import { useConversations } from "../hooks/use-conversations";
import { groupConversationsByDate } from "../utils/group-conversations-by-date";
import { ConversationListItem } from "./conversation-list-item";

// fixed, not random: random values aren't allowed in the prerendered shell
const LOADING_ROW_WIDTHS = ["72%", "55%", "84%", "63%", "48%", "76%"];

type ConversationListProps = {
  searchText: string;
};

export function ConversationList({ searchText }: ConversationListProps) {
  const pathname = usePathname();
  const { data: conversations, isPending, isError, refetch } = useConversations();

  if (isPending) return <ConversationListSkeleton />;

  if (isError) {
    return (
      <SidebarNote>
        Couldn&apos;t load your chats.{" "}
        <button type="button" onClick={() => refetch()} className="underline underline-offset-2">
          Try again
        </button>
      </SidebarNote>
    );
  }

  if (conversations.length === 0) {
    return (
      <SidebarNote icon={<MessagesSquare />}>Your chats will show up here.</SidebarNote>
    );
  }

  const normalizedSearchText = searchText.trim().toLowerCase();
  const matchingConversations = normalizedSearchText
    ? conversations.filter((conversation) =>
        conversation.title.toLowerCase().includes(normalizedSearchText),
      )
    : conversations;

  if (matchingConversations.length === 0) {
    return <SidebarNote icon={<SearchX />}>No chats match &ldquo;{searchText.trim()}&rdquo;.</SidebarNote>;
  }

  return groupConversationsByDate(matchingConversations).map((group) => (
    <SidebarGroup key={group.label} className="py-1">
      <SidebarGroupLabel className="text-[0.7rem] font-semibold tracking-wide uppercase">
        {group.label}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {group.conversations.map((conversation) => (
            <ConversationListItem
              key={conversation.id}
              conversation={conversation}
              isActive={pathname === `/c/${conversation.id}`}
            />
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  ));
}

export function ConversationListSkeleton() {
  return (
    <SidebarGroup>
      <div className="flex flex-col gap-1 px-2" aria-hidden="true">
        {LOADING_ROW_WIDTHS.map((width, index) => (
          <div key={index} className="flex h-8 items-center">
            <Skeleton className="h-3.5" style={{ width }} />
          </div>
        ))}
      </div>
    </SidebarGroup>
  );
}

function SidebarNote({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-xs text-muted-foreground [&_svg]:size-5 [&_svg]:opacity-60">
      {icon}
      <p>{children}</p>
    </div>
  );
}
