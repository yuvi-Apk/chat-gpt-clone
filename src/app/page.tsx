import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth/current-user";

// Placeholder home until the chat UI lands. proxy.ts keeps signed-out visitors away.
export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 p-4">
      <Suspense fallback={<Skeleton className="h-9 w-64" />}>
        <Greeting />
      </Suspense>
      <p className="text-muted-foreground">You&apos;re signed in. The chat comes next.</p>
    </main>
  );
}

async function Greeting() {
  const currentUser = await getCurrentUser();
  return <h1 className="text-3xl font-semibold tracking-tight">Hi, {currentUser.name}</h1>;
}
