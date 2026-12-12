import { describe, expect, it } from "vitest";

import { findLeaveBalanceMismatches } from "@/lib/hr/leave-balance-invariant";

describe("findLeaveBalanceMismatches", () => {
  it("accepts Elena's 2026 balance of 5 against one approved annual request", () => {
    expect(
      findLeaveBalanceMismatches(
        [{ employeeId: "elena", year: 2026, usedDays: 5 }],
        [{ employeeId: "elena", year: 2026, countedDays: 5 }],
      ),
    ).toEqual([]);
  });

  it("flags used days that differ from approved annual leave", () => {
    expect(
      findLeaveBalanceMismatches(
        [{ employeeId: "elena", year: 2026, usedDays: 5 }],
        [{ employeeId: "elena", year: 2026, countedDays: 8 }],
      ),
    ).toEqual([
      {
        employeeId: "elena",
        year: 2026,
        usedDays: 5,
        countedDays: 8,
      },
    ]);
  });

  it("flags approved annual days when the balance row is missing", () => {
    expect(
      findLeaveBalanceMismatches(
        [],
        [{ employeeId: "elena", year: 2026, countedDays: 5 }],
      ),
    ).toEqual([
      {
        employeeId: "elena",
        year: 2026,
        usedDays: null,
        countedDays: 5,
      },
    ]);
  });
});
