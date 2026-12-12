import { describe, expect, it } from "vitest";

import {
  calendarDate,
  isoFromDate,
  leaveYearFromIso,
} from "@/lib/hr/calendar-date";

describe("calendar dates", () => {
  it("round-trips an ISO date through UTC midnight", () => {
    const date = calendarDate("2026-12-25");
    expect(isoFromDate(date)).toBe("2026-12-25");
    expect(leaveYearFromIso("2026-12-25")).toBe(2026);
  });
});
