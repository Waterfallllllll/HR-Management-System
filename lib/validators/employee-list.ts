import { z } from "zod";

import {
  EMPLOYEE_STATUSES,
  employeeListHref,
  type EmployeeListQuery,
  type EmployeeStatus,
} from "@/lib/hr/employees";

const employeeStatusSchema = z.enum(EMPLOYEE_STATUSES);

export const employeeListQuerySchema = z.object({
  q: z.string().trim().min(1).optional(),
  status: employeeStatusSchema.optional(),
  departmentId: z.string().trim().min(1).optional(),
  page: z.number().int().min(1),
});

export type EmployeeListSearchParams = {
  q?: string | string[];
  status?: string | string[];
  departmentId?: string | string[];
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

function isEmployeeStatus(value: string): value is EmployeeStatus {
  return employeeStatusSchema.safeParse(value).success;
}

export function parseEmployeeListQuery(raw: EmployeeListSearchParams): {
  query: EmployeeListQuery;
  href: string;
  redirectHref: string | null;
} {
  const q = readParam(raw.q);
  const status = readParam(raw.status);
  const departmentId = readParam(raw.departmentId);
  const page = readParam(raw.page);

  const qTrimmed = q.value.trim();
  const statusTrimmed = status.value.trim();
  const departmentTrimmed = departmentId.value.trim();
  const pageTrimmed = page.value.trim();
  const pageNumber = /^\d+$/.test(pageTrimmed) ? Number(pageTrimmed) : 1;

  const query = employeeListQuerySchema.parse({
    q: qTrimmed === "" ? undefined : qTrimmed,
    status: isEmployeeStatus(statusTrimmed) ? statusTrimmed : undefined,
    departmentId: departmentTrimmed === "" ? undefined : departmentTrimmed,
    page: pageNumber >= 1 ? pageNumber : 1,
  });
  const href = employeeListHref(query);

  const received = new URLSearchParams();
  if (raw.q !== undefined) {
    received.set("q", q.value);
  }
  if (raw.status !== undefined) {
    received.set("status", status.value);
  }
  if (raw.departmentId !== undefined) {
    received.set("departmentId", departmentId.value);
  }
  if (raw.page !== undefined) {
    received.set("page", page.value);
  }

  const canonical = new URLSearchParams(href.split("?")[1] ?? "");
  const repeated =
    q.repeated || status.repeated || departmentId.repeated || page.repeated;
  const redirectHref =
    repeated || received.toString() !== canonical.toString() ? href : null;

  return { query, href, redirectHref };
}
