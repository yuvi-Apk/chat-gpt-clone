import Link from "next/link";

import { ModeToggle } from "@/components/ui/mode-toggle";

export function Header() {
  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="flex h-14 items-center justify-between px-4">
        <Link href="/" className="text-sm font-semibold tracking-tight">
          ChatGPT Clone
        </Link>
        <ModeToggle />
      </div>
    </header>
  );
}
