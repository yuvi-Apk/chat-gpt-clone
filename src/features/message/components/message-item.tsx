"use client";

import { isReasoningUIPart, isTextUIPart } from "ai";
import { Brain, Check, ChevronRight, Copy, Pencil, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { BrandMark } from "@/components/layouts/brand-mark";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { ChatUIMessage } from "@/features/ai/utils/to-ui-message";
import { showErrorToast } from "@/lib/show-error-toast";
import { cn } from "@/lib/utils";

import { useUpdateMessage } from "../hooks/use-messages";
import { MAX_MESSAGE_LENGTH } from "../schemas/message-schemas";
import { MarkdownContent } from "./markdown-content";

type MessageItemProps = {
  message: ChatUIMessage;
  conversationId: string;
  isStreaming?: boolean; // this answer is still arriving
  onEditSaved: (messageId: string, content: string) => void;
};

export function MessageItem({ message, conversationId, isStreaming = false, onEditSaved }: MessageItemProps) {
  if (message.role === "user") {
    return <UserMessage message={message} conversationId={conversationId} onEditSaved={onEditSaved} />;
  }
  return <AssistantMessage message={message} isStreaming={isStreaming} />;
}

function readMessageText(message: ChatUIMessage) {
  return message.parts.filter(isTextUIPart).map((part) => part.text).join("");
}

// ===========================================================================
// User
// ===========================================================================

type UserMessageProps = Omit<MessageItemProps, "isStreaming">;

function UserMessage({ message, conversationId, onEditSaved }: UserMessageProps) {
  const [isEditing, setIsEditing] = useState(false);
  const content = readMessageText(message);

  if (isEditing) {
    return (
      <EditMessageForm
        messageId={message.id}
        initialContent={content}
        conversationId={conversationId}
        onSaved={(savedContent) => onEditSaved(message.id, savedContent)}
        onDone={() => setIsEditing(false)}
      />
    );
  }

  return (
    <div className="group/message flex flex-col items-end gap-1">
      <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-[oklch(from_var(--primary)_0.95_calc(c*0.35)_h)] px-4 py-2.5 text-[0.95rem] leading-relaxed whitespace-pre-wrap wrap-break-word text-foreground dark:bg-[oklch(from_var(--primary)_0.3_calc(c*0.4)_h)]">
        {content}
      </div>
      <MessageActions className="justify-end">
        <CopyMessageButton content={content} />
        <MessageActionButton label="Edit" onClick={() => setIsEditing(true)}>
          <Pencil />
        </MessageActionButton>
      </MessageActions>
    </div>
  );
}

type EditMessageFormProps = {
  messageId: string;
  initialContent: string;
  conversationId: string;
  onSaved: (content: string) => void;
  onDone: () => void;
};

function EditMessageForm({ messageId, initialContent, conversationId, onSaved, onDone }: EditMessageFormProps) {
  const [content, setContent] = useState(initialContent);
  const updateMessage = useUpdateMessage(conversationId);
  const trimmedContent = content.trim();
  const canSave = trimmedContent.length > 0 && trimmedContent !== initialContent;

  function saveContent() {
    if (!canSave) return onDone();
    updateMessage.mutate(
      { messageId, content: trimmedContent },
      {
        onSuccess: () => {
          onSaved(trimmedContent);
          onDone();
        },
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

function AssistantMessage({ message, isStreaming }: { message: ChatUIMessage; isStreaming: boolean }) {
  const content = readMessageText(message);
  const reasoningText = message.parts
    .filter(isReasoningUIPart)
    .map((part) => part.text)
    .join("\n\n")
    .trim();
  const isThinking = isStreaming && !content;
  const isCutOff = message.metadata?.status === "error";

  return (
    <div className="group/message flex gap-3">
      <BrandMark className={cn("mt-0.5 size-7", isThinking && "animate-pulse")} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {(reasoningText || isThinking) && (
          <ReasoningSummary text={reasoningText} isThinking={isThinking} />
        )}
        {content ? (
          <div className="pt-0.5">
            <MarkdownContent text={content} isStreaming={isStreaming} />
            {isStreaming && (
              <span
                aria-hidden="true"
                className="mt-1 inline-block size-2.5 animate-pulse rounded-full bg-primary/70"
              />
            )}
          </div>
        ) : (
          isThinking && !reasoningText && <TypingIndicator />
        )}
        {isCutOff && (
          <p className="flex items-center gap-1.5 text-xs text-destructive">
            <TriangleAlert className="size-3.5" />
            This answer stopped early.
          </p>
        )}
        {!isStreaming && content && (
          <MessageActions>
            <CopyMessageButton content={content} />
          </MessageActions>
        )}
      </div>
    </div>
  );
}

// Claude's summarized reasoning: open while it thinks, folded once the answer starts.
function ReasoningSummary({ text, isThinking }: { text: string; isThinking: boolean }) {
  const [isOpenByUser, setIsOpenByUser] = useState<boolean | null>(null);
  const isOpen = isOpenByUser ?? isThinking;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpenByUser}>
      <CollapsibleTrigger className="group/reasoning flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
        <Brain className={cn("size-3.5", isThinking && "animate-pulse text-primary")} />
        {isThinking ? "Thinking…" : "Thought process"}
        <ChevronRight className="size-3.5 transition-transform group-data-panel-open/reasoning:rotate-90" />
      </CollapsibleTrigger>
      {text && (
        <CollapsibleContent>
          <div className="mt-2 border-l-2 border-primary/25 pl-3 text-muted-foreground">
            <MarkdownContent text={text} isStreaming={isThinking} className="text-[0.825rem] leading-relaxed" />
          </div>
        </CollapsibleContent>
      )}
    </Collapsible>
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
