import { describe, expect, it } from "vitest";

import { parseLeaveListQuery } from "@/lib/validators/leave-list";

describe("parseLeaveListQuery", () => {
  it("omits an empty filter and the first page", () => {
    expect(parseLeaveListQuery({})).toMatchObject({
      query: { page: 1 },
      href: "/leaves",
      redirectHref: null,
    });

    expect(
      parseLeaveListQuery({
        employeeId: "",
        type: "",
        status: "",
        from: "",
        to: "",
        page: "1",
      }),
    ).toMatchObject({
      href: "/leaves",
      redirectHref: "/leaves",
    });
  });

  it("drops an unknown type, status, and date", () => {
    expect(
      parseLeaveListQuery({
        type: "VACATION",
        status: "MAYBE",
        from: "2026-13-01",
        to: " 2026-12-30 ",
      }),
    ).toMatchObject({
      query: { to: "2026-12-30", page: 1 },
      href: "/leaves?to=2026-12-30",
      redirectHref: "/leaves?to=2026-12-30",
    });
  });

  it("keeps a valid filter and a later page", () => {
    expect(
      parseLeaveListQuery({
        employeeId: "emp_jonah",
        type: "ANNUAL",
        status: "PENDING",
        from: "2026-12-01",
        to: "2026-12-31",
        page: "2",
      }),
    ).toMatchObject({
      query: {
        employeeId: "emp_jonah",
        type: "ANNUAL",
        status: "PENDING",
        from: "2026-12-01",
        to: "2026-12-31",
        page: 2,
      },
      href: "/leaves?employeeId=emp_jonah&type=ANNUAL&status=PENDING&from=2026-12-01&to=2026-12-31&page=2",
      redirectHref: null,
    });
  });

  it("redirects when the same filter is repeated", () => {
    expect(
      parseLeaveListQuery({ status: ["PENDING", "APPROVED"] }),
    ).toMatchObject({
      query: { status: "PENDING", page: 1 },
      redirectHref: "/leaves?status=PENDING",
    });
  });
});
