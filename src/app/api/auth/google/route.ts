import { NextResponse, type NextRequest } from "next/server";

import { setGoogleOauthCookie } from "@/lib/auth/cookies";
import { createGoogleSignIn } from "@/lib/auth/google";
import { toSafeNextPath } from "@/lib/auth/next-path";

// "Continue with Google" links here. Remembers state, PKCE verifier and ?next in a
// short-lived cookie, then sends the user to Google.
export function GET(request: NextRequest) {
  const nextPath = toSafeNextPath(request.nextUrl.searchParams.get("next"));
  const { authorizationUrl, oauthCookieValue } = createGoogleSignIn(nextPath);

  const response = NextResponse.redirect(authorizationUrl);
  setGoogleOauthCookie(response, oauthCookieValue);
  return response;
}
