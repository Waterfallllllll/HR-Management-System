import { describe, expect, it } from "vitest";

import { parseOffboardingListQuery } from "@/lib/validators/offboarding-list";

describe("parseOffboardingListQuery", () => {
  it("omits an empty filter and the first page", () => {
    expect(parseOffboardingListQuery({})).toMatchObject({
      query: { page: 1 },
      href: "/offboarding",
      redirectHref: null,
    });

    expect(
      parseOffboardingListQuery({
        status: "",
        page: "1",
      }),
    ).toMatchObject({
      href: "/offboarding",
      redirectHref: "/offboarding",
    });
  });

  it("drops an unknown status", () => {
    expect(parseOffboardingListQuery({ status: "OPEN" })).toMatchObject({
      query: { page: 1 },
      href: "/offboarding",
      redirectHref: "/offboarding",
    });
  });

  it("keeps a valid status and a later page", () => {
    expect(
      parseOffboardingListQuery({
        status: "IN_PROGRESS",
        page: "2",
      }),
    ).toMatchObject({
      query: { status: "IN_PROGRESS", page: 2 },
      href: "/offboarding?status=IN_PROGRESS&page=2",
      redirectHref: null,
    });
  });

  it("redirects when the same filter is repeated", () => {
    expect(
      parseOffboardingListQuery({
        status: ["COMPLETED", "CANCELLED"],
      }),
    ).toMatchObject({
      query: { status: "COMPLETED", page: 1 },
      redirectHref: "/offboarding?status=COMPLETED",
    });
  });
});
