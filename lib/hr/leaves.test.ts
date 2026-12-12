import { describe, expect, it } from "vitest";

import { preselectedEmployeeId } from "@/lib/hr/leaves";

describe("preselectedEmployeeId", () => {
  const employees = [{ id: "emp_jonah" }];

  it("keeps an active employee and drops anyone else", () => {
    expect(preselectedEmployeeId(employees, "emp_jonah")).toBe("emp_jonah");
    expect(preselectedEmployeeId(employees, "emp_chloe")).toBe("");
    expect(preselectedEmployeeId(employees, "")).toBe("");
  });
});
