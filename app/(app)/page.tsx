import type { Metadata } from "next";
import { connection } from "next/server";

import { Overview } from "@/components/dashboard/overview";
import { todayIso } from "@/lib/hr/dates";
import { getDashboard } from "@/lib/hr/dashboard";

export const metadata: Metadata = {
  title: "Overview",
};

export default async function OverviewPage() {
  await connection();
  const view = await getDashboard(todayIso());

  return <Overview view={view} />;
}
