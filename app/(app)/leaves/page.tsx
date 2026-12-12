import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Search } from "lucide-react";
import { redirect } from "next/navigation";

import { PageDescription } from "@/components/layout/page-description";
import { LeaveFilters } from "@/components/leaves/leave-filters";
import { LeaveTable } from "@/components/leaves/leave-table";
import { primaryActionClassName } from "@/components/shared/action-links";
import { EmptyState } from "@/components/shared/empty-state";
import { todayIso } from "@/lib/hr/dates";
import { listLeaves } from "@/lib/hr/leave-service";
import { LEAVE_PAGE_SIZE, leaveListHref } from "@/lib/hr/leaves";
import { parseLeaveListQuery } from "@/lib/validators/leave-list";

export const metadata: Metadata = {
  title: "Leave",
};

export default async function LeavesPage({
  searchParams,
}: PageProps<"/leaves">) {
  const parsed = parseLeaveListQuery(await searchParams);

  if (parsed.redirectHref) {
    redirect(parsed.redirectHref);
  }

  const result = await listLeaves(parsed.query);
  const pageCount = Math.max(1, Math.ceil(result.total / LEAVE_PAGE_SIZE));

  if (parsed.query.page > pageCount) {
    redirect(leaveListHref({ ...parsed.query, page: pageCount }));
  }

  const hasFilters = Boolean(
    parsed.query.employeeId ||
      parsed.query.type ||
      parsed.query.status ||
      parsed.query.from ||
      parsed.query.to,
  );
  const { page, ...filters } = parsed.query;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-start gap-3 min-[1024px]:flex-row min-[1024px]:items-center min-[1024px]:justify-between">
        <PageDescription>Requests that HR creates and decides</PageDescription>
        <Link href="/leaves/new" className={primaryActionClassName}>
          New request
        </Link>
      </div>
      <LeaveFilters
        key={parsed.href}
        today={todayIso()}
        employeeId={parsed.query.employeeId ?? ""}
        type={parsed.query.type ?? ""}
        status={parsed.query.status ?? ""}
        from={parsed.query.from ?? ""}
        to={parsed.query.to ?? ""}
        employees={result.employees}
      />
      {result.total === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={Search}
            title="No requests yet"
            description="Change the query or reset the filters"
            action={{ href: "/leaves", label: "Reset filters" }}
          />
        ) : (
          <EmptyState
            icon={CalendarDays}
            title="No requests yet"
            description="Create a request on behalf of an employee"
            action={{ href: "/leaves/new", label: "New request" }}
          />
        )
      ) : (
        <LeaveTable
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
