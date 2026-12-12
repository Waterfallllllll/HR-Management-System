const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Календарная дата `YYYY-MM-DD` без сдвига часового пояса. */
export function isIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) {
    return false;
  }

  return day >= 1 && day <= daysInMonth(year, month);
}

/** Сдвиг на целое число календарных лет. 29 февраля сдвигается на 28-е. */
export function shiftIsoYears(iso: string, years: number): string {
  if (!isIsoDate(iso)) {
    throw new Error("Expected an ISO date.");
  }

  const [yearText, monthText, dayText] = iso.split("-");
  const year = Number(yearText) + years;
  const month = Number(monthText);
  const day = Math.min(Number(dayText), daysInMonth(year, month));

  return `${String(year).padStart(4, "0")}-${monthText}-${String(day).padStart(2, "0")}`;
}

export function startDateBounds(today: string): { min: string; max: string } {
  return {
    min: shiftIsoYears(today, -1),
    max: shiftIsoYears(today, 1),
  };
}

/** Календарный день локальной даты сервера. Тесты передают `now` явно. */
export function todayIso(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isoToLocalDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function localDateToIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** 0 — воскресенье, 6 — суббота. День считается в UTC, без локального сдвига. */
export function utcWeekday(iso: string): number {
  if (!isIsoDate(iso)) {
    throw new Error("Expected an ISO date.");
  }

  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/** Сдвиг на целое число календарных дней. Месяц и год переходят сами. */
export function addIsoDays(iso: string, days: number): string {
  if (!isIsoDate(iso) || !Number.isInteger(days)) {
    throw new Error("Expected an ISO date.");
  }

  const [year, month, day] = iso.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  const nextYear = String(utc.getUTCFullYear()).padStart(4, "0");
  const nextMonth = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const nextDay = String(utc.getUTCDate()).padStart(2, "0");
  return `${nextYear}-${nextMonth}-${nextDay}`;
}

/** Каждая дата от `start` до `end` включительно. Пустой диапазон — пустой список. */
export function eachIsoDate(start: string, end: string): string[] {
  if (!isIsoDate(start) || !isIsoDate(end) || start > end) {
    return [];
  }

  const dates: string[] = [];
  let cursor = start;

  while (cursor <= end) {
    dates.push(cursor);
    const next = addIsoDays(cursor, 1);
    if (next <= cursor) {
      break;
    }
    cursor = next;
  }

  return dates;
}
