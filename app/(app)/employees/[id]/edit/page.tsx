import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { EmployeeForm } from "@/components/employees/employee-form";
import { todayIso } from "@/lib/hr/dates";
import {
  canChangeStartDate,
  employeeEditDestination,
} from "@/lib/hr/employees";
import { getEmployee, listDepartments } from "@/lib/hr/employee-service";

export const metadata: Metadata = {
  title: "Edit profile",
};

export default async function EditEmployeePage({
  params,
}: PageProps<"/employees/[id]/edit">) {
  const { id } = await params;
  const [employee, departments] = await Promise.all([
    getEmployee(id),
    listDepartments(),
  ]);

  if (!employee) {
    notFound();
  }

  const destination = employeeEditDestination(employee);
  if (destination.kind === "redirect") {
    redirect(destination.href);
  }

  return (
    <EmployeeForm
      mode="edit"
      employeeId={employee.id}
      today={todayIso()}
      departments={departments}
      cancelHref={`/employees/${employee.id}`}
      startDateEditable={canChangeStartDate(employee.status)}
      defaultValues={{
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        phone: employee.phone,
        jobTitle: employee.jobTitle,
        departmentId: employee.departmentId,
        salary: employee.salary,
        startDate: employee.startDate,
      }}
    />
  );
}
