import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/db/prisma";
import { isoFromDate } from "@/lib/hr/calendar-date";
import {
  requiredTaskCounts,
  type EmployeeCard,
} from "@/lib/hr/employee-card";

function salaryText(value: Prisma.Decimal | string): string {
  return new Prisma.Decimal(value).toFixed(2);
}

export async function getEmployeeCard(id: string): Promise<EmployeeCard | null> {
  const employee = await prisma.employee.findUnique({
    where: { id },
    include: {
      department: { select: { name: true } },
      leaveBalances: {
        where: { leaveType: "ANNUAL" },
        orderBy: { year: "asc" },
      },
      onboardingTasks: {
        orderBy: { sortOrder: "asc" },
      },
      leaveRequests: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      },
      offboardings: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        include: {
          tasks: {
            select: { required: true, status: true },
          },
        },
      },
    },
  });

  if (!employee) {
    return null;
  }

  const openOffboarding =
    employee.offboardings.find((record) => record.status === "IN_PROGRESS") ??
    employee.offboardings[0] ??
    null;

  let offboarding: EmployeeCard["offboarding"] = null;
  if (openOffboarding) {
    const progress = requiredTaskCounts(openOffboarding.tasks);
    offboarding = {
      id: openOffboarding.id,
      terminationDate: isoFromDate(openOffboarding.terminationDate),
      reason: openOffboarding.reason,
      status: openOffboarding.status,
      requiredDone: progress.done,
      requiredTotal: progress.total,
    };
  }

  return {
    id: employee.id,
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,
    phone: employee.phone,
    jobTitle: employee.jobTitle,
    departmentName: employee.department.name,
    salary: salaryText(employee.salary),
    startDate: isoFromDate(employee.startDate),
    terminationDate: employee.terminationDate
      ? isoFromDate(employee.terminationDate)
      : null,
    status: employee.status,
    balances: employee.leaveBalances.map((balance) => ({
      year: balance.year,
      entitledDays: balance.entitledDays,
      adjustmentDays: balance.adjustmentDays,
      usedDays: balance.usedDays,
    })),
    tasks: employee.onboardingTasks.map((task) => ({
      id: task.id,
      sortOrder: task.sortOrder,
      title: task.title,
      description: task.description,
      owner: task.assignee,
      required: task.required,
      status: task.status,
      dueDate: isoFromDate(task.dueDate),
    })),
    leaves: employee.leaveRequests.map((leave) => ({
      id: leave.id,
      type: leave.type,
      startDate: isoFromDate(leave.startDate),
      endDate: isoFromDate(leave.endDate),
      countedDays: leave.countedDays,
      status: leave.status,
      createdOn: isoFromDate(leave.createdAt),
    })),
    offboarding,
  };
}
