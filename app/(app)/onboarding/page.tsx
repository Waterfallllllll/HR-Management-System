import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Onboarding",
};

export default function OnboardingPage() {
  return <PageDescription>People who are not active yet</PageDescription>;
}
