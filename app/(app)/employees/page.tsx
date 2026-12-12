import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Employees",
};

export default function EmployeesPage() {
  return <PageDescription>Profiles, statuses, and search</PageDescription>;
}
