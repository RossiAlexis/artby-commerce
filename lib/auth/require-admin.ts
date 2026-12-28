import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/auth";
import { isCurrentAdminSession } from "@/lib/db/users";

export class NotAdminError extends Error {
  constructor(message = "An admin session is required.") {
    super(message);
    this.name = "NotAdminError";
  }
}

/**
 * The admin's session, or null. A password change ends every session signed in
 * before it. Cached per render, since a page checks several times.
 */
const getAdminSession = cache(async () => {
  const session = await auth();
  if (!session?.user?.isAdmin) return null;
  return (await isCurrentAdminSession(session.user)) ? session : null;
});

/** Used from `/admin/*` Server Components — sends non-admins to sign in. */
export async function requireAdminPage(callbackUrl: string) {
  const session = await getAdminSession();
  if (!session) {
    redirect(`/api/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }
  return session;
}

/**
 * Used from admin Server Actions — the `/admin/*` page gate above keeps a
 * non-admin from reaching the UI that calls these, but a Server Action is
 * also a public network endpoint on its own, so it re-checks independently.
 */
export async function requireAdminAction() {
  const session = await getAdminSession();
  if (!session) {
    throw new NotAdminError();
  }
  return session;
}
