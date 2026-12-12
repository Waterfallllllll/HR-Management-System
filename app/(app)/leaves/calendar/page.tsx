import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Calendar",
};

export default function LeaveCalendarPage() {
  return (
    <PageDescription>
      Approved leave is filled, pending leave is outlined
    </PageDescription>
  );
}
