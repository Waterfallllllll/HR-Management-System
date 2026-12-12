import type { Metadata } from "next";
import { ScrollText, Search } from "lucide-react";
import { redirect } from "next/navigation";

import { AuditFilters } from "@/components/audit/audit-filters";
import { AuditTable } from "@/components/audit/audit-table";
import { PageDescription } from "@/components/layout/page-description";
import { EmptyState } from "@/components/shared/empty-state";
import { AUDIT_PAGE_SIZE, auditListHref } from "@/lib/hr/audit";
import { listAudit } from "@/lib/hr/audit-service";
import { parseAuditListQuery } from "@/lib/validators/audit-list";

export const metadata: Metadata = {
  title: "Audit log",
};

export default async function AuditPage({
  searchParams,
}: PageProps<"/audit">) {
  const parsed = parseAuditListQuery(await searchParams);

  if (parsed.redirectHref) {
    redirect(parsed.redirectHref);
  }

  const result = await listAudit(parsed.query);
  const pageCount = Math.max(1, Math.ceil(result.total / AUDIT_PAGE_SIZE));

  if (parsed.query.page > pageCount) {
    redirect(auditListHref({ ...parsed.query, page: pageCount }));
  }

  const hasFilters = Boolean(parsed.query.entityType);
  const { page, ...filters } = parsed.query;

  return (
    <div className="flex flex-col gap-4">
      <PageDescription>Who changed what</PageDescription>
      <AuditFilters entityType={parsed.query.entityType ?? ""} />
      {result.total === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={Search}
            title="No activity yet"
            description="Change the query or reset the filters"
            action={{ href: "/audit", label: "Reset filters" }}
          />
        ) : (
          <EmptyState
            icon={ScrollText}
            title="No activity yet"
            description="Employee profiles, leave decisions, and offboarding will show up here"
          />
        )
      ) : (
        <AuditTable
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
