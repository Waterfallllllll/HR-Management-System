import { prisma } from "@/lib/db/prisma";
import type { LeaveStatus, LeaveType, OffboardingCaseStatus } from "@/lib/hr/employee-card";
import {
  employeeCardHref,
  requiredProgressLabel,
  requiredTaskCounts,
} from "@/lib/hr/employee-card";
import { calendarDate, isoFromDate } from "@/lib/hr/calendar-date";
import { addIsoDays, isIsoDate } from "@/lib/hr/dates";
import type { EmployeeStatus } from "@/lib/hr/employees";
import { employeeListHref } from "@/lib/hr/employees";
import { countedLeaveDates } from "@/lib/hr/leave-days";
import { formatDecisionTime } from "@/lib/hr/leave-request";
import { leaveListHref } from "@/lib/hr/leaves";
import { compareOnboardingQueue } from "@/lib/hr/onboarding";
import { companyHolidayDates } from "@/lib/hr/policy";

export const UPCOMING_LEAVE_LIMIT = 5;
export const UPCOMING_LEAVE_DAYS = 30;
export const OPEN_PROCESS_LIMIT = 6;
export const RECENT_ACTIVITY_LIMIT = 8;

const RECORD_ID = /^[A-Za-z0-9_-]+$/;
const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const DASHBOARD_COPY = {
  upcomingEmpty: "No approved leave in the next month",
  processesEmpty: "No open processes",
  processesMore: "All processes",
  chartEmpty: "Not enough data",
  activityEmpty: "No activity yet",
  metrics: {
    employees: "All employees",
    active: "Active",
    onboarding: "New",
    pending: "Awaiting decision",
  },
  upcomingTitle: "Upcoming leave",
  processesTitle: "Open processes",
  departmentTitle: "Active by department",
  leaveTitle: "Approved leave days by month",
  activityTitle: "Recent activity",
} as const;

export type DashboardEmployee = {
  id: string;
  firstName: string;
  lastName: string;
  departmentName: string;
  status: EmployeeStatus;
  startDate: string;
};

export type DashboardLeave = {
  id: string;
  employeeName: string;
  type: LeaveType;
  status: LeaveStatus;
  startDate: string;
  endDate: string;
};

export type DashboardOffboarding = {
  id: string;
  employeeName: string;
  status: OffboardingCaseStatus;
  terminationDate: string;
  requiredDone: number;
  requiredTotal: number;
};

export type DashboardOnboarding = {
  id: string;
  firstName: string;
  lastName: string;
  status: EmployeeStatus;
  startDate: string;
  requiredDone: number;
  requiredTotal: number;
};

export type DashboardActivity = {
  id: string;
  createdAt: string;
  summary: string;
  entityType: string;
  entityId: string;
};

export type DashboardSource = {
  employees: readonly DashboardEmployee[];
  leaves: readonly DashboardLeave[];
  offboarding: readonly DashboardOffboarding[];
  onboarding: readonly DashboardOnboarding[];
  activity: readonly DashboardActivity[];
  holidays: readonly string[];
};

export type DashboardMetric = {
  key: "employees" | "active" | "onboarding" | "pending";
  label: string;
  value: number;
  href: string;
};

export type UpcomingLeaveItem = {
  id: string;
  employeeName: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  href: string;
};

export type OpenProcessItem = {
  id: string;
  name: string;
  href: string;
  requiredDone: number;
  requiredTotal: number;
  progressLabel: string;
};

export type DashboardBar = {
  label: string;
  value: number;
};

export type ActivityItem = {
  id: string;
  createdAt: string;
  timeLabel: string;
  summary: string;
  href: string | null;
};

export type DashboardView = {
  metrics: DashboardMetric[];
  upcomingLeave: UpcomingLeaveItem[];
  openProcesses: OpenProcessItem[];
  processesHref: string | null;
  departmentChart: DashboardBar[] | null;
  leaveChart: DashboardBar[] | null;
  activity: ActivityItem[];
};

function recordPath(id: string, path: string): string | null {
  if (!RECORD_ID.test(id)) {
    return null;
  }

  return `${path}/${id}`;
}

