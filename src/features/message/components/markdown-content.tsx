"use client";

import { createContext, isValidElement, memo, useContext, useEffect, useState } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import { highlightCode } from "@/lib/highlighter";
import { cn } from "@/lib/utils";

type MarkdownContentProps = {
  text: string;
  isStreaming?: boolean; // code blocks are colored once the answer is complete
  className?: string;
};

// Context, not props: the components map below must keep one identity, or every
// streamed token would remount the code blocks.
const IsStreamingContext = createContext(false);

// Raw HTML is not rendered and unsafe link protocols are dropped (react-markdown defaults).
export const MarkdownContent = memo(function MarkdownContent({
  text,
  isStreaming = false,
  className,
}: MarkdownContentProps) {
  return (
    <IsStreamingContext.Provider value={isStreaming}>
      <div className={cn("min-w-0 text-[0.95rem] leading-7 wrap-break-word", className)}>
        <Markdown remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>
          {text}
        </Markdown>
      </div>
    </IsStreamingContext.Provider>
  );
});

// ===========================================================================
// Elements
// ===========================================================================

// react-markdown passes its syntax-tree `node`; it must not reach the DOM.
function omitNode<Props extends { node?: unknown }>(props: Props): Omit<Props, "node"> {
  const domProps = { ...props };
  delete domProps.node;
  return domProps;
}

const MARKDOWN_COMPONENTS: Components = {
  p: (props) => <p {...omitNode(props)} className="my-3 first:mt-0 last:mb-0" />,
  h1: (props) => (
    <h1 {...omitNode(props)} className="mt-7 mb-3 text-2xl font-semibold tracking-tight first:mt-0" />
  ),
  h2: (props) => (
    <h2 {...omitNode(props)} className="mt-7 mb-3 text-xl font-semibold tracking-tight first:mt-0" />
  ),
  h3: (props) => (
    <h3 {...omitNode(props)} className="mt-6 mb-2 text-lg font-semibold first:mt-0" />
  ),
  h4: (props) => <h4 {...omitNode(props)} className="mt-5 mb-2 font-semibold first:mt-0" />,
  strong: (props) => <strong {...omitNode(props)} className="font-semibold text-foreground" />,
  a: (props) => (
    <a
      {...omitNode(props)}
      target="_blank"
      rel="noreferrer noopener"
      className="font-medium text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:decoration-primary"
    />
  ),
  ul: (props) => (
    <ul {...omitNode(props)} className="my-3 list-disc space-y-1.5 pl-6 marker:text-muted-foreground" />
  ),
  ol: (props) => (
    <ol {...omitNode(props)} className="my-3 list-decimal space-y-1.5 pl-6 marker:text-muted-foreground" />
  ),
  li: (props) => <li {...omitNode(props)} className="pl-1 [&>ol]:my-1.5 [&>ul]:my-1.5" />,
  blockquote: (props) => (
    <blockquote
      {...omitNode(props)}
      className="my-4 rounded-r-lg border-l-3 border-primary/40 bg-muted/40 py-1 pr-3 pl-4 text-muted-foreground"
    />
  ),
  hr: (props) => <hr {...omitNode(props)} className="my-6 border-border" />,
  table: (props) => (
    <div className="my-4 overflow-x-auto rounded-xl border border-border">
      <table {...omitNode(props)} className="w-full border-collapse text-sm" />
    </div>
  ),
  thead: (props) => <thead {...omitNode(props)} className="bg-muted/60" />,
  tr: (props) => (
    <tr {...omitNode(props)} className="border-b border-border last:border-b-0 even:bg-muted/20" />
  ),
  th: (props) => (
    <th {...omitNode(props)} className="px-3 py-2 text-left font-semibold whitespace-nowrap" />
  ),
  td: (props) => <td {...omitNode(props)} className="px-3 py-2 align-top" />,
  // Inline code only: fenced blocks are taken over by `pre` below.
  code: (props) => (
    <code
      {...omitNode(props)}
      className={cn("rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.85em] font-medium", props.className)}
    />
  ),
  pre: ({ children }) => {
    const codeProps = isValidElement<{ className?: string; children?: unknown }>(children)
      ? children.props
      : {};
    const language = /language-([\w+-]+)/.exec(codeProps.className ?? "")?.[1] ?? "";
    const code = String(codeProps.children ?? "").replace(/\n$/, "");
    return <FencedCodeBlock code={code} language={language} />;
  },
};

// ===========================================================================
// Code blocks
// ===========================================================================

type HighlightedCode = { code: string; lines: React.ReactNode[] };

function FencedCodeBlock({ code, language }: { code: string; language: string }) {
  const isStreaming = useContext(IsStreamingContext);
  const [highlightedCode, setHighlightedCode] = useState<HighlightedCode | null>(null);

  useEffect(() => {
    if (isStreaming || !language) return;
    let isCancelled = false;
    highlightCode(code, language)
      .then((lines) => {
        if (!isCancelled && lines) setHighlightedCode({ code, lines });
      })
      .catch(() => {}); // plain text is a fine fallback
    return () => {
      isCancelled = true;
    };
  }, [code, language, isStreaming]);

  const highlightedLines = highlightedCode?.code === code ? highlightedCode.lines : null;

  return (
    <CodeBlock className="my-4 bg-muted/30">
      <CodeBlockHeader className="border-b border-border/60 pb-2">
        <CodeBlockTitle className="font-mono text-xs text-muted-foreground">
          {language || "text"}
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={code} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent className="text-[0.825rem]">
        {highlightedLines
          ? highlightedLines.map((line, index) => <CodeBlockLine key={index}>{line}</CodeBlockLine>)
          : code}
      </CodeBlockContent>
    </CodeBlock>
  );
}
