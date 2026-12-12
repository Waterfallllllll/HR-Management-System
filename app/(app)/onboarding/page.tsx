import type { Metadata } from "next";
import { connection } from "next/server";
import { UserPlus } from "lucide-react";

import { PageDescription } from "@/components/layout/page-description";
import { OnboardingQueue } from "@/components/onboarding/onboarding-queue";
import { EmptyState } from "@/components/shared/empty-state";
import { todayIso } from "@/lib/hr/dates";
import { listOnboarding } from "@/lib/hr/onboarding-service";

export const metadata: Metadata = {
  title: "Onboarding",
};

export default async function OnboardingPage() {
  await connection();
  const items = await listOnboarding(todayIso());

  return (
    <div className="flex flex-col gap-4">
      <PageDescription>People who are not active yet</PageDescription>
      {items.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title="No open onboarding"
          description="Every new employee is already Active"
          action={{ href: "/employees", label: "Go to employees" }}
        />
      ) : (
        <OnboardingQueue items={items} />
      )}
    </div>
  );
}
