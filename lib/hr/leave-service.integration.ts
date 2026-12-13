import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/prisma", async () => {
  const memory = await import("@/tests/support/memory-prisma");
  return { prisma: memory.prisma };
});

import { hrError } from "@/lib/hr/errors";
import {
  approveLeaveRequest,
  cancelLeaveRequest,
  createLeaveRequest,
  rejectLeaveRequest,
} from "@/lib/hr/leave-service";
import { isHrServiceError } from "@/lib/hr/service-error";
import {
  readMemory,
  resetMemory,
  seedEmployee,
  seedHoliday,
  seedLeave,
} from "@/tests/support/memory-prisma";

const actorId = "actor-kira";
const savedResendKey = process.env.RESEND_API_KEY;

function companyHolidays(): void {
  seedHoliday("2026-12-25", "Company winter day off");
  seedHoliday("2026-12-26", "Company winter day off");
  seedHoliday("2027-01-01", "Company New Year day off");
}

function elena(usedDays = 5): { id: string } {
  return seedEmployee({
    firstName: "Elena",
    lastName: "Vasquez",
    email: "elena.vasquez@northwind.example",
    status: "ACTIVE",
    startDate: "2022-04-04",
    balance: {
      year: 2026,
      entitledDays: 20,
      usedDays,
      adjustmentDays: 0,
    },
  });
}

beforeEach(() => {
  resetMemory();
  process.env.RESEND_API_KEY = "";
  companyHolidays();
});

afterEach(() => {
  if (savedResendKey === undefined) {
    delete process.env.RESEND_API_KEY;
  } else {
    process.env.RESEND_API_KEY = savedResendKey;
  }
});

