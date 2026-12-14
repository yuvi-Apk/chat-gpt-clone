import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users, type NewUser } from "@/db/schema";

export async function findUserByEmail(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return user ?? null;
}

export async function createUser(newUser: NewUser) {
  const [user] = await db.insert(users).values(newUser).returning();
  return user;
}
