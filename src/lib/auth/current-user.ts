import "server-only";

import { cookies, headers } from "next/headers";
import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { cache } from "react";

import { findUserOfActiveSession } from "@/db/queries/sessions";
import { ApiError } from "@/lib/api/api-error";

import { ACCESS_TOKEN_COOKIE } from "./cookies";
import { CURRENT_PATH_HEADER, DEFAULT_NEXT_PATH } from "./next-path";
import { verifyAccessToken } from "./tokens";

// Data Access Layer for "who is calling". proxy.ts only checks the token's signature;
// these also check in Postgres that the session is still active.

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof findUserOfActiveSession>>>;

// ===========================================================================
// Server Components and Server Actions
// ===========================================================================

// null when signed out, expired or revoked. Cached per request, so many components can call it.
export const findCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) return null;

  try {
    const { userId, sessionId } = await verifyAccessToken(accessToken);
    return await findUserOfActiveSession(sessionId, userId);
  } catch {
    return null;
  }
});

// For pages that need a user. proxy.ts already refreshed an expired token, so a miss here
// means the session really ended: clear its cookies, then /login, then back to this page.
export async function getCurrentUser(): Promise<CurrentUser> {
  const user = await findCurrentUser();
  if (!user) {
    const currentPath = (await headers()).get(CURRENT_PATH_HEADER) ?? DEFAULT_NEXT_PATH;
    redirect(`/api/auth/session-ended?next=${encodeURIComponent(currentPath)}`);
  }
  return user;
}

// For Server Actions (wrapped in actionHandler). Same errors as requireUser: runAction refreshes
// on TOKEN_EXPIRED and calls the action again.
export async function requireActionUser(): Promise<CurrentUser> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  return requireUserWithAccessToken(accessToken);
}

// ===========================================================================
// Route Handlers
// ===========================================================================

// Throws TOKEN_EXPIRED, so the client refreshes and retries, or UNAUTHORIZED.
export async function requireUser(request: NextRequest): Promise<CurrentUser> {
  return requireUserWithAccessToken(request.cookies.get(ACCESS_TOKEN_COOKIE)?.value);
}

async function requireUserWithAccessToken(accessToken: string | undefined): Promise<CurrentUser> {
  // the cookie expires with the token, so a missing cookie usually means "expired": try a refresh
  if (!accessToken) throw ApiError.tokenExpired("Not signed in");

  const { userId, sessionId } = await verifyAccessToken(accessToken);
  const user = await findUserOfActiveSession(sessionId, userId);
  if (!user) throw ApiError.unauthorized("Session ended");
  return user;
}
