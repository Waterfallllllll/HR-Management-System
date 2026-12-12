/**
 * Политика отпусков Northwind Labs.
 * Числа можно поменять в коде: миграция правил по отделам не нужна.
 */

export const ANNUAL_ENTITLED_DAYS = 20;

/** `Date.getUTCDay`: 0 — воскресенье, 6 — суббота. */
export const WEEKEND_DAYS: ReadonlySet<number> = new Set([0, 6]);

export const COMPANY_HOLIDAYS = [
  { date: "2026-12-25", name: "Company winter day off" },
  { date: "2026-12-26", name: "Company winter day off" },
  { date: "2027-01-01", name: "Company New Year day off" },
] as const;

export function companyHolidayDates(): string[] {
  return COMPANY_HOLIDAYS.map((holiday) => holiday.date);
}
