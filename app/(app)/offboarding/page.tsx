import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Увольнения",
};

export default function OffboardingPage() {
  return (
    <PageDescription>
      Чек-лист увольнения. Доступы система только учитывает.
    </PageDescription>
  );
}
