import Link from "next/link";

import { Pagination } from "@/components/shared/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  auditListHref,
  type AuditListItem,
  type AuditListQuery,
} from "@/lib/hr/audit";

const linkClassName =
  "rounded-sm text-sm leading-5 text-on-surface after:absolute after:inset-0 hover:text-primary group-hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

export function AuditTable({
  items,
  page,
  pageSize,
  total,
  query,
}: {
  items: AuditListItem[];
  page: number;
  pageSize: number;
  total: number;
  query: Omit<AuditListQuery, "page">;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-outline bg-surface shadow-sm">
      <Table
        label="Audit log"
        className="w-full max-[1023px]:min-w-[720px] min-[1024px]:table-fixed"
      >
        <TableHeader className="bg-neutral [&_tr]:border-outline">
          <TableRow className="border-outline hover:bg-transparent">
            <Column>Time</Column>
            <Column>Event</Column>
            <Column>Record</Column>
            <Column>HR employee</Column>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((entry) => (
            <TableRow
              key={entry.id}
              className="group relative border-outline hover:bg-neutral"
            >
              <TableCell className="h-[52px] px-4 text-sm leading-5 whitespace-nowrap text-on-surface">
                <time dateTime={entry.createdAt}>{entry.timeLabel}</time>
              </TableCell>
              <TableCell className="h-[52px] px-4 text-sm leading-5 whitespace-normal text-on-surface">
                {entry.event}
              </TableCell>
              <TableHead
                scope="row"
                className="h-[52px] px-4 text-left font-normal whitespace-normal text-on-surface"
              >
                {entry.href ? (
                  <Link href={entry.href} className={linkClassName}>
                    {entry.recordLabel}
                  </Link>
                ) : (
                  entry.recordLabel
                )}
              </TableHead>
              <TableCell className="h-[52px] px-4 text-sm leading-5 whitespace-normal text-on-surface">
                {entry.actorName}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pagination
        page={page}
        pageSize={pageSize}
        total={total}
        hrefForPage={(nextPage) => auditListHref({ ...query, page: nextPage })}
      />
    </div>
  );
}

function Column({ children }: { children: string }) {
  return (
    <TableHead
      scope="col"
      className="h-auto px-4 py-2 text-xs leading-4 font-medium text-on-surface-variant"
    >
      {children}
    </TableHead>
  );
}
