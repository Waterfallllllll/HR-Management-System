import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "hr_session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

const SESSION_SECRET_MIN_LENGTH = 32;

export type SessionClaims = {
  userId: string;
  exp: number;
};

export type ProxyDecision =
  | { type: "allow" }
  | { type: "redirect"; location: string }
  | { type: "unauthorized" };

export function readSessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < SESSION_SECRET_MIN_LENGTH) {
    return null;
  }

  return secret;
}

export function requireSessionSecret(): string {
  const secret = readSessionSecret();
  if (!secret) {
    throw new Error("SESSION_SECRET is not configured.");
  }

  return secret;
}

export function sessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
    secure: process.env.NODE_ENV === "production",
  };
}

/** Cookie `<payload>.<signature>`. Подпись — HMAC-SHA256 от base64url payload. */
export function createSessionToken(
  userId: string,
  secret: string,
  now = Date.now(),
): string {
  if (secret.length < SESSION_SECRET_MIN_LENGTH) {
    throw new Error("SESSION_SECRET is not configured.");
  }

  if (userId.length === 0 || userId.length > 200) {
    throw new Error("Session user is missing.");
  }

  const exp = now + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = Buffer.from(JSON.stringify({ userId, exp }), "utf8").toString(
    "base64url",
  );
  const signature = signPayload(payload, secret);
  return `${payload}.${signature}`;
}

/**
 * Проверяет только подпись и форму `{ userId, exp }`.
 * Срок `exp` здесь не отсекается: это делает `current-user`.
 */
export function readSignedSession(token: string, secret: string): SessionClaims | null {
  if (secret.length < SESSION_SECRET_MIN_LENGTH) {
    return null;
  }

  const separator = token.indexOf(".");
  if (separator <= 0 || separator !== token.lastIndexOf(".")) {
    return null;
  }

  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expected = signPayload(payload, secret);
  const actual = Buffer.from(signature, "base64url");
  const expectedBytes = Buffer.from(expected, "base64url");

  if (actual.length !== expectedBytes.length || actual.length === 0) {
    return null;
  }

  if (!timingSafeEqual(actual, expectedBytes)) {
    return null;
  }

  return parseClaims(payload);
}

export function isSessionCurrent(exp: number, now = Date.now()): boolean {
  return exp > now;
}

/**
 * Относительный путь из query `next`: начинается с `/` и не содержит `//`.
 * Иначе обзор.
 */
export function safeNextPath(value: string | null | undefined): string {
  if (!value || value.length > 2000) {
    return "/";
  }

  if (!value.startsWith("/") || value.startsWith("//") || value.includes("//")) {
    return "/";
  }

  if (value.includes("\\") || /[\u0000-\u001F\u007F]/.test(value)) {
    return "/";
  }

  if (value === "/login" || value.startsWith("/login?") || value.startsWith("/login/")) {
    return "/";
  }

  return value;
}

export function decideProxyAccess(input: {
  pathname: string;
  search: string;
  sessionToken: string | undefined;
  secret: string | null;
}): ProxyDecision {
  if (isPublicPath(input.pathname)) {
    return { type: "allow" };
  }

  const claims =
    input.sessionToken && input.secret
      ? readSignedSession(input.sessionToken, input.secret)
      : null;

  if (claims) {
    return { type: "allow" };
  }

  if (isApiPath(input.pathname)) {
    return { type: "unauthorized" };
  }

  return {
    type: "redirect",
    location: loginLocation(input.pathname, input.search),
  };
}

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function parseClaims(payload: string): SessionClaims | null {
  try {
    const value: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!value || typeof value !== "object") {
      return null;
    }

    if (!("userId" in value) || !("exp" in value)) {
      return null;
    }

    const userId = value.userId;
    const exp = value.exp;
    if (typeof userId !== "string" || userId.length === 0 || userId.length > 200) {
      return null;
    }

    if (typeof exp !== "number" || !Number.isFinite(exp)) {
      return null;
    }

    return { userId, exp };
  } catch {
    return null;
  }
}

function isPublicPath(pathname: string): boolean {
  return pathname === "/login" || pathname === "/login/";
}

function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

function loginLocation(pathname: string, search: string): string {
  const next = `${pathname}${search}`;
  if (safeNextPath(next) === "/") {
    return "/login";
  }

  const params = new URLSearchParams();
  params.set("next", next);
  return `/login?${params.toString()}`;
}
