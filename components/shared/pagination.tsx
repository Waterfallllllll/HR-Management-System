import Link from "next/link";
import { cn } from "cn";

import { secondaryActionClassName } from "@/components/shared/action-links";
import {
  employeeListHref,
  formatPageRange,
  type EmployeeListQuery,
} from "@/lib/hr/employees";

export function Pagination({
  page,
  pageSize,
  total,
  query,
}: {
  page: number;
  pageSize: number;
  total: number;
  query: Omit<EmployeeListQuery, "page">;
}) {
  const backHref =
    page > 1 ? employeeListHref({ ...query, page: page - 1 }) : null;
  const nextHref =
    page * pageSize < total
      ? employeeListHref({ ...query, page: page + 1 })
      : null;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-start gap-3 border-t border-outline px-4 py-3 min-[640px]:flex-row min-[640px]:items-center min-[640px]:justify-between"
    >
      <p className="text-sm leading-5 text-on-surface-variant">
        {formatPageRange(page, pageSize, total)}
      </p>
      <div className="flex items-center gap-2">
        {backHref ? (
          <Link href={backHref} className={secondaryActionClassName}>
            Back
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={cn(secondaryActionClassName, "pointer-events-none opacity-50")}
          >
            Back
          </span>
        )}
        {nextHref ? (
          <Link href={nextHref} className={secondaryActionClassName}>
            Next
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className={cn(secondaryActionClassName, "pointer-events-none opacity-50")}
          >
            Next
          </span>
        )}
      </div>
    </nav>
  );
}
