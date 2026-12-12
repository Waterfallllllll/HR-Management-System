import { cookies } from "next/headers";

import {
  isSessionCurrent,
  readSessionSecret,
  readSignedSession,
  SESSION_COOKIE,
} from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { hrError } from "@/lib/hr/errors";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  role: "ADMIN";
};

/**
 * Живая сессия: подпись cookie, срок `exp` и строка пользователя в базе.
 * `proxy.ts` до этой проверки не доходит.
 */
export async function getCurrentUser(now = Date.now()): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const secret = readSessionSecret();
  if (!secret) {
    return null;
  }

  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }

  const claims = readSignedSession(token, secret);
  if (!claims || !isSessionCurrent(claims.exp, now)) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: claims.userId },
    select: { id: true, email: true, name: true, role: true },
  });

  if (!user || user.role !== "ADMIN") {
    return null;
  }

  return user;
}

export async function requireCurrentUser(): Promise<
  | { ok: true; user: CurrentUser }
  | { ok: false; error: (typeof hrError)["UNAUTHORIZED"] }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: hrError.UNAUTHORIZED };
  }

  return { ok: true, user };
}
