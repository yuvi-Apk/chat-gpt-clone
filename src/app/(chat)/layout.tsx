import { Suspense } from "react";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ChatSidebar } from "@/features/conversation/components/chat-sidebar";
import { ChatTopBar } from "@/features/conversation/components/chat-top-bar";

// Every signed-in page: sidebar of chats on the left, the page on the right.
// The shell fills the viewport so only the message list scrolls.
export default function ChatLayout({ children }: LayoutProps<"/">) {
  return (
    <TooltipProvider>
      <SidebarProvider className="h-svh">
        <ChatSidebar />
        <SidebarInset className="min-h-0 overflow-hidden">
          <Suspense fallback={<div className="h-14 shrink-0" />}>
            <ChatTopBar />
          </Suspense>
          {children}
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
