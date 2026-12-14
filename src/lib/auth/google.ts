import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";

import { env } from "@/config/env";
import { ApiError } from "@/lib/api/api-error";
import type { GoogleProfile } from "@/db/queries/users";

// Google sign-in with the OAuth authorization code flow:
// 1. /api/auth/google sends the user to Google with a random state and a PKCE challenge.
// 2. Google sends them back to /api/auth/google/callback with a code.
// 3. The server swaps the code (plus the PKCE verifier and client secret) for an ID token
//    and checks it: signature against Google's keys, issuer, audience, expiry, verified email.

const GOOGLE_AUTHORIZATION_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const GOOGLE_REQUEST_TIMEOUT_MS = 10_000;

// jose caches Google's public keys in memory and refetches when an unknown key id shows up
const googlePublicKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export const GOOGLE_REDIRECT_URI = `${env.APP_URL}/api/auth/google/callback`;

const googleOauthStateSchema = z.object({
  state: z.string().min(1),
  codeVerifier: z.string().min(1),
  nextPath: z.string().startsWith("/"),
});

export type GoogleOauthState = z.infer<typeof googleOauthStateSchema>;

const tokenResponseSchema = z.object({ id_token: z.string().min(1) });

const idTokenClaimsSchema = z.object({
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.literal(true),
  name: z.string().optional(),
  picture: z.url().optional(),
});

// one message for every failure, so a caller learns nothing about why
const signInFailed = () => ApiError.unauthorized("Google sign-in failed");

// ===========================================================================
// Step 1: send the user to Google
// ===========================================================================

export function createGoogleSignIn(nextPath: string) {
  const oauthState: GoogleOauthState = {
    state: randomBytes(32).toString("base64url"),
    codeVerifier: randomBytes(32).toString("base64url"),
    nextPath,
  };

  const authorizationUrl = new URL(GOOGLE_AUTHORIZATION_URL);
  authorizationUrl.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile",
    state: oauthState.state,
    code_challenge: createHash("sha256").update(oauthState.codeVerifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  return { authorizationUrl, oauthCookieValue: JSON.stringify(oauthState) };
}

// null when the cookie is missing, expired or tampered with
export function parseGoogleOauthCookie(cookieValue: string | undefined): GoogleOauthState | null {
  if (!cookieValue) return null;
  try {
    const parsed = googleOauthStateSchema.safeParse(JSON.parse(cookieValue));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

// ===========================================================================
// Step 3: swap the code for a verified Google profile
// ===========================================================================

export async function exchangeCodeForGoogleProfile(
  code: string,
  codeVerifier: string,
): Promise<GoogleProfile> {
  const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      code_verifier: codeVerifier,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: GOOGLE_REDIRECT_URI,
      grant_type: "authorization_code",
    }),
    signal: AbortSignal.timeout(GOOGLE_REQUEST_TIMEOUT_MS),
  });
  if (!tokenResponse.ok) throw signInFailed();

  const tokenBody = tokenResponseSchema.safeParse(await tokenResponse.json());
  if (!tokenBody.success) throw signInFailed();

  let payload: unknown;
  try {
    ({ payload } = await jwtVerify(tokenBody.data.id_token, googlePublicKeys, {
      algorithms: ["RS256"],
      issuer: GOOGLE_ISSUERS,
      audience: env.GOOGLE_CLIENT_ID,
    }));
  } catch {
    throw signInFailed();
  }

  const claims = idTokenClaimsSchema.safeParse(payload);
  if (!claims.success) throw signInFailed();

  const email = claims.data.email.toLowerCase();
  return {
    googleAccountId: claims.data.sub,
    email,
    name: claims.data.name?.trim() || email.split("@")[0]!,
    avatarUrl: claims.data.picture ?? null,
  };
}
