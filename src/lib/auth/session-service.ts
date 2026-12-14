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
  doHashesMatch,
  findSessionIdInRefreshToken,
  generateRefreshToken,
  hashRefreshToken,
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
    await revokeIfRefreshTokenWasReused(sessionId, presentedHash);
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

async function revokeIfRefreshTokenWasReused(sessionId: string, presentedHash: string) {
  const session = await findSessionRotationState(sessionId);
  if (!session?.previousRefreshTokenHash || session.revokedAt) return;
  if (!doHashesMatch(session.previousRefreshTokenHash, presentedHash)) return;

  const isWithinGrace = Date.now() - session.lastRotatedAt.getTime() < ROTATION_GRACE_MS;
  if (isWithinGrace) return;

  await revokeSession(sessionId);
  console.warn("Refresh token reuse detected, session revoked", { sessionId });
}
