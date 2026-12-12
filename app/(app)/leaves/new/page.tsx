import type { Metadata } from "next";

import { LeaveForm } from "@/components/leaves/leave-form";
import { todayIso } from "@/lib/hr/dates";
import {
  listActiveEmployees,
  listHolidayDates,
} from "@/lib/hr/leave-service";
import { preselectedEmployeeId } from "@/lib/hr/leaves";
import { emptyLeaveForm } from "@/lib/validators/leave";

export const metadata: Metadata = {
  title: "New request",
};

function firstQueryValue(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
  return raw.trim();
}

export default async function NewLeavePage({
  searchParams,
}: PageProps<"/leaves/new">) {
  const params = await searchParams;
  const [employees, holidays] = await Promise.all([
    listActiveEmployees(),
    listHolidayDates(),
  ]);
  const employeeId = preselectedEmployeeId(
    employees,
    firstQueryValue(
      "employeeId" in params ? params.employeeId : undefined,
    ),
  );

  return (
    <LeaveForm
      today={todayIso()}
      employees={employees}
      holidays={holidays}
      cancelHref="/leaves"
      defaultValues={{ ...emptyLeaveForm, employeeId }}
    />
  );
}
