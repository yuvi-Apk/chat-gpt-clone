import "server-only";

import type { NextResponse } from "next/server";

import { env, isProduction } from "@/config/env";

import type { IssuedTokens } from "./session-service";

export const ACCESS_TOKEN_COOKIE = "access_token";
export const REFRESH_TOKEN_COOKIE = "refresh_token";
export const GOOGLE_OAUTH_COOKIE = "google_oauth";

// The refresh token only travels to the auth routes, never with ordinary page or API requests.
export const REFRESH_TOKEN_COOKIE_PATH = "/api/auth";
export const GOOGLE_OAUTH_COOKIE_PATH = "/api/auth/google";

// httpOnly: page JavaScript can't read the tokens.
// lax: sent when following a link to the app, but not with cross-site POSTs (CSRF).
const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
} as const;

export function setAuthCookies(response: NextResponse, tokens: IssuedTokens): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    ...BASE_COOKIE_OPTIONS,
    path: "/",
    maxAge: env.ACCESS_TOKEN_TTL_MINUTES * 60,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    ...BASE_COOKIE_OPTIONS,
    path: REFRESH_TOKEN_COOKIE_PATH,
    expires: tokens.refreshTokenExpiresAt,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", { ...BASE_COOKIE_OPTIONS, path: "/", maxAge: 0 });
  response.cookies.set(REFRESH_TOKEN_COOKIE, "", {
    ...BASE_COOKIE_OPTIONS,
    path: REFRESH_TOKEN_COOKIE_PATH,
    maxAge: 0,
  });
}

export function setGoogleOauthCookie(response: NextResponse, value: string): void {
  response.cookies.set(GOOGLE_OAUTH_COOKIE, value, {
    ...BASE_COOKIE_OPTIONS,
    path: GOOGLE_OAUTH_COOKIE_PATH,
    maxAge: 10 * 60, // the user has 10 minutes to finish on Google's page
  });
}

export function clearGoogleOauthCookie(response: NextResponse): void {
  response.cookies.set(GOOGLE_OAUTH_COOKIE, "", {
    ...BASE_COOKIE_OPTIONS,
    path: GOOGLE_OAUTH_COOKIE_PATH,
    maxAge: 0,
  });
}
