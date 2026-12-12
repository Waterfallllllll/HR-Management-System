import { isIsoDate } from "@/lib/hr/dates";
import { isYearMonth, leaveCalendarHref } from "@/lib/hr/leave-calendar";

export type LeaveCalendarSearchParams = {
  month?: string | string[];
  [key: string]: string | string[] | undefined;
};

type ReadParam = {
  value: string;
  repeated: boolean;
};

function readParam(value: string | string[] | undefined): ReadParam {
  if (Array.isArray(value)) {
    return { value: value[0] ?? "", repeated: true };
  }

  return { value: value ?? "", repeated: false };
}

export function parseLeaveCalendarQuery(
  raw: LeaveCalendarSearchParams,
  today: string,
): { month: string; href: string; redirectHref: string | null } {
  const monthParam = readParam(raw.month);
  const trimmed = monthParam.value.trim();
  const current = isIsoDate(today) ? today.slice(0, 7) : "";
  const month = isYearMonth(trimmed) ? trimmed : current;
  const href = leaveCalendarHref(month, today);
  const unknown = Object.entries(raw).some(
    ([key, value]) => key !== "month" && value !== undefined,
  );

  const received = new URLSearchParams();
  if (raw.month !== undefined) {
    received.set("month", monthParam.value);
  }

  const canonical = new URLSearchParams(href.split("?")[1] ?? "");
  const redirectHref =
    unknown || monthParam.repeated || received.toString() !== canonical.toString()
      ? href
      : null;

  return { month, href, redirectHref };
}
