import { describe, expect, it } from "vitest";

import { hashPassword } from "@/lib/auth/password";

describe("hashPassword", () => {
  it("stores scrypt with a random 16-byte salt and a 64-byte key", async () => {
    const first = await hashPassword("northwind-demo-check");
    const second = await hashPassword("northwind-demo-check");

    expect(first).toMatch(/^scrypt\$16384\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(second).toMatch(/^scrypt\$16384\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(first).not.toBe(second);
  });
});
