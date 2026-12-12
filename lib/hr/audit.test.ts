import { describe, expect, it } from "vitest";

import {
  AUDIT_ACTION_LABEL,
  AUDIT_PAGE_SIZE,
  auditListHref,
  buildAuditList,
  type AuditLogRow,
} from "@/lib/hr/audit";

function row(patch: Partial<AuditLogRow> & Pick<AuditLogRow, "id">): AuditLogRow {
  return {
    createdAt: "2026-12-12T14:30:00.000Z",
    action: "CREATE_EMPLOYEE",
    entityType: "Employee",
    entityId: "emp_elena",
    actorName: "Kira Sokolova",
    recordLabel: "Elena Varga",
    ...patch,
  };
}

describe("audit list href", () => {
  it("omits the first page and keeps an entity filter", () => {
    expect(auditListHref({ page: 1 })).toBe("/audit");
    expect(auditListHref({ entityType: "LeaveRequest", page: 2 })).toBe(
      "/audit?entityType=LeaveRequest&page=2",
    );
  });
});

describe("buildAuditList", () => {
  it("shows an English event label, newest first, with a record link", () => {
    const result = buildAuditList(
      [
        row({
          id: "log_old",
          createdAt: "2026-12-11T09:00:00.000Z",
          action: "APPROVE_LEAVE",
          entityType: "LeaveRequest",
          entityId: "leave_1",
          recordLabel: "Elena Varga",
        }),
        row({
          id: "log_new",
          createdAt: "2026-12-12T14:30:00.000Z",
        }),
      ],
      { page: 1 },
    );

    expect(result.pageSize).toBe(AUDIT_PAGE_SIZE);
    expect(result.total).toBe(2);
    expect(result.items.map((item) => item.id)).toEqual(["log_new", "log_old"]);
    expect(result.items[0]).toMatchObject({
      timeLabel: "Dec 12, 2:30 PM",
      event: "Employee created",
      recordLabel: "Elena Varga",
      href: "/employees/emp_elena",
      actorName: "Kira Sokolova",
    });
    expect(result.items[0]?.event).not.toBe("CREATE_EMPLOYEE");
    expect(result.items[1]).toMatchObject({
      event: AUDIT_ACTION_LABEL.APPROVE_LEAVE,
      href: "/leaves/leave_1",
    });
  });

  it("filters by entity type and pages 20 rows", () => {
    const rows = Array.from({ length: 21 }, (_, index) =>
      row({
        id: `log_${String(index).padStart(2, "0")}`,
        createdAt: `2026-12-12T14:${String(index).padStart(2, "0")}:00.000Z`,
        entityType: index === 0 ? "OffboardingRecord" : "Employee",
        entityId: index === 0 ? "off_1" : "emp_elena",
        action: index === 0 ? "COMPLETE_OFFBOARDING" : "CREATE_EMPLOYEE",
      }),
    );

    const employees = buildAuditList(rows, {
      entityType: "Employee",
      page: 1,
    });
    expect(employees.total).toBe(20);
    expect(employees.items).toHaveLength(20);
    expect(employees.items.every((item) => item.href === "/employees/emp_elena")).toBe(
      true,
    );

    const secondPage = buildAuditList(rows, { page: 2 });
    expect(secondPage.total).toBe(21);
    expect(secondPage.items).toEqual([
      expect.objectContaining({
        id: "log_00",
        event: "Offboarding completed",
        href: "/offboarding/off_1",
      }),
    ]);
  });

  it("keeps sign-in on the full list and does not link an unknown record", () => {
    const result = buildAuditList(
      [
        row({
          id: "log_login",
          action: "LOGIN",
          entityType: "User",
          entityId: "user_kira",
          recordLabel: "",
        }),
        row({
          id: "log_bad",
          entityId: "../secret",
          recordLabel: "",
        }),
        row({
          id: "log_enum",
          action: "NOT_AN_ACTION",
        }),
        row({
          id: "log_blank",
          actorName: "  ",
        }),
      ],
      { page: 1 },
    );

    expect(result.total).toBe(2);
    expect(result.items[0]).toMatchObject({
      id: "log_login",
      event: "Signed in",
      recordLabel: "—",
      href: null,
    });
    expect(result.items[1]).toMatchObject({
      id: "log_bad",
      event: "Employee created",
      recordLabel: "Employee",
      href: null,
    });
    expect(result.items.some((item) => item.event === "NOT_AN_ACTION")).toBe(
      false,
    );
  });

  it("orders equal timestamps by id descending", () => {
    const result = buildAuditList(
      [
        row({ id: "log_a" }),
        row({ id: "log_b", action: "UPDATE_EMPLOYEE" }),
      ],
      { page: 1 },
    );

    expect(result.items.map((item) => item.event)).toEqual([
      "Profile updated",
      "Employee created",
    ]);
  });
});
