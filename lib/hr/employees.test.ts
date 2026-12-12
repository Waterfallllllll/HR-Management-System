import { describe, expect, it } from "vitest";

import { formatPageRange } from "@/lib/hr/employees";

describe("formatPageRange", () => {
  it("uses the same range text as the employee list", () => {
    expect(formatPageRange(1, 10, 16)).toBe("1–10 of 16");
    expect(formatPageRange(2, 10, 16)).toBe("11–16 of 16");
  });
});
