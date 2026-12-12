import { describe, expect, it } from "vitest";

import { parseAuditApiQuery, parseAuditListQuery } from "@/lib/validators/audit-list";

describe("parseAuditListQuery", () => {
  it("omits an empty filter and the first page", () => {
    expect(parseAuditListQuery({})).toMatchObject({
      query: { page: 1 },
      href: "/audit",
      redirectHref: null,
    });

    expect(
      parseAuditListQuery({
        entityType: "",
        page: "1",
      }),
    ).toMatchObject({
      href: "/audit",
      redirectHref: "/audit",
    });
  });

  it("drops an unknown entity type", () => {
    expect(parseAuditListQuery({ entityType: "User" })).toMatchObject({
      query: { page: 1 },
      href: "/audit",
      redirectHref: "/audit",
    });
  });

  it("keeps a valid entity type and a later page", () => {
    expect(
      parseAuditListQuery({
        entityType: "OffboardingRecord",
        page: "2",
      }),
    ).toMatchObject({
      query: { entityType: "OffboardingRecord", page: 2 },
      href: "/audit?entityType=OffboardingRecord&page=2",
      redirectHref: null,
    });
  });

  it("rejects an unknown entity type and keeps a valid page", () => {
    expect(parseAuditApiQuery(new URLSearchParams("entityType=User")).ok).toBe(
      false,
    );
    expect(
      parseAuditApiQuery(
        new URLSearchParams("entityType=LeaveRequest&page=2"),
      ),
    ).toEqual({
      ok: true,
      query: { entityType: "LeaveRequest", page: 2 },
    });
  });

  it("redirects when the same filter is repeated", () => {
    expect(
      parseAuditListQuery({
        entityType: ["Employee", "LeaveRequest"],
      }),
    ).toMatchObject({
      query: { entityType: "Employee", page: 1 },
      redirectHref: "/audit?entityType=Employee",
    });
  });
});
