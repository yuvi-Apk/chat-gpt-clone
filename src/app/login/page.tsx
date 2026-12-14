import type { Metadata } from "next";
import { CircleAlert } from "lucide-react";
import { Suspense } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toSafeNextPath, type LoginError } from "@/lib/auth/next-path";

export const metadata: Metadata = {
  title: "Sign in",
};

const LOGIN_ERROR_MESSAGES: Record<LoginError, string> = {
  google_sign_in_failed: "Google sign-in didn't work. Please try again.",
  google_sign_in_cancelled: "Sign-in was cancelled.",
  session_expired: "Your session has ended. Please sign in again.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Welcome back</CardTitle>
          <CardDescription>Sign in to continue to ChatGPT Clone</CardDescription>
        </CardHeader>
        <CardContent>
          {/* searchParams is request data, so it streams in; the fallback is already usable */}
          <Suspense fallback={<GoogleSignInLink href="/api/auth/google" />}>
            <LoginOptions searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}

async function LoginOptions({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error } = await searchParams;
  const nextPath = toSafeNextPath(typeof next === "string" ? next : null);
  const errorMessage =
    typeof error === "string" ? LOGIN_ERROR_MESSAGES[error as LoginError] : undefined;

  return (
    <div className="flex flex-col gap-4">
      {errorMessage && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}
      <GoogleSignInLink href={`/api/auth/google?next=${encodeURIComponent(nextPath)}`} />
    </div>
  );
}

// A plain link, not a button: the whole sign-in runs as page redirects.
function GoogleSignInLink({ href }: { href: string }) {
  return (
    <a href={href} className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}>
      <GoogleIcon />
      Continue with Google
    </a>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4.01-3.11z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77z" />
    </svg>
  );
}
