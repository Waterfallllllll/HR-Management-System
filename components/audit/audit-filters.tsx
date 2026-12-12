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
  AUDIT_ENTITY_LABEL,
  AUDIT_ENTITY_TYPES,
  auditListHref,
  isAuditEntityType,
  type AuditEntityType,
  type AuditListQuery,
} from "@/lib/hr/audit";

const controlClassName =
  "h-9 rounded-sm border-outline bg-surface text-sm leading-5 text-on-surface focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

const typeItems = [
  { value: "", label: "All" },
  ...AUDIT_ENTITY_TYPES.map((type) => ({
    value: type,
    label: AUDIT_ENTITY_LABEL[type],
  })),
];

function fieldValue(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export function AuditFilters({
  entityType,
}: {
  entityType: AuditEntityType | "";
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <search>
      <form
        action="/audit"
        method="get"
        className="flex flex-col items-start gap-4 min-[1024px]:flex-row min-[1024px]:flex-wrap min-[1024px]:items-end"
        onSubmit={(event) => {
          const data = new FormData(event.currentTarget);
          const nextType = fieldValue(data.get("entityType"));
          const query: Partial<AuditListQuery> = { page: 1 };

          if (isAuditEntityType(nextType)) {
            query.entityType = nextType;
          }

          event.preventDefault();
          startTransition(() => {
            router.push(auditListHref(query));
          });
        }}
      >
        <div className="flex w-[180px] flex-col gap-1">
          <Label
            htmlFor="audit-entity-type"
            className="text-xs leading-4 font-medium text-on-surface"
          >
            Type
          </Label>
          <Select name="entityType" defaultValue={entityType} items={typeItems}>
            <SelectTrigger
              id="audit-entity-type"
              className={`${controlClassName} w-[180px] data-[size=default]:h-9`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-md border border-outline bg-surface shadow-sm ring-0">
              {typeItems.map((item) => (
                <SelectItem
                  key={item.value || "audit-type-all"}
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
