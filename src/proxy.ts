import { NextResponse, type NextRequest } from "next/server";

import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/cookies";
import { CURRENT_PATH_HEADER, toSafeNextPath } from "@/lib/auth/next-path";
import { verifyAccessToken } from "@/lib/auth/tokens";

// Optimistic check before every page: is the access token's signature valid and unexpired?
// No database here (Next.js docs: proxy is not for slow lookups); getCurrentUser() checks
// the session itself. An expired token goes through /api/auth/refresh, which comes back
// here with fresh cookies, or sends the user to /login when the session is over.

const PUBLIC_PATHS = new Set(["/login"]);

const SERVER_ACTION_HEADER = "next-action"; // set by Next.js on every Server Action call

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isSignedIn = await hasValidAccessToken(request);

  if (PUBLIC_PATHS.has(pathname)) {
    // already signed in (or another tab just refreshed): skip the login page
    if (isSignedIn && pathname === "/login") {
      const nextPath = toSafeNextPath(request.nextUrl.searchParams.get("next"));
      return NextResponse.redirect(new URL(nextPath, request.url));
    }
    return NextResponse.next();
  }

  // A Server Action is a POST to the page's path. A redirect would break the call, so let it
  // through: requireActionUser checks the session and answers TOKEN_EXPIRED for runAction to refresh.
  if (!isSignedIn && request.method === "POST" && request.headers.has(SERVER_ACTION_HEADER)) {
    return NextResponse.next();
  }

  if (isSignedIn) {
    // set here, not trusted from the browser: getCurrentUser() returns the user to this page
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(CURRENT_PATH_HEADER, `${pathname}${search}`);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  // The refresh cookie only travels to /api/auth, so the refresh route decides between
  // "fresh tokens, back to the page" and "/login".
  const refreshUrl = new URL("/api/auth/refresh", request.url);
  refreshUrl.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(refreshUrl);
}

async function hasValidAccessToken(request: NextRequest): Promise<boolean> {
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) return false;
  try {
    await verifyAccessToken(accessToken);
    return true;
  } catch {
    return false;
  }
}

export const config = {
  // everything except API routes, Next.js internals and static files
  // ("api/", not "api": a page like /api-keys still needs the check)
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
