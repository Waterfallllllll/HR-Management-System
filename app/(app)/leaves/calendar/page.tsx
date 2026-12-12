import type { Metadata } from "next";
import { connection } from "next/server";
import { CalendarRange } from "lucide-react";
import { redirect } from "next/navigation";

import { PageDescription } from "@/components/layout/page-description";
import { LeaveCalendarGrid } from "@/components/leaves/leave-calendar-grid";
import { EmptyState } from "@/components/shared/empty-state";
import { todayIso } from "@/lib/hr/dates";
import { leaveCalendarHref, shiftYearMonth } from "@/lib/hr/leave-calendar";
import { loadLeaveCalendar } from "@/lib/hr/leave-service";
import { parseLeaveCalendarQuery } from "@/lib/validators/leave-calendar";

export const metadata: Metadata = {
  title: "Calendar",
};

export default async function LeaveCalendarPage({
  searchParams,
}: PageProps<"/leaves/calendar">) {
  await connection();
  const today = todayIso();
  const parsed = parseLeaveCalendarQuery(await searchParams, today);

  if (parsed.redirectHref) {
    redirect(parsed.redirectHref);
  }

  const calendar = await loadLeaveCalendar(parsed.month);

  return (
    <div className="flex flex-col gap-4">
      <PageDescription>
        Approved leave is filled, pending leave is outlined
      </PageDescription>
      {calendar.hasLeave === false ? (
        <EmptyState
          icon={CalendarRange}
          title="No leave this month"
          description="Approved and pending requests will appear on the grid"
          action={{ href: "/leaves", label: "Go to requests" }}
        />
      ) : null}
      <LeaveCalendarGrid
        label={calendar.label}
        previousHref={leaveCalendarHref(shiftYearMonth(calendar.month, -1), today)}
        nextHref={leaveCalendarHref(shiftYearMonth(calendar.month, 1), today)}
        weeks={calendar.weeks}
      />
    </div>
  );
}
