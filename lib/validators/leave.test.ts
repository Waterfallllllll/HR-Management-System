import { describe, expect, it } from "vitest";

import { companyHolidayDates } from "@/lib/hr/policy";
import { leaveFieldMessage, parseLeaveForm } from "@/lib/validators/leave";

const options = {
  employees: [{ id: "emp_jonah", startDate: "2024-06-15" }],
  holidays: companyHolidayDates(),
};

const jonah = {
  employeeId: "emp_jonah",
  type: "ANNUAL",
  startDate: "2026-12-21",
  endDate: "2026-12-30",
  comment: "",
};

describe("parseLeaveForm", () => {
  it("accepts Jonah Hale's annual range", () => {
    expect(parseLeaveForm(jonah, options)).toEqual({
      ok: true,
      data: jonah,
    });
  });

  it("stops at the first date rule", () => {
    expect(
      parseLeaveForm(
        { ...jonah, startDate: "2026-12-30", endDate: "2026-12-21" },
        options,
      ),
    ).toMatchObject({
      fieldErrors: { endDate: [leaveFieldMessage.endBeforeStart] },
    });

    expect(
      parseLeaveForm({ ...jonah, endDate: "2027-01-02" }, options),
    ).toMatchObject({
      fieldErrors: { endDate: [leaveFieldMessage.crossesYear] },
    });
  });

  it("rejects a start before the employee's first day", () => {
    expect(
      parseLeaveForm(jonah, {
        ...options,
        employees: [{ id: "emp_jonah", startDate: "2026-12-28" }],
      }),
    ).toMatchObject({
      fieldErrors: { startDate: [leaveFieldMessage.beforeEmployment] },
    });
  });

  it("rejects a range with no counted days", () => {
    expect(
      parseLeaveForm(
        { ...jonah, startDate: "2026-12-05", endDate: "2026-12-06" },
        options,
      ),
    ).toMatchObject({
      fieldErrors: { endDate: [leaveFieldMessage.zeroDays] },
    });
  });

  it("requires a comment of at least 3 characters for Other", () => {
    expect(parseLeaveForm({ ...jonah, type: "OTHER", comment: " " }, options)).toMatchObject({
      fieldErrors: { comment: [leaveFieldMessage.commentRequired] },
    });

    expect(
      parseLeaveForm({ ...jonah, type: "OTHER", comment: "  Civic duty  " }, options),
    ).toEqual({
      ok: true,
      data: { ...jonah, type: "OTHER", comment: "Civic duty" },
    });
  });

  it("rejects an unknown employee and a comment longer than 500 characters", () => {
    expect(
      parseLeaveForm({ ...jonah, employeeId: "emp_missing" }, options),
    ).toMatchObject({
      fieldErrors: { employeeId: [leaveFieldMessage.employee] },
    });

    expect(
      parseLeaveForm({ ...jonah, comment: "a".repeat(501) }, options),
    ).toMatchObject({
      fieldErrors: { comment: [leaveFieldMessage.commentLong] },
    });
  });
});
