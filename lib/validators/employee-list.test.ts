import { describe, expect, it } from "vitest";

import { parseEmployeeListQuery } from "@/lib/validators/employee-list";

describe("parseEmployeeListQuery", () => {
  it("omits an empty filter and the first page", () => {
    expect(parseEmployeeListQuery({})).toMatchObject({
      query: { page: 1 },
      href: "/employees",
      redirectHref: null,
    });

    expect(
      parseEmployeeListQuery({ q: "", status: "", departmentId: "", page: "1" }),
    ).toMatchObject({
      href: "/employees",
      redirectHref: "/employees",
    });
  });

  it("trims the search and drops an unknown status", () => {
    expect(parseEmployeeListQuery({ q: "  Ann  ", status: "NOPE" })).toMatchObject({
      query: { q: "Ann", page: 1 },
      href: "/employees?q=Ann",
      redirectHref: "/employees?q=Ann",
    });
  });

  it("keeps a valid filter and a later page", () => {
    expect(
      parseEmployeeListQuery({
        q: "Ann",
        status: "ACTIVE",
        departmentId: "dept_eng",
        page: "2",
      }),
    ).toMatchObject({
      query: {
        q: "Ann",
        status: "ACTIVE",
        departmentId: "dept_eng",
        page: 2,
      },
      href: "/employees?q=Ann&status=ACTIVE&departmentId=dept_eng&page=2",
      redirectHref: null,
    });
  });

  it("redirects when the same filter is repeated", () => {
    expect(parseEmployeeListQuery({ status: ["ACTIVE", "ONBOARDING"] })).toMatchObject({
      query: { status: "ACTIVE", page: 1 },
      redirectHref: "/employees?status=ACTIVE",
    });
  });
});
