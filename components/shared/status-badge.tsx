import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import type {
  LeaveStatus,
  OffboardingCaseStatus,
  TaskStatus,
} from "@/lib/hr/employee-card";
import type { EmployeeStatus } from "@/lib/hr/employees";

type BadgeView = {
  label: string;
  badge: string;
  dot: string;
};

const EMPLOYEE_STATUS_BADGE: Record<EmployeeStatus, BadgeView> = {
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

const TASK_STATUS_BADGE: Record<TaskStatus, BadgeView> = {
  TODO: {
    label: "To do",
    badge: "bg-neutral text-on-neutral-container",
    dot: "bg-on-neutral-container",
  },
  IN_PROGRESS: {
    label: "In progress",
    badge: "bg-info-container text-info",
    dot: "bg-info",
  },
  DONE: {
    label: "Done",
    badge: "bg-success-container text-on-success-container",
    dot: "bg-success",
  },
  SKIPPED: {
    label: "Skipped",
    badge: "bg-neutral text-on-surface-variant",
    dot: "bg-on-surface-variant",
  },
  CANCELLED: {
    label: "Cancelled",
    badge: "bg-neutral-container text-on-neutral-container",
    dot: "bg-on-neutral-container",
  },
};

const LEAVE_STATUS_BADGE: Record<LeaveStatus, BadgeView> = {
  PENDING: {
    label: "Pending",
    badge: "bg-warning-container text-on-warning-container",
    dot: "bg-warning",
  },
  APPROVED: {
    label: "Approved",
    badge: "bg-success-container text-on-success-container",
    dot: "bg-success",
  },
  REJECTED: {
    label: "Rejected",
    badge: "bg-error-container text-on-error-container",
    dot: "bg-error",
  },
  CANCELLED: {
    label: "Cancelled",
    badge: "bg-neutral-container text-on-neutral-container",
    dot: "bg-on-neutral-container",
  },
};

const OFFBOARDING_STATUS_BADGE: Record<OffboardingCaseStatus, BadgeView> = {
  IN_PROGRESS: {
    label: "In progress",
    badge: "bg-primary-container text-primary-hover",
    dot: "bg-primary",
  },
  COMPLETED: {
    label: "Completed",
    badge: "bg-success-container text-on-success-container",
    dot: "bg-success",
  },
  CANCELLED: {
    label: "Cancelled",
    badge: "bg-neutral-container text-on-neutral-container",
    dot: "bg-on-neutral-container",
  },
};

type StatusBadgeProps =
  | { kind?: "employee"; status: EmployeeStatus }
  | { kind: "task"; status: TaskStatus }
  | { kind: "leave"; status: LeaveStatus }
  | { kind: "offboarding"; status: OffboardingCaseStatus };

function badgeView(props: StatusBadgeProps): BadgeView {
  if (props.kind === "task") {
    return TASK_STATUS_BADGE[props.status];
  }

  if (props.kind === "leave") {
    return LEAVE_STATUS_BADGE[props.status];
  }

  if (props.kind === "offboarding") {
    return OFFBOARDING_STATUS_BADGE[props.status];
  }

  return EMPLOYEE_STATUS_BADGE[props.status];
}

export function StatusBadge(props: StatusBadgeProps) {
  const view = badgeView(props);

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
