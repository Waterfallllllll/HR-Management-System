import { cookies } from "next/headers";

import {
  createSessionToken,
  requireSessionSecret,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth/session";

export async function setSessionCookie(userId: string, now = Date.now()): Promise<void> {
  const token = createSessionToken(userId, requireSessionSecret(), now);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", sessionCookieOptions(0));
}
