import { describe, expect, it } from "vitest";

import {
  canChangeStartDate,
  employeeEditDestination,
  formatPageRange,
} from "@/lib/hr/employees";

describe("formatPageRange", () => {
  it("uses the same range text as the employee list", () => {
    expect(formatPageRange(1, 10, 16)).toBe("1–10 of 16");
    expect(formatPageRange(2, 10, 16)).toBe("11–16 of 16");
  });
});

describe("employeeEditDestination", () => {
  it("opens the form for onboarding and active employees", () => {
    expect(
      employeeEditDestination({ id: "emp_1", status: "ONBOARDING" }),
    ).toEqual({ kind: "form" });
    expect(employeeEditDestination({ id: "emp_1", status: "ACTIVE" })).toEqual({
      kind: "form",
    });
  });

  it("sends offboarding and terminated profiles back to the card", () => {
    expect(
      employeeEditDestination({ id: "emp_1", status: "OFFBOARDING" }),
    ).toEqual({ kind: "redirect", href: "/employees/emp_1" });
    expect(
      employeeEditDestination({ id: "emp_2", status: "TERMINATED" }),
    ).toEqual({ kind: "redirect", href: "/employees/emp_2" });
  });

  it("treats a missing profile as not found", () => {
    expect(employeeEditDestination(null)).toEqual({ kind: "not-found" });
  });

  it("allows a start-date change only during onboarding", () => {
    expect(canChangeStartDate("ONBOARDING")).toBe(true);
    expect(canChangeStartDate("ACTIVE")).toBe(false);
    expect(canChangeStartDate("OFFBOARDING")).toBe(false);
    expect(canChangeStartDate("TERMINATED")).toBe(false);
  });
});
