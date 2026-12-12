import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Сотрудники",
};

export default function EmployeesPage() {
  return <PageDescription>Карточки, статусы и поиск</PageDescription>;
}
