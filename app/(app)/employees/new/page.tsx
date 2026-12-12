import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Новый сотрудник",
};

export default function NewEmployeePage() {
  return (
    <PageDescription>
      После сохранения система создаст задачи оформления
    </PageDescription>
  );
}
