import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LeaveRequestCard } from "@/components/leaves/leave-request-card";
import { getLeaveRequest } from "@/lib/hr/leave-request";

export const metadata: Metadata = {
  title: "Request",
};

export default async function LeaveRequestPage({
  params,
}: PageProps<"/leaves/[id]">) {
  const { id } = await params;
  const request = await getLeaveRequest(id);

  if (!request) {
    notFound();
  }

  return <LeaveRequestCard request={request} />;
}
