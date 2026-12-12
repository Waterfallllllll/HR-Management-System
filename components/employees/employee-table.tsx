import Link from "next/link";

import { Pagination } from "@/components/shared/pagination";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatUsd } from "@/lib/format/usd";
import {
  employeeListHref,
  type EmployeeListItem,
  type EmployeeListQuery,
} from "@/lib/hr/employees";

export function EmployeeTable({
  items,
  page,
  pageSize,
  total,
  query,
}: {
  items: EmployeeListItem[];
  page: number;
  pageSize: number;
  total: number;
  query: Omit<EmployeeListQuery, "page">;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-outline bg-surface shadow-sm">
      <Table
        label="Employees"
        className="w-full max-[1023px]:min-w-[720px] min-[1024px]:table-fixed"
      >
        <TableHeader className="bg-neutral [&_tr]:border-outline">
          <TableRow className="border-outline hover:bg-transparent">
            <TableHead className="h-auto px-4 py-2 text-xs leading-4 font-medium text-on-surface-variant">
              Employee
            </TableHead>
            <TableHead className="h-auto px-4 py-2 text-xs leading-4 font-medium text-on-surface-variant">
              Job title
            </TableHead>
            <TableHead className="h-auto px-4 py-2 text-xs leading-4 font-medium text-on-surface-variant">
              Department
            </TableHead>
            <TableHead className="h-auto px-4 py-2 text-xs leading-4 font-medium text-on-surface-variant">
              Status
            </TableHead>
            <TableHead className="h-auto px-4 py-2 text-xs leading-4 font-medium text-on-surface-variant">
              Start date
            </TableHead>
            <TableHead className="h-auto px-4 py-2 text-right text-xs leading-4 font-medium text-on-surface-variant">
              Salary
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((employee) => (
            <TableRow
              key={employee.id}
              className="group relative border-outline hover:bg-neutral"
            >
              <TableHead
                scope="row"
                className="h-[52px] px-4 text-left font-normal whitespace-normal text-on-surface"
              >
                <Link
                  href={`/employees/${employee.id}`}
                  className="text-sm leading-5 text-on-surface after:absolute after:inset-0 hover:text-primary group-hover:text-primary"
                >
                  {employee.firstName} {employee.lastName}
                </Link>
                <p className="text-xs leading-4 text-on-surface-variant">
                  {employee.email}
                </p>
              </TableHead>
              <TableCell className="h-[52px] px-4 text-sm leading-5 whitespace-normal text-on-surface">
                {employee.jobTitle}
              </TableCell>
              <TableCell className="h-[52px] px-4 text-sm leading-5 whitespace-normal text-on-surface">
                {employee.departmentName}
              </TableCell>
              <TableCell className="h-[52px] px-4">
                <StatusBadge status={employee.status} />
              </TableCell>
              <TableCell className="h-[52px] px-4 text-sm leading-5 text-on-surface">
                <time dateTime={employee.startDate}>{employee.startDate}</time>
              </TableCell>
              <TableCell className="h-[52px] px-4 text-right text-sm leading-5 text-on-surface">
                {formatUsd(employee.salary)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        hrefForPage={(nextPage) => employeeListHref({ ...query, page: nextPage })}
      />
    </div>
  );
}
