import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";

import {
  createSessionToken,
  decideProxyAccess,
  isSessionCurrent,
  readSignedSession,
  safeNextPath,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth/session";

const secret = "n".repeat(32);

describe("session cookie", () => {
  it("signs payload as base64url JSON and HMAC-SHA256", () => {
    const now = 1_700_000_000_000;
    const token = createSessionToken("user_1", secret, now);
    const [payload, signature] = token.split(".");

    expect(signature).toBe(createHmac("sha256", secret).update(payload).digest("base64url"));
    expect(JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))).toEqual({
      userId: "user_1",
      exp: now + SESSION_MAX_AGE_SECONDS * 1000,
    });
    expect(readSignedSession(token, secret)).toEqual({
      userId: "user_1",
      exp: now + SESSION_MAX_AGE_SECONDS * 1000,
    });
  });

  it("rejects a tampered signature and still accepts an expired but signed token", () => {
    const now = Date.now() - 8 * 24 * 60 * 60 * 1000;
    const token = createSessionToken("user_1", secret, now);
    const claims = readSignedSession(token, secret);

    expect(claims?.userId).toBe("user_1");
    expect(isSessionCurrent(claims?.exp ?? 0, Date.now())).toBe(false);

    const [payload, signature] = token.split(".");
    const flipped = signature.endsWith("a") ? "b" : "a";
    expect(readSignedSession(`${payload}.${signature.slice(0, -1)}${flipped}`, secret)).toBeNull();
    expect(readSignedSession(token, `${secret}x`)).toBeNull();
    expect(readSignedSession(token, "short-secret")).toBeNull();
  });
});

describe("safeNextPath", () => {
  it("keeps a relative path and drops anything else", () => {
    expect(safeNextPath("/employees?status=ACTIVE")).toBe("/employees?status=ACTIVE");
    expect(safeNextPath("/")).toBe("/");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("/foo//bar")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath("/login")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
  });
});

describe("decideProxyAccess", () => {
  const token = createSessionToken("user_1", secret, Date.now());

  it("leaves /login public and redirects a page without a signed cookie", () => {
    expect(
      decideProxyAccess({
        pathname: "/login",
        search: "",
        sessionToken: undefined,
        secret,
      }).type,
    ).toBe("allow");

    expect(
      decideProxyAccess({
        pathname: "/",
        search: "",
        sessionToken: undefined,
        secret,
      }),
    ).toEqual({ type: "redirect", location: "/login" });

    expect(
      decideProxyAccess({
        pathname: "/employees",
        search: "?status=ACTIVE",
        sessionToken: undefined,
        secret,
      }),
    ).toEqual({
      type: "redirect",
      location: "/login?next=%2Femployees%3Fstatus%3DACTIVE",
    });
  });

  it("answers 401 for an API path and lets a signed cookie through without reading exp", () => {
    expect(
      decideProxyAccess({
        pathname: "/api/employees",
        search: "",
        sessionToken: undefined,
        secret,
      }),
    ).toEqual({ type: "unauthorized" });

    const expired = createSessionToken("user_1", secret, Date.now() - 8 * 24 * 60 * 60 * 1000);
    expect(
      decideProxyAccess({
        pathname: "/api/employees",
        search: "",
        sessionToken: expired,
        secret,
      }).type,
    ).toBe("allow");

    expect(
      decideProxyAccess({
        pathname: "/employees",
        search: "",
        sessionToken: token,
        secret,
      }).type,
    ).toBe("allow");
  });
});
