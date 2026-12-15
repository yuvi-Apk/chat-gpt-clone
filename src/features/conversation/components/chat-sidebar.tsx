"use client";

import { Search, SquarePen } from "lucide-react";
import Link from "next/link";
import { Suspense, useState } from "react";

import { SidebarUserMenu } from "@/components/auth/sidebar-user-menu";
import { BrandMark } from "@/components/layouts/brand-mark";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

import { ConversationList, ConversationListSkeleton } from "./conversation-list";

export function ChatSidebar() {
  const [searchText, setSearchText] = useState("");
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader className="gap-3 px-3 pt-4">
        <Link href="/" className="flex items-center gap-2 px-1">
          <BrandMark />
          <span className="text-[0.95rem] font-semibold tracking-tight">ChatGPT Clone</span>
        </Link>

        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              render={<Link href="/" />}
              onClick={() => isMobile && setOpenMobile(false)}
              className="h-9 justify-start border border-sidebar-border bg-background font-medium shadow-xs hover:bg-sidebar-accent"
            >
              <SquarePen />
              New chat
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <SidebarInput
            type="search"
            placeholder="Search chats"
            aria-label="Search chats"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className="pl-8"
          />
        </div>
      </SidebarHeader>

      <SidebarContent className="pb-2">
        {/* the current path is request data on /c/[conversationId] */}
        <Suspense fallback={<ConversationListSkeleton />}>
          <ConversationList searchText={searchText} />
        </Suspense>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <SidebarUserMenu />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
