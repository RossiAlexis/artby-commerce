import { and, eq, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "./client";
import { users } from "./schema";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function getUserByEmail(email: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizeEmail(email)))
    .limit(1);
  return user;
}

/** Whether an admin session was signed in under the current password. */
export async function isCurrentAdminSession({
  id,
  sessionVersion,
}: {
  id?: string;
  sessionVersion: number;
}) {
  if (!id) return false;
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        eq(users.id, id),
        eq(users.isAdmin, true),
        eq(users.sessionVersion, sessionVersion),
      ),
    );
  return Boolean(user);
}

/**
 * Replaces the password if `currentPassword` is right, and ends every admin
 * session signed in with the old one. Returns whether it was replaced.
 */
export async function changePassword({
  userId,
  currentPassword,
  newPassword,
}: {
  userId: string;
  currentPassword: string;
  newPassword: string;
}) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user?.passwordHash) return false;
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) return false;

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const changed = await db
    .update(users)
    .set({ passwordHash, sessionVersion: sql`${users.sessionVersion} + 1` })
    .where(
      // The hash just verified, so two changes at once can't both succeed.
      and(eq(users.id, userId), eq(users.passwordHash, user.passwordHash)),
    )
    .returning({ id: users.id });
  return changed.length > 0;
}

export async function createCustomerAccount({
  email,
  password,
  name,
}: {
  email: string;
  password: string;
  name?: string;
}) {
  return createAccount({ email, password, name, isAdmin: false });
}

/**
 * Creates the single admin identity (see CONTEXT.md) — only used from the
 * seed script today, not from any public-facing sign-up flow.
 */
export async function createAdminAccount({
  email,
  password,
  name,
}: {
  email: string;
  password: string;
  name?: string;
}) {
  return createAccount({ email, password, name, isAdmin: true });
}

async function createAccount({
  email,
  password,
  name,
  isAdmin,
}: {
  email: string;
  password: string;
  name?: string;
  isAdmin: boolean;
}) {
  const passwordHash = await bcrypt.hash(password, 10);

  const [user] = await db
    .insert(users)
    .values({
      email: normalizeEmail(email),
      name,
      passwordHash,
      isAdmin,
    })
    .onConflictDoNothing()
    .returning();

  return user;
}
