import type { Metadata } from "next";

import { PageDescription } from "@/components/layout/page-description";

export const metadata: Metadata = {
  title: "Leave",
};

export default function LeavesPage() {
  return (
    <PageDescription>Requests that HR creates and decides</PageDescription>
  );
}
