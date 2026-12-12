import type { Metadata } from "next";
import Link from "next/link";
import { Search, UserMinus } from "lucide-react";
import { redirect } from "next/navigation";

import { PageDescription } from "@/components/layout/page-description";
import { OffboardingFilters } from "@/components/offboarding/offboarding-filters";
import { OffboardingTable } from "@/components/offboarding/offboarding-table";
import { primaryActionClassName } from "@/components/shared/action-links";
import { EmptyState } from "@/components/shared/empty-state";
import {
  OFFBOARDING_PAGE_SIZE,
  offboardingListHref,
} from "@/lib/hr/offboarding";
import { listOffboarding } from "@/lib/hr/offboarding-service";
import { parseOffboardingListQuery } from "@/lib/validators/offboarding-list";

export const metadata: Metadata = {
  title: "Offboarding",
};

export default async function OffboardingPage({
  searchParams,
}: PageProps<"/offboarding">) {
  const parsed = parseOffboardingListQuery(await searchParams);

  if (parsed.redirectHref) {
    redirect(parsed.redirectHref);
  }

  const result = await listOffboarding(parsed.query);
  const pageCount = Math.max(1, Math.ceil(result.total / OFFBOARDING_PAGE_SIZE));

  if (parsed.query.page > pageCount) {
    redirect(offboardingListHref({ ...parsed.query, page: pageCount }));
  }

  const hasFilters = Boolean(parsed.query.status);
  const { page, ...filters } = parsed.query;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-start gap-3 min-[1024px]:flex-row min-[1024px]:items-center min-[1024px]:justify-between">
        <PageDescription>
          Offboarding checklist. The system only records access.
        </PageDescription>
        <Link href="/offboarding/new" className={primaryActionClassName}>
          New offboarding
        </Link>
      </div>
      <OffboardingFilters status={parsed.query.status ?? ""} />
      {result.total === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={Search}
            title="No offboarding cases"
            description="Change the query or reset the filters"
            action={{ href: "/offboarding", label: "Reset filters" }}
          />
        ) : (
          <EmptyState
            icon={UserMinus}
            title="No offboarding cases"
            description="A case creates a checklist and does not change access by itself"
            action={{ href: "/offboarding/new", label: "New offboarding" }}
          />
        )
      ) : (
        <OffboardingTable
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
