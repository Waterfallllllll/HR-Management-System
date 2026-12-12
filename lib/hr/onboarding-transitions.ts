import type { TaskStatus } from "@/lib/hr/employee-card";
import type { EmployeeStatus } from "@/lib/hr/employees";
import { hrError } from "@/lib/hr/errors";

export type OnboardingTransitionFailure =
  | typeof hrError.INVALID_STATUS
  | typeof hrError.TASK_REQUIRED
  | typeof hrError.ONBOARDING_INCOMPLETE;

/**
 * Допустимые переходы задачи оформления.
 * `CANCELLED` в оформлении MVP не используется.
 */
export function onboardingTaskTransitionError(
  current: TaskStatus,
  next: TaskStatus,
  required: boolean,
): OnboardingTransitionFailure | null {
  if (current === next) {
    return hrError.INVALID_STATUS;
  }

  if (next === "CANCELLED") {
    return hrError.INVALID_STATUS;
  }

  if (next === "SKIPPED") {
    if (required) {
      return hrError.TASK_REQUIRED;
    }

    if (current === "TODO" || current === "IN_PROGRESS") {
      return null;
    }

    return hrError.INVALID_STATUS;
  }

  if (current === "TODO" && (next === "IN_PROGRESS" || next === "DONE")) {
    return null;
  }

  if (current === "IN_PROGRESS" && next === "DONE") {
    return null;
  }

  if (current === "DONE" && next === "IN_PROGRESS") {
    return null;
  }

  if (current === "SKIPPED" && next === "TODO") {
    return null;
  }

  return hrError.INVALID_STATUS;
}

export function completeOnboardingGuard(
  status: EmployeeStatus,
  tasks: readonly { required: boolean; status: TaskStatus }[],
): OnboardingTransitionFailure | null {
  if (status !== "ONBOARDING") {
    return hrError.INVALID_STATUS;
  }

  const incomplete = tasks.some(
    (task) => task.required && task.status !== "DONE",
  );

  if (incomplete) {
    return hrError.ONBOARDING_INCOMPLETE;
  }

  return null;
}
