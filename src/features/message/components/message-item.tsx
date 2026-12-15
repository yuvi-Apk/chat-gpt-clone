"use client";

import { Check, Copy, Pencil, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { BrandMark } from "@/components/layouts/brand-mark";
import { showErrorToast } from "@/lib/show-error-toast";
import { cn } from "@/lib/utils";

import type { MessageDto } from "../actions/message-actions";
import { useUpdateMessage } from "../hooks/use-messages";
import { MAX_MESSAGE_LENGTH } from "../schemas/message-schemas";

type MessageItemProps = {
  message: Pick<MessageDto, "id" | "role" | "status" | "content">;
  conversationId: string;
  isSending?: boolean; // optimistic copy, not saved yet
};

export function MessageItem({ message, conversationId, isSending = false }: MessageItemProps) {
  if (message.role === "user") {
    return <UserMessage message={message} conversationId={conversationId} isSending={isSending} />;
  }
  return <AssistantMessage message={message} />;
}

// ===========================================================================
// User
// ===========================================================================

function UserMessage({ message, conversationId, isSending }: Required<MessageItemProps>) {
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <EditMessageForm
        message={message}
        conversationId={conversationId}
        onDone={() => setIsEditing(false)}
      />
    );
  }

  return (
    <div className={cn("group/message flex flex-col items-end gap-1", isSending && "opacity-60")}>
      <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-[oklch(from_var(--primary)_0.95_calc(c*0.35)_h)] px-4 py-2.5 text-[0.95rem] leading-relaxed whitespace-pre-wrap wrap-break-word text-foreground dark:bg-[oklch(from_var(--primary)_0.3_calc(c*0.4)_h)]">
        {message.content}
      </div>
      {!isSending && (
        <MessageActions className="justify-end">
          <CopyMessageButton content={message.content} />
          <MessageActionButton label="Edit" onClick={() => setIsEditing(true)}>
            <Pencil />
          </MessageActionButton>
        </MessageActions>
      )}
    </div>
  );
}

type EditMessageFormProps = {
  message: MessageItemProps["message"];
  conversationId: string;
  onDone: () => void;
};

function EditMessageForm({ message, conversationId, onDone }: EditMessageFormProps) {
  const [content, setContent] = useState(message.content);
  const updateMessage = useUpdateMessage(conversationId);
  const trimmedContent = content.trim();
  const canSave = trimmedContent.length > 0 && trimmedContent !== message.content;

  function saveContent() {
    if (!canSave) return onDone();
    updateMessage.mutate(
      { messageId: message.id, content: trimmedContent },
      {
        onSuccess: onDone,
        onError: (error) => showErrorToast("Couldn't save your edit", error),
      },
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        saveContent();
      }}
      className="ml-auto flex w-full max-w-[85%] flex-col gap-2 rounded-3xl border border-primary/30 bg-card p-3 shadow-sm"
    >
      <textarea
        autoFocus
        aria-label="Edit message"
        value={content}
        maxLength={MAX_MESSAGE_LENGTH}
        onChange={(event) => setContent(event.target.value)}
        onFocus={(event) => event.target.setSelectionRange(content.length, content.length)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onDone();
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            saveContent();
          }
        }}
        className="field-sizing-content max-h-80 min-h-12 w-full resize-none bg-transparent px-2 py-1 text-[0.95rem] leading-relaxed outline-none"
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!canSave || updateMessage.isPending}>
          {updateMessage.isPending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}

// ===========================================================================
// Assistant
// ===========================================================================

function AssistantMessage({ message }: { message: MessageItemProps["message"] }) {
  return (
    <div className="group/message flex gap-3">
      <BrandMark className="mt-0.5 size-7" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {message.status === "pending" && !message.content ? (
          <TypingIndicator />
        ) : (
          <div className="pt-0.5 text-[0.95rem] leading-relaxed whitespace-pre-wrap wrap-break-word">
            {message.content}
          </div>
        )}
        {message.status === "error" && (
          <p className="flex items-center gap-1.5 text-xs text-destructive">
            <TriangleAlert className="size-3.5" />
            This answer stopped early.
          </p>
        )}
        {message.status === "complete" && (
          <MessageActions>
            <CopyMessageButton content={message.content} />
          </MessageActions>
        )}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex h-7 items-center gap-1" aria-label="Writing an answer" role="status">
      {[0, 150, 300].map((delayMs) => (
        <span
          key={delayMs}
          className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60"
          style={{ animationDelay: `${delayMs}ms` }}
        />
      ))}
    </div>
  );
}

// ===========================================================================
// Actions under a message
// ===========================================================================

function MessageActions({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex gap-0.5 opacity-0 transition-opacity group-hover/message:opacity-100 focus-within:opacity-100 max-md:opacity-100",
        className,
      )}
    >
      {children}
    </div>
  );
}

type MessageActionButtonProps = {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
};

function MessageActionButton({ label, onClick, children }: MessageActionButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            onClick={onClick}
            className="text-muted-foreground hover:text-foreground"
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

const COPIED_FEEDBACK_MS = 1500;

function CopyMessageButton({ content }: { content: string }) {
  const [isCopied, setIsCopied] = useState(false);

  async function copyContent() {
    await navigator.clipboard.writeText(content);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_MS);
  }

  return (
    <MessageActionButton label={isCopied ? "Copied" : "Copy"} onClick={() => void copyContent()}>
      {isCopied ? <Check /> : <Copy />}
    </MessageActionButton>
  );
}
