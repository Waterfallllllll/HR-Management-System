import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Журнал",
};

export default function AuditPage() {
  return <PageDescription>Кто и что изменил</PageDescription>;
}
