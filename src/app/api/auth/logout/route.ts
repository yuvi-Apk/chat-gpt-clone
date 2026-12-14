import { NextResponse, type NextRequest } from "next/server";

import { REFRESH_TOKEN_COOKIE, clearAuthCookies } from "@/lib/auth/cookies";
import { endSession } from "@/lib/auth/session-service";

// The sign-out form posts here. Ends this device's session; other devices stay signed in.
// 303, so the browser follows with a GET to /login.
export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  try {
    if (refreshToken) await endSession(refreshToken);
  } catch (error) {
    // still clear the cookies, so the user is signed out on this device either way
    console.error("Logout failed", error);
  }

  const response = NextResponse.redirect(new URL("/login", request.url), 303);
  clearAuthCookies(response);
  return response;
}
