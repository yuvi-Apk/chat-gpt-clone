"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/use-current-user";

// Sign out is a plain form post: it works before JavaScript loads, and the route redirects to /login.
export function UserMenu() {
  const pathname = usePathname();
  const { data: currentUser, isPending } = useCurrentUser();

  if (isPending) return <Skeleton className="size-8 rounded-full" />;

  if (!currentUser) {
    if (pathname === "/login") return null;
    return (
      <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Avatar className="size-8">
        {currentUser.avatarUrl && (
          <AvatarImage src={currentUser.avatarUrl} alt="" referrerPolicy="no-referrer" />
        )}
        <AvatarFallback>{currentUser.name.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className="hidden text-sm sm:inline">{currentUser.name}</span>
      <form action="/api/auth/logout" method="post">
        <Button type="submit" variant="ghost" size="sm">
          Sign out
        </Button>
      </form>
    </div>
  );
}
