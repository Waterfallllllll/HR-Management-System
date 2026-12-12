"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EMPLOYEE_STATUSES,
  employeeListHref,
  type DepartmentOption,
  type EmployeeStatus,
} from "@/lib/hr/employees";

const controlClassName =
  "h-9 rounded-sm border-outline bg-surface text-sm leading-5 text-on-surface focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

const STATUS_LABEL: Record<EmployeeStatus, string> = {
  ONBOARDING: "Onboarding",
  ACTIVE: "Active",
  OFFBOARDING: "Offboarding",
  TERMINATED: "Terminated",
};

const statusItems = [
  { value: "", label: "All statuses" },
  ...EMPLOYEE_STATUSES.map((status) => ({
    value: status,
    label: STATUS_LABEL[status],
  })),
];

function fieldValue(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

function isEmployeeStatus(value: string): value is EmployeeStatus {
  return EMPLOYEE_STATUSES.some((status) => status === value);
}

export function EmployeeFilters({
  q,
  status,
  departmentId,
  departments,
}: {
  q: string;
  status: EmployeeStatus | "";
  departmentId: string;
  departments: DepartmentOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const departmentItems = [
    { value: "", label: "All departments" },
    ...departments.map((department) => ({
      value: department.id,
      label: department.name,
    })),
  ];

  return (
    <search>
      <form
        action="/employees"
        method="get"
        className="flex flex-col items-start gap-4 min-[1024px]:flex-row min-[1024px]:items-end"
        onSubmit={(event) => {
          const data = new FormData(event.currentTarget);
          const nextStatus = fieldValue(data.get("status"));
          const nextDepartmentId = fieldValue(data.get("departmentId"));

          event.preventDefault();
          const href = employeeListHref({
            q: fieldValue(data.get("q")) || undefined,
            status: isEmployeeStatus(nextStatus) ? nextStatus : undefined,
            departmentId: nextDepartmentId || undefined,
            page: 1,
          });
          startTransition(() => {
            router.push(href);
          });
        }}
      >
        <div className="flex w-full min-w-0 flex-1 flex-col gap-1">
          <Label
            htmlFor="employee-q"
            className="text-xs leading-4 font-medium text-on-surface"
          >
            Search
          </Label>
          <Input
            id="employee-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Name, email, or job title"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="search"
            className={`${controlClassName} placeholder:text-placeholder`}
          />
        </div>
        <div className="flex w-[180px] flex-col gap-1">
          <Label
            htmlFor="employee-department"
            className="text-xs leading-4 font-medium text-on-surface"
          >
            Department
          </Label>
          <Select
            name="departmentId"
            defaultValue={departmentId}
            items={departmentItems}
          >
            <SelectTrigger
              id="employee-department"
              className={`${controlClassName} w-[180px] data-[size=default]:h-9`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-md border border-outline bg-surface shadow-sm ring-0">
              {departmentItems.map((item) => (
                <SelectItem key={item.value || "all-departments"} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex w-[180px] flex-col gap-1">
          <Label
            htmlFor="employee-status"
            className="text-xs leading-4 font-medium text-on-surface"
          >
            Status
          </Label>
          <Select name="status" defaultValue={status} items={statusItems}>
            <SelectTrigger
              id="employee-status"
              className={`${controlClassName} w-[180px] data-[size=default]:h-9`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-md border border-outline bg-surface shadow-sm ring-0">
              {statusItems.map((item) => (
                <SelectItem key={item.value || "all-statuses"} value={item.value}>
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
