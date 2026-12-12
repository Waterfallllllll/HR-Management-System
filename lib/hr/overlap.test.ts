import { describe, expect, it } from "vitest";

import { blockingOverlaps, rangesOverlap } from "@/lib/hr/overlap";

describe("leave overlap", () => {
  it("treats a shared boundary day as an overlap", () => {
    expect(
      rangesOverlap(
        { startDate: "2026-12-01", endDate: "2026-12-02" },
        { startDate: "2026-12-02", endDate: "2026-12-04" },
      ),
    ).toBe(true);
  });

  it("does not treat neighboring days as an overlap", () => {
    expect(
      rangesOverlap(
        { startDate: "2026-12-01", endDate: "2026-12-02" },
        { startDate: "2026-12-03", endDate: "2026-12-04" },
      ),
    ).toBe(false);
  });

  it("leaves rejected requests out of the blocking set", () => {
    const overlaps = blockingOverlaps(
      { startDate: "2026-12-01", endDate: "2026-12-02" },
      [
        {
          id: "rejected",
          startDate: "2026-12-01",
          endDate: "2026-12-02",
          status: "REJECTED",
        },
        {
          id: "cancelled",
          startDate: "2026-12-01",
          endDate: "2026-12-02",
          status: "CANCELLED",
        },
        {
          id: "pending-touch",
          startDate: "2026-12-02",
          endDate: "2026-12-03",
          status: "PENDING",
        },
        {
          id: "next-day",
          startDate: "2026-12-03",
          endDate: "2026-12-04",
          status: "APPROVED",
        },
      ],
    );

    expect(overlaps.map((leave) => leave.id)).toEqual(["pending-touch"]);
  });

  it("ignores the request being decided and still blocks other pending leave", () => {
    const candidate = { startDate: "2026-12-28", endDate: "2026-12-30" };
    const existing = [
      {
        id: "self",
        startDate: "2026-12-28",
        endDate: "2026-12-30",
        status: "PENDING" as const,
      },
      {
        id: "other",
        startDate: "2026-12-30",
        endDate: "2026-12-30",
        status: "APPROVED" as const,
      },
    ];

    expect(blockingOverlaps(candidate, existing, "self").map((leave) => leave.id)).toEqual([
      "other",
    ]);
    expect(blockingOverlaps(candidate, [existing[0]], "self")).toEqual([]);
  });
});
