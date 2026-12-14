import { NextResponse, type NextRequest } from "next/server";

import { ApiError } from "@/lib/api/api-error";
import { apiHandler } from "@/lib/api/api-handler";
import { successBody } from "@/lib/api/api-response";
import { REFRESH_TOKEN_COOKIE, setAuthCookies } from "@/lib/auth/cookies";
import { buildLoginPath, toSafeNextPath } from "@/lib/auth/next-path";
import { rotateSession } from "@/lib/auth/session-service";

// Two ways in, same rotation:
// GET  /api/auth/refresh?next=/path  page visits; proxy.ts sends expired visits here
// POST /api/auth/refresh             fetch calls; src/lib/api-client.ts calls it on TOKEN_EXPIRED
//
// A failed refresh never clears cookies: when two tabs refresh at once, the loser would
// wipe the fresh cookies the winner just set. Stale cookies fail on their own anyway.
// POST lets the loser's 409 through: apiFetch retries with the winner's cookies regardless.

export async function GET(request: NextRequest) {
  const nextPath = toSafeNextPath(request.nextUrl.searchParams.get("next"));
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  try {
    if (!refreshToken) throw ApiError.unauthorized("Not signed in");
    const tokens = await rotateSession(refreshToken);

    const response = NextResponse.redirect(new URL(nextPath, request.url));
    setAuthCookies(response, tokens);
    return response;
  } catch (error) {
    if (!(error instanceof ApiError)) console.error("Refresh failed", error);

    // another tab refreshed first and its cookies are on their way: just go back to the page
    if (error instanceof ApiError && error.code === "CONFLICT") {
      return NextResponse.redirect(new URL(nextPath, request.url));
    }

    // only say "expired" to someone who had a session
    const loginPath = buildLoginPath(nextPath, refreshToken ? "session_expired" : undefined);
    return NextResponse.redirect(new URL(loginPath, request.url));
  }
}

export const POST = apiHandler(async (request) => {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) throw ApiError.unauthorized("Not signed in");

  const tokens = await rotateSession(refreshToken);

  const response = NextResponse.json(successBody(null, "Session refreshed"));
  setAuthCookies(response, tokens);
  return response;
});
