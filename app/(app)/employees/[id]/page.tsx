import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { EmployeeCard } from "@/components/employees/employee-card";
import { todayIso } from "@/lib/hr/dates";
import {
  parseEmployeeCardQuery,
  type EmployeeCardSearchParams,
} from "@/lib/hr/employee-card";
import { getEmployeeCard } from "@/lib/hr/get-employee-card";

export const metadata: Metadata = {
  title: "Employee",
};

export default async function EmployeePage({
  params,
  searchParams,
}: PageProps<"/employees/[id]">) {
  const { id } = await params;
  const raw = (await searchParams) as EmployeeCardSearchParams;
  const parsed = parseEmployeeCardQuery(id, raw);

  if (parsed.redirectHref) {
    redirect(parsed.redirectHref);
  }

  const employee = await getEmployeeCard(id);

  if (!employee) {
    notFound();
  }

  return (
    <EmployeeCard employee={employee} tab={parsed.tab} today={todayIso()} />
  );
}