function compareNames(left: string, right: string): number {
  return left.localeCompare(right, "en", { sensitivity: "base" });
}

function metric(
  key: DashboardMetric["key"],
  value: number,
  href: string,
): DashboardMetric {
  return {
    key,
    label: DASHBOARD_COPY.metrics[key],
    value,
    href,
  };
}

function upcomingLeave(
  leaves: readonly DashboardLeave[],
  today: string,
): UpcomingLeaveItem[] {
  const lastDay = addIsoDays(today, UPCOMING_LEAVE_DAYS);
  const items: UpcomingLeaveItem[] = [];

  for (const leave of leaves) {
    if (leave.status !== "APPROVED") {
      continue;
    }

    if (
      !isIsoDate(leave.startDate) ||
      !isIsoDate(leave.endDate) ||
      leave.startDate > leave.endDate ||
      leave.startDate < today ||
      leave.startDate > lastDay ||
      leave.employeeName.trim() === ""
    ) {
      continue;
    }

    const href = recordPath(leave.id, "/leaves");
    if (!href) {
      continue;
    }

    items.push({
      id: leave.id,
      employeeName: leave.employeeName.trim(),
      type: leave.type,
      startDate: leave.startDate,
      endDate: leave.endDate,
      href,
    });
  }

  items.sort(
    (left, right) =>
      left.startDate.localeCompare(right.startDate) ||
      compareNames(left.employeeName, right.employeeName) ||
      left.id.localeCompare(right.id),
  );

  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }

    seen.add(item.id);
    return true;
  }).slice(0, UPCOMING_LEAVE_LIMIT);
}

function openProcesses(
  offboarding: readonly DashboardOffboarding[],
  onboarding: readonly DashboardOnboarding[],
): { items: OpenProcessItem[]; href: string | null } {
  const offboardingItems: OpenProcessItem[] = [];

  const offboardingSorted = [...offboarding]
    .filter(
      (item) =>
        item.status === "IN_PROGRESS" &&
        isIsoDate(item.terminationDate) &&
        item.employeeName.trim() !== "" &&
        recordPath(item.id, "/offboarding") !== null,
    )
    .sort(
      (left, right) =>
        left.terminationDate.localeCompare(right.terminationDate) ||
        compareNames(left.employeeName, right.employeeName) ||
        left.id.localeCompare(right.id),
    );

  const seenOffboarding = new Set<string>();
  for (const item of offboardingSorted) {
    if (seenOffboarding.has(item.id)) {
      continue;
    }

    seenOffboarding.add(item.id);
    const href = recordPath(item.id, "/offboarding");
    if (!href) {
      continue;
    }

    offboardingItems.push({
      id: item.id,
      name: item.employeeName.trim(),
      href,
      requiredDone: item.requiredDone,
      requiredTotal: item.requiredTotal,
      progressLabel: requiredProgressLabel(
        item.requiredDone,
        item.requiredTotal,
      ),
    });
  }

  const onboardingSorted = [...onboarding]
    .filter(
      (item) =>
        item.status === "ONBOARDING" &&
        isIsoDate(item.startDate) &&
        item.firstName.trim() !== "" &&
        item.lastName.trim() !== "" &&
        RECORD_ID.test(item.id),
    )
    .sort(compareOnboardingQueue);

  const onboardingItems: OpenProcessItem[] = [];
  const seenOnboarding = new Set<string>();
  for (const item of onboardingSorted) {
    if (seenOnboarding.has(item.id)) {
      continue;
    }

    seenOnboarding.add(item.id);
    onboardingItems.push({
      id: item.id,
      name: `${item.firstName.trim()} ${item.lastName.trim()}`,
      href: employeeCardHref(item.id, "onboarding"),
      requiredDone: item.requiredDone,
      requiredTotal: item.requiredTotal,
      progressLabel: requiredProgressLabel(
        item.requiredDone,
        item.requiredTotal,
      ),
    });
  }

  const ordered = [...offboardingItems, ...onboardingItems];
  const visible = ordered.slice(0, OPEN_PROCESS_LIMIT);
  const omitted = ordered.slice(OPEN_PROCESS_LIMIT);
  const href =
    omitted.length === 0
      ? null
      : omitted.some((item) => item.href.startsWith("/offboarding/"))
        ? "/offboarding"
        : "/onboarding";

  return { items: visible, href };
}

