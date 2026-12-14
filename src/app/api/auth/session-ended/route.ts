import { NextResponse, type NextRequest } from "next/server";

import { findUserOfActiveSession } from "@/db/queries/sessions";
import { ACCESS_TOKEN_COOKIE, clearAuthCookies } from "@/lib/auth/cookies";
import { buildLoginPath, toSafeNextPath } from "@/lib/auth/next-path";
import { verifyAccessToken } from "@/lib/auth/tokens";

// getCurrentUser() sends the user here when the token is valid but its session was revoked.
// Pages can't change cookies, and proxy.ts would bounce a still-valid token straight back
// from /login, so this route drops the dead cookies first.
export async function GET(request: NextRequest) {
  const nextPath = toSafeNextPath(request.nextUrl.searchParams.get("next"));

  // a link to this route must not sign out someone whose session is fine
  if (await hasActiveSession(request)) {
    return NextResponse.redirect(new URL(nextPath, request.url));
  }

  const response = NextResponse.redirect(
    new URL(buildLoginPath(nextPath, "session_expired"), request.url),
  );
  clearAuthCookies(response);
  return response;
}

async function hasActiveSession(request: NextRequest): Promise<boolean> {
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) return false;
  try {
    const { userId, sessionId } = await verifyAccessToken(accessToken);
    return (await findUserOfActiveSession(sessionId, userId)) !== null;
  } catch {
    return false;
  }
}
