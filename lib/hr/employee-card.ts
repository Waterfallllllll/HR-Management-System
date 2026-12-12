import type { EmployeeStatus } from "@/lib/hr/employees";

export const EMPLOYEE_TABS = [
  "profile",
  "onboarding",
  "leave",
  "offboarding",
] as const;

export type EmployeeTab = (typeof EMPLOYEE_TABS)[number];

export const TASK_STATUSES = [
  "TODO",
  "IN_PROGRESS",
  "DONE",
  "SKIPPED",
  "CANCELLED",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_OWNERS = ["HR", "IT", "MANAGER"] as const;

export type TaskOwner = (typeof TASK_OWNERS)[number];

export const LEAVE_TYPES = ["ANNUAL", "SICK", "UNPAID", "OTHER"] as const;

export type LeaveType = (typeof LEAVE_TYPES)[number];

export const LEAVE_STATUSES = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
] as const;

export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export const OFFBOARDING_CASE_STATUSES = [
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;

export type OffboardingCaseStatus = (typeof OFFBOARDING_CASE_STATUSES)[number];

export const OFFBOARDING_REASONS = [
  "RESIGNATION",
  "MUTUAL",
  "CONTRACT_END",
  "OTHER",
] as const;

export type OffboardingReason = (typeof OFFBOARDING_REASONS)[number];

export const LEAVE_TYPE_LABEL: Record<LeaveType, string> = {
  ANNUAL: "Annual",
  SICK: "Sick",
  UNPAID: "Unpaid",
  OTHER: "Other",
};

export const OFFBOARDING_REASON_LABEL: Record<OffboardingReason, string> = {
  RESIGNATION: "Resignation",
  MUTUAL: "Mutual agreement",
  CONTRACT_END: "Contract end",
  OTHER: "Other",
};

export type LeaveBalanceYear = {
  year: number;
  entitledDays: number;
  adjustmentDays: number;
  usedDays: number;
};

export type OnboardingTaskView = {
  id: string;
  sortOrder: number;
  title: string;
  description: string | null;
  owner: TaskOwner;
  required: boolean;
  status: TaskStatus;
  dueDate: string;
};

export type EmployeeLeaveRow = {
  id: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  countedDays: number;
  status: LeaveStatus;
  createdOn: string;
};

export type OffboardingSummary = {
  id: string;
  terminationDate: string;
  reason: OffboardingReason;
  status: OffboardingCaseStatus;
  requiredDone: number;
  requiredTotal: number;
};

export type EmployeeCard = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  jobTitle: string;
  departmentName: string;
  salary: string;
  startDate: string;
  terminationDate: string | null;
  status: EmployeeStatus;
  balances: LeaveBalanceYear[];
  tasks: OnboardingTaskView[];
  leaves: EmployeeLeaveRow[];
  offboarding: OffboardingSummary | null;
};

export type EmployeeCardSearchParams = {
  tab?: string | string[];
};

export type HeaderAction = {
  label:
    | "Edit"
    | "Onboarding tasks"
    | "New request"
    | "Start offboarding"
    | "Go to offboarding";
  href: string;
  tone: "primary" | "secondary";
};

export type TaskCommand = "start" | "done" | "skip" | "reopen";

export const TASK_COMMAND_LABEL: Record<TaskCommand, string> = {
  start: "Start",
  done: "Done",
  skip: "Skip",
  reopen: "To do",
};

const TAB_LABEL: Record<EmployeeTab, string> = {
  profile: "Profile",
  onboarding: "Onboarding",
  leave: "Leave",
  offboarding: "Offboarding",
};

export function employeeTabLabel(tab: EmployeeTab): string {
  return TAB_LABEL[tab];
}

export function isEmployeeTab(value: string): value is EmployeeTab {
  return (EMPLOYEE_TABS as readonly string[]).includes(value);
}

export function employeeCardHref(id: string, tab: EmployeeTab = "profile"): string {
  if (tab === "profile") {
    return `/employees/${id}`;
  }

  return `/employees/${id}?tab=${tab}`;
}

export function onboardingTabHref(id: string): string {
  return `${employeeCardHref(id, "onboarding")}#onboarding`;
}

function readTab(value: string | string[] | undefined): {
  value: string;
  repeated: boolean;
  present: boolean;
} {
  if (value === undefined) {
    return { value: "", repeated: false, present: false };
  }

  if (Array.isArray(value)) {
    return { value: value[0] ?? "", repeated: true, present: true };
  }

  return { value, repeated: false, present: true };
}

export function parseEmployeeCardQuery(
  id: string,
  raw: EmployeeCardSearchParams,
): { tab: EmployeeTab; redirectHref: string | null } {
  const tab = readTab(raw.tab);
  const trimmed = tab.value.trim();
  const selected = isEmployeeTab(trimmed) ? trimmed : "profile";
  const href = employeeCardHref(id, selected);
  const received = tab.present ? `tab=${tab.value}` : "";
  const canonical = selected === "profile" ? "" : `tab=${selected}`;
  const redirectHref =
    tab.repeated || received !== canonical ? href : null;

  return { tab: selected, redirectHref };
}

