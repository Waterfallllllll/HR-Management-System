import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Отпуска",
};

export default function LeavesPage() {
  return (
    <PageDescription>Заявки, которые HR создаёт и решает сам</PageDescription>
  );
}
