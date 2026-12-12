import { z } from "zod";

import { LEAVE_STATUSES, LEAVE_TYPES } from "@/lib/hr/employee-card";
import type { LeaveStatus, LeaveType } from "@/lib/hr/employee-card";
import { isIsoDate } from "@/lib/hr/dates";
import { leaveListHref, type LeaveListQuery } from "@/lib/hr/leaves";

const leaveTypeSchema = z.enum(LEAVE_TYPES);
const leaveStatusSchema = z.enum(LEAVE_STATUSES);

export const leaveListQuerySchema = z.object({
  employeeId: z.string().trim().min(1).optional(),
  type: leaveTypeSchema.optional(),
  status: leaveStatusSchema.optional(),
  from: z.string().refine(isIsoDate).optional(),
  to: z.string().refine(isIsoDate).optional(),
  page: z.number().int().min(1),
});

export type LeaveListSearchParams = {
  employeeId?: string | string[];
  type?: string | string[];
  status?: string | string[];
  from?: string | string[];
  to?: string | string[];
  page?: string | string[];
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

function isLeaveType(value: string): value is LeaveType {
  return leaveTypeSchema.safeParse(value).success;
}

function isLeaveStatus(value: string): value is LeaveStatus {
  return leaveStatusSchema.safeParse(value).success;
}

function isoOrEmpty(value: string): string | undefined {
  return isIsoDate(value) ? value : undefined;
}

export function parseLeaveListQuery(raw: LeaveListSearchParams): {
  query: LeaveListQuery;
  href: string;
  redirectHref: string | null;
} {
  const employeeId = readParam(raw.employeeId);
  const type = readParam(raw.type);
  const status = readParam(raw.status);
  const from = readParam(raw.from);
  const to = readParam(raw.to);
  const page = readParam(raw.page);

  const employeeTrimmed = employeeId.value.trim();
  const typeTrimmed = type.value.trim();
  const statusTrimmed = status.value.trim();
  const fromTrimmed = from.value.trim();
  const toTrimmed = to.value.trim();
  const pageTrimmed = page.value.trim();
  const pageNumber = /^\d+$/.test(pageTrimmed) ? Number(pageTrimmed) : 1;

  const query = leaveListQuerySchema.parse({
    employeeId: employeeTrimmed === "" ? undefined : employeeTrimmed,
    type: isLeaveType(typeTrimmed) ? typeTrimmed : undefined,
    status: isLeaveStatus(statusTrimmed) ? statusTrimmed : undefined,
    from: isoOrEmpty(fromTrimmed),
    to: isoOrEmpty(toTrimmed),
    page: pageNumber >= 1 ? pageNumber : 1,
  });
  const href = leaveListHref(query);

  const received = new URLSearchParams();
  if (raw.employeeId !== undefined) {
    received.set("employeeId", employeeId.value);
  }
  if (raw.type !== undefined) {
    received.set("type", type.value);
  }
  if (raw.status !== undefined) {
    received.set("status", status.value);
  }
  if (raw.from !== undefined) {
    received.set("from", from.value);
  }
  if (raw.to !== undefined) {
    received.set("to", to.value);
  }
  if (raw.page !== undefined) {
    received.set("page", page.value);
  }

  const canonical = new URLSearchParams(href.split("?")[1] ?? "");
  const repeated =
    employeeId.repeated ||
    type.repeated ||
    status.repeated ||
    from.repeated ||
    to.repeated ||
    page.repeated;
  const redirectHref =
    repeated || received.toString() !== canonical.toString() ? href : null;

  return { query, href, redirectHref };
}
