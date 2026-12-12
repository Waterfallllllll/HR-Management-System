import { describe, expect, it } from "vitest";

import { formatUsd } from "@/lib/format/usd";

describe("formatUsd", () => {
  it("drops the fraction when there are no cents", () => {
    expect(formatUsd("145000")).toBe("$145,000");
    expect(formatUsd("145000.00")).toBe("$145,000");
  });

  it("keeps two digits when there are cents", () => {
    expect(formatUsd("145000.5")).toBe("$145,000.50");
    expect(formatUsd("145000.50")).toBe("$145,000.50");
  });
});
