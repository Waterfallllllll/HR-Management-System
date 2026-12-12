"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  OFFBOARDING_CASE_STATUSES,
  type OffboardingCaseStatus,
} from "@/lib/hr/employee-card";
import {
  OFFBOARDING_STATUS_LABEL,
  offboardingListHref,
  type OffboardingListQuery,
} from "@/lib/hr/offboarding";

const controlClassName =
  "h-9 rounded-sm border-outline bg-surface text-sm leading-5 text-on-surface focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

const statusItems = [
  { value: "", label: "All statuses" },
  ...OFFBOARDING_CASE_STATUSES.map((status) => ({
    value: status,
    label: OFFBOARDING_STATUS_LABEL[status],
  })),
];

function fieldValue(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

function isOffboardingStatus(value: string): value is OffboardingCaseStatus {
  return OFFBOARDING_CASE_STATUSES.some((status) => status === value);
}

export function OffboardingFilters({
  status,
}: {
  status: OffboardingCaseStatus | "";
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <search>
      <form
        action="/offboarding"
        method="get"
        className="flex flex-col items-start gap-4 min-[1024px]:flex-row min-[1024px]:flex-wrap min-[1024px]:items-end"
        onSubmit={(event) => {
          const data = new FormData(event.currentTarget);
          const nextStatus = fieldValue(data.get("status"));
          const query: Partial<OffboardingListQuery> = { page: 1 };

          if (isOffboardingStatus(nextStatus)) {
            query.status = nextStatus;
          }

          event.preventDefault();
          startTransition(() => {
            router.push(offboardingListHref(query));
          });
        }}
      >
        <div className="flex w-[180px] flex-col gap-1">
          <Label
            htmlFor="offboarding-status"
            className="text-xs leading-4 font-medium text-on-surface"
          >
            Status
          </Label>
          <Select name="status" defaultValue={status} items={statusItems}>
            <SelectTrigger
              id="offboarding-status"
              className={`${controlClassName} w-[180px] data-[size=default]:h-9`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-md border border-outline bg-surface shadow-sm ring-0">
              {statusItems.map((item) => (
                <SelectItem
                  key={item.value || "offboarding-status-all"}
                  value={item.value}
                >
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="h-9 rounded-sm bg-primary px-3 text-sm leading-5 font-normal text-on-primary hover:bg-primary-hover focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary"
        >
          {isPending ? (
            <Loader2 aria-hidden className="animate-spin" strokeWidth={1.75} />
          ) : null}
          Search
        </Button>
      </form>
    </search>
  );
}
