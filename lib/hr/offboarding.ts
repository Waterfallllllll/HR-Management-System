import {
  OFFBOARDING_CASE_STATUSES,
  OFFBOARDING_REASON_LABEL,
  OFFBOARDING_REASONS,
  remainingRequiredTitles,
  requiredProgressLabel,
  requiredTaskCounts,
  type LeaveType,
  type OffboardingCaseStatus,
  type OffboardingReason,
  type TaskOwner,
  type TaskStatus,
} from "@/lib/hr/employee-card";
import type { EmployeeStatus } from "@/lib/hr/employees";
import { shiftIsoYears } from "@/lib/hr/dates";

export const OFFBOARDING_PAGE_SIZE = 10;

export const OFFBOARDING_STATUS_LABEL: Record<OffboardingCaseStatus, string> = {
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const OFFBOARDING_DIALOG = {
  startTitle: "Start offboarding?",
  startDescription: "The employee status becomes Offboarding.",
  startConfirm: "Start",
  completeTitle: "Complete offboarding?",
  completeDescription:
    "The system will mark the employee as terminated and will not revoke access in external services.",
  completeConfirm: "Complete",
  cancelTitle: "Restore the employee's previous status?",
  cancelDescription:
    "Open checklist tasks that are not done become Cancelled.",
  cancelConfirm: "Cancel offboarding",
} as const;

export type OffboardingFutureLeave = {
  id: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
};

export type OffboardingEmployeeOption = {
  id: string;
  name: string;
  startDate: string;
  status: Extract<EmployeeStatus, "ACTIVE" | "ONBOARDING">;
  futureApprovedLeaves: OffboardingFutureLeave[];
};

export type OffboardingListItem = {
  id: string;
  employeeName: string;
  terminationDate: string;
  reason: OffboardingReason;
  requiredDone: number;
  requiredTotal: number;
  status: OffboardingCaseStatus;
};

export type OffboardingListQuery = {
  status?: OffboardingCaseStatus;
  page: number;
};

export type OffboardingListResult = {
  items: OffboardingListItem[];
  page: number;
  pageSize: number;
  total: number;
};

export type OffboardingTaskView = {
  id: string;
  templateKey: string;
  sortOrder: number;
  title: string;
  description: string | null;
  owner: TaskOwner;
  required: boolean;
  status: TaskStatus;
  dueDate: string | null;
};

export type OffboardingRecordCard = {
  id: string;
  employeeId: string;
  employeeName: string;
  terminationDate: string;
  reason: OffboardingReason;
  reasonNote: string | null;
  status: OffboardingCaseStatus;
  tasks: OffboardingTaskView[];
  futureApprovedLeaves: OffboardingFutureLeave[];
};

export type OffboardingCommand = "complete" | "cancel";

export type OffboardingFinishState =
  | { kind: "hidden" }
  | { kind: "blocked"; remaining: string[] }
  | { kind: "ready" };

export function offboardingListHref(
  query: Partial<OffboardingListQuery>,
): string {
  const params = new URLSearchParams();

  if (query.status) {
    params.set("status", query.status);
  }

  if (query.page && query.page > 1) {
    params.set("page", String(query.page));
  }

  const search = params.toString();
  return search === "" ? "/offboarding" : `/offboarding?${search}`;
}

export function preselectedOffboardingEmployeeId(
  employees: readonly { id: string }[],
  employeeId: string,
): string {
  return employees.some((employee) => employee.id === employeeId)
    ? employeeId
    : "";
}

export function terminationDateBounds(
  today: string,
  employmentStart: string,
): { min: string; max: string } {
  const max = shiftIsoYears(today, 1);
  return {
    min: employmentStart,
    max,
  };
}

export function offboardingProgressLabel(
  done: number,
  total: number,
): string {
  return requiredProgressLabel(done, total);
}

export function offboardingReasonLabel(reason: OffboardingReason): string {
  return OFFBOARDING_REASON_LABEL[reason];
}

export function isOffboardingCaseStatus(
  value: string,
): value is OffboardingCaseStatus {
  return (OFFBOARDING_CASE_STATUSES as readonly string[]).includes(value);
}

export function isOffboardingReason(value: string): value is OffboardingReason {
  return (OFFBOARDING_REASONS as readonly string[]).includes(value);
}

export function offboardingCommands(
  status: OffboardingCaseStatus,
): OffboardingCommand[] {
  if (status !== "IN_PROGRESS") {
    return [];
  }

  return ["complete", "cancel"];
}

export function offboardingCommandsVisible(
  status: OffboardingCaseStatus,
): boolean {
  return status === "IN_PROGRESS";
}

export function offboardingFinishState(
  status: OffboardingCaseStatus,
  tasks: readonly Pick<
    OffboardingTaskView,
    "required" | "status" | "title" | "sortOrder"
  >[],
): OffboardingFinishState {
  if (status !== "IN_PROGRESS") {
    return { kind: "hidden" };
  }

  const remaining = remainingRequiredTitles(tasks);
  if (remaining.length > 0) {
    return { kind: "blocked", remaining };
  }

  return { kind: "ready" };
}

export function offboardingTaskCounts(
  tasks: readonly Pick<OffboardingTaskView, "required" | "status">[],
): { done: number; total: number } {
  return requiredTaskCounts(tasks);
}

export function orderedOffboardingTasks(
  tasks: readonly OffboardingTaskView[],
): OffboardingTaskView[] {
  return [...tasks].sort((left, right) => left.sortOrder - right.sortOrder);
}

export function futureLeaveSummary(
  leaves: readonly OffboardingFutureLeave[],
): string {
  const count = leaves.length;
  if (count === 1) {
    return "1 approved leave starts today or later.";
  }

  return `${count} approved leaves start today or later.`;
}

/** Окно страницы: сначала открытые процедуры, затем остальные. */
export function offboardingListWindow(
  inProgressTotal: number,
  page: number,
  pageSize: number,
): {
  inProgressSkip: number;
  inProgressTake: number;
  restSkip: number;
  restTake: number;
} {
  const openTotal = Math.max(0, inProgressTotal);
  const start = Math.max(0, page - 1) * pageSize;
  const inProgressSkip = Math.min(start, openTotal);
  const inProgressTake = Math.min(pageSize, openTotal - inProgressSkip);
  const restSkip = Math.max(0, start - openTotal);
  const restTake = pageSize - inProgressTake;

  return { inProgressSkip, inProgressTake, restSkip, restTake };
}
