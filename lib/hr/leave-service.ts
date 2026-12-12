import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/db/prisma";
import { writeAuditLog } from "@/lib/hr/audit";
import { calendarDate, isoFromDate, leaveYearFromIso } from "@/lib/hr/calendar-date";
import { addIsoDays, isIsoDate } from "@/lib/hr/dates";
import { annualAvailableDays } from "@/lib/hr/employee-card";
import type { LeaveStatus, LeaveType } from "@/lib/hr/employee-card";
import { hrError } from "@/lib/hr/errors";
import {
  buildLeaveCalendar,
  isYearMonth,
  shiftYearMonth,
  type LeaveCalendarMonth,
} from "@/lib/hr/leave-calendar";
import { countLeaveDays } from "@/lib/hr/leave-days";
import type { LeaveRequestCard } from "@/lib/hr/leave-request";
import {
  LEAVE_PAGE_SIZE,
  type LeaveEmployeeOption,
  type LeaveListItem,
  type LeaveListQuery,
  type LeaveListResult,
} from "@/lib/hr/leaves";
import {
  deliverNotification,
  queueLeaveApproved,
  queueLeaveRejected,
} from "@/lib/hr/notifications";
import { blockingOverlaps } from "@/lib/hr/overlap";
import { ANNUAL_ENTITLED_DAYS } from "@/lib/hr/policy";
import { HrServiceError } from "@/lib/hr/service-error";
import { leaveDecisionMessage } from "@/lib/validators/leave-decision";
import { leaveFieldMessage } from "@/lib/validators/leave";
import type { LeaveFormData } from "@/lib/validators/leave";

const BLOCKING_STATUSES = ["PENDING", "APPROVED"] as const;

