import type { LeaveType } from "@/lib/hr/employee-card";
import { LEAVE_TYPES } from "@/lib/hr/employee-card";
import { eachIsoDate, isIsoDate, utcWeekday } from "@/lib/hr/dates";
import { WEEKEND_DAYS } from "@/lib/hr/policy";

const LEAVE_TYPE_SET: ReadonlySet<string> = new Set(LEAVE_TYPES);

function isLeaveType(value: string): value is LeaveType {
  return LEAVE_TYPE_SET.has(value);
}

function countsCalendarDays(type: LeaveType): boolean {
  return type === "SICK";
}

/**
 * Даты заявки, которые входят в подсчёт.
 * Больничный берёт каждый календарный день.
 * Остальные типы пропускают выходные и корпоративные нерабочие дни.
 * День, который и выходной, и праздник, выпадает один раз.
 */
export function countedLeaveDates(
  start: string,
  end: string,
  type: LeaveType,
  holidays: readonly string[],
): string[] {
  const dates = eachIsoDate(start, end);

  if (countsCalendarDays(type)) {
    return dates;
  }

  const holidaySet = new Set(holidays);
  return dates.filter(
    (date) => !WEEKEND_DAYS.has(utcWeekday(date)) && !holidaySet.has(date),
  );
}

/** Число дней заявки от `start` до `end` включительно. */
export function countLeaveDays(
  start: string,
  end: string,
  type: LeaveType,
  holidays: readonly string[],
): number {
  return countedLeaveDates(start, end, type, holidays).length;
}

export function leaveEstimateLabel(type: LeaveType, days: number): string {
  const prefix = countsCalendarDays(type) ? "Calendar days" : "Working days";
  return `${prefix}: ${days}`;
}

/** Подпись предварительного подсчёта. Пока тип не выбран, дни считаются как рабочие. */
export function leaveEstimate(
  start: string,
  end: string,
  type: string,
  holidays: readonly string[],
): string | null {
  if (!isIsoDate(start) || !isIsoDate(end) || end < start) {
    return null;
  }

  const leaveType = isLeaveType(type) ? type : "ANNUAL";
  return leaveEstimateLabel(
    leaveType,
    countLeaveDays(start, end, leaveType, holidays),
  );
}
