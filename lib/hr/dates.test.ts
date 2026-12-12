import { describe, expect, it } from "vitest";

import {
  isIsoDate,
  shiftIsoYears,
  startDateBounds,
  todayIso,
} from "@/lib/hr/dates";

describe("calendar dates", () => {
  it("rejects a day that is not on the calendar", () => {
    expect(isIsoDate("2026-12-12")).toBe(true);
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(isIsoDate("2023-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
  });

  it("shifts a leap day to the 28th", () => {
    expect(shiftIsoYears("2024-02-29", -1)).toBe("2023-02-28");
    expect(shiftIsoYears("2024-02-29", 1)).toBe("2025-02-28");
  });

  it("keeps the start-date window inclusive of one year each way", () => {
    expect(startDateBounds("2026-12-12")).toEqual({
      min: "2025-12-12",
      max: "2027-12-12",
    });
  });

  it("reads the local calendar day", () => {
    expect(todayIso(new Date(2026, 11, 12, 23, 30))).toBe("2026-12-12");
  });
});
