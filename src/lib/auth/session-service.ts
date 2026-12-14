import "server-only";

import { randomUUID } from "node:crypto";

import { env } from "@/config/env";
import {
  createSession,
  findSessionRotationState,
  rotateRefreshToken,
  revokeSession,
} from "@/db/queries/sessions";
import { ApiError } from "@/lib/api/api-error";

import {
  findSessionIdInRefreshToken,
  generateRefreshToken,
  hashRefreshToken,
  isSameHash,
  signAccessToken,
} from "./tokens";

// Sessions: one per sign-in on one device. Postgres is the source of truth, so logout
// and revocation work on the very next request.

export type IssuedTokens = {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
};

export type DeviceInfo = {
  userAgent: string | null;
  ip: string | null;
};

// Two tabs refreshing at the same moment both send the same old token. The loser of that
// race is not an attack, so within this window a reused token fails without revoking.
const ROTATION_GRACE_MS = 30 * 1000;

// thrown as CONFLICT, so the refresh route can tell "another tab won" from "signed out"
export const LOST_RACE_MESSAGE = "Session was refreshed by another request";

const DAY_MS = 24 * 60 * 60 * 1000;

function newRefreshTokenExpiry(): Date {
  return new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * DAY_MS);
}

// After a successful sign-in. Other devices stay signed in.
export async function startSession(userId: string, device: DeviceInfo): Promise<IssuedTokens> {
  const sessionId = randomUUID();
  const refreshToken = generateRefreshToken(sessionId);
  const refreshTokenExpiresAt = newRefreshTokenExpiry();

  await createSession({
    id: sessionId,
    userId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshTokenExpiresAt,
    deviceUserAgent: device.userAgent,
    deviceIp: device.ip,
  });

  return {
    accessToken: await signAccessToken({ userId, sessionId }),
    refreshToken,
    refreshTokenExpiresAt,
  };
}

// Swaps a refresh token for a new pair. Each refresh token works once; a token used
// twice (outside the grace window) may be stolen, so the whole session is revoked.
export async function rotateSession(refreshToken: string): Promise<IssuedTokens> {
  const invalid = ApiError.unauthorized("Invalid refresh token");

  const sessionId = findSessionIdInRefreshToken(refreshToken);
  if (!sessionId) throw invalid;

  const presentedHash = hashRefreshToken(refreshToken);
  const newRefreshToken = generateRefreshToken(sessionId);
  const refreshTokenExpiresAt = newRefreshTokenExpiry();

  const userId = await rotateRefreshToken({
    sessionId,
    currentHash: presentedHash,
    newHash: hashRefreshToken(newRefreshToken),
    newExpiresAt: refreshTokenExpiresAt,
  });
  if (!userId) {
    const failure = await handleFailedRotation(sessionId, presentedHash);
    if (failure === "lost_race") throw ApiError.conflict(LOST_RACE_MESSAGE);
    throw invalid;
  }

  return {
    accessToken: await signAccessToken({ userId, sessionId }),
    refreshToken: newRefreshToken,
    refreshTokenExpiresAt,
  };
}

// Logout. Needs the refresh token itself, so a bare session id can't end someone's session.
export async function endSession(refreshToken: string): Promise<void> {
  const sessionId = findSessionIdInRefreshToken(refreshToken);
  if (!sessionId) return;
  await revokeSession(sessionId, hashRefreshToken(refreshToken));
}

// Why the conditional update matched nothing:
// lost_race  the token was replaced by another tab a moment ago; that tab has fresh cookies
// reused     an older token of a live session: maybe stolen, so the session is revoked
// invalid    unknown, revoked or expired session
async function handleFailedRotation(
  sessionId: string,
  presentedHash: string,
): Promise<"lost_race" | "reused" | "invalid"> {
  const session = await findSessionRotationState(sessionId);
  if (!session || session.revokedAt) return "invalid";
  // still the current token, so it was the expiry that failed
  if (isSameHash(session.refreshTokenHash, presentedHash)) return "invalid";

  const isPreviousToken =
    !!session.previousRefreshTokenHash &&
    isSameHash(session.previousRefreshTokenHash, presentedHash);
  const isWithinGrace = Date.now() - session.lastRotatedAt.getTime() < ROTATION_GRACE_MS;
  if (isPreviousToken && isWithinGrace) return "lost_race";

  // any other token of this session was rotated away earlier: someone kept a copy
  await revokeSession(sessionId);
  console.warn("Refresh token reuse detected, session revoked", { sessionId });
  return "reused";
}
