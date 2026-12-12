import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import { OffboardingCard } from "@/components/offboarding/offboarding-card";
import { todayIso } from "@/lib/hr/dates";
import { getOffboardingRecord } from "@/lib/hr/offboarding-service";

export const metadata: Metadata = {
  title: "Offboarding",
};

export default async function OffboardingRecordPage({
  params,
}: PageProps<"/offboarding/[id]">) {
  await connection();
  const { id } = await params;
  const today = todayIso();
  const record = await getOffboardingRecord(id, today);

  if (!record) {
    notFound();
  }

  return <OffboardingCard record={record} today={today} />;
}
