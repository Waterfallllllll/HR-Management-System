import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const requireCurrentUser = vi.hoisted(() => vi.fn());
const getDashboard = vi.hoisted(() => vi.fn());
const listAudit = vi.hoisted(() => vi.fn());

vi.mock("@/lib/auth/current-user", () => ({
  requireCurrentUser,
}));

vi.mock("@/lib/hr/dashboard", () => ({
  getDashboard,
}));

vi.mock("@/lib/hr/audit-service", () => ({
  listAudit,
}));

import { GET as getAudit } from "@/app/api/audit/route";
import { GET as getDashboardRoute } from "@/app/api/dashboard/route";
import { hrError } from "@/lib/hr/errors";

const user = {
  id: "actor-kira",
  email: "kira.sokolova@northwind.example",
  name: "Kira Sokolova",
  role: "ADMIN" as const,
};

beforeEach(() => {
  requireCurrentUser.mockReset();
  getDashboard.mockReset();
  listAudit.mockReset();
});

describe("read routes", () => {
  it("returns 401 for the dashboard without a session", async () => {
    requireCurrentUser.mockResolvedValue({
      ok: false,
      error: hrError.UNAUTHORIZED,
    });

    const response = await getDashboardRoute();
    const body = (await response.json()) as { error: { code: string } };

    expect(response.status).toBe(401);
    expect(body.error.code).toBe("UNAUTHORIZED");
    expect(getDashboard).not.toHaveBeenCalled();
  });

  it("returns dashboard data for a signed-in reader", async () => {
    requireCurrentUser.mockResolvedValue({ ok: true, user });
    getDashboard.mockResolvedValue({ headcount: 16 });

    const response = await getDashboardRoute();
    const body = (await response.json()) as { data: { headcount: number } };

    expect(response.status).toBe(200);
    expect(body.data.headcount).toBe(16);
  });

  it("returns 401 for the audit log without a session", async () => {
    requireCurrentUser.mockResolvedValue({
      ok: false,
      error: hrError.UNAUTHORIZED,
    });

    const response = await getAudit(new NextRequest("http://localhost/api/audit"));
    const body = (await response.json()) as { error: { code: string } };

    expect(response.status).toBe(401);
    expect(body.error.code).toBe("UNAUTHORIZED");
    expect(listAudit).not.toHaveBeenCalled();
  });

  it("returns 400 when the audit filter is not a known entity", async () => {
    requireCurrentUser.mockResolvedValue({ ok: true, user });

    const response = await getAudit(
      new NextRequest("http://localhost/api/audit?entityType=Nope"),
    );
    const body = (await response.json()) as { error: { code: string } };

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(listAudit).not.toHaveBeenCalled();
  });
});
