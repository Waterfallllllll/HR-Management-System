import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/prisma", async () => {
  const memory = await import("@/tests/support/memory-prisma");
  return { prisma: memory.prisma };
});

import { createEmployee } from "@/lib/hr/employee-service";
import { hrError } from "@/lib/hr/errors";
import { createLeaveRequest } from "@/lib/hr/leave-service";
import {
  completeOnboarding,
  updateOnboardingTask,
} from "@/lib/hr/onboarding-service";
import {
  cancelOffboarding,
  completeOffboarding,
  createOffboarding,
  updateOffboardingTask,
} from "@/lib/hr/offboarding-service";
import { TERMINATED_PENDING_LEAVE_NOTE } from "@/lib/hr/offboarding-transitions";
import {
  readMemory,
  resetMemory,
  seedDepartment,
  seedEmployee,
  seedHoliday,
  seedLeave,
} from "@/tests/support/memory-prisma";

const actorId = "actor-kira";
const savedResendKey = process.env.RESEND_API_KEY;

beforeEach(() => {
  resetMemory();
  process.env.RESEND_API_KEY = "";
  seedDepartment();
  seedHoliday("2026-12-25", "Company winter day off");
});

afterEach(() => {
  if (savedResendKey === undefined) {
    delete process.env.RESEND_API_KEY;
  } else {
    process.env.RESEND_API_KEY = savedResendKey;
  }
});

describe("employee hiring service", () => {
  it("creates an onboarding employee with six tasks, a 20-day balance, and an audit row", async () => {
    const created = await createEmployee({
      actorId,
      data: {
        firstName: "Mark",
        lastName: "Evans",
        email: "mark.evans@northwind.example",
        phone: null,
        jobTitle: "Support engineer",
        departmentId: "department-eng",
        salary: "88000",
        startDate: "2026-12-26",
      },
    });

    const memory = readMemory();
    expect(memory.employees).toEqual([
      expect.objectContaining({
        id: created.id,
        email: "mark.evans@northwind.example",
        status: "ONBOARDING",
        startDate: "2026-12-26",
      }),
    ]);
    expect(memory.onboardingTasks).toHaveLength(6);
    expect(memory.onboardingTasks.filter((task) => task.required)).toHaveLength(5);
    expect(memory.onboardingTasks.every((task) => task.status === "TODO")).toBe(true);
    expect(memory.balances).toEqual([
      expect.objectContaining({
        employeeId: created.id,
        year: 2026,
        entitledDays: 20,
        usedDays: 0,
        adjustmentDays: 0,
      }),
    ]);
    expect(memory.auditActions).toEqual(["CREATE_EMPLOYEE"]);
  });

  it("rejects a duplicate email without writing a second employee", async () => {
    seedEmployee({
      firstName: "Chloe",
      lastName: "Nguyen",
      email: "chloe.nguyen@northwind.example",
      status: "ONBOARDING",
      startDate: "2026-12-28",
    });

    await expect(
      createEmployee({
        actorId,
        data: {
          firstName: "Chloe",
          lastName: "Nguyen",
          email: "chloe.nguyen@northwind.example",
          phone: null,
          jobTitle: "Support engineer",
          departmentId: "department-eng",
          salary: "88000",
          startDate: "2026-12-28",
        },
      }),
    ).rejects.toMatchObject({ code: hrError.EMAIL_TAKEN.code });

    expect(readMemory().employees).toHaveLength(1);
  });

  it("refuses to skip a required task and activates only after the required tasks are done", async () => {
    const created = await createEmployee({
      actorId,
      data: {
        firstName: "Mark",
        lastName: "Evans",
        email: "mark.evans@northwind.example",
        phone: null,
        jobTitle: "Support engineer",
        departmentId: "department-eng",
        salary: "88000",
        startDate: "2026-12-26",
      },
    });
    const tasks = readMemory().onboardingTasks;
    const contract = tasks.find((task) => task.templateKey === "contract");
    if (!contract) {
      throw new Error("Expected the contract task.");
    }

    await expect(
      updateOnboardingTask({
        actorId,
        taskId: contract.id,
        status: "SKIPPED",
      }),
    ).rejects.toMatchObject({ code: hrError.TASK_REQUIRED.code });
    expect(
      readMemory().onboardingTasks.find((task) => task.id === contract.id)?.status,
    ).toBe("TODO");

    await expect(
      completeOnboarding({ actorId, employeeId: created.id }),
    ).rejects.toMatchObject({ code: hrError.ONBOARDING_INCOMPLETE.code });
    expect(readMemory().employees[0]?.status).toBe("ONBOARDING");

    for (const task of tasks.filter((item) => item.required)) {
      await updateOnboardingTask({
        actorId,
        taskId: task.id,
        status: "DONE",
      });
    }

    const activated = await completeOnboarding({
      actorId,
      employeeId: created.id,
    });

    expect(activated).toEqual({
      id: created.id,
      status: "ACTIVE",
      emailSent: false,
    });
    expect(readMemory().employees[0]?.status).toBe("ACTIVE");
    expect(readMemory().notifications).toEqual([
      { type: "EMPLOYEE_ACTIVATED", status: "SKIPPED" },
    ]);
  });
});