function departmentChart(
  employees: readonly DashboardEmployee[],
): DashboardBar[] | null {
  const counts = new Map<string, number>();

  for (const employee of employees) {
    if (employee.status !== "ACTIVE") {
      continue;
    }

    const department = employee.departmentName.trim();
    if (department === "") {
      continue;
    }

    counts.set(department, (counts.get(department) ?? 0) + 1);
  }

  if (counts.size === 0) {
    return null;
  }

  return [...counts.entries()]
    .sort((left, right) => compareNames(left[0], right[0]))
    .map(([label, value]) => ({ label, value }));
}

function leaveChart(
  leaves: readonly DashboardLeave[],
  holidays: readonly string[],
  today: string,
): DashboardBar[] | null {
  const year = today.slice(0, 4);
  const counts = new Map<string, number>();

  for (const leave of leaves) {
    if (leave.status !== "APPROVED") {
      continue;
    }

    if (
      !isIsoDate(leave.startDate) ||
      !isIsoDate(leave.endDate) ||
      leave.startDate > leave.endDate
    ) {
      continue;
    }

    for (const date of countedLeaveDates(
      leave.startDate,
      leave.endDate,
      leave.type,
      holidays,
    )) {
      if (!date.startsWith(`${year}-`)) {
        continue;
      }

      const month = date.slice(0, 7);
      counts.set(month, (counts.get(month) ?? 0) + 1);
    }
  }

  const total = [...counts.values()].reduce((sum, value) => sum + value, 0);
  if (total === 0) {
    return null;
  }

  return MONTH_LABELS.map((label, index) => {
    const month = String(index + 1).padStart(2, "0");
    return {
      label,
      value: counts.get(`${year}-${month}`) ?? 0,
    };
  });
}

function activityHref(entityType: string, entityId: string): string | null {
  if (entityType === "Employee") {
    return recordPath(entityId, "/employees");
  }

  if (entityType === "LeaveRequest") {
    return recordPath(entityId, "/leaves");
  }

  if (entityType === "OffboardingRecord") {
    return recordPath(entityId, "/offboarding");
  }

  return null;
}

function recentActivity(
  activity: readonly DashboardActivity[],
): ActivityItem[] {
  const items: ActivityItem[] = [];

  for (const entry of activity) {
    const timeLabel = formatDecisionTime(entry.createdAt);
    const summary = entry.summary.trim();
    if (!timeLabel || summary === "" || !RECORD_ID.test(entry.id)) {
      continue;
    }

    items.push({
      id: entry.id,
      createdAt: entry.createdAt,
      timeLabel,
      summary,
      href: activityHref(entry.entityType, entry.entityId),
    });
  }

  items.sort(
    (left, right) =>
      right.createdAt.localeCompare(left.createdAt) ||
      right.id.localeCompare(left.id),
  );

  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }

    seen.add(item.id);
    return true;
  }).slice(0, RECENT_ACTIVITY_LIMIT);
}

export function buildDashboard(
  source: DashboardSource,
  today: string,
): DashboardView {
  if (!isIsoDate(today)) {
    throw new Error("Expected an ISO date.");
  }

  const processes = openProcesses(source.offboarding, source.onboarding);

  return {
    metrics: [
      metric("employees", source.employees.length, employeeListHref({})),
      metric(
        "active",
        source.employees.filter((employee) => employee.status === "ACTIVE")
          .length,
        employeeListHref({ status: "ACTIVE" }),
      ),
      metric(
        "onboarding",
        source.employees.filter((employee) => employee.status === "ONBOARDING")
          .length,
        "/onboarding",
      ),
      metric(
        "pending",
        source.leaves.filter((leave) => leave.status === "PENDING").length,
        leaveListHref({ status: "PENDING" }),
      ),
    ],
    upcomingLeave: upcomingLeave(source.leaves, today),
    openProcesses: processes.items,
    processesHref: processes.href,
    departmentChart: departmentChart(source.employees),
    leaveChart: leaveChart(source.leaves, source.holidays, today),
    activity: recentActivity(source.activity),
  };
}

