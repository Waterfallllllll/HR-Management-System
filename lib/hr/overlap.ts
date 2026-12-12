import type { LeaveStatus } from "@/lib/hr/employee-card";

export type LeaveDateRange = {
  startDate: string;
  endDate: string;
};

export type BlockingLeave = LeaveDateRange & {
  id: string;
  status: LeaveStatus;
};

/** Пересечение включает общий граничный день: `startA <= endB` и `startB <= endA`. */
export function rangesOverlap(left: LeaveDateRange, right: LeaveDateRange): boolean {
  return left.startDate <= right.endDate && right.startDate <= left.endDate;
}

/**
 * Заявки `PENDING` и `APPROVED`, чей диапазон пересекается с кандидатом.
 * `REJECTED` и `CANCELLED` в выборку не входят. `ignoreId` — заявка, которую решают.
 */
export function blockingOverlaps(
  candidate: LeaveDateRange,
  existing: readonly BlockingLeave[],
  ignoreId?: string,
): BlockingLeave[] {
  return existing.filter((leave) => {
    if (ignoreId !== undefined && leave.id === ignoreId) {
      return false;
    }

    if (leave.status !== "PENDING" && leave.status !== "APPROVED") {
      return false;
    }

    return rangesOverlap(candidate, leave);
  });
}
