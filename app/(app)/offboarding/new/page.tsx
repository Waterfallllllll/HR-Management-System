import type { Metadata } from "next";
import { connection } from "next/server";

import { OffboardingForm } from "@/components/offboarding/offboarding-form";
import { todayIso } from "@/lib/hr/dates";
import {
  listOffboardingEmployees,
  preselectedOffboardingEmployeeId,
} from "@/lib/hr/offboarding";
import { emptyOffboardingForm } from "@/lib/validators/offboarding";

export const metadata: Metadata = {
  title: "New offboarding",
};

function firstQueryValue(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
  return raw.trim();
}

export default async function NewOffboardingPage({
  searchParams,
}: PageProps<"/offboarding/new">) {
  await connection();
  const params = await searchParams;
  const employees = await listOffboardingEmployees();
  const employeeId = preselectedOffboardingEmployeeId(
    employees,
    firstQueryValue(
      "employeeId" in params ? params.employeeId : undefined,
    ),
  );

  return (
    <OffboardingForm
      today={todayIso()}
      employees={employees}
      cancelHref="/offboarding"
      defaultValues={{ ...emptyOffboardingForm, employeeId }}
    />
  );
}
