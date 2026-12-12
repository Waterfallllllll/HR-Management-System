import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/db/prisma";
import { writeAuditLog } from "@/lib/hr/audit";
import {
  calendarDate,
  isoFromDate,
  leaveYearFromIso,
} from "@/lib/hr/calendar-date";
import { addIsoDays } from "@/lib/hr/dates";
import { annualAvailableDays } from "@/lib/hr/employee-card";
import {
  EMPLOYEE_PAGE_SIZE,
  type DepartmentOption,
  type EmployeeListQuery,
  type EmployeeListResult,
  type EmployeeProfile,
  type LeaveBalanceSnapshot,
} from "@/lib/hr/employees";
import { hrError } from "@/lib/hr/errors";
import { ANNUAL_ENTITLED_DAYS } from "@/lib/hr/policy";
import { HrServiceError } from "@/lib/hr/service-error";
import { ONBOARDING_TEMPLATE } from "@/lib/hr/templates";
import type { EmployeeFormData } from "@/lib/validators/employee";

function employeeName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`;
}

function salaryText(value: Prisma.Decimal | string): string {
  return new Prisma.Decimal(value).toFixed(2);
}

function isUniqueEmailError(error: unknown): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== "P2002"
  ) {
    return false;
  }

  const target = error.meta?.target;
  if (Array.isArray(target) && target.includes("email")) {
    return true;
  }

  if (typeof target === "string" && /email/i.test(target)) {
    return true;
  }

  const message = error.message;
  if (/Employee_email_key|Unique constraint failed.*email/i.test(message)) {
    return true;
  }

  // У Employee единственное бизнес-уникальное поле — email.
  return error.meta?.modelName === "Employee";
}

export async function listDepartments(): Promise<DepartmentOption[]> {
  return prisma.department.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

export async function getEmployee(id: string): Promise<EmployeeProfile | null> {
  const employee = await prisma.employee.findUnique({
    where: { id },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      jobTitle: true,
      departmentId: true,
      salary: true,
      startDate: true,
      status: true,
    },
  });

  if (!employee) {
    return null;
  }

  return {
    id: employee.id,
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,
    phone: employee.phone ?? "",
    jobTitle: employee.jobTitle,
    departmentId: employee.departmentId,
    salary: salaryText(employee.salary),
    startDate: isoFromDate(employee.startDate),
    status: employee.status,
  };
}

export async function listEmployees(
  query: EmployeeListQuery,
): Promise<EmployeeListResult> {
  const where: Prisma.EmployeeWhereInput = {};

  if (query.status) {
    where.status = query.status;
  }

  if (query.departmentId) {
    where.departmentId = query.departmentId;
  }

  if (query.q) {
    where.OR = [
      { firstName: { contains: query.q, mode: "insensitive" } },
      { lastName: { contains: query.q, mode: "insensitive" } },
      { email: { contains: query.q, mode: "insensitive" } },
      { jobTitle: { contains: query.q, mode: "insensitive" } },
    ];
  }

  const [total, rows, departments] = await Promise.all([
    prisma.employee.count({ where }),
    prisma.employee.findMany({
      where,
      include: { department: { select: { name: true } } },
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      skip: (query.page - 1) * EMPLOYEE_PAGE_SIZE,
      take: EMPLOYEE_PAGE_SIZE,
    }),
    listDepartments(),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      jobTitle: row.jobTitle,
      departmentName: row.department.name,
      status: row.status,
      startDate: isoFromDate(row.startDate),
      salary: salaryText(row.salary),
    })),
    departments,
    page: query.page,
    pageSize: EMPLOYEE_PAGE_SIZE,
    total,
  };
}

export async function createEmployee(input: {
  actorId: string;
  data: EmployeeFormData;
}): Promise<{ id: string }> {
  const department = await prisma.department.findUnique({
    where: { id: input.data.departmentId },
    select: { id: true },
  });

  if (!department) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      departmentId: ["Select a department."],
    });
  }

  const year = leaveYearFromIso(input.data.startDate);
  const name = employeeName(input.data.firstName, input.data.lastName);

  try {
    const employee = await prisma.$transaction(async (tx) => {
      const created = await tx.employee.create({
        data: {
          firstName: input.data.firstName,
          lastName: input.data.lastName,
          email: input.data.email,
          phone: input.data.phone,
          jobTitle: input.data.jobTitle,
          departmentId: input.data.departmentId,
          salary: new Prisma.Decimal(input.data.salary),
          startDate: calendarDate(input.data.startDate),
          status: "ONBOARDING",
        },
        select: { id: true },
      });

      await tx.onboardingTask.createMany({
        data: ONBOARDING_TEMPLATE.map((task) => ({
          employeeId: created.id,
          templateKey: task.key,
          title: task.title,
          description: task.description,
          assignee: task.assignee,
          required: task.required,
          status: "TODO",
          dueDate: calendarDate(
            addIsoDays(input.data.startDate, task.dueOffsetDays),
          ),
          sortOrder: task.sortOrder,
        })),
      });

      await tx.leaveBalance.create({
        data: {
          employeeId: created.id,
          year,
          leaveType: "ANNUAL",
          entitledDays: ANNUAL_ENTITLED_DAYS,
          usedDays: 0,
          adjustmentDays: 0,
        },
      });

      await writeAuditLog(tx, {
        actorId: input.actorId,
        action: "CREATE_EMPLOYEE",
        entityType: "Employee",
        entityId: created.id,
        summary: `Created employee ${name}.`,
        metadata: {
          email: input.data.email,
          startDate: input.data.startDate,
          departmentId: input.data.departmentId,
        },
      });

      return created;
    });

    return { id: employee.id };
  } catch (error) {
    if (isUniqueEmailError(error)) {
      throw new HrServiceError(hrError.EMAIL_TAKEN);
    }

    throw error;
  }
}

export async function updateEmployee(input: {
  actorId: string;
  employeeId: string;
  data: EmployeeFormData;
  lockStartDate: boolean;
}): Promise<{ id: string }> {
  const existing = await prisma.employee.findUnique({
    where: { id: input.employeeId },
    select: {
      id: true,
      status: true,
      startDate: true,
      salary: true,
      email: true,
      firstName: true,
      lastName: true,
    },
  });

  if (!existing) {
    throw new HrServiceError(hrError.NOT_FOUND);
  }

  if (existing.status === "OFFBOARDING" || existing.status === "TERMINATED") {
    throw new HrServiceError(hrError.INVALID_STATUS);
  }

  const department = await prisma.department.findUnique({
    where: { id: input.data.departmentId },
    select: { id: true },
  });

  if (!department) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      departmentId: ["Select a department."],
    });
  }

  const previousStart = isoFromDate(existing.startDate);
  const nextStart = input.lockStartDate ? previousStart : input.data.startDate;

  if (input.lockStartDate && input.data.startDate !== previousStart) {
    throw new HrServiceError(hrError.INVALID_STATUS);
  }

  if (!input.lockStartDate && existing.status !== "ONBOARDING") {
    throw new HrServiceError(hrError.INVALID_STATUS);
  }

  const name = employeeName(input.data.firstName, input.data.lastName);
  const previousSalary = salaryText(existing.salary);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.employee.update({
        where: { id: existing.id },
        data: {
          firstName: input.data.firstName,
          lastName: input.data.lastName,
          email: input.data.email,
          phone: input.data.phone,
          jobTitle: input.data.jobTitle,
          departmentId: input.data.departmentId,
          salary: new Prisma.Decimal(input.data.salary),
          startDate: calendarDate(nextStart),
        },
      });

      if (nextStart !== previousStart) {
        for (const task of ONBOARDING_TEMPLATE) {
          await tx.onboardingTask.update({
            where: {
              employeeId_templateKey: {
                employeeId: existing.id,
                templateKey: task.key,
              },
            },
            data: {
              dueDate: calendarDate(addIsoDays(nextStart, task.dueOffsetDays)),
            },
          });
        }

        const previousYear = leaveYearFromIso(previousStart);
        const nextYear = leaveYearFromIso(nextStart);

        if (previousYear !== nextYear) {
          await tx.leaveBalance.update({
            where: {
              employeeId_year_leaveType: {
                employeeId: existing.id,
                year: previousYear,
                leaveType: "ANNUAL",
              },
            },
            data: { year: nextYear },
          });
        }
      }

      await writeAuditLog(tx, {
        actorId: input.actorId,
        action: "UPDATE_EMPLOYEE",
        entityType: "Employee",
        entityId: existing.id,
        summary: `Updated profile for ${name}.`,
        metadata: {
          previousEmail: existing.email,
          email: input.data.email,
          previousSalary,
          salary: salaryText(input.data.salary),
          previousStartDate: previousStart,
          startDate: nextStart,
        },
      });
    });
  } catch (error) {
    if (isUniqueEmailError(error)) {
      throw new HrServiceError(hrError.EMAIL_TAKEN);
    }

    throw error;
  }

  return { id: existing.id };
}

export async function adjustLeaveBalance(input: {
  actorId: string;
  employeeId: string;
  year: number;
  deltaDays: number;
  comment: string;
}): Promise<LeaveBalanceSnapshot> {
  if (!Number.isInteger(input.deltaDays) || input.deltaDays === 0) {
    throw new HrServiceError(hrError.VALIDATION_ERROR, {
      days: ["Enter a whole number from -365 to 365, except 0."],
    });
  }

  const employee = await prisma.employee.findUnique({
    where: { id: input.employeeId },
    select: {
      id: true,
      status: true,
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

  return prisma.$transaction(async (tx) => {
    const balance = await tx.leaveBalance.findUnique({
      where: {
        employeeId_year_leaveType: {
          employeeId: employee.id,
          year: input.year,
          leaveType: "ANNUAL",
        },
      },
    });

    if (!balance) {
      throw new HrServiceError(hrError.NOT_FOUND);
    }

    const nextAdjustment = balance.adjustmentDays + input.deltaDays;
    const nextAvailable =
      balance.entitledDays + nextAdjustment - balance.usedDays;

    if (nextAvailable < 0) {
      throw new HrServiceError(hrError.ADJUSTMENT_INVALID);
    }

    const updated = await tx.leaveBalance.update({
      where: { id: balance.id },
      data: { adjustmentDays: nextAdjustment },
    });

    const name = employeeName(employee.firstName, employee.lastName);
    const sign =
      input.deltaDays > 0 ? `+${input.deltaDays}` : `${input.deltaDays}`;

    await writeAuditLog(tx, {
      actorId: input.actorId,
      action: "ADJUST_LEAVE_BALANCE",
      entityType: "Employee",
      entityId: employee.id,
      summary: `Adjusted leave balance for ${name}, ${input.year} by ${sign}.`,
      metadata: {
        year: input.year,
        deltaDays: input.deltaDays,
        comment: input.comment,
        previousAdjustmentDays: balance.adjustmentDays,
        adjustmentDays: updated.adjustmentDays,
      },
    });

    return {
      year: updated.year,
      entitledDays: updated.entitledDays,
      adjustmentDays: updated.adjustmentDays,
      usedDays: updated.usedDays,
      availableDays: annualAvailableDays(updated),
    };
  });
}
