import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Offboarding",
};

export default function OffboardingPage() {
  return (
    <PageDescription>
      Offboarding checklist. The system only records access.
    </PageDescription>
  );
}
