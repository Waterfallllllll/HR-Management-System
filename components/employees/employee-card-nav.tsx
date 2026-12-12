import Link from "next/link";

import {
  EMPLOYEE_TABS,
  employeeCardHref,
  employeeTabLabel,
  type EmployeeTab,
} from "@/lib/hr/employee-card";

export function EmployeeCardNav({
  employeeId,
  tab,
}: {
  employeeId: string;
  tab: EmployeeTab;
}) {
  return (
    <nav
      aria-label="Employee"
      className="flex gap-1 overflow-x-auto border-b border-outline"
    >
      {EMPLOYEE_TABS.map((item) => {
        const selected = item === tab;

        return (
          <Link
            key={item}
            id={`employee-tab-${item}`}
            href={employeeCardHref(employeeId, item)}
            aria-current={selected ? "page" : undefined}
            className="relative shrink-0 px-3 py-2 text-sm leading-5 text-secondary hover:text-on-surface aria-[current=page]:text-primary aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:border-b-[3px] aria-[current=page]:after:border-primary"
          >
            {employeeTabLabel(item)}
          </Link>
        );
      })}
    </nav>
  );
}
