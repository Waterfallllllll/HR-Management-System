import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";

import { proxy } from "@/proxy";

describe("proxy access", () => {
  it("redirects a page without a session cookie to login", () => {
    const response = proxy(new NextRequest("http://localhost/employees"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost/login?next=%2Femployees",
    );
  });

  it("answers an API request without a session cookie with 401", async () => {
    const response = proxy(new NextRequest("http://localhost/api/employees"));
    const body = (await response.json()) as {
      error: { code: string; message: string };
    };

    expect(response.status).toBe(401);
    expect(body.error).toEqual({
      code: "UNAUTHORIZED",
      message: "Sign in to continue.",
    });
  });
});
