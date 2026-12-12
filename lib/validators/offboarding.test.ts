import { describe, expect, it } from "vitest";

import {
  offboardingFieldMessage,
  parseOffboardingForm,
} from "@/lib/validators/offboarding";

const options = {
  today: "2026-12-12",
  employees: [{ id: "emp_oliver", startDate: "2024-03-01" }],
};

const valid = {
  employeeId: "emp_oliver",
  terminationDate: "2026-12-31",
  reason: "RESIGNATION",
  reasonNote: "",
};

describe("parseOffboardingForm", () => {
  it("accepts a resignation with an empty comment", () => {
    expect(parseOffboardingForm(valid, options)).toEqual({
      ok: true,
      data: {
        employeeId: "emp_oliver",
        terminationDate: "2026-12-31",
        reason: "RESIGNATION",
        reasonNote: null,
      },
    });
  });

  it("rejects a last day before the employee's start date", () => {
    expect(
      parseOffboardingForm(
        { ...valid, terminationDate: "2024-02-28" },
        options,
      ),
    ).toMatchObject({
      fieldErrors: {
        terminationDate: [offboardingFieldMessage.terminationBeforeStart],
      },
    });
  });

  it("rejects a last day more than a year from today", () => {
    expect(
      parseOffboardingForm(
        { ...valid, terminationDate: "2027-12-13" },
        options,
      ),
    ).toMatchObject({
      fieldErrors: {
        terminationDate: [
          offboardingFieldMessage.terminationTooFar("2027-12-12"),
        ],
      },
    });
  });

  it("requires a comment of at least 3 characters for Other", () => {
    expect(
      parseOffboardingForm(
        { ...valid, reason: "OTHER", reasonNote: "  " },
        options,
      ),
    ).toMatchObject({
      fieldErrors: { reasonNote: [offboardingFieldMessage.commentRequired] },
    });

    expect(
      parseOffboardingForm(
        { ...valid, reason: "OTHER", reasonNote: "  Role ended  " },
        options,
      ),
    ).toEqual({
      ok: true,
      data: {
        employeeId: "emp_oliver",
        terminationDate: "2026-12-31",
        reason: "OTHER",
        reasonNote: "Role ended",
      },
    });
  });

  it("rejects an unknown employee and a comment longer than 500 characters", () => {
    expect(
      parseOffboardingForm({ ...valid, employeeId: "emp_missing" }, options),
    ).toMatchObject({
      fieldErrors: { employeeId: [offboardingFieldMessage.employee] },
    });

    expect(
      parseOffboardingForm({ ...valid, reasonNote: "a".repeat(501) }, options),
    ).toMatchObject({
      fieldErrors: { reasonNote: [offboardingFieldMessage.commentLong] },
    });
  });
});
