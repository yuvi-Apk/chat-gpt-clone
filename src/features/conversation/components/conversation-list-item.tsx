"use client";

import { MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { showErrorToast } from "@/lib/show-error-toast";

import type { ConversationDto } from "../actions/conversation-actions";
import { useDeleteConversation, useUpdateConversation } from "../hooks/use-conversations";
import { MAX_CONVERSATION_TITLE_LENGTH } from "../schemas/conversation-schemas";

type ConversationListItemProps = {
  conversation: ConversationDto;
  isActive: boolean;
};

export function ConversationListItem({ conversation, isActive }: ConversationListItemProps) {
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const updateConversation = useUpdateConversation();
  const deleteConversation = useDeleteConversation();

  function togglePin() {
    updateConversation.mutate(
      { conversationId: conversation.id, changes: { isPinned: !conversation.isPinned } },
      { onError: (error) => showErrorToast("Couldn't update the chat", error) },
    );
  }

  function confirmDelete() {
    deleteConversation.mutate(conversation.id, {
      onSuccess: () => {
        setIsDeleteDialogOpen(false);
        if (isActive) router.push("/");
      },
      onError: (error) => showErrorToast("Couldn't delete the chat", error),
    });
  }

  if (isRenaming) {
    return (
      <SidebarMenuItem>
        <RenameConversationInput
          conversation={conversation}
          onDone={() => setIsRenaming(false)}
        />
      </SidebarMenuItem>
    );
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        render={<Link href={`/c/${conversation.id}`} />}
        onClick={() => isMobile && setOpenMobile(false)}
        onDoubleClick={() => setIsRenaming(true)}
        className="pr-8"
      >
        <span className="truncate">{conversation.title}</span>
      </SidebarMenuButton>

      <DropdownMenu>
        <DropdownMenuTrigger render={<SidebarMenuAction showOnHover />}>
          <MoreHorizontal />
          <span className="sr-only">Options for {conversation.title}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="right" align="start" className="w-44">
          <DropdownMenuItem onClick={() => setIsRenaming(true)}>
            <Pencil />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem onClick={togglePin}>
            {conversation.isPinned ? <PinOff /> : <Pin />}
            {conversation.isPinned ? "Unpin" : "Pin"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setIsDeleteDialogOpen(true)}>
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{conversation.title}&rdquo; and all its messages will be gone for good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteConversation.isPending}
              onClick={confirmDelete}
            >
              {deleteConversation.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarMenuItem>
  );
}

type RenameConversationInputProps = {
  conversation: ConversationDto;
  onDone: () => void;
};

// Enter or leaving the field saves; Escape cancels.
function RenameConversationInput({ conversation, onDone }: RenameConversationInputProps) {
  const [title, setTitle] = useState(conversation.title);
  const updateConversation = useUpdateConversation();

  function saveTitle() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle || trimmedTitle === conversation.title) return onDone();

    updateConversation.mutate(
      { conversationId: conversation.id, changes: { title: trimmedTitle } },
      { onError: (error) => showErrorToast("Couldn't rename the chat", error) },
    );
    onDone();
  }

  return (
    <input
      autoFocus
      aria-label="Chat title"
      value={title}
      maxLength={MAX_CONVERSATION_TITLE_LENGTH}
      onChange={(event) => setTitle(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={saveTitle}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") onDone();
      }}
      className="h-8 w-full rounded-md border border-sidebar-ring bg-background px-2 text-sm outline-none ring-3 ring-sidebar-ring/30"
    />
  );
}
