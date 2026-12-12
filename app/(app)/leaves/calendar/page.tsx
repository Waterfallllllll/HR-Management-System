import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Календарь",
};

export default function LeaveCalendarPage() {
  return (
    <PageDescription>
      Одобренные отпуска залиты, ожидающие показаны контуром
    </PageDescription>
  );
}
