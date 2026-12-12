import Link from "next/link";
import { CalendarDays } from "lucide-react";

import { primaryActionClassName } from "@/components/shared/action-links";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  canCreateLeaveRequest,
  LEAVE_TYPE_LABEL,
  type EmployeeCard,
} from "@/lib/hr/employee-card";

export function EmployeeLeaves({ employee }: { employee: EmployeeCard }) {
  const canCreate = canCreateLeaveRequest(employee.status);
  const requestHref = `/leaves/new?employeeId=${employee.id}`;

  return (
    <section
      aria-labelledby="employee-tab-leave"
      className="flex flex-col gap-4"
    >
      {employee.leaves.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No requests yet"
          description="Create a request on behalf of an employee"
          action={
            canCreate ? { href: requestHref, label: "New request" } : undefined
          }
        />
      ) : (
        <>
          {canCreate ? (
            <div className="flex justify-end">
              <Link href={requestHref} className={primaryActionClassName}>
                New request
              </Link>
            </div>
          ) : null}
          <div className="overflow-hidden rounded-md border border-outline bg-surface shadow-sm">
            <Table
              label="Leave requests"
              className="w-full max-[1023px]:min-w-[640px] min-[1024px]:table-fixed"
            >
              <TableHeader className="bg-neutral [&_tr]:border-outline">
                <TableRow className="border-outline hover:bg-transparent">
                  <Column>Type</Column>
                  <Column>Dates</Column>
                  <Column>Days</Column>
                  <Column>Status</Column>
                  <Column>Created</Column>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employee.leaves.map((leave) => (
                  <TableRow
                    key={leave.id}
                    className="group relative border-outline hover:bg-neutral"
                  >
                    <TableHead
                      scope="row"
                      className="h-[52px] px-4 text-left font-normal text-on-surface"
                    >
                      <Link
                        href={`/leaves/${leave.id}`}
                        className="text-sm leading-5 text-on-surface after:absolute after:inset-0 hover:text-primary group-hover:text-primary"
                      >
                        {LEAVE_TYPE_LABEL[leave.type]}
                      </Link>
                    </TableHead>
                    <TableCell className="h-[52px] px-4 text-sm leading-5 text-on-surface">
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
          </div>
        </>
      )}
    </section>
  );
}

function Column({ children }: { children: string }) {
  return (
    <TableHead className="h-auto px-4 py-2 text-xs leading-4 font-medium text-on-surface-variant">
      {children}
    </TableHead>
  );
}
