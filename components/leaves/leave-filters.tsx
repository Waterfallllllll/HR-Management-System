"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { DateField } from "@/components/leaves/date-field";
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
  LEAVE_STATUSES,
  LEAVE_TYPE_LABEL,
  LEAVE_TYPES,
  type LeaveStatus,
  type LeaveType,
} from "@/lib/hr/employee-card";
import { isIsoDate } from "@/lib/hr/dates";
import {
  leaveListHref,
  type LeaveEmployeeOption,
  type LeaveListQuery,
} from "@/lib/hr/leaves";

const controlClassName =
  "h-9 rounded-sm border-outline bg-surface text-sm leading-5 text-on-surface focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

const STATUS_LABEL: Record<LeaveStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

const typeItems = [
  { value: "", label: "All types" },
  ...LEAVE_TYPES.map((type) => ({
    value: type,
    label: LEAVE_TYPE_LABEL[type],
  })),
];

const statusItems = [
  { value: "", label: "All statuses" },
  ...LEAVE_STATUSES.map((status) => ({
    value: status,
    label: STATUS_LABEL[status],
  })),
];

function fieldValue(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

function isLeaveType(value: string): value is LeaveType {
  return LEAVE_TYPES.some((type) => type === value);
}

function isLeaveStatus(value: string): value is LeaveStatus {
  return LEAVE_STATUSES.some((status) => status === value);
}

export function LeaveFilters({
  today,
  employeeId,
  type,
  status,
  from,
  to,
  employees,
}: {
  today: string;
  employeeId: string;
  type: LeaveType | "";
  status: LeaveStatus | "";
  from: string;
  to: string;
  employees: LeaveEmployeeOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [fromDate, setFromDate] = useState(from);
  const [toDate, setToDate] = useState(to);
  const employeeItems = [
    { value: "", label: "All employees" },
    ...employees.map((employee) => ({
      value: employee.id,
      label: employee.name,
    })),
  ];

  return (
    <search>
      <form
        action="/leaves"
        method="get"
        className="flex flex-col items-start gap-4 min-[1024px]:flex-row min-[1024px]:flex-wrap min-[1024px]:items-end"
        onSubmit={(event) => {
          const data = new FormData(event.currentTarget);
          const nextEmployeeId = fieldValue(data.get("employeeId"));
          const nextType = fieldValue(data.get("type"));
          const nextStatus = fieldValue(data.get("status"));
          const nextFrom = fieldValue(data.get("from"));
          const nextTo = fieldValue(data.get("to"));
          const query: Partial<LeaveListQuery> = { page: 1 };

          if (nextEmployeeId) {
            query.employeeId = nextEmployeeId;
          }
          if (isLeaveType(nextType)) {
            query.type = nextType;
          }
          if (isLeaveStatus(nextStatus)) {
            query.status = nextStatus;
          }
          if (isIsoDate(nextFrom)) {
            query.from = nextFrom;
          }
          if (isIsoDate(nextTo)) {
            query.to = nextTo;
          }

          event.preventDefault();
          startTransition(() => {
            router.push(leaveListHref(query));
          });
        }}
      >
        <FilterSelect
          id="leave-employee"
          name="employeeId"
          label="Employee"
          value={employeeId}
          items={employeeItems}
        />
        <FilterSelect
          id="leave-type"
          name="type"
          label="Type"
          value={type}
          items={typeItems}
        />
        <FilterSelect
          id="leave-status"
          name="status"
          label="Status"
          value={status}
          items={statusItems}
        />
        <DateField
          id="leave-from"
          name="from"
          label="From"
          value={fromDate}
          today={today}
          onChange={setFromDate}
          className="w-[180px]"
        />
        <DateField
          id="leave-to"
          name="to"
          label="To"
          value={toDate}
          today={today}
          onChange={setToDate}
          className="w-[180px]"
        />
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

function FilterSelect({
  id,
  name,
  label,
  value,
  items,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  items: { value: string; label: string }[];
}) {
  return (
    <div className="flex w-[180px] flex-col gap-1">
      <Label
        htmlFor={id}
        className="text-xs leading-4 font-medium text-on-surface"
      >
        {label}
      </Label>
      <Select name={name} defaultValue={value} items={items}>
        <SelectTrigger
          id={id}
          className={`${controlClassName} w-[180px] data-[size=default]:h-9`}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-md border border-outline bg-surface shadow-sm ring-0">
          {items.map((item) => (
            <SelectItem key={item.value || `${id}-all`} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
