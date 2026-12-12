export const EMPLOYEE_STATUSES = [
  "ONBOARDING",
  "ACTIVE",
  "OFFBOARDING",
  "TERMINATED",
] as const;

export const EMPLOYEE_PAGE_SIZE = 10;

export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

export type EmployeeListItem = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  departmentName: string;
  status: EmployeeStatus;
  startDate: string;
  salary: string;
};

export type DepartmentOption = {
  id: string;
  name: string;
};

export type EmployeeListQuery = {
  q?: string;
  status?: EmployeeStatus;
  departmentId?: string;
  page: number;
};

export type EmployeeListResult = {
  items: EmployeeListItem[];
  departments: DepartmentOption[];
  page: number;
  pageSize: number;
  total: number;
};

export function formatPageRange(
  page: number,
  pageSize: number,
  total: number,
): string {
  if (total === 0) {
    return "0–0 of 0";
  }

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return `${start}–${end} of ${total}`;
}

export function employeeListHref(query: Partial<EmployeeListQuery>): string {
  const params = new URLSearchParams();

  if (query.q) {
    params.set("q", query.q);
  }

  if (query.status) {
    params.set("status", query.status);
  }

  if (query.departmentId) {
    params.set("departmentId", query.departmentId);
  }

  if (query.page && query.page > 1) {
    params.set("page", String(query.page));
  }

  const search = params.toString();
  return search === "" ? "/employees" : `/employees?${search}`;
}

export type EmployeeProfile = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  departmentId: string;
  salary: string;
  startDate: string;
  status: EmployeeStatus;
};

export type EmployeeEditDestination =
  | { kind: "form" }
  | { kind: "not-found" }
  | { kind: "redirect"; href: string };

/** Пока нет схемы Prisma, отделов в базе нет. */
export async function listDepartments(): Promise<DepartmentOption[]> {
  return [];
}

/** Пока нет схемы Prisma, карточки сотрудника нет. */
export async function getEmployee(id: string): Promise<EmployeeProfile | null> {
  void id;
  return null;
}

export function employeeEditDestination(
  employee: Pick<EmployeeProfile, "id" | "status"> | null,
): EmployeeEditDestination {
  if (!employee) {
    return { kind: "not-found" };
  }

  if (employee.status === "OFFBOARDING" || employee.status === "TERMINATED") {
    return { kind: "redirect", href: `/employees/${employee.id}` };
  }

  return { kind: "form" };
}

export function canChangeStartDate(status: EmployeeStatus): boolean {
  return status === "ONBOARDING";
}

/** Пока нет схемы Prisma, в базе нет сотрудников и отделов. */
export async function listEmployees(
  query: EmployeeListQuery,
): Promise<EmployeeListResult> {
  return {
    items: [],
    departments: await listDepartments(),
    page: query.page,
    pageSize: EMPLOYEE_PAGE_SIZE,
    total: 0,
  };
}
