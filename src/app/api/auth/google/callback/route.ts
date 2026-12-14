import { NextResponse, type NextRequest } from "next/server";

import { upsertUserFromGoogle } from "@/db/queries/users";
import { ApiError } from "@/lib/api/api-error";
import {
  GOOGLE_OAUTH_COOKIE,
  clearGoogleOauthCookie,
  setAuthCookies,
} from "@/lib/auth/cookies";
import { readDeviceInfo } from "@/lib/auth/device-info";
import { exchangeCodeForGoogleProfile, parseGoogleOauthCookie } from "@/lib/auth/google";
import { buildLoginPath, DEFAULT_NEXT_PATH, type LoginError } from "@/lib/auth/next-path";
import { startSession } from "@/lib/auth/session-service";

// Google sends the user back here. Success: session cookies and a redirect to ?next.
// Any failure: back to /login with an error the page can show.
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const oauthState = parseGoogleOauthCookie(request.cookies.get(GOOGLE_OAUTH_COOKIE)?.value);
  const nextPath = oauthState?.nextPath ?? DEFAULT_NEXT_PATH;

  const redirectToLogin = (error: LoginError) => {
    const response = NextResponse.redirect(new URL(buildLoginPath(nextPath, error), request.url));
    clearGoogleOauthCookie(response);
    return response;
  };

  // the user pressed "Cancel" on Google's page
  if (searchParams.get("error") === "access_denied") {
    return redirectToLogin("google_sign_in_cancelled");
  }

  const code = searchParams.get("code");
  const isStateValid = !!oauthState && searchParams.get("state") === oauthState.state;
  if (!code || !isStateValid) {
    return redirectToLogin("google_sign_in_failed");
  }

  try {
    const profile = await exchangeCodeForGoogleProfile(code, oauthState.codeVerifier);
    const user = await upsertUserFromGoogle(profile);
    const tokens = await startSession(user.id, readDeviceInfo(request));

    const response = NextResponse.redirect(new URL(nextPath, request.url));
    clearGoogleOauthCookie(response);
    setAuthCookies(response, tokens);
    return response;
  } catch (error) {
    if (!(error instanceof ApiError)) console.error("Google sign-in failed", error);
    return redirectToLogin("google_sign_in_failed");
  }
}