export function employeeHeaderActions(
  employee: { id: string; status: EmployeeStatus },
  offboardingId: string | null,
): HeaderAction[] {
  if (employee.status === "ONBOARDING") {
    return [
      {
        label: "Edit",
        href: `/employees/${employee.id}/edit`,
        tone: "secondary",
      },
      {
        label: "Onboarding tasks",
        href: onboardingTabHref(employee.id),
        tone: "secondary",
      },
    ];
  }

  if (employee.status === "ACTIVE") {
    return [
      {
        label: "Edit",
        href: `/employees/${employee.id}/edit`,
        tone: "secondary",
      },
      {
        label: "New request",
        href: `/leaves/new?employeeId=${employee.id}`,
        tone: "primary",
      },
      {
        label: "Start offboarding",
        href: `/offboarding/new?employeeId=${employee.id}`,
        tone: "secondary",
      },
    ];
  }

  if (employee.status === "OFFBOARDING" && offboardingId) {
    return [
      {
        label: "Go to offboarding",
        href: `/offboarding/${offboardingId}`,
        tone: "secondary",
      },
    ];
  }

  return [];
}

export function canAdjustBalance(status: EmployeeStatus): boolean {
  return status === "ACTIVE" || status === "ONBOARDING";
}

export function canCreateLeaveRequest(status: EmployeeStatus): boolean {
  return status === "ACTIVE";
}

export function canStartOffboarding(
  status: EmployeeStatus,
  offboardingStatus: OffboardingCaseStatus | null,
): boolean {
  if (status !== "ACTIVE" && status !== "ONBOARDING") {
    return false;
  }

  return offboardingStatus !== "IN_PROGRESS";
}

export function balanceDisplayYears(today: string): [number, number] {
  const year = Number(today.slice(0, 4));
  return [year, year + 1];
}

export function annualAvailableDays(balance: LeaveBalanceYear): number {
  return balance.entitledDays + balance.adjustmentDays - balance.usedDays;
}

export function formatAnnualAvailability(balance: LeaveBalanceYear): string {
  const available = annualAvailableDays(balance);
  const pool = balance.entitledDays + balance.adjustmentDays;
  return `${available} of ${pool} available`;
}

export function requiredTaskCounts(
  tasks: readonly Pick<OnboardingTaskView, "required" | "status">[],
): { done: number; total: number } {
  const required = tasks.filter((task) => task.required);
  return {
    done: required.filter((task) => task.status === "DONE").length,
    total: required.length,
  };
}

export function requiredProgressLabel(done: number, total: number): string {
  return `${done} of ${total} required`;
}

export function remainingRequiredTitles(
  tasks: readonly Pick<OnboardingTaskView, "required" | "status" | "title" | "sortOrder">[],
): string[] {
  return tasks
    .filter((task) => task.required && task.status !== "DONE")
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((task) => task.title);
}

export type OnboardingFinishState =
  | { kind: "hidden" }
  | { kind: "blocked"; remaining: string[] }
  | { kind: "ready" };

export function onboardingFinishState(
  status: EmployeeStatus,
  tasks: readonly Pick<OnboardingTaskView, "required" | "status" | "title" | "sortOrder">[],
): OnboardingFinishState {
  if (status !== "ONBOARDING") {
    return { kind: "hidden" };
  }

  const remaining = remainingRequiredTitles(tasks);
  if (remaining.length > 0) {
    return { kind: "blocked", remaining };
  }

  return { kind: "ready" };
}

export function onboardingCommandsVisible(status: EmployeeStatus): boolean {
  return status === "ONBOARDING";
}

export function taskMenuCommands(
  task: Pick<OnboardingTaskView, "required" | "status">,
  commandsVisible: boolean,
): TaskCommand[] {
  if (!commandsVisible || task.status === "CANCELLED") {
    return [];
  }

  const commands: TaskCommand[] = [];

  if (task.status === "SKIPPED") {
    commands.push("reopen");
    return commands;
  }

  if (task.status === "TODO" || task.status === "DONE") {
    commands.push("start");
  }

  if (task.status === "TODO" || task.status === "IN_PROGRESS") {
    commands.push("done");
  }

  if (!task.required && task.status !== "DONE") {
    commands.push("skip");
  }

  return commands;
}

export function taskCommandStatus(command: TaskCommand): TaskStatus {
  switch (command) {
    case "start":
      return "IN_PROGRESS";
    case "done":
      return "DONE";
    case "skip":
      return "SKIPPED";
    case "reopen":
      return "TODO";
  }
}

export function isTaskOverdue(
  task: { status: TaskStatus; dueDate: string | null },
  today: string,
): boolean {
  if (!task.dueDate) {
    return false;
  }

  return (
    task.dueDate < today &&
    task.status !== "DONE" &&
    task.status !== "SKIPPED" &&
    task.status !== "CANCELLED"
  );
}

export function taskOwnerLabel(owner: TaskOwner): string {
  if (owner === "MANAGER") {
    return "Manager";
  }

  return owner;
}

export function tasksInOrder(
  tasks: readonly OnboardingTaskView[],
): OnboardingTaskView[] {
  return [...tasks].sort((left, right) => left.sortOrder - right.sortOrder);
}

/** Пока нет схемы Prisma, карточки сотрудника нет. */
export async function getEmployeeCard(id: string): Promise<EmployeeCard | null> {
  void id;
  return null;
}
