import Link from "next/link";

import { RequiredProgress } from "@/components/employees/required-progress";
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
import {
  offboardingListHref,
  offboardingProgressLabel,
  offboardingReasonLabel,
  type OffboardingListItem,
  type OffboardingListQuery,
} from "@/lib/hr/offboarding";

export function OffboardingTable({
  items,
  page,
  pageSize,
  total,
  query,
}: {
  items: OffboardingListItem[];
  page: number;
  pageSize: number;
  total: number;
  query: Omit<OffboardingListQuery, "page">;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-outline bg-surface shadow-sm">
      <Table
        label="Offboarding cases"
        className="w-full max-[1023px]:min-w-[720px] min-[1024px]:table-fixed"
      >
        <TableHeader className="bg-neutral [&_tr]:border-outline">
          <TableRow className="border-outline hover:bg-transparent">
            <Column>Employee</Column>
            <Column>Last day</Column>
            <Column>Reason</Column>
            <Column>Progress</Column>
            <Column>Status</Column>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((record) => (
            <TableRow
              key={record.id}
              className="group relative border-outline hover:bg-neutral"
            >
              <TableHead
                scope="row"
                className="h-[52px] px-4 text-left font-normal whitespace-normal text-on-surface"
              >
                <Link
                  href={`/offboarding/${record.id}`}
                  className="text-sm leading-5 text-on-surface after:absolute after:inset-0 hover:text-primary group-hover:text-primary"
                >
                  {record.employeeName}
                </Link>
              </TableHead>
              <TableCell className="h-[52px] px-4 text-sm leading-5 whitespace-normal text-on-surface">
                <time dateTime={record.terminationDate}>
                  {record.terminationDate}
                </time>
              </TableCell>
              <TableCell className="h-[52px] px-4 text-sm leading-5 whitespace-normal text-on-surface">
                {offboardingReasonLabel(record.reason)}
              </TableCell>
              <TableCell className="h-[52px] px-4">
                <RequiredProgress
                  id={`offboarding-row-${record.id}`}
                  done={record.requiredDone}
                  total={record.requiredTotal}
                  label={offboardingProgressLabel(
                    record.requiredDone,
                    record.requiredTotal,
                  )}
                />
              </TableCell>
              <TableCell className="h-[52px] px-4">
                <StatusBadge kind="offboarding" status={record.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        hrefForPage={(nextPage) =>
          offboardingListHref({ ...query, page: nextPage })
        }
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
