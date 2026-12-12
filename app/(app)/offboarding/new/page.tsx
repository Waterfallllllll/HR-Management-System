import type { Metadata } from "next";
import { connection } from "next/server";

import { OffboardingForm } from "@/components/offboarding/offboarding-form";
import { todayIso } from "@/lib/hr/dates";
import { preselectedOffboardingEmployeeId } from "@/lib/hr/offboarding";
import { listOffboardingEmployees } from "@/lib/hr/offboarding-service";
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
  const today = todayIso();
  const employees = await listOffboardingEmployees(today);
  const employeeId = preselectedOffboardingEmployeeId(
    employees,
    firstQueryValue(
      "employeeId" in params ? params.employeeId : undefined,
    ),
  );

  return (
    <OffboardingForm
      today={today}
      employees={employees}
      cancelHref="/offboarding"
      defaultValues={{ ...emptyOffboardingForm, employeeId }}
    />
  );
}
