import { describe, expect, it } from "vitest";

import { leaveEstimate, countLeaveDays } from "@/lib/hr/leave-days";
import { companyHolidayDates } from "@/lib/hr/policy";

const holidays = companyHolidayDates();

describe("countLeaveDays", () => {
  it("counts Jonah Hale's 2026-12-21 to 2026-12-30 annual leave as 7 days", () => {
    expect(countLeaveDays("2026-12-21", "2026-12-30", "ANNUAL", holidays)).toBe(
      7,
    );
  });

  it("counts every calendar day of the same range as sick leave", () => {
    expect(countLeaveDays("2026-12-21", "2026-12-30", "SICK", holidays)).toBe(
      10,
    );
  });

  it("counts a Saturday and Sunday as zero annual days", () => {
    expect(countLeaveDays("2026-12-05", "2026-12-06", "ANNUAL", holidays)).toBe(
      0,
    );
  });

  it("excludes the company holiday on 2026-12-25 from annual leave", () => {
    expect(countLeaveDays("2026-12-25", "2026-12-25", "ANNUAL", holidays)).toBe(
      0,
    );
  });

  it("excludes the New Year holiday from unpaid leave", () => {
    expect(countLeaveDays("2027-01-01", "2027-01-01", "UNPAID", holidays)).toBe(
      0,
    );
  });

  it("counts the working week of 2027-01-04 to 2027-01-08 as 5 days", () => {
    expect(countLeaveDays("2027-01-04", "2027-01-08", "ANNUAL", holidays)).toBe(
      5,
    );
  });
});

describe("leaveEstimate", () => {
  it("labels working days and calendar days, and waits for a real range", () => {
    expect(leaveEstimate("2026-12-21", "2026-12-30", "ANNUAL", holidays)).toBe(
      "Working days: 7",
    );
    expect(leaveEstimate("2026-12-21", "2026-12-30", "SICK", holidays)).toBe(
      "Calendar days: 10",
    );
    expect(leaveEstimate("2026-12-21", "2026-12-30", "", holidays)).toBe(
      "Working days: 7",
    );
    expect(leaveEstimate("2026-12-30", "2026-12-21", "ANNUAL", holidays)).toBe(
      null,
    );
  });
});
