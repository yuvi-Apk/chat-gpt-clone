"use client";

import { ArrowUp, Square } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { MAX_MESSAGE_LENGTH } from "../schemas/message-schemas";

type ChatComposerProps = {
  // rejects when the send failed; the text is put back so nothing typed is lost
  onSend: (content: string) => Promise<unknown>;
  isSending: boolean;
  onStop?: () => void; // while an answer streams: the send button becomes Stop
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
};

export function ChatComposer({
  onSend,
  isSending,
  onStop,
  placeholder = "Message ChatGPT Clone",
  autoFocus = false,
  className,
}: ChatComposerProps) {
  const [content, setContent] = useState("");
  const canSend = content.trim().length > 0 && !isSending;

  async function sendContent() {
    if (!canSend) return;
    const sentContent = content;
    setContent("");
    try {
      await onSend(sentContent.trim());
    } catch {
      setContent((currentContent) => currentContent || sentContent);
    }
  }

  return (
    <div className={cn("mx-auto w-full max-w-3xl", className)}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void sendContent();
        }}
        className="group/composer relative flex flex-col rounded-[1.6rem] border border-border/80 bg-card shadow-[0_1px_2px_oklch(0_0_0/0.04),0_8px_24px_-12px_oklch(0_0_0/0.15)] transition-[border-color,box-shadow] focus-within:border-primary/40 focus-within:shadow-[0_0_0_4px_oklch(from_var(--primary)_l_c_h/0.08),0_8px_24px_-12px_oklch(0_0_0/0.2)] dark:bg-input/20"
      >
        <label htmlFor="chat-composer-input" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-composer-input"
          autoFocus={autoFocus}
          rows={1}
          value={content}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={placeholder}
          onChange={(event) => setContent(event.target.value)}
          onKeyDown={(event) => {
            // Shift+Enter: new line; Enter while composing (IME): pick the word
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void sendContent();
            }
          }}
          className="field-sizing-content max-h-60 min-h-14 w-full resize-none bg-transparent px-5 pt-4 pb-1 text-[0.95rem] leading-relaxed outline-none placeholder:text-muted-foreground/80"
        />
        <div className="flex items-center justify-between gap-2 px-3 pb-3">
          <span className="pl-2 text-[0.7rem] text-muted-foreground/70 max-sm:hidden">
            <kbd className="font-sans">Enter</kbd> to send · <kbd className="font-sans">Shift + Enter</kbd> for a new line
          </span>
          {onStop ? (
            <Button
              type="button"
              size="icon"
              onClick={onStop}
              aria-label="Stop the answer"
              className="ml-auto size-9 rounded-full bg-foreground text-background hover:bg-foreground/85"
            >
              <Square className="size-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              disabled={!canSend}
              aria-label="Send message"
              className="ml-auto size-9 rounded-full transition-transform enabled:hover:scale-105 disabled:bg-muted-foreground/25 disabled:text-background disabled:opacity-100"
            >
              <ArrowUp className="size-4.5" strokeWidth={2.5} />
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
