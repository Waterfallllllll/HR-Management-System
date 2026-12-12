import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Онбординг",
};

export default function OnboardingPage() {
  return (
    <PageDescription>
      Сотрудники, которых ещё не перевели в активные
    </PageDescription>
  );
}
