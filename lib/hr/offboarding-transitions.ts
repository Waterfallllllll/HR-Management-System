import type {
  OffboardingCaseStatus,
  TaskStatus,
} from "@/lib/hr/employee-card";
import { hrError } from "@/lib/hr/errors";
import { onboardingTaskTransitionError } from "@/lib/hr/onboarding-transitions";

export type OffboardingTransitionFailure =
  | typeof hrError.INVALID_STATUS
  | typeof hrError.TASK_REQUIRED
  | typeof hrError.OFFBOARDING_INCOMPLETE;

/** Причина отмены открытых заявок при завершении увольнения. Раздел 8.4 ТЗ. */
export const TERMINATED_PENDING_LEAVE_NOTE =
  "Employee was terminated before the request was decided";

/**
 * Меню задачи увольнения совпадает с оформлением, пока процедура `IN_PROGRESS`.
 * `CANCELLED` ставит только отмена процедуры, не команда строки.
 */
export function offboardingTaskTransitionError(
  current: TaskStatus,
  next: TaskStatus,
  required: boolean,
):
  | typeof hrError.INVALID_STATUS
  | typeof hrError.TASK_REQUIRED
  | null {
  const error = onboardingTaskTransitionError(current, next, required);
  if (error?.code === "ONBOARDING_INCOMPLETE") {
    return hrError.INVALID_STATUS;
  }

  return error;
}

export function completeOffboardingGuard(
  status: OffboardingCaseStatus,
  tasks: readonly { required: boolean; status: TaskStatus }[],
): OffboardingTransitionFailure | null {
  if (status !== "IN_PROGRESS") {
    return hrError.INVALID_STATUS;
  }

  const incomplete = tasks.some(
    (task) => task.required && task.status !== "DONE",
  );

  if (incomplete) {
    return hrError.OFFBOARDING_INCOMPLETE;
  }

  return null;
}

export function cancelOffboardingGuard(
  status: OffboardingCaseStatus,
): OffboardingTransitionFailure | null {
  if (status !== "IN_PROGRESS") {
    return hrError.INVALID_STATUS;
  }

  return null;
}
