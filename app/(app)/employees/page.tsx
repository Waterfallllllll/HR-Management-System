import type { Metadata } from "next";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import { redirect } from "next/navigation";

import { EmployeeFilters } from "@/components/employees/employee-filters";
import { EmployeeTable } from "@/components/employees/employee-table";
import { PageDescription } from "@/components/layout/page-description";
import { primaryActionClassName } from "@/components/shared/action-links";
import { EmptyState } from "@/components/shared/empty-state";
import {
  EMPLOYEE_PAGE_SIZE,
  employeeListHref,
} from "@/lib/hr/employees";
import { listEmployees } from "@/lib/hr/employee-service";
import { parseEmployeeListQuery } from "@/lib/validators/employee-list";

export const metadata: Metadata = {
  title: "Employees",
};

export default async function EmployeesPage({
  searchParams,
}: PageProps<"/employees">) {
  const parsed = parseEmployeeListQuery(await searchParams);

  if (parsed.redirectHref) {
    redirect(parsed.redirectHref);
  }

  const result = await listEmployees(parsed.query);
  const pageCount = Math.max(1, Math.ceil(result.total / EMPLOYEE_PAGE_SIZE));

  if (parsed.query.page > pageCount) {
    redirect(employeeListHref({ ...parsed.query, page: pageCount }));
  }

  const hasFilters = Boolean(
    parsed.query.q || parsed.query.status || parsed.query.departmentId,
  );
  const { page, ...filters } = parsed.query;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-start gap-3 min-[1024px]:flex-row min-[1024px]:items-center min-[1024px]:justify-between">
        <PageDescription>Profiles, statuses, and search</PageDescription>
        <Link href="/employees/new" className={primaryActionClassName}>
          New employee
        </Link>
      </div>
      <EmployeeFilters
        key={parsed.href}
        q={parsed.query.q ?? ""}
        status={parsed.query.status ?? ""}
        departmentId={parsed.query.departmentId ?? ""}
        departments={result.departments}
      />
      {result.total === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={Search}
            title="No people found"
            description="Change the query or reset the filters"
            action={{ href: "/employees", label: "Reset filters" }}
          />
        ) : (
          <EmptyState
            icon={Users}
            title="No employees yet"
            description="Create a profile, and the system will add onboarding tasks"
            action={{ href: "/employees/new", label: "New employee" }}
          />
        )
      ) : (
        <EmployeeTable
          items={result.items}
          page={page}
          pageSize={result.pageSize}
          total={result.total}
          query={filters}
        />
      )}
    </div>
  );
}
