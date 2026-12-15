import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/auth/current-user";

export async function NewChatGreeting() {
  const currentUser = await getCurrentUser();
  const firstName = currentUser.name.split(" ")[0];

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Hi {firstName}, <span className="text-primary">what&apos;s on your mind?</span>
      </h1>
      <p className="text-sm text-muted-foreground">
        Ask a question, paste some code, or pick an idea below.
      </p>
    </div>
  );
}

export function NewChatGreetingSkeleton() {
  return (
    <div className="flex flex-col items-center gap-3" aria-hidden="true">
      <Skeleton className="h-10 w-80 max-w-full" />
      <Skeleton className="h-4 w-64 max-w-full" />
    </div>
  );
}