function emptySource(): DashboardSource {
  return {
    employees: [],
    leaves: [],
    offboarding: [],
    onboarding: [],
    activity: [],
    holidays: companyHolidayDates(),
  };
}

function personName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim();
}

async function readDashboardSource(today: string): Promise<DashboardSource> {
  const year = today.slice(0, 4);
  const yearStart = calendarDate(`${year}-01-01`);
  const yearEnd = calendarDate(`${year}-12-31`);

  const [employees, leaves, offboarding, holidays, activity] =
    await Promise.all([
      prisma.employee.findMany({
        select: {
          id: true,
          firstName: true,
          lastName: true,
          status: true,
          startDate: true,
          department: { select: { name: true } },
          onboardingTasks: { select: { required: true, status: true } },
        },
      }),
      // Метрики, ближайшие отпуска и график дней используют только эти статусы.
      prisma.leaveRequest.findMany({
        where: { status: { in: ["PENDING", "APPROVED"] } },
        select: {
          id: true,
          type: true,
          status: true,
          startDate: true,
          endDate: true,
          employee: { select: { firstName: true, lastName: true } },
        },
      }),
      prisma.offboardingRecord.findMany({
        where: { status: "IN_PROGRESS" },
        select: {
          id: true,
          status: true,
          terminationDate: true,
          employee: { select: { firstName: true, lastName: true } },
          tasks: { select: { required: true, status: true } },
        },
      }),
      prisma.holiday.findMany({
        where: { date: { gte: yearStart, lte: yearEnd } },
        select: { date: true },
        orderBy: { date: "asc" },
      }),
      prisma.auditLog.findMany({
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: RECENT_ACTIVITY_LIMIT,
        select: {
          id: true,
          createdAt: true,
          summary: true,
          entityType: true,
          entityId: true,
        },
      }),
    ]);

  return {
    employees: employees.map((employee) => ({
      id: employee.id,
      firstName: employee.firstName,
      lastName: employee.lastName,
      departmentName: employee.department.name,
      status: employee.status,
      startDate: isoFromDate(employee.startDate),
    })),
    leaves: leaves.map((leave) => ({
      id: leave.id,
      employeeName: personName(
        leave.employee.firstName,
        leave.employee.lastName,
      ),
      type: leave.type,
      status: leave.status,
      startDate: isoFromDate(leave.startDate),
      endDate: isoFromDate(leave.endDate),
    })),
    offboarding: offboarding.map((record) => {
      const progress = requiredTaskCounts(record.tasks);
      return {
        id: record.id,
        employeeName: personName(
          record.employee.firstName,
          record.employee.lastName,
        ),
        status: record.status,
        terminationDate: isoFromDate(record.terminationDate),
        requiredDone: progress.done,
        requiredTotal: progress.total,
      };
    }),
    onboarding: employees
      .filter((employee) => employee.status === "ONBOARDING")
      .map((employee) => {
        const progress = requiredTaskCounts(employee.onboardingTasks);
        return {
          id: employee.id,
          firstName: employee.firstName,
          lastName: employee.lastName,
          status: employee.status,
          startDate: isoFromDate(employee.startDate),
          requiredDone: progress.done,
          requiredTotal: progress.total,
        };
      }),
    activity: activity.map((entry) => ({
      id: entry.id,
      createdAt: entry.createdAt.toISOString(),
      summary: entry.summary,
      entityType: entry.entityType,
      entityId: entry.entityId,
    })),
    holidays: holidays.map((holiday) => isoFromDate(holiday.date)),
  };
}

/**
 * Сводка обзора из PostgreSQL.
 * Без `DATABASE_URL` возвращает пустой экран: `npm test` базу не поднимает.
 */
export async function getDashboard(today: string): Promise<DashboardView> {
  if (!process.env.DATABASE_URL) {
    return buildDashboard(emptySource(), today);
  }

  return buildDashboard(await readDashboardSource(today), today);
}
