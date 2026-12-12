import type { LeaveStatus, LeaveType } from "@/lib/hr/employee-card";
import { addIsoDays, isIsoDate, utcWeekday } from "@/lib/hr/dates";
import { COMPANY_HOLIDAYS } from "@/lib/hr/policy";

const YEAR_MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;
const LINK_ID = /^[A-Za-z0-9_-]+$/;
const MAX_NAMES = 2;

export function isYearMonth(value: string): boolean {
  return YEAR_MONTH.test(value);
}

/** Сдвиг на целое число месяцев. Январь переходит в декабрь предыдущего года. */
export function shiftYearMonth(month: string, delta: number): string {
  if (!isYearMonth(month) || !Number.isInteger(delta)) {
    throw new Error("Expected a year-month.");
  }

  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;
  const total = year * 12 + monthIndex + delta;
  const nextYear = Math.floor(total / 12);
  const nextMonth = total - nextYear * 12 + 1;

  return `${String(nextYear).padStart(4, "0")}-${String(nextMonth).padStart(2, "0")}`;
}

const monthLabel = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatYearMonth(month: string): string {
  if (!isYearMonth(month)) {
    throw new Error("Expected a year-month.");
  }

  const year = Number(month.slice(0, 4));
  const monthIndex = Number(month.slice(5, 7)) - 1;
  return monthLabel.format(new Date(Date.UTC(year, monthIndex, 1)));
}

/** Текущий месяц без query. Остальные — `?month=YYYY-MM`. */
export function leaveCalendarHref(month: string, today: string): string {
  if (!isYearMonth(month) || !isIsoDate(today) || month === today.slice(0, 7)) {
    return "/leaves/calendar";
  }

  return `/leaves/calendar?month=${month}`;
}

export type CalendarLeave = {
  id: string;
  employeeName: string;
  status: LeaveStatus;
  type: LeaveType;
  startDate: string;
  endDate: string;
};

export type CalendarHoliday = {
  date: string;
  name: string;
};

export type CalendarEntry = {
  id: string;
  employeeName: string;
  status: "APPROVED" | "PENDING";
};

export type CalendarCell = {
  date: string;
  holidayName: string | null;
  entries: CalendarEntry[];
  overflow: number;
};

export type LeaveCalendarMonth = {
  month: string;
  label: string;
  weeks: Array<Array<CalendarCell | null>>;
  hasLeave: boolean;
};

function datesInMonth(month: string): string[] {
  const dates: string[] = [];
  let cursor = `${month}-01`;

  while (isIsoDate(cursor) && cursor.startsWith(`${month}-`)) {
    dates.push(cursor);
    cursor = addIsoDays(cursor, 1);
  }

  return dates;
}

function isCalendarStatus(
  status: LeaveStatus,
): status is CalendarEntry["status"] {
  return status === "APPROVED" || status === "PENDING";
}

function isVisibleLeave(
  leave: CalendarLeave,
): leave is CalendarLeave & { status: CalendarEntry["status"] } {
  return (
    isCalendarStatus(leave.status) &&
    LINK_ID.test(leave.id) &&
    leave.employeeName.trim() !== ""
  );
}

function covers(leave: CalendarLeave, date: string): boolean {
  return (
    isIsoDate(leave.startDate) &&
    isIsoDate(leave.endDate) &&
    leave.startDate <= leave.endDate &&
    leave.startDate <= date &&
    date <= leave.endDate
  );
}

/**
 * Сетка месяца с понедельника.
 * На день попадают одобренные и ожидающие заявки, чей диапазон включает эту дату,
 * включая выходные. Отклонённые и отменённые не выводятся.
 * В ячейке два имени, остальные считаются как «+N».
 */
export function buildLeaveCalendar(
  month: string,
  leaves: readonly CalendarLeave[],
  holidays: readonly CalendarHoliday[],
): LeaveCalendarMonth {
  if (!isYearMonth(month)) {
    throw new Error("Expected a year-month.");
  }

  const dates = datesInMonth(month);
  const holidayName = new Map<string, string>();

  for (const holiday of holidays) {
    if (
      isIsoDate(holiday.date) &&
      holiday.date.startsWith(`${month}-`) &&
      holiday.name.trim() !== "" &&
      !holidayName.has(holiday.date)
    ) {
      holidayName.set(holiday.date, holiday.name.trim());
    }
  }

  const visible = leaves.filter(isVisibleLeave);

  const dayCells: CalendarCell[] = dates.map((date) => {
    const matching = visible
      .filter((leave) => covers(leave, date))
      .sort((left, right) => {
        const byName = left.employeeName.localeCompare(right.employeeName, "en");
        return byName === 0 ? left.id.localeCompare(right.id, "en") : byName;
      });

    return {
      date,
      holidayName: holidayName.get(date) ?? null,
      entries: matching.slice(0, MAX_NAMES).map((leave) => ({
        id: leave.id,
        employeeName: leave.employeeName.trim(),
        status: leave.status,
      })),
      overflow: Math.max(0, matching.length - MAX_NAMES),
    };
  });

  const leading = (utcWeekday(dates[0]) + 6) % 7;
  const cells: Array<CalendarCell | null> = [
    ...Array.from({ length: leading }, () => null),
    ...dayCells,
  ];

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: Array<Array<CalendarCell | null>> = [];
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7));
  }

  return {
    month,
    label: formatYearMonth(month),
    weeks,
    hasLeave: dayCells.some((cell) => cell.entries.length > 0 || cell.overflow > 0),
  };
}

/**
 * Пустой месяц с корпоративными днями из политики.
 * Страница читает заявки через `loadLeaveCalendar`.
 */
export async function getLeaveCalendar(month: string): Promise<LeaveCalendarMonth> {
  return buildLeaveCalendar(month, [], COMPANY_HOLIDAYS);
}
