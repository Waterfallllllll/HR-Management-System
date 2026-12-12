import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { decideProxyAccess, readSessionSecret, SESSION_COOKIE } from "@/lib/auth/session";
import { hrError } from "@/lib/hr/errors";

/**
 * Только наличие и подпись cookie. Срок и строка пользователя
 * проверяются в `getCurrentUser` на действии и в route handler.
 */
export function proxy(request: NextRequest) {
  const decision = decideProxyAccess({
    pathname: request.nextUrl.pathname,
    search: request.nextUrl.search,
    sessionToken: request.cookies.get(SESSION_COOKIE)?.value,
    secret: readSessionSecret(),
  });

  if (decision.type === "unauthorized") {
    return NextResponse.json(
      {
        error: {
          code: hrError.UNAUTHORIZED.code,
          message: hrError.UNAUTHORIZED.message,
        },
      },
      { status: 401 },
    );
  }

  if (decision.type === "redirect") {
    return NextResponse.redirect(new URL(decision.location, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
