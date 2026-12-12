import { describe, expect, it } from "vitest";

import { parseLeaveCalendarQuery } from "@/lib/validators/leave-calendar";

describe("parseLeaveCalendarQuery", () => {
  it("uses the current month when the query is empty", () => {
    expect(parseLeaveCalendarQuery({}, "2026-12-12")).toEqual({
      month: "2026-12",
      href: "/leaves/calendar",
      redirectHref: null,
    });
  });

  it("drops an invalid month and a repeated value", () => {
    expect(parseLeaveCalendarQuery({ month: "2026-13" }, "2026-12-12")).toMatchObject({
      month: "2026-12",
      redirectHref: "/leaves/calendar",
    });
    expect(parseLeaveCalendarQuery({ month: "2026-12" }, "2026-12-12").redirectHref).toBe(
      "/leaves/calendar",
    );
    expect(
      parseLeaveCalendarQuery({ month: ["2027-03", "2027-04"] }, "2026-12-12"),
    ).toMatchObject({
      month: "2027-03",
      redirectHref: "/leaves/calendar?month=2027-03",
    });
  });

  it("keeps a valid month that is not the current one", () => {
    expect(parseLeaveCalendarQuery({ month: "2027-01" }, "2026-12-12")).toEqual({
      month: "2027-01",
      href: "/leaves/calendar?month=2027-01",
      redirectHref: null,
    });
  });
});
