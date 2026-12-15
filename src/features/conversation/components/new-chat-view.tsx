"use client";

import { BookOpen, Code2, Lightbulb, PenLine } from "lucide-react";

import { ChatComposer } from "@/features/message/components/chat-composer";
import { showErrorToast } from "@/lib/show-error-toast";

import { useStartConversation } from "../hooks/use-conversations";

const STARTER_PROMPTS = [
  { icon: Lightbulb, label: "Brainstorm", prompt: "Give me 5 weekend project ideas to learn Next.js" },
  { icon: Code2, label: "Debug code", prompt: "Why would a React effect run twice in development?" },
  { icon: PenLine, label: "Write", prompt: "Draft a short, friendly message asking for a code review" },
  { icon: BookOpen, label: "Explain", prompt: "Explain access and refresh tokens like I'm new to auth" },
];

type NewChatViewProps = {
  greeting: React.ReactNode; // rendered on the server, so the name shows without a flash
};

// The home page: a greeting, the composer, and a few ideas to start from.
export function NewChatView({ greeting }: NewChatViewProps) {
  const startConversation = useStartConversation();

  function sendFirstMessage(content: string) {
    return startConversation.mutateAsync(content, {
      onError: (error) => showErrorToast("Couldn't start the chat", error),
    });
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 pb-[12vh]">
      <div className="flex w-full max-w-3xl flex-col items-center gap-8">
        {greeting}

        <ChatComposer
          onSend={sendFirstMessage}
          isSending={startConversation.isPending}
          placeholder="Ask anything"
          autoFocus
        />

        <ul className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
          {STARTER_PROMPTS.map(({ icon: Icon, label, prompt }) => (
            <li key={label}>
              <button
                type="button"
                disabled={startConversation.isPending}
                onClick={() => void sendFirstMessage(prompt).catch(() => {})}
                className="group flex h-full w-full flex-col gap-2 rounded-2xl border border-border/70 p-3 text-left transition-colors hover:border-primary/40 hover:bg-[oklch(from_var(--primary)_0.97_calc(c*0.2)_h)] disabled:opacity-50 dark:hover:bg-[oklch(from_var(--primary)_0.25_calc(c*0.3)_h)]"
              >
                <Icon className="size-4 text-primary" />
                <span className="text-sm font-medium">{label}</span>
                <span className="line-clamp-2 text-xs text-muted-foreground">{prompt}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
