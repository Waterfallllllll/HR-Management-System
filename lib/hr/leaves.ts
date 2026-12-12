import type { LeaveStatus, LeaveType } from "@/lib/hr/employee-card";
import { companyHolidayDates } from "@/lib/hr/policy";

export const LEAVE_PAGE_SIZE = 10;

export type LeaveEmployeeOption = {
  id: string;
  name: string;
  startDate: string;
};

export type LeaveListItem = {
  id: string;
  employeeName: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  countedDays: number;
  status: LeaveStatus;
  createdOn: string;
};

export type LeaveListQuery = {
  employeeId?: string;
  type?: LeaveType;
  status?: LeaveStatus;
  from?: string;
  to?: string;
  page: number;
};

export type LeaveListResult = {
  items: LeaveListItem[];
  employees: LeaveEmployeeOption[];
  page: number;
  pageSize: number;
  total: number;
};

export function leaveListHref(query: Partial<LeaveListQuery>): string {
  const params = new URLSearchParams();

  if (query.employeeId) {
    params.set("employeeId", query.employeeId);
  }

  if (query.type) {
    params.set("type", query.type);
  }

  if (query.status) {
    params.set("status", query.status);
  }

  if (query.from) {
    params.set("from", query.from);
  }

  if (query.to) {
    params.set("to", query.to);
  }

  if (query.page && query.page > 1) {
    params.set("page", String(query.page));
  }

  const search = params.toString();
  return search === "" ? "/leaves" : `/leaves?${search}`;
}

export function preselectedEmployeeId(
  employees: readonly { id: string }[],
  employeeId: string,
): string {
  return employees.some((employee) => employee.id === employeeId)
    ? employeeId
    : "";
}

/** Пока нет таблицы Holiday, форма считает дни по трём корпоративным датам из ТЗ. */
export function listHolidayDates(): readonly string[] {
  return companyHolidayDates();
}

/** Пока нет схемы Prisma, активных сотрудников нет. */
export async function listActiveEmployees(): Promise<LeaveEmployeeOption[]> {
  return [];
}

/** Пока нет схемы Prisma, заявок и сотрудников для фильтра нет. */
export async function listLeaves(
  query: LeaveListQuery,
): Promise<LeaveListResult> {
  return {
    items: [],
    employees: [],
    page: query.page,
    pageSize: LEAVE_PAGE_SIZE,
    total: 0,
  };
}
