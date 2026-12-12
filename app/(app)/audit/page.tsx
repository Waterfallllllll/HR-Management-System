import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Audit log",
};

export default function AuditPage() {
  return <PageDescription>Who changed what</PageDescription>;
}
