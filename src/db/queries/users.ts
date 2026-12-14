import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users, type NewUser } from "@/db/schema";

export type GoogleProfile = Pick<NewUser, "googleAccountId" | "email" | "name" | "avatarUrl">;

export async function findUserById(userId: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return user ?? null;
}

export async function findUserByEmail(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return user ?? null;
}

// First sign-in creates the user; later sign-ins refresh email, name and photo from Google.
export async function upsertUserFromGoogle(profile: GoogleProfile) {
  const [user] = await db
    .insert(users)
    .values(profile)
    .onConflictDoUpdate({
      target: users.googleAccountId,
      set: { email: profile.email, name: profile.name, avatarUrl: profile.avatarUrl },
    })
    .returning();
  return user;
}
