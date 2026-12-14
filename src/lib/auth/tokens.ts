import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

import { errors, jwtVerify, SignJWT } from "jose";
import { z } from "zod";

import { env } from "@/config/env";
import { ApiError } from "@/lib/api/api-error";

// Access token:  a JWT, valid for ACCESS_TOKEN_TTL_MINUTES, sent on every request.
// Refresh token: a random value, valid for REFRESH_TOKEN_TTL_DAYS, used only to get a new access token.
//                Format "<sessionId>.<random>". Only its SHA-256 hash is stored.

const ISSUER = "chat-gpt-clone";
const AUDIENCE = "chat-gpt-clone:web";
// pinned, so a token signed with another algorithm (or "none") is always rejected
const ALGORITHM = "HS256";

const secretKey = new TextEncoder().encode(env.AUTH_SECRET);

const accessTokenClaimsSchema = z.object({
  sub: z.uuid(), // userId
  sid: z.uuid(), // sessionId
});

export type AccessTokenClaims = {
  userId: string;
  sessionId: string;
};

// ===========================================================================
// Access tokens
// ===========================================================================

export function signAccessToken({ userId, sessionId }: AccessTokenClaims): Promise<string> {
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${env.ACCESS_TOKEN_TTL_MINUTES}m`)
    .sign(secretKey);
}

// Throws TOKEN_EXPIRED (client should refresh) or UNAUTHORIZED (forged, malformed, wrong kind).
export async function verifyAccessToken(accessToken: string): Promise<AccessTokenClaims> {
  let payload: unknown;
  try {
    ({ payload } = await jwtVerify(accessToken, secretKey, {
      algorithms: [ALGORITHM],
      issuer: ISSUER,
      audience: AUDIENCE,
    }));
  } catch (error) {
    if (error instanceof errors.JWTExpired) throw ApiError.tokenExpired();
    throw ApiError.unauthorized("Invalid token");
  }

  const claims = accessTokenClaimsSchema.safeParse(payload);
  if (!claims.success) throw ApiError.unauthorized("Invalid token");
  return { userId: claims.data.sub, sessionId: claims.data.sid };
}

// ===========================================================================
// Refresh tokens
// ===========================================================================

export function generateRefreshToken(sessionId: string): string {
  return `${sessionId}.${randomBytes(32).toString("base64url")}`;
}

// null when the format is wrong
export function findSessionIdInRefreshToken(refreshToken: string): string | null {
  const [sessionId, secret, ...rest] = refreshToken.split(".");
  const isWellFormed = rest.length === 0 && !!secret && z.uuid().safeParse(sessionId).success;
  return isWellFormed ? sessionId! : null;
}

export function hashRefreshToken(refreshToken: string): string {
  return createHash("sha256").update(refreshToken).digest("hex");
}

// constant time, so the comparison doesn't leak how much matched
export function doHashesMatch(left: string, right: string): boolean {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}
