import { and, eq, gt, isNull } from "drizzle-orm";

import { db } from "@/db";
import { sessions, users, type NewSession } from "@/db/schema";

export async function createSession(newSession: NewSession) {
  await db.insert(sessions).values(newSession);
}

// The user behind an access token, or null when the session was revoked or has expired.
export async function findUserOfActiveSession(sessionId: string, userId: string) {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      avatarUrl: users.avatarUrl,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(
        eq(sessions.id, sessionId),
        eq(sessions.userId, userId),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return user ?? null;
}

type RotateRefreshTokenInput = {
  sessionId: string;
  currentHash: string;
  newHash: string;
  newExpiresAt: Date;
};

// One conditional update, so two requests can't both rotate the same token.
// Returns the session's userId, or null when the token isn't the current one.
export async function rotateRefreshToken(input: RotateRefreshTokenInput) {
  const [rotated] = await db
    .update(sessions)
    .set({
      previousRefreshTokenHash: input.currentHash,
      refreshTokenHash: input.newHash,
      expiresAt: input.newExpiresAt,
    })
    .where(
      and(
        eq(sessions.id, input.sessionId),
        eq(sessions.refreshTokenHash, input.currentHash),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, new Date()),
      ),
    )
    .returning({ userId: sessions.userId });
  return rotated?.userId ?? null;
}

export async function findSessionRotationState(sessionId: string) {
  const [session] = await db
    .select({
      refreshTokenHash: sessions.refreshTokenHash,
      previousRefreshTokenHash: sessions.previousRefreshTokenHash,
      lastRotatedAt: sessions.updatedAt,
      revokedAt: sessions.revokedAt,
    })
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);
  return session ?? null;
}

// With refreshTokenHash, only revokes when it is the session's current token (logout).
export async function revokeSession(sessionId: string, refreshTokenHash?: string) {
  await db
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(sessions.id, sessionId),
        isNull(sessions.revokedAt),
        refreshTokenHash ? eq(sessions.refreshTokenHash, refreshTokenHash) : undefined,
      ),
    );
}
