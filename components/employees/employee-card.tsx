import Link from "next/link";

import { EmployeeCardNav } from "@/components/employees/employee-card-nav";
import { EmployeeLeaves } from "@/components/employees/employee-leaves";
import { EmployeeOffboarding } from "@/components/employees/employee-offboarding";
import { EmployeeOnboarding } from "@/components/employees/employee-onboarding";
import { EmployeeProfile } from "@/components/employees/employee-profile";
import {
  primaryActionClassName,
  secondaryActionClassName,
} from "@/components/shared/action-links";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  employeeHeaderActions,
  type EmployeeCard as EmployeeCardData,
  type EmployeeTab,
} from "@/lib/hr/employee-card";

export function EmployeeCard({
  employee,
  tab,
  today,
}: {
  employee: EmployeeCardData;
  tab: EmployeeTab;
  today: string;
}) {
  const actions = employeeHeaderActions(
    employee,
    employee.offboarding?.id ?? null,
  );

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 min-[1024px]:flex-row min-[1024px]:items-start min-[1024px]:justify-between">
        <div className="min-w-0">
          <h2 className="text-2xl leading-8 font-semibold text-on-surface">
            {employee.firstName} {employee.lastName}
          </h2>
          <p className="text-sm leading-5 text-on-surface-variant">
            {employee.jobTitle} · {employee.departmentName}
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 min-[1024px]:items-end">
          <StatusBadge status={employee.status} />
          {actions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {actions.map((action) => (
                <Link
                  key={action.label}
                  href={action.href}
                  className={
                    action.tone === "primary"
                      ? primaryActionClassName
                      : secondaryActionClassName
                  }
                >
                  {action.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </header>
      <EmployeeCardNav employeeId={employee.id} tab={tab} />
      {tab === "profile" ? (
        <EmployeeProfile employee={employee} today={today} />
      ) : null}
      {tab === "onboarding" ? (
        <EmployeeOnboarding employee={employee} today={today} />
      ) : null}
      {tab === "leave" ? <EmployeeLeaves employee={employee} /> : null}
      {tab === "offboarding" ? (
        <EmployeeOffboarding employee={employee} />
      ) : null}
    </div>
  );
}
