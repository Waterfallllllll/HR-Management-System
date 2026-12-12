import type { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/db/prisma";
import { writeAuditLog } from "@/lib/hr/audit";
import { calendarDate, isoFromDate } from "@/lib/hr/calendar-date";
import { isIsoDate, shiftIsoYears } from "@/lib/hr/dates";
import {
  requiredTaskCounts,
  type LeaveType,
  type TaskStatus,
} from "@/lib/hr/employee-card";
import type { EmployeeStatus } from "@/lib/hr/employees";
import { hrError } from "@/lib/hr/errors";
import {
  deliverNotification,
  queueOffboardingCompleted,
} from "@/lib/hr/notifications";
import {
  OFFBOARDING_PAGE_SIZE,
  offboardingListWindow,
  type OffboardingEmployeeOption,
  type OffboardingFutureLeave,
  type OffboardingListItem,
  type OffboardingListQuery,
  type OffboardingListResult,
  type OffboardingRecordCard,
  type OffboardingTaskView,
} from "@/lib/hr/offboarding";
import {
  TERMINATED_PENDING_LEAVE_NOTE,
  cancelOffboardingGuard,
  completeOffboardingGuard,
  offboardingTaskTransitionError,
} from "@/lib/hr/offboarding-transitions";
import { HrServiceError } from "@/lib/hr/service-error";
import {
  OFFBOARDING_TEMPLATE,
  futureLeaveTaskDescription,
} from "@/lib/hr/templates";
import {
  offboardingFieldMessage,
  type OffboardingFormData,
} from "@/lib/validators/offboarding";

const REST_STATUSES = ["COMPLETED", "CANCELLED"] as const;

function employeeName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`;
}

function assertToday(today: string): void {
  if (!isIsoDate(today)) {
    throw new Error("Expected an ISO date.");
  }
}

function toFutureLeave(leave: {
  id: string;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
}): OffboardingFutureLeave {
  return {
    id: leave.id,
    type: leave.type,
    startDate: isoFromDate(leave.startDate),
    endDate: isoFromDate(leave.endDate),
  };
}

function storedNote(
  reason: OffboardingFormData["reason"],
  note: string | null,
): string | null {
  const trimmed = note?.trim() ?? "";

  if (trimmed.length > 500) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      reasonNote: [offboardingFieldMessage.commentLong],
    });
  }

  if (reason === "OTHER" && trimmed.length < 3) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      reasonNote: [offboardingFieldMessage.commentRequired],
    });
  }

  return trimmed === "" ? null : trimmed;
}

function assertTerminationDate(
  terminationDate: string,
  employmentStart: string,
  today: string,
): void {
  if (!isIsoDate(terminationDate)) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      terminationDate: [offboardingFieldMessage.terminationDate],
    });
  }

  if (terminationDate < employmentStart) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      terminationDate: [offboardingFieldMessage.terminationBeforeStart],
    });
  }

  const maxDate = shiftIsoYears(today, 1);
  if (terminationDate > maxDate) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      terminationDate: [offboardingFieldMessage.terminationTooFar(maxDate)],
    });
  }
}

async function lockInProgress(
  tx: Prisma.TransactionClient,
  offboardingId: string,
): Promise<void> {
  const locked = await tx.offboardingRecord.updateMany({
    where: { id: offboardingId, status: "IN_PROGRESS" },
    data: { updatedAt: new Date() },
  });

  if (locked.count === 1) {
    return;
  }

  const existing = await tx.offboardingRecord.findUnique({
    where: { id: offboardingId },
    select: { id: true },
  });

  if (!existing) {
    throw new HrServiceError(hrError.NOT_FOUND);
  }

  throw new HrServiceError(hrError.INVALID_STATUS);
}

async function futureApprovedLeaves(
  db: Prisma.TransactionClient | typeof prisma,
  employeeId: string,
  today: string,
): Promise<OffboardingFutureLeave[]> {
  const leaves = await db.leaveRequest.findMany({
    where: {
      employeeId,
      status: "APPROVED",
      startDate: { gte: calendarDate(today) },
    },
    orderBy: [{ startDate: "asc" }, { id: "asc" }],
    select: { id: true, type: true, startDate: true, endDate: true },
  });

  return leaves.map(toFutureLeave);
}

function toTaskView(task: {
  id: string;
  templateKey: string;
  sortOrder: number;
  title: string;
  description: string;
  assignee: OffboardingTaskView["owner"];
  required: boolean;
  status: TaskStatus;
}): OffboardingTaskView {
  return {
    id: task.id,
    templateKey: task.templateKey,
    sortOrder: task.sortOrder,
    title: task.title,
    description: task.description,
    owner: task.assignee,
    required: task.required,
    status: task.status,
    dueDate: null,
  };
}

function toListItem(row: {
  id: string;
  terminationDate: Date;
  reason: OffboardingListItem["reason"];
  status: OffboardingListItem["status"];
  employee: { firstName: string; lastName: string };
  tasks: { required: boolean; status: TaskStatus }[];
}): OffboardingListItem {
  const progress = requiredTaskCounts(row.tasks);

  return {
    id: row.id,
    employeeName: employeeName(row.employee.firstName, row.employee.lastName),
    terminationDate: isoFromDate(row.terminationDate),
    reason: row.reason,
    requiredDone: progress.done,
    requiredTotal: progress.total,
    status: row.status,
  };
}

const listInclude = {
  employee: { select: { firstName: true, lastName: true } },
  tasks: { select: { required: true, status: true } },
} as const;

export async function listOffboardingEmployees(
  today: string,
): Promise<OffboardingEmployeeOption[]> {
  assertToday(today);

  const employees = await prisma.employee.findMany({
    where: {
      status: { in: ["ACTIVE", "ONBOARDING"] },
      offboardings: { none: { status: "IN_PROGRESS" } },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      startDate: true,
      status: true,
      leaveRequests: {
        where: {
          status: "APPROVED",
          startDate: { gte: calendarDate(today) },
        },
        orderBy: [{ startDate: "asc" }, { id: "asc" }],
        select: { id: true, type: true, startDate: true, endDate: true },
      },
    },
  });

  return employees.flatMap((employee) => {
    if (employee.status !== "ACTIVE" && employee.status !== "ONBOARDING") {
      return [];
    }

    return [
      {
        id: employee.id,
        name: employeeName(employee.firstName, employee.lastName),
        startDate: isoFromDate(employee.startDate),
        status: employee.status,
        futureApprovedLeaves: employee.leaveRequests.map(toFutureLeave),
      },
    ];
  });
}

export async function listOffboarding(
  query: OffboardingListQuery,
): Promise<OffboardingListResult> {
  const inProgressWhere =
    query.status === undefined || query.status === "IN_PROGRESS"
      ? { status: "IN_PROGRESS" as const }
      : null;
  const restWhere =
    query.status === "IN_PROGRESS"
      ? null
      : query.status === undefined
        ? { status: { in: [...REST_STATUSES] } }
        : { status: query.status };

  const [inProgressTotal, restTotal] = await Promise.all([
    inProgressWhere
      ? prisma.offboardingRecord.count({ where: inProgressWhere })
      : Promise.resolve(0),
    restWhere
      ? prisma.offboardingRecord.count({ where: restWhere })
      : Promise.resolve(0),
  ]);

  const window = offboardingListWindow(
    inProgressTotal,
    query.page,
    OFFBOARDING_PAGE_SIZE,
  );

  const [openRows, restRows] = await Promise.all([
    inProgressWhere && window.inProgressTake > 0
      ? prisma.offboardingRecord.findMany({
          where: inProgressWhere,
          include: listInclude,
          orderBy: [{ terminationDate: "asc" }, { id: "asc" }],
          skip: window.inProgressSkip,
          take: window.inProgressTake,
        })
      : Promise.resolve([]),
    restWhere && window.restTake > 0
      ? prisma.offboardingRecord.findMany({
          where: restWhere,
          include: listInclude,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: window.restSkip,
          take: window.restTake,
        })
      : Promise.resolve([]),
  ]);

  return {
    items: [...openRows, ...restRows].map(toListItem),
    page: query.page,
    pageSize: OFFBOARDING_PAGE_SIZE,
    total: inProgressTotal + restTotal,
  };
}

export async function getOffboardingRecord(
  id: string,
  today: string,
): Promise<OffboardingRecordCard | null> {
  assertToday(today);

  const record = await prisma.offboardingRecord.findUnique({
    where: { id },
    include: {
      employee: { select: { firstName: true, lastName: true } },
      tasks: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!record) {
    return null;
  }

  return {
    id: record.id,
    employeeId: record.employeeId,
    employeeName: employeeName(
      record.employee.firstName,
      record.employee.lastName,
    ),
    terminationDate: isoFromDate(record.terminationDate),
    reason: record.reason,
    reasonNote: record.reasonNote,
    status: record.status,
    tasks: record.tasks.map(toTaskView),
    futureApprovedLeaves: await futureApprovedLeaves(
      prisma,
      record.employeeId,
      today,
    ),
  };
}

export async function createOffboarding(input: {
  actorId: string;
  today: string;
  data: OffboardingFormData;
}): Promise<{ id: string; employeeId: string }> {
  assertToday(input.today);
  const note = storedNote(input.data.reason, input.data.reasonNote);

  const created = await prisma.$transaction(async (tx) => {
    const employee = await tx.employee.findUnique({
      where: { id: input.data.employeeId },
      select: {
        id: true,
        status: true,
        startDate: true,
        firstName: true,
        lastName: true,
      },
    });

    if (!employee) {
      throw new HrServiceError(hrError.NOT_FOUND);
    }

    if (employee.status !== "ACTIVE" && employee.status !== "ONBOARDING") {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const employmentStart = isoFromDate(employee.startDate);
    assertTerminationDate(
      input.data.terminationDate,
      employmentStart,
      input.today,
    );

    const moved = await tx.employee.updateMany({
      where: {
        id: employee.id,
        status: { in: ["ACTIVE", "ONBOARDING"] },
      },
      data: { status: "OFFBOARDING" },
    });

    if (moved.count !== 1) {
      const open = await tx.offboardingRecord.findFirst({
        where: { employeeId: employee.id, status: "IN_PROGRESS" },
        select: { id: true },
      });
      throw new HrServiceError(
        open ? hrError.OFFBOARDING_ALREADY_OPEN : hrError.INVALID_STATUS,
      );
    }

    const open = await tx.offboardingRecord.findFirst({
      where: { employeeId: employee.id, status: "IN_PROGRESS" },
      select: { id: true },
    });

    if (open) {
      throw new HrServiceError(hrError.OFFBOARDING_ALREADY_OPEN);
    }

    const futureCount = await tx.leaveRequest.count({
      where: {
        employeeId: employee.id,
        status: "APPROVED",
        startDate: { gte: calendarDate(input.today) },
      },
    });

    const record = await tx.offboardingRecord.create({
      data: {
        employeeId: employee.id,
        initiatedById: input.actorId,
        terminationDate: calendarDate(input.data.terminationDate),
        reason: input.data.reason,
        reasonNote: note,
        previousEmployeeStatus: employee.status,
        status: "IN_PROGRESS",
        tasks: {
          create: OFFBOARDING_TEMPLATE.map((task) => ({
            templateKey: task.key,
            title: task.title,
            description:
              task.key === "future-leave"
                ? futureLeaveTaskDescription(futureCount)
                : task.description,
            assignee: task.assignee,
            required: task.required,
            sortOrder: task.sortOrder,
            status: "TODO",
          })),
        },
      },
      select: { id: true },
    });

    const name = employeeName(employee.firstName, employee.lastName);
    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "CREATE_OFFBOARDING",
      entityType: "OffboardingRecord",
      entityId: record.id,
      summary: `Started offboarding for ${name}.`,
      metadata: {
        employeeId: employee.id,
        terminationDate: input.data.terminationDate,
        reason: input.data.reason,
        previousEmployeeStatus: employee.status,
      },
    });

    return { id: record.id, employeeId: employee.id };
  });

  return created;
}

export async function updateOffboardingTask(input: {
  actorId: string;
  taskId: string;
  status: TaskStatus;
}): Promise<{
  id: string;
  status: TaskStatus;
  offboardingId: string;
  employeeId: string;
}> {
  return prisma.$transaction(async (tx) => {
    const located = await tx.offboardingTask.findUnique({
      where: { id: input.taskId },
      select: { id: true, offboardingId: true },
    });

    if (!located) {
      throw new HrServiceError(hrError.NOT_FOUND);
    }

    await lockInProgress(tx, located.offboardingId);

    const task = await tx.offboardingTask.findUnique({
      where: { id: located.id },
      include: {
        offboarding: {
          select: { id: true, employeeId: true, status: true },
        },
      },
    });

    if (!task || task.offboarding.status !== "IN_PROGRESS") {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const transitionError = offboardingTaskTransitionError(
      task.status,
      input.status,
      task.required,
    );

    if (transitionError) {
      throw new HrServiceError(transitionError);
    }

    const completed = input.status === "DONE";
    const updated = await tx.offboardingTask.updateMany({
      where: { id: task.id, status: task.status },
      data: {
        status: input.status,
        completedAt: completed ? new Date() : null,
        completedById: completed ? input.actorId : null,
      },
    });

    if (updated.count !== 1) {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "UPDATE_OFFBOARDING_TASK",
      entityType: "OffboardingRecord",
      entityId: task.offboarding.id,
      summary: `Updated offboarding task "${task.title}" to ${input.status}.`,
      metadata: {
        taskId: task.id,
        templateKey: task.templateKey,
        employeeId: task.offboarding.employeeId,
        previousStatus: task.status,
        status: input.status,
      },
    });

    return {
      id: task.id,
      status: input.status,
      offboardingId: task.offboarding.id,
      employeeId: task.offboarding.employeeId,
    };
  });
}

export async function completeOffboarding(input: {
  actorId: string;
  offboardingId: string;
}): Promise<{
  id: string;
  employeeId: string;
  status: "COMPLETED";
  emailSent: boolean;
}> {
  const completedRecord = await prisma.$transaction(async (tx) => {
    const existing = await tx.offboardingRecord.findUnique({
      where: { id: input.offboardingId },
      select: { id: true },
    });

    if (!existing) {
      throw new HrServiceError(hrError.NOT_FOUND);
    }

    await lockInProgress(tx, existing.id);

    const record = await tx.offboardingRecord.findUnique({
      where: { id: existing.id },
      include: {
        tasks: { select: { required: true, status: true } },
        employee: {
          select: {
            id: true,
            status: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!record || record.status !== "IN_PROGRESS") {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const guard = completeOffboardingGuard(record.status, record.tasks);
    if (guard) {
      throw new HrServiceError(guard);
    }

    if (record.employee.status !== "OFFBOARDING") {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const now = new Date();
    const terminated = await tx.employee.updateMany({
      where: { id: record.employee.id, status: "OFFBOARDING" },
      data: {
        status: "TERMINATED",
        terminationDate: record.terminationDate,
      },
    });

    if (terminated.count !== 1) {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const completed = await tx.offboardingRecord.updateMany({
      where: { id: record.id, status: "IN_PROGRESS" },
      data: { status: "COMPLETED", completedAt: now },
    });

    if (completed.count !== 1) {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    await tx.leaveRequest.updateMany({
      where: { employeeId: record.employee.id, status: "PENDING" },
      data: {
        status: "CANCELLED",
        decisionNote: TERMINATED_PENDING_LEAVE_NOTE,
        decidedById: input.actorId,
        decidedAt: now,
      },
    });

    const name = employeeName(
      record.employee.firstName,
      record.employee.lastName,
    );
    const terminationDate = isoFromDate(record.terminationDate);

    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "COMPLETE_OFFBOARDING",
      entityType: "OffboardingRecord",
      entityId: record.id,
      summary: `Completed offboarding for ${name}.`,
      metadata: {
        employeeId: record.employee.id,
        terminationDate,
      },
    });

    const notification = await queueOffboardingCompleted(tx, {
      offboardingId: record.id,
      employeeId: record.employee.id,
      email: record.employee.email,
      terminationDate,
    });

    return {
      id: record.id,
      employeeId: record.employee.id,
      notificationId: notification.id,
    };
  });

  const delivery = await deliverNotification(completedRecord.notificationId);

  return {
    id: completedRecord.id,
    employeeId: completedRecord.employeeId,
    status: "COMPLETED",
    emailSent: delivery.status === "SENT",
  };
}

function restoredStatus(
  status: EmployeeStatus,
): "ACTIVE" | "ONBOARDING" | null {
  if (status === "ACTIVE" || status === "ONBOARDING") {
    return status;
  }

  return null;
}

export async function cancelOffboarding(input: {
  actorId: string;
  offboardingId: string;
}): Promise<{ id: string; employeeId: string; status: "CANCELLED" }> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.offboardingRecord.findUnique({
      where: { id: input.offboardingId },
      select: { id: true },
    });

    if (!existing) {
      throw new HrServiceError(hrError.NOT_FOUND);
    }

    await lockInProgress(tx, existing.id);

    const record = await tx.offboardingRecord.findUnique({
      where: { id: existing.id },
      include: {
        employee: {
          select: {
            id: true,
            status: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!record) {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const guard = cancelOffboardingGuard(record.status);
    if (guard) {
      throw new HrServiceError(guard);
    }

    const previous = restoredStatus(record.previousEmployeeStatus);
    if (!previous || record.employee.status !== "OFFBOARDING") {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const now = new Date();
    const cancelled = await tx.offboardingRecord.updateMany({
      where: { id: record.id, status: "IN_PROGRESS" },
      data: { status: "CANCELLED", cancelledAt: now },
    });

    if (cancelled.count !== 1) {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const restored = await tx.employee.updateMany({
      where: { id: record.employee.id, status: "OFFBOARDING" },
      data: { status: previous },
    });

    if (restored.count !== 1) {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    await tx.offboardingTask.updateMany({
      where: { offboardingId: record.id, status: { not: "DONE" } },
      data: { status: "CANCELLED" },
    });

    const name = employeeName(
      record.employee.firstName,
      record.employee.lastName,
    );
    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "CANCEL_OFFBOARDING",
      entityType: "OffboardingRecord",
      entityId: record.id,
      summary: `Cancelled offboarding for ${name}.`,
      metadata: {
        employeeId: record.employee.id,
        restoredStatus: previous,
      },
    });

    return {
      id: record.id,
      employeeId: record.employee.id,
      status: "CANCELLED" as const,
    };
  });
}
