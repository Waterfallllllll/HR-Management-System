import "dotenv/config";

import { Prisma } from "@/generated/prisma/client";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db/prisma";
import { addIsoDays } from "@/lib/hr/dates";
import {
  DEMO_AUDIT,
  DEMO_BALANCES,
  DEMO_DEPARTMENTS,
  DEMO_EMPLOYEES,
  DEMO_HR_NAME,
  DEMO_LEAVES,
  DEMO_OFFBOARDING,
  DEMO_ONBOARDING,
  DEFAULT_DEMO_HR_EMAIL,
  assertDemoDataset,
  auditEntityType,
  buildHistoricalNotifications,
  countFutureApprovedLeave,
  findDemoLeave,
  leaveYear,
  type DemoAuditEntry,
  type DemoLeave,
} from "@/lib/hr/demo-data";
import {
  findLeaveBalanceMismatches,
  formatBalanceMismatches,
} from "@/lib/hr/leave-balance-invariant";
import { ANNUAL_ENTITLED_DAYS, COMPANY_HOLIDAYS } from "@/lib/hr/policy";
import {
  OFFBOARDING_TEMPLATE,
  ONBOARDING_TEMPLATE,
  futureLeaveTaskDescription,
} from "@/lib/hr/templates";

/**
 * Демо-набор вставляется готовыми строками.
 * Сервисы оформления, отпусков и увольнения не вызываются.
 * Исторические письма пишутся как SENT и в Resend не уходят.
 */

function requirePassword(): string {
  const password = process.env.DEMO_HR_PASSWORD;
  if (!password || password.trim() === "") {
    throw new Error("DEMO_HR_PASSWORD is not set. Seed stopped.");
  }

  return password;
}

function hrEmail(): string {
  const configured = process.env.DEMO_HR_EMAIL?.trim().toLowerCase();
  return configured ? configured : DEFAULT_DEMO_HR_EMAIL;
}

function calendarDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function isoFromDate(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function timestamp(iso: string): Date {
  return new Date(iso);
}

function leaveKey(leave: {
  email: string;
  startDate: string;
  endDate: string;
  status: string;
}): string {
  return `${leave.email}|${leave.startDate}|${leave.endDate}|${leave.status}`;
}

function sameSet(label: string, expected: readonly string[], actual: readonly string[]) {
  const left = [...expected].sort();
  const right = [...actual].sort();
  const missing = left.filter((item) => !right.includes(item));
  const extra = right.filter((item) => !left.includes(item));
  if (missing.length === 0 && extra.length === 0) {
    return;
  }

  throw new Error(
    `${label} does not match the demo set.\nmissing: ${missing.slice(0, 5).join("; ")}\nextra: ${extra.slice(0, 5).join("; ")}`,
  );
}

async function clearDemo(tx: Prisma.TransactionClient): Promise<void> {
  await tx.auditLog.deleteMany();
  await tx.notification.deleteMany();
  await tx.offboardingTask.deleteMany();
  await tx.onboardingTask.deleteMany();
  await tx.leaveRequest.deleteMany();
  await tx.offboardingRecord.deleteMany();
  await tx.leaveBalance.deleteMany();
  await tx.employee.deleteMany();
  await tx.holiday.deleteMany();
  await tx.department.deleteMany();
  await tx.user.deleteMany();
}

async function insertDemo(
  tx: Prisma.TransactionClient,
  passwordHash: string,
): Promise<void> {
  const user = await tx.user.create({
    data: {
      email: hrEmail(),
      name: DEMO_HR_NAME,
      passwordHash,
      role: "ADMIN",
      createdAt: timestamp("2024-01-15T09:00:00.000Z"),
    },
    select: { id: true },
  });

  const departmentIds = new Map<string, string>();
  for (const department of DEMO_DEPARTMENTS) {
    const created = await tx.department.create({
      data: { name: department.name, code: department.code },
      select: { id: true, code: true },
    });
    departmentIds.set(created.code, created.id);
  }

  await tx.holiday.createMany({
    data: COMPANY_HOLIDAYS.map((holiday) => ({
      date: calendarDate(holiday.date),
      name: holiday.name,
    })),
  });

  const employeeIds = new Map<string, string>();
  for (const employee of DEMO_EMPLOYEES) {
    const departmentId = departmentIds.get(employee.departmentCode);
    if (!departmentId) {
      throw new Error(`Missing department ${employee.departmentCode}.`);
    }

    const created = await tx.employee.create({
      data: {
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        phone: employee.phone,
        jobTitle: employee.jobTitle,
        departmentId,
        salary: employee.salary,
        startDate: calendarDate(employee.startDate),
        status: employee.status,
        terminationDate: employee.terminationDate
          ? calendarDate(employee.terminationDate)
          : null,
        createdAt: timestamp(employee.createdAt),
      },
      select: { id: true },
    });
    employeeIds.set(employee.email, created.id);
  }

  await tx.leaveBalance.createMany({
    data: DEMO_BALANCES.map((balance) => {
      const employeeId = employeeIds.get(balance.email);
      if (!employeeId) {
        throw new Error(`Missing employee for balance ${balance.email}.`);
      }

      return {
        employeeId,
        year: balance.year,
        leaveType: "ANNUAL" as const,
        entitledDays: ANNUAL_ENTITLED_DAYS,
        usedDays: balance.usedDays,
        adjustmentDays: 0,
      };
    }),
  });

  const leaveIds = new Map<string, string>();
  for (const leave of DEMO_LEAVES) {
    const employeeId = employeeIds.get(leave.email);
    if (!employeeId) {
      throw new Error(`Missing employee for leave ${leave.email}.`);
    }

    const created = await tx.leaveRequest.create({
      data: {
        employeeId,
        type: leave.type,
        status: leave.status,
        startDate: calendarDate(leave.startDate),
        endDate: calendarDate(leave.endDate),
        countedDays: leave.countedDays,
        decisionNote: leave.decisionNote,
        decidedById: leave.decidedAt ? user.id : null,
        decidedAt: leave.decidedAt ? timestamp(leave.decidedAt) : null,
        createdAt: timestamp(leave.createdAt),
      },
      select: { id: true },
    });
    leaveIds.set(leaveKey(leave), created.id);
  }

  await tx.onboardingTask.createMany({
    data: DEMO_ONBOARDING.flatMap((state) => {
      const employeeId = employeeIds.get(state.email);
      const employee = DEMO_EMPLOYEES.find((item) => item.email === state.email);
      if (!employeeId || !employee) {
        throw new Error(`Missing onboarding employee ${state.email}.`);
      }

      return ONBOARDING_TEMPLATE.map((task) => {
        const status = state.tasks[task.key];
        if (!status) {
          throw new Error(`Missing onboarding task ${task.key} for ${state.email}.`);
        }

        const closed = status === "DONE" || status === "SKIPPED";
        return {
          employeeId,
          templateKey: task.key,
          title: task.title,
          description: task.description,
          assignee: task.assignee,
          required: task.required,
          status,
          dueDate: calendarDate(addIsoDays(employee.startDate, task.dueOffsetDays)),
          sortOrder: task.sortOrder,
          completedAt: closed ? timestamp(state.tasksTouchedAt) : null,
          completedById: closed ? user.id : null,
        };
      });
    }),
  });

  const offboardingIds = new Map<string, string>();
  for (const record of DEMO_OFFBOARDING) {
    const employeeId = employeeIds.get(record.email);
    if (!employeeId) {
      throw new Error(`Missing offboarding employee ${record.email}.`);
    }

    const futureCount = countFutureApprovedLeave(record.email);
    const created = await tx.offboardingRecord.create({
      data: {
        employeeId,
        initiatedById: user.id,
        terminationDate: calendarDate(record.terminationDate),
        reason: record.reason,
        previousEmployeeStatus: record.previousEmployeeStatus,
        status: record.status,
        completedAt: record.completedAt ? timestamp(record.completedAt) : null,
        createdAt: timestamp(record.createdAt),
        tasks: {
          create: OFFBOARDING_TEMPLATE.map((task) => {
            const status = record.tasks[task.key];
            if (!status) {
              throw new Error(`Missing offboarding task ${task.key} for ${record.email}.`);
            }

            const closed = status === "DONE" || status === "SKIPPED";
            return {
              templateKey: task.key,
              title: task.title,
              description:
                task.key === "future-leave"
                  ? futureLeaveTaskDescription(futureCount)
                  : task.description,
              assignee: task.assignee,
              required: task.required,
              status,
              sortOrder: task.sortOrder,
              completedAt: closed ? timestamp(record.tasksTouchedAt) : null,
              completedById: closed ? user.id : null,
            };
          }),
        },
      },
      select: { id: true },
    });
    offboardingIds.set(record.email, created.id);
  }

  await tx.notification.createMany({
    data: buildHistoricalNotifications().map((notification) => {
      const employeeId = employeeIds.get(notification.email);
      if (!employeeId) {
        throw new Error(`Missing employee for notification ${notification.email}.`);
      }

      return {
        type: notification.type,
        status: "SENT" as const,
        toEmail: notification.email,
        subject: notification.subject,
        body: notification.body,
        employeeId,
        relatedType: notification.relatedType,
        relatedId: relatedId(
          notification.relatedType,
          notification.email,
          notification.leaveStart,
          notification.leaveEnd,
          notification.leaveStatus,
          employeeIds,
          leaveIds,
          offboardingIds,
        ),
        sentAt: timestamp(notification.sentAt),
      };
    }),
  });

  await tx.auditLog.createMany({
    data: DEMO_AUDIT.map((entry) => ({
      actorId: user.id,
      action: entry.action,
      entityType: auditEntityType(entry.action),
      entityId: auditEntityId(entry, employeeIds, leaveIds, offboardingIds),
      summary: entry.summary,
      metadata: { ...entry.metadata },
      createdAt: timestamp(entry.createdAt),
    })),
  });
}

function relatedId(
  relatedType: "Employee" | "LeaveRequest" | "OffboardingRecord",
  email: string,
  leaveStart: string | null,
  leaveEnd: string | null,
  leaveStatus: DemoLeave["status"] | null,
  employeeIds: ReadonlyMap<string, string>,
  leaveIds: ReadonlyMap<string, string>,
  offboardingIds: ReadonlyMap<string, string>,
): string {
  if (relatedType === "Employee") {
    const id = employeeIds.get(email);
    if (!id) {
      throw new Error(`Missing employee id for ${email}.`);
    }
    return id;
  }

  if (relatedType === "OffboardingRecord") {
    const id = offboardingIds.get(email);
    if (!id) {
      throw new Error(`Missing offboarding id for ${email}.`);
    }
    return id;
  }

  if (!leaveStart || !leaveEnd || !leaveStatus) {
    throw new Error(`Leave notification is incomplete for ${email}.`);
  }

  const id = leaveIds.get(
    leaveKey({
      email,
      startDate: leaveStart,
      endDate: leaveEnd,
      status: leaveStatus,
    }),
  );
  if (!id) {
    throw new Error(`Missing leave id for ${email} ${leaveStart}.`);
  }
  return id;
}

function auditEntityId(
  entry: DemoAuditEntry,
  employeeIds: ReadonlyMap<string, string>,
  leaveIds: ReadonlyMap<string, string>,
  offboardingIds: ReadonlyMap<string, string>,
): string {
  const entityType = auditEntityType(entry.action);
  if (entityType === "LeaveRequest") {
    const leave = findDemoLeave(
      entry.email,
      entry.leaveStart ?? "",
      entry.leaveEnd ?? "",
      entry.leaveStatus ?? "PENDING",
    );
    if (!leave) {
      throw new Error(`Audit leave was not found: ${entry.summary}.`);
    }
    const id = leaveIds.get(leaveKey(leave));
    if (!id) {
      throw new Error(`Missing leave id for audit: ${entry.summary}.`);
    }
    return id;
  }

  if (entityType === "OffboardingRecord") {
    const id = offboardingIds.get(entry.email);
    if (!id) {
      throw new Error(`Missing offboarding id for audit: ${entry.summary}.`);
    }
    return id;
  }

  const id = employeeIds.get(entry.email);
  if (!id) {
    throw new Error(`Missing employee id for audit: ${entry.summary}.`);
  }
  return id;
}

async function verifyStored(tx: Prisma.TransactionClient): Promise<void> {
  const employees = await tx.employee.findMany({
    select: {
      id: true,
      email: true,
      status: true,
      startDate: true,
      terminationDate: true,
      salary: true,
    },
  });
  const emailById = new Map(employees.map((employee) => [employee.id, employee.email]));

  sameSet(
    "Employees",
    DEMO_EMPLOYEES.map(
      (employee) =>
        `${employee.email}|${employee.status}|${employee.startDate}|${employee.terminationDate ?? ""}|${employee.salary}`,
    ),
    employees.map(
      (employee) =>
        `${employee.email}|${employee.status}|${isoFromDate(employee.startDate)}|${employee.terminationDate ? isoFromDate(employee.terminationDate) : ""}|${new Prisma.Decimal(employee.salary).toFixed(2)}`,
    ),
  );

  const balances = await tx.leaveBalance.findMany({
    select: {
      employeeId: true,
      year: true,
      leaveType: true,
      entitledDays: true,
      usedDays: true,
      adjustmentDays: true,
    },
  });
  for (const balance of balances) {
    if (
      balance.leaveType !== "ANNUAL" ||
      balance.entitledDays !== ANNUAL_ENTITLED_DAYS ||
      balance.adjustmentDays !== 0
    ) {
      throw new Error("A leave balance row does not match the annual seed.");
    }
  }

  sameSet(
    "Leave balances",
    DEMO_BALANCES.map(
      (balance) => `${balance.email}|${balance.year}|${balance.usedDays}`,
    ),
    balances.map((balance) => {
      const email = emailById.get(balance.employeeId);
      return `${email}|${balance.year}|${balance.usedDays}`;
    }),
  );

  const leaves = await tx.leaveRequest.findMany({
    select: {
      employeeId: true,
      type: true,
      status: true,
      startDate: true,
      endDate: true,
      countedDays: true,
    },
  });
  sameSet(
    "Leave requests",
    DEMO_LEAVES.map(
      (leave) =>
        `${leave.email}|${leave.type}|${leave.status}|${leave.startDate}|${leave.endDate}|${leave.countedDays}`,
    ),
    leaves.map((leave) => {
      const email = emailById.get(leave.employeeId);
      return `${email}|${leave.type}|${leave.status}|${isoFromDate(leave.startDate)}|${isoFromDate(leave.endDate)}|${leave.countedDays}`;
    }),
  );

  const approvedAnnual = leaves.filter(
    (leave) => leave.type === "ANNUAL" && leave.status === "APPROVED",
  );
  const mismatches = findLeaveBalanceMismatches(
    balances.map((balance) => ({
      employeeId: emailById.get(balance.employeeId) ?? balance.employeeId,
      year: balance.year,
      usedDays: balance.usedDays,
    })),
    approvedAnnual.map((leave) => ({
      employeeId: emailById.get(leave.employeeId) ?? leave.employeeId,
      year: leaveYear(isoFromDate(leave.startDate)),
      countedDays: leave.countedDays,
    })),
  );
  if (mismatches.length > 0) {
    throw new Error(
      `Leave balance invariant failed.\n${formatBalanceMismatches(mismatches)}`,
    );
  }

  const holidays = await tx.holiday.findMany({ select: { date: true, name: true } });
  sameSet(
    "Holidays",
    COMPANY_HOLIDAYS.map((holiday) => `${holiday.date}|${holiday.name}`),
    holidays.map((holiday) => `${isoFromDate(holiday.date)}|${holiday.name}`),
  );

  const notifications = await tx.notification.findMany({
    select: { status: true, error: true },
  });
  if (
    notifications.length !== buildHistoricalNotifications().length ||
    notifications.some((notification) => notification.status !== "SENT" || notification.error)
  ) {
    throw new Error("Historical notifications must be stored as SENT.");
  }

  const auditCount = await tx.auditLog.count();
  if (auditCount !== DEMO_AUDIT.length || auditCount < 12) {
    throw new Error("The audit seed is incomplete.");
  }
}

function redact(message: string, password: string): string {
  let text = message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgresql://***");
  if (password && text.includes(password)) {
    text = text.split(password).join("***");
  }
  return text;
}

async function main(): Promise<void> {
  const password = requirePassword();
  assertDemoDataset();
  const passwordHash = await hashPassword(password);

  await prisma.$transaction(
    async (tx) => {
      await clearDemo(tx);
      await insertDemo(tx, passwordHash);
      await verifyStored(tx);
    },
    { maxWait: 10_000, timeout: 30_000 },
  );

  console.log(
    "Seeded the Northwind HR demo set. Leave balance invariant holds.",
  );
}

const passwordForLog = process.env.DEMO_HR_PASSWORD ?? "";

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Seed failed.";
    console.error(redact(message, passwordForLog));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