describe("leave request service", () => {
  it("stores a pending annual request for 7 counted days and does not spend the balance", async () => {
    const employee = elena(0);

    const created = await createLeaveRequest({
      actorId,
      data: {
        employeeId: employee.id,
        type: "ANNUAL",
        startDate: "2026-12-21",
        endDate: "2026-12-30",
        comment: "",
      },
    });

    const memory = readMemory();
    expect(created.id).toBe(memory.leaveRequests[0]?.id);
    expect(memory.leaveRequests).toEqual([
      expect.objectContaining({
        employeeId: employee.id,
        type: "ANNUAL",
        status: "PENDING",
        countedDays: 7,
      }),
    ]);
    expect(memory.balances[0]).toEqual(
      expect.objectContaining({ usedDays: 0, entitledDays: 20 }),
    );
    expect(memory.auditActions).toEqual(["CREATE_LEAVE"]);
  });

  it("rejects a shared boundary day and keeps a rejected request from blocking the next one", async () => {
    const employee = elena(0);
    seedLeave({
      employeeId: employee.id,
      status: "APPROVED",
      startDate: "2026-12-21",
      endDate: "2026-12-21",
      countedDays: 1,
    });
    seedLeave({
      employeeId: employee.id,
      status: "REJECTED",
      startDate: "2026-12-28",
      endDate: "2026-12-29",
      countedDays: 2,
    });

    await expect(
      createLeaveRequest({
        actorId,
        data: {
          employeeId: employee.id,
          type: "ANNUAL",
          startDate: "2026-12-21",
          endDate: "2026-12-22",
          comment: "",
        },
      }),
    ).rejects.toMatchObject({ code: hrError.LEAVE_OVERLAP.code });

    expect(readMemory().leaveRequests).toHaveLength(2);

    const adjacent = await createLeaveRequest({
      actorId,
      data: {
        employeeId: employee.id,
        type: "ANNUAL",
        startDate: "2026-12-22",
        endDate: "2026-12-22",
        comment: "",
      },
    });

    const saved = readMemory().leaveRequests.find((leave) => leave.id === adjacent.id);
    expect(saved).toEqual(
      expect.objectContaining({ status: "PENDING", countedDays: 1 }),
    );
  });

  it("rejects an annual request when pending days already reserve the balance", async () => {
    const employee = elena(18);
    seedLeave({
      employeeId: employee.id,
      status: "PENDING",
      startDate: "2026-12-01",
      endDate: "2026-12-02",
      countedDays: 2,
    });

    await expect(
      createLeaveRequest({
        actorId,
        data: {
          employeeId: employee.id,
          type: "ANNUAL",
          startDate: "2026-12-14",
          endDate: "2026-12-14",
          comment: "",
        },
      }),
    ).rejects.toMatchObject({ code: hrError.INSUFFICIENT_BALANCE.code });

    expect(readMemory().leaveRequests).toHaveLength(1);
    expect(readMemory().balances[0]?.usedDays).toBe(18);
  });

  it("spends counted days on approval and leaves the balance unchanged on rejection", async () => {
    const employee = elena(5);
    const pending = await createLeaveRequest({
      actorId,
      data: {
        employeeId: employee.id,
        type: "ANNUAL",
        startDate: "2026-12-14",
        endDate: "2026-12-16",
        comment: "",
      },
    });

    expect(readMemory().balances[0]?.usedDays).toBe(5);

    const approved = await approveLeaveRequest({
      actorId,
      leaveRequestId: pending.id,
    });

    expect(approved.emailSent).toBe(false);
    expect(readMemory().leaveRequests[0]).toEqual(
      expect.objectContaining({ status: "APPROVED", countedDays: 3 }),
    );
    expect(readMemory().balances[0]?.usedDays).toBe(8);
    expect(readMemory().notifications).toEqual([
      { type: "LEAVE_APPROVED", status: "SKIPPED" },
    ]);

    const second = await createLeaveRequest({
      actorId,
      data: {
        employeeId: employee.id,
        type: "ANNUAL",
        startDate: "2026-12-17",
        endDate: "2026-12-17",
        comment: "",
      },
    });

    await expect(
      rejectLeaveRequest({
        actorId,
        leaveRequestId: second.id,
        decisionNote: "no",
      }),
    ).rejects.toMatchObject({ code: hrError.VALIDATION_ERROR.code });
    expect(readMemory().leaveRequests.find((leave) => leave.id === second.id)?.status).toBe(
      "PENDING",
    );

    await rejectLeaveRequest({
      actorId,
      leaveRequestId: second.id,
      decisionNote: "Quarter close",
    });

    expect(readMemory().leaveRequests.find((leave) => leave.id === second.id)).toEqual(
      expect.objectContaining({
        status: "REJECTED",
        decisionNote: "Quarter close",
      }),
    );
    expect(readMemory().balances[0]?.usedDays).toBe(8);
  });

  it("returns counted days when an approved annual request is cancelled", async () => {
    const employee = elena(5);
    const pending = await createLeaveRequest({
      actorId,
      data: {
        employeeId: employee.id,
        type: "ANNUAL",
        startDate: "2026-12-14",
        endDate: "2026-12-16",
        comment: "",
      },
    });
    await approveLeaveRequest({ actorId, leaveRequestId: pending.id });

    await cancelLeaveRequest({ actorId, leaveRequestId: pending.id });

    expect(readMemory().leaveRequests[0]?.status).toBe("CANCELLED");
    expect(readMemory().balances[0]?.usedDays).toBe(5);
  });

  it("stops a cancellation that would drive used days below the request", async () => {
    const employee = elena(1);
    const leave = seedLeave({
      employeeId: employee.id,
      status: "APPROVED",
      startDate: "2026-08-03",
      endDate: "2026-08-03",
      countedDays: 5,
    });

    await expect(
      cancelLeaveRequest({ actorId, leaveRequestId: leave.id }),
    ).rejects.toSatisfy((error: unknown) => {
      return isHrServiceError(error) && error.code === hrError.BALANCE_CORRUPT.code;
    });

    expect(readMemory().leaveRequests[0]?.status).toBe("APPROVED");
    expect(readMemory().balances[0]?.usedDays).toBe(1);
  });
});
