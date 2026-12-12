import {
  LEAVE_TYPE_LABEL,
  type LeaveType,
} from "@/lib/hr/employee-card";

/** Темы писем — точные строки раздела 9 ТЗ. */
export const NOTIFICATION_SUBJECT = {
  EMPLOYEE_ACTIVATED: "Доступ к оформлению в Northwind Labs завершён",
  LEAVE_APPROVED: "Отпуск одобрен",
  LEAVE_REJECTED: "Отпуск не одобрен",
  OFFBOARDING_COMPLETED: "Оформление увольнения завершено",
} as const;

function prose(sentences: readonly string[]): string {
  if (sentences.length < 3 || sentences.length > 5) {
    throw new Error("An email body must be 3 to 5 sentences.");
  }

  return sentences.join(" ");
}

export function activationEmailBody(startDate: string): string {
  return prose([
    "Your onboarding at Northwind Labs is complete.",
    `Your start date is ${startDate}.`,
    "You are now an active employee.",
    "This message is informational.",
  ]);
}

export function leaveApprovedEmailBody(
  type: LeaveType,
  startDate: string,
  endDate: string,
  countedDays: number,
): string {
  const label = LEAVE_TYPE_LABEL[type];

  return prose([
    `Your ${label} leave is approved.`,
    `It runs from ${startDate} to ${endDate}.`,
    `The counted length is ${countedDays} days.`,
    "This message is informational.",
  ]);
}

export function leaveRejectedEmailBody(
  type: LeaveType,
  startDate: string,
  endDate: string,
  reason: string,
): string {
  const label = LEAVE_TYPE_LABEL[type];

  return prose([
    `Your ${label} leave from ${startDate} to ${endDate} was not approved.`,
    `The reason is: ${reason}.`,
    "Your annual balance is unchanged.",
    "This message is informational.",
  ]);
}

export function offboardingCompletedEmailBody(terminationDate: string): string {
  return prose([
    "Your offboarding at Northwind Labs is complete.",
    `Your last day is ${terminationDate}.`,
    "This message does not turn off accounts or system access.",
    "This message is informational.",
  ]);
}