function employeeName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`;
}

function storedComment(comment: string): string | null {
  const trimmed = comment.trim();
  return trimmed === "" ? null : trimmed;
}

function toEmployeeOption(employee: {
  id: string;
  firstName: string;
  lastName: string;
  startDate: Date;
}): LeaveEmployeeOption {
  return {
    id: employee.id,
    name: employeeName(employee.firstName, employee.lastName),
    startDate: isoFromDate(employee.startDate),
  };
}

async function holidayDates(
  db: Prisma.TransactionClient,
): Promise<string[]> {
  const holidays = await db.holiday.findMany({
    orderBy: { date: "asc" },
    select: { date: true },
  });

  return holidays.map((holiday) => isoFromDate(holiday.date));
}

export async function listHolidayDates(): Promise<string[]> {
  const holidays = await prisma.holiday.findMany({
    orderBy: { date: "asc" },
    select: { date: true },
  });

  return holidays.map((holiday) => isoFromDate(holiday.date));
}

export async function listActiveEmployees(): Promise<LeaveEmployeeOption[]> {
  const employees = await prisma.employee.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: { id: true, firstName: true, lastName: true, startDate: true },
  });

  return employees.map(toEmployeeOption);
}

async function listFilterEmployees(): Promise<LeaveEmployeeOption[]> {
  const employees = await prisma.employee.findMany({
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: { id: true, firstName: true, lastName: true, startDate: true },
  });

  return employees.map(toEmployeeOption);
}

export async function listLeaves(query: LeaveListQuery): Promise<LeaveListResult> {
  const where: Prisma.LeaveRequestWhereInput = {};

  if (query.employeeId) {
    where.employeeId = query.employeeId;
  }

  if (query.type) {
    where.type = query.type;
  }

  if (query.status) {
    where.status = query.status;
  }

  const overlap: Prisma.LeaveRequestWhereInput[] = [];
  if (query.from) {
    overlap.push({ endDate: { gte: calendarDate(query.from) } });
  }
  if (query.to) {
    overlap.push({ startDate: { lte: calendarDate(query.to) } });
  }
  if (overlap.length > 0) {
    where.AND = overlap;
  }

  const [total, rows, employees] = await Promise.all([
    prisma.leaveRequest.count({ where }),
    prisma.leaveRequest.findMany({
      where,
      include: {
        employee: { select: { firstName: true, lastName: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * LEAVE_PAGE_SIZE,
      take: LEAVE_PAGE_SIZE,
    }),
    listFilterEmployees(),
  ]);

  const items: LeaveListItem[] = rows.map((row) => ({
    id: row.id,
    employeeName: employeeName(row.employee.firstName, row.employee.lastName),
    type: row.type,
    startDate: isoFromDate(row.startDate),
    endDate: isoFromDate(row.endDate),
    countedDays: row.countedDays,
    status: row.status,
    createdOn: isoFromDate(row.createdAt),
  }));

  return {
    items,
    employees,
    page: query.page,
    pageSize: LEAVE_PAGE_SIZE,
    total,
  };
}

export async function getLeaveRequest(id: string): Promise<LeaveRequestCard | null> {
  const request = await prisma.leaveRequest.findUnique({
    where: { id },
    include: {
      employee: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          status: true,
        },
      },
      decidedBy: { select: { name: true } },
    },
  });

  if (!request) {
    return null;
  }

  return {
    id: request.id,
    employeeId: request.employee.id,
    employeeName: employeeName(
      request.employee.firstName,
      request.employee.lastName,
    ),
    employeeStatus: request.employee.status,
    type: request.type,
    startDate: isoFromDate(request.startDate),
    endDate: isoFromDate(request.endDate),
    countedDays: request.countedDays,
    comment: request.comment,
    status: request.status,
    decisionNote: request.decisionNote,
    decidedByName: request.decidedBy?.name ?? null,
    decidedAt: request.decidedAt ? request.decidedAt.toISOString() : null,
  };
}

export async function loadLeaveCalendar(month: string): Promise<LeaveCalendarMonth> {
  if (!isYearMonth(month)) {
    throw new Error("Expected a year-month.");
  }

  const start = `${month}-01`;
  const end = addIsoDays(`${shiftYearMonth(month, 1)}-01`, -1);
  const rangeStart = calendarDate(start);
  const rangeEnd = calendarDate(end);

  const [holidays, leaves] = await Promise.all([
    prisma.holiday.findMany({
      where: { date: { gte: rangeStart, lte: rangeEnd } },
      orderBy: { date: "asc" },
      select: { date: true, name: true },
    }),
    prisma.leaveRequest.findMany({
      where: {
        status: { in: [...BLOCKING_STATUSES] },
        startDate: { lte: rangeEnd },
        endDate: { gte: rangeStart },
      },
      include: {
        employee: { select: { firstName: true, lastName: true } },
      },
    }),
  ]);

  return buildLeaveCalendar(
    month,
    leaves.map((leave) => ({
      id: leave.id,
      employeeName: employeeName(leave.employee.firstName, leave.employee.lastName),
      status: leave.status,
      type: leave.type,
      startDate: isoFromDate(leave.startDate),
      endDate: isoFromDate(leave.endDate),
    })),
    holidays.map((holiday) => ({
      date: isoFromDate(holiday.date),
      name: holiday.name,
    })),
  );
}

async function ensureAnnualBalance(
  tx: Prisma.TransactionClient,
  employeeId: string,
  year: number,
) {
  const existing = await tx.leaveBalance.findUnique({
    where: {
      employeeId_year_leaveType: {
        employeeId,
        year,
        leaveType: "ANNUAL",
      },
    },
  });

  if (existing) {
    return existing;
  }

  return tx.leaveBalance.create({
    data: {
      employeeId,
      year,
      leaveType: "ANNUAL",
      entitledDays: ANNUAL_ENTITLED_DAYS,
      usedDays: 0,
      adjustmentDays: 0,
    },
  });
}

async function pendingAnnualDays(
  tx: Prisma.TransactionClient,
  employeeId: string,
  year: number,
): Promise<number> {
  const aggregate = await tx.leaveRequest.aggregate({
    where: {
      employeeId,
      type: "ANNUAL",
      status: "PENDING",
      startDate: {
        gte: calendarDate(`${year}-01-01`),
        lte: calendarDate(`${year}-12-31`),
      },
    },
    _sum: { countedDays: true },
  });

  return aggregate._sum.countedDays ?? 0;
}

async function assertNoOverlap(
  tx: Prisma.TransactionClient,
  employeeId: string,
  startDate: string,
  endDate: string,
  ignoreId?: string,
): Promise<void> {
  const rows = await tx.leaveRequest.findMany({
    where: {
      employeeId,
      status: { in: [...BLOCKING_STATUSES] },
    },
    select: { id: true, startDate: true, endDate: true, status: true },
  });

  const overlaps = blockingOverlaps(
    { startDate, endDate },
    rows.map((row) => ({
      id: row.id,
      startDate: isoFromDate(row.startDate),
      endDate: isoFromDate(row.endDate),
      status: row.status,
    })),
    ignoreId,
  );

  if (overlaps.length > 0) {
    throw new HrServiceError(hrError.LEAVE_OVERLAP);
  }
}

function assertComment(type: LeaveType, comment: string): string | null {
  const trimmed = comment.trim();

  if (trimmed.length > 500) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      comment: [leaveFieldMessage.commentLong],
    });
  }

  if (type === "OTHER" && trimmed.length < 3) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      comment: [leaveFieldMessage.commentRequired],
    });
  }

  return storedComment(trimmed);
}

export async function createLeaveRequest(input: {
  actorId: string;
  data: LeaveFormData;
}): Promise<{ id: string; employeeId: string }> {
  const { startDate, endDate, type } = input.data;

  return prisma.$transaction(async (tx) => {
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

    if (employee.status !== "ACTIVE") {
      throw new HrServiceError(hrError.EMPLOYEE_NOT_ACTIVE);
    }

    if (!isIsoDate(startDate) || !isIsoDate(endDate)) {
      throw new HrServiceError(hrError.VALIDATION_ERROR, {
        startDate: [leaveFieldMessage.startDate],
        endDate: [leaveFieldMessage.endDate],
      });
    }

    if (endDate < startDate) {
      throw new HrServiceError(hrError.INVALID_DATE_RANGE, {
        endDate: [hrError.INVALID_DATE_RANGE.message],
      });
    }

    if (leaveYearFromIso(startDate) !== leaveYearFromIso(endDate)) {
      throw new HrServiceError(hrError.LEAVE_CROSSES_YEAR, {
        endDate: [hrError.LEAVE_CROSSES_YEAR.message],
      });
    }

    if (startDate < isoFromDate(employee.startDate)) {
      throw new HrServiceError(hrError.VALIDATION_ERROR, {
        startDate: [leaveFieldMessage.beforeEmployment],
      });
    }

    const holidays = await holidayDates(tx);
    const countedDays = countLeaveDays(startDate, endDate, type, holidays);

    if (countedDays < 1) {
      throw new HrServiceError(hrError.ZERO_LEAVE_DAYS, {
        endDate: [hrError.ZERO_LEAVE_DAYS.message],
      });
    }

    const comment = assertComment(type, input.data.comment);
    await assertNoOverlap(tx, employee.id, startDate, endDate);

    if (type === "ANNUAL") {
      const year = leaveYearFromIso(startDate);
      const balance = await ensureAnnualBalance(tx, employee.id, year);
      const reserved = await pendingAnnualDays(tx, employee.id, year);
      const available = annualAvailableDays({
        year,
        entitledDays: balance.entitledDays,
        adjustmentDays: balance.adjustmentDays,
        usedDays: balance.usedDays,
      });

      if (countedDays > available - reserved) {
        throw new HrServiceError(hrError.INSUFFICIENT_BALANCE);
      }
    }

    const name = employeeName(employee.firstName, employee.lastName);
    const created = await tx.leaveRequest.create({
      data: {
        employeeId: employee.id,
        type,
        startDate: calendarDate(startDate),
        endDate: calendarDate(endDate),
        countedDays,
        comment,
        status: "PENDING",
      },
      select: { id: true, employeeId: true },
    });

    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "CREATE_LEAVE",
      entityType: "LeaveRequest",
      entityId: created.id,
      summary: `Created leave request for ${name}.`,
      metadata: {
        employeeId: employee.id,
        type,
        startDate,
        endDate,
        countedDays,
        status: "PENDING",
      },
    });

    return created;
  });
}

type OpenLeave = {
  id: string;
  type: LeaveType;
  status: LeaveStatus;
  startDate: Date;
  endDate: Date;
  countedDays: number;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    status: "ONBOARDING" | "ACTIVE" | "OFFBOARDING" | "TERMINATED";
  };
};

async function readLeaveForDecision(
  tx: Prisma.TransactionClient,
  leaveRequestId: string,
): Promise<OpenLeave> {
  const request = await tx.leaveRequest.findUnique({
    where: { id: leaveRequestId },
    select: {
      id: true,
      type: true,
      status: true,
      startDate: true,
      endDate: true,
      countedDays: true,
      employee: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          status: true,
        },
      },
    },
  });

  if (!request) {
    throw new HrServiceError(hrError.NOT_FOUND);
  }

  return request;
}

function requirePending(status: LeaveStatus): void {
  if (status !== "PENDING") {
    throw new HrServiceError(hrError.INVALID_STATUS);
  }
}

export async function approveLeaveRequest(input: {
  actorId: string;
  leaveRequestId: string;
}): Promise<{ id: string; employeeId: string; emailSent: boolean }> {
  const notification = await prisma.$transaction(async (tx) => {
    const request = await readLeaveForDecision(tx, input.leaveRequestId);
    requirePending(request.status);

    if (request.employee.status !== "ACTIVE") {
      throw new HrServiceError(hrError.EMPLOYEE_NOT_ACTIVE);
    }

    const startDate = isoFromDate(request.startDate);
    const endDate = isoFromDate(request.endDate);
    await assertNoOverlap(tx, request.employee.id, startDate, endDate, request.id);

    if (request.type === "ANNUAL") {
      const year = leaveYearFromIso(startDate);
      const balance = await ensureAnnualBalance(tx, request.employee.id, year);
      const available = annualAvailableDays({
        year,
        entitledDays: balance.entitledDays,
        adjustmentDays: balance.adjustmentDays,
        usedDays: balance.usedDays,
      });

      if (request.countedDays > available) {
        throw new HrServiceError(hrError.INSUFFICIENT_BALANCE);
      }

      await tx.leaveBalance.update({
        where: { id: balance.id },
        data: { usedDays: { increment: request.countedDays } },
      });
    }

    const decided = await tx.leaveRequest.updateMany({
      where: { id: request.id, status: "PENDING" },
      data: {
        status: "APPROVED",
        decidedById: input.actorId,
        decidedAt: new Date(),
      },
    });

    if (decided.count !== 1) {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const name = employeeName(request.employee.firstName, request.employee.lastName);
    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "APPROVE_LEAVE",
      entityType: "LeaveRequest",
      entityId: request.id,
      summary: `Approved leave request for ${name}.`,
      metadata: {
        employeeId: request.employee.id,
        type: request.type,
        startDate,
        endDate,
        countedDays: request.countedDays,
        status: "APPROVED",
      },
    });

    const queued = await queueLeaveApproved(tx, {
      leaveRequestId: request.id,
      employeeId: request.employee.id,
      email: request.employee.email,
      type: request.type,
      startDate,
      endDate,
      countedDays: request.countedDays,
    });

    return {
      notificationId: queued.id,
      id: request.id,
      employeeId: request.employee.id,
    };
  });

  const delivery = await deliverNotification(notification.notificationId);
  return {
    id: notification.id,
    employeeId: notification.employeeId,
    emailSent: delivery.status === "SENT",
  };
}

function decisionReason(note: string): string {
  const trimmed = note.trim();
  if (trimmed.length < 3) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      decisionNote: [leaveDecisionMessage.reasonShort],
    });
  }

  if (trimmed.length > 300) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      decisionNote: [leaveDecisionMessage.reasonLong],
    });
  }

  return trimmed;
}

export async function rejectLeaveRequest(input: {
  actorId: string;
  leaveRequestId: string;
  decisionNote: string;
}): Promise<{ id: string; employeeId: string; emailSent: boolean }> {
  const notification = await prisma.$transaction(async (tx) => {
    const request = await readLeaveForDecision(tx, input.leaveRequestId);
    requirePending(request.status);
    const reason = decisionReason(input.decisionNote);
    const startDate = isoFromDate(request.startDate);
    const endDate = isoFromDate(request.endDate);

    const decided = await tx.leaveRequest.updateMany({
      where: { id: request.id, status: "PENDING" },
      data: {
        status: "REJECTED",
        decisionNote: reason,
        decidedById: input.actorId,
        decidedAt: new Date(),
      },
    });

    if (decided.count !== 1) {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const name = employeeName(request.employee.firstName, request.employee.lastName);
    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "REJECT_LEAVE",
      entityType: "LeaveRequest",
      entityId: request.id,
      summary: `Rejected leave request for ${name}.`,
      metadata: {
        employeeId: request.employee.id,
        type: request.type,
        startDate,
        endDate,
        countedDays: request.countedDays,
        status: "REJECTED",
        decisionNote: reason,
      },
    });

    const queued = await queueLeaveRejected(tx, {
      leaveRequestId: request.id,
      employeeId: request.employee.id,
      email: request.employee.email,
      type: request.type,
      startDate,
      endDate,
      reason,
    });

    return {
      notificationId: queued.id,
      id: request.id,
      employeeId: request.employee.id,
    };
  });

  const delivery = await deliverNotification(notification.notificationId);
  return {
    id: notification.id,
    employeeId: notification.employeeId,
    emailSent: delivery.status === "SENT",
  };
}

export async function cancelLeaveRequest(input: {
  actorId: string;
  leaveRequestId: string;
}): Promise<{ id: string; employeeId: string }> {
  return prisma.$transaction(async (tx) => {
    const request = await readLeaveForDecision(tx, input.leaveRequestId);

    if (request.status !== "PENDING" && request.status !== "APPROVED") {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    if (request.status === "APPROVED" && request.employee.status === "TERMINATED") {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const startDate = isoFromDate(request.startDate);
    const endDate = isoFromDate(request.endDate);

    if (request.status === "APPROVED" && request.type === "ANNUAL") {
      const year = leaveYearFromIso(startDate);
      const balance = await tx.leaveBalance.findUnique({
        where: {
          employeeId_year_leaveType: {
            employeeId: request.employee.id,
            year,
            leaveType: "ANNUAL",
          },
        },
      });

      if (!balance || balance.usedDays < request.countedDays) {
        throw new HrServiceError(hrError.BALANCE_CORRUPT);
      }

      const returned = await tx.leaveBalance.updateMany({
        where: {
          id: balance.id,
          usedDays: { gte: request.countedDays },
        },
        data: { usedDays: { decrement: request.countedDays } },
      });

      if (returned.count !== 1) {
        throw new HrServiceError(hrError.BALANCE_CORRUPT);
      }
    }

    const cancelled = await tx.leaveRequest.updateMany({
      where: { id: request.id, status: request.status },
      data: {
        status: "CANCELLED",
        decidedById: input.actorId,
        decidedAt: new Date(),
        decisionNote: null,
      },
    });

    if (cancelled.count !== 1) {
      throw new HrServiceError(hrError.INVALID_STATUS);
    }

    const name = employeeName(request.employee.firstName, request.employee.lastName);
    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "CANCEL_LEAVE",
      entityType: "LeaveRequest",
      entityId: request.id,
      summary: `Cancelled leave request for ${name}.`,
      metadata: {
        employeeId: request.employee.id,
        type: request.type,
        startDate,
        endDate,
        countedDays: request.countedDays,
        previousStatus: request.status,
        status: "CANCELLED",
      },
    });

    return { id: request.id, employeeId: request.employee.id };
  });
}