describe("offboarding service", () => {
  it("starts offboarding for an active employee and blocks a new leave request", async () => {
    const employee = seedEmployee({
      firstName: "Oliver",
      lastName: "Grant",
      email: "oliver.grant@northwind.example",
      status: "ACTIVE",
      startDate: "2021-06-01",
      balance: { year: 2026, entitledDays: 20, usedDays: 4, adjustmentDays: 0 },
    });
    seedLeave({
      employeeId: employee.id,
      status: "APPROVED",
      startDate: "2027-01-04",
      endDate: "2027-01-04",
      countedDays: 1,
    });

    const started = await createOffboarding({
      actorId,
      today: "2026-12-12",
      data: {
        employeeId: employee.id,
        terminationDate: "2026-12-19",
        reason: "RESIGNATION",
        reasonNote: null,
      },
    });

    const memory = readMemory();
    expect(memory.employees[0]?.status).toBe("OFFBOARDING");
    expect(memory.offboardingRecords).toEqual([
      expect.objectContaining({
        id: started.id,
        status: "IN_PROGRESS",
        previousEmployeeStatus: "ACTIVE",
        terminationDate: "2026-12-19",
      }),
    ]);
    expect(memory.offboardingTasks).toHaveLength(6);
    expect(
      memory.offboardingTasks.find((task) => task.templateKey === "future-leave")
        ?.description,
    ).toContain("Future approved requests: 1.");
    expect(memory.leaveRequests[0]?.status).toBe("APPROVED");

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
    ).rejects.toMatchObject({ code: hrError.EMPLOYEE_NOT_ACTIVE.code });
    expect(readMemory().leaveRequests).toHaveLength(1);
  });

  it("terminates only after required tasks are done and cancels pending leave without returning used days", async () => {
    const employee = seedEmployee({
      firstName: "Ayla",
      lastName: "Demir",
      email: "ayla.demir@northwind.example",
      status: "ACTIVE",
      startDate: "2020-01-06",
      balance: { year: 2026, entitledDays: 20, usedDays: 4, adjustmentDays: 0 },
    });
    seedLeave({
      employeeId: employee.id,
      status: "APPROVED",
      startDate: "2026-08-03",
      endDate: "2026-08-03",
      countedDays: 1,
    });
    const pending = seedLeave({
      employeeId: employee.id,
      status: "PENDING",
      startDate: "2026-12-14",
      endDate: "2026-12-14",
      countedDays: 1,
    });
    const started = await createOffboarding({
      actorId,
      today: "2026-12-12",
      data: {
        employeeId: employee.id,
        terminationDate: "2026-12-19",
        reason: "RESIGNATION",
        reasonNote: null,
      },
    });

    await expect(
      completeOffboarding({ actorId, offboardingId: started.id }),
    ).rejects.toMatchObject({ code: hrError.OFFBOARDING_INCOMPLETE.code });
    expect(readMemory().employees[0]?.status).toBe("OFFBOARDING");

    for (const task of readMemory().offboardingTasks.filter((item) => item.required)) {
      await updateOffboardingTask({
        actorId,
        taskId: task.id,
        status: "DONE",
      });
    }

    const completed = await completeOffboarding({
      actorId,
      offboardingId: started.id,
    });

    expect(completed.emailSent).toBe(false);
    const memory = readMemory();
    expect(memory.employees[0]).toEqual(
      expect.objectContaining({
        status: "TERMINATED",
        terminationDate: "2026-12-19",
      }),
    );
    expect(memory.offboardingRecords[0]?.status).toBe("COMPLETED");
    expect(memory.leaveRequests.find((leave) => leave.id === pending.id)).toEqual(
      expect.objectContaining({
        status: "CANCELLED",
        decisionNote: TERMINATED_PENDING_LEAVE_NOTE,
      }),
    );
    expect(memory.leaveRequests.find((leave) => leave.status === "APPROVED")).toBeDefined();
    expect(memory.balances[0]?.usedDays).toBe(4);
    expect(memory.notifications).toEqual([
      { type: "OFFBOARDING_COMPLETED", status: "SKIPPED" },
    ]);

    await expect(
      cancelOffboarding({ actorId, offboardingId: started.id }),
    ).rejects.toMatchObject({ code: hrError.INVALID_STATUS.code });
    expect(readMemory().employees[0]?.status).toBe("TERMINATED");
  });

  it("restores the previous status and keeps finished tasks done when the procedure is cancelled", async () => {
    const employee = seedEmployee({
      firstName: "Oliver",
      lastName: "Grant",
      email: "oliver.grant@northwind.example",
      status: "ACTIVE",
      startDate: "2021-06-01",
    });
    const started = await createOffboarding({
      actorId,
      today: "2026-12-12",
      data: {
        employeeId: employee.id,
        terminationDate: "2026-12-19",
        reason: "RESIGNATION",
        reasonNote: null,
      },
    });
    const handover = readMemory().offboardingTasks.find(
      (task) => task.templateKey === "handover",
    );
    if (!handover) {
      throw new Error("Expected the handover task.");
    }

    await updateOffboardingTask({
      actorId,
      taskId: handover.id,
      status: "DONE",
    });
    await cancelOffboarding({ actorId, offboardingId: started.id });

    const memory = readMemory();
    expect(memory.employees[0]?.status).toBe("ACTIVE");
    expect(memory.offboardingRecords[0]?.status).toBe("CANCELLED");
    expect(memory.offboardingTasks.find((task) => task.id === handover.id)?.status).toBe(
      "DONE",
    );
    expect(
      memory.offboardingTasks
        .filter((task) => task.id !== handover.id)
        .every((task) => task.status === "CANCELLED"),
    ).toBe(true);
  });
});
