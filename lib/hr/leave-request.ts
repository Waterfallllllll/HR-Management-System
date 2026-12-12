import type { LeaveStatus, LeaveType } from "@/lib/hr/employee-card";
import type { EmployeeStatus } from "@/lib/hr/employees";

export type LeaveRequestCommand = "approve" | "reject" | "cancel";

export type LeaveRequestCard = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeStatus: EmployeeStatus;
  type: LeaveType;
  startDate: string;
  endDate: string;
  countedDays: number;
  comment: string | null;
  status: LeaveStatus;
  decisionNote: string | null;
  decidedByName: string | null;
  decidedAt: string | null;
};

export const LEAVE_DIALOG = {
  approveTitle: "Approve this request?",
  approveConfirm: "Approve",
  rejectTitle: "Reject this request?",
  rejectConfirm: "Reject",
  rejectDescription: "The annual balance will not change.",
  cancelTitle: "Return the days to the balance?",
  cancelConfirm: "Cancel leave",
} as const;

const EXCLUDED_DAYS_RULE =
  "Weekends and company days off are excluded. Holidays and weekends stay inside the range, but they are not counted.";

const CALENDAR_DAYS_RULE =
  "Every calendar day in the range is counted, including weekends and company days off.";

const MONTHS = [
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

export function leaveRequestCommands(
  status: LeaveStatus,
  employeeStatus: EmployeeStatus,
): LeaveRequestCommand[] {
  if (status === "PENDING") {
    return ["approve", "reject"];
  }

  if (status === "APPROVED" && employeeStatus !== "TERMINATED") {
    return ["cancel"];
  }

  return [];
}

export function showsDecisionNote(status: LeaveStatus): boolean {
  return status === "REJECTED" || status === "CANCELLED";
}

export function leaveCountExplanation(type: LeaveType): string {
  return type === "SICK" ? CALENDAR_DAYS_RULE : EXCLUDED_DAYS_RULE;
}

export function approveLeaveDescription(type: LeaveType): string {
  if (type === "ANNUAL") {
    return "Counted days will be taken from the annual balance.";
  }

  return "The request status becomes Approved.";
}

export function cancelLeaveDescription(type: LeaveType): string {
  if (type === "ANNUAL") {
    return "Counted days will be returned to the annual balance.";
  }

  return "The request status becomes Cancelled.";
}

/** Время решения в том же виде, что и строка журнала: `Dec 12, 2:30 PM`. */
export function formatDecisionTime(iso: string | null): string | null {
  if (!iso) {
    return null;
  }

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const month = MONTHS[date.getUTCMonth()];
  const day = date.getUTCDate();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  const hour24 = date.getUTCHours();
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 || 12;

  return `${month} ${day}, ${hour12}:${minutes} ${period}`;
}

/** Пока нет схемы Prisma, карточки заявки нет. */
export async function getLeaveRequest(
  id: string,
): Promise<LeaveRequestCard | null> {
  void id;
  return null;
}
