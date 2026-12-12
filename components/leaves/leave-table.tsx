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
import { LEAVE_TYPE_LABEL } from "@/lib/hr/employee-card";
import {
  leaveListHref,
  type LeaveListItem,
  type LeaveListQuery,
} from "@/lib/hr/leaves";

export function LeaveTable({
  items,
  page,
  pageSize,
  total,
  query,
}: {
  items: LeaveListItem[];
  page: number;
  pageSize: number;
  total: number;
  query: Omit<LeaveListQuery, "page">;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-outline bg-surface shadow-sm">
      <Table
        label="Leave requests"
        className="w-full max-[1023px]:min-w-[720px] min-[1024px]:table-fixed"
      >
        <TableHeader className="bg-neutral [&_tr]:border-outline">
          <TableRow className="border-outline hover:bg-transparent">
            <Column>Employee</Column>
            <Column>Type</Column>
            <Column>Dates</Column>
            <Column>Days</Column>
            <Column>Status</Column>
            <Column>Created</Column>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((leave) => (
            <TableRow
              key={leave.id}
              className="group relative border-outline hover:bg-neutral"
            >
              <TableHead
                scope="row"
                className="h-[52px] px-4 text-left font-normal whitespace-normal text-on-surface"
              >
                <Link
                  href={`/leaves/${leave.id}`}
                  className="text-sm leading-5 text-on-surface after:absolute after:inset-0 hover:text-primary group-hover:text-primary"
                >
                  {leave.employeeName}
                </Link>
              </TableHead>
              <TableCell className="h-[52px] px-4 text-sm leading-5 whitespace-normal text-on-surface">
                {LEAVE_TYPE_LABEL[leave.type]}
              </TableCell>
              <TableCell className="h-[52px] px-4 text-sm leading-5 whitespace-normal text-on-surface">
                <time dateTime={leave.startDate}>{leave.startDate}</time>
                {" – "}
                <time dateTime={leave.endDate}>{leave.endDate}</time>
              </TableCell>
              <TableCell className="h-[52px] px-4 text-sm leading-5 text-on-surface">
                {leave.countedDays}
              </TableCell>
              <TableCell className="h-[52px] px-4">
                <StatusBadge kind="leave" status={leave.status} />
              </TableCell>
              <TableCell className="h-[52px] px-4 text-sm leading-5 text-on-surface">
                <time dateTime={leave.createdOn}>{leave.createdOn}</time>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        hrefForPage={(nextPage) => leaveListHref({ ...query, page: nextPage })}
      />
    </div>
  );
}

function Column({ children }: { children: string }) {
  return (
    <TableHead className="h-auto px-4 py-2 text-xs leading-4 font-medium text-on-surface-variant">
      {children}
    </TableHead>
  );
}
