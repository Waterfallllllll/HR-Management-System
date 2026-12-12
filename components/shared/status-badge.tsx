import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import type { EmployeeStatus } from "@/lib/hr/employees";

const EMPLOYEE_STATUS_BADGE: Record<
  EmployeeStatus,
  { label: string; badge: string; dot: string }
> = {
  ONBOARDING: {
    label: "Onboarding",
    badge: "bg-warning-container text-on-warning-container",
    dot: "bg-warning",
  },
  ACTIVE: {
    label: "Active",
    badge: "bg-success-container text-on-success-container",
    dot: "bg-success",
  },
  OFFBOARDING: {
    label: "Offboarding",
    badge: "bg-primary-container text-primary-hover",
    dot: "bg-primary",
  },
  TERMINATED: {
    label: "Terminated",
    badge: "bg-neutral-container text-on-neutral-container",
    dot: "bg-on-neutral-container",
  },
};

export function StatusBadge({ status }: { status: EmployeeStatus }) {
  const view = EMPLOYEE_STATUS_BADGE[status];

  return (
    <Badge
      className={cn(
        "h-auto gap-1.5 rounded-full border-0 px-2 py-0.5 text-xs leading-4 font-medium",
        view.badge,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", view.dot)} />
      {view.label}
    </Badge>
  );
}
