import type { Metadata } from "next";

import { EmployeeForm } from "@/components/employees/employee-form";
import { PageDescription } from "@/components/layout/page-description";
import { listDepartments } from "@/lib/hr/employee-service";
import { todayIso } from "@/lib/hr/dates";
import { emptyEmployeeForm } from "@/lib/validators/employee";

export const metadata: Metadata = {
  title: "New employee",
};

export default async function NewEmployeePage() {
  const departments = await listDepartments();

  return (
    <div className="flex flex-col gap-4">
      <PageDescription>Saving creates the onboarding tasks</PageDescription>
      <EmployeeForm
        mode="create"
        today={todayIso()}
        departments={departments}
        cancelHref="/employees"
        startDateEditable
        defaultValues={emptyEmployeeForm}
      />
    </div>
  );
}
