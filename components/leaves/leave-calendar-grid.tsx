"use client";

import Link from "next/link";

import { secondaryActionClassName } from "@/components/shared/action-links";
import type { CalendarCell } from "@/lib/hr/leave-calendar";
import { cn } from "cn";

const WEEKDAYS = [
  { short: "Mon", long: "Monday" },
  { short: "Tue", long: "Tuesday" },
  { short: "Wed", long: "Wednesday" },
  { short: "Thu", long: "Thursday" },
  { short: "Fri", long: "Friday" },
  { short: "Sat", long: "Saturday" },
  { short: "Sun", long: "Sunday" },
] as const;

const nameLinkClassName =
  "block break-words rounded-sm px-1.5 py-0.5 text-sm leading-5 text-on-surface hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary";

export function LeaveCalendarGrid({
  label,
  previousHref,
  nextHref,
  weeks,
}: {
  label: string;
  previousHref: string;
  nextHref: string;
  weeks: Array<Array<CalendarCell | null>>;
}) {
  return (
    <section
      aria-labelledby="leave-month-heading"
      className="min-w-0 overflow-hidden rounded-md border border-outline bg-surface shadow-sm"
    >
      <nav
        aria-label="Month"
        className="flex items-center justify-between gap-3 border-b border-outline px-4 py-3"
      >
        <Link href={previousHref} className={cn(secondaryActionClassName, "shrink-0")}>
          Back
        </Link>
        <h2
          id="leave-month-heading"
          className="min-w-0 truncate text-center text-base leading-6 font-semibold text-on-surface"
        >
          {label}
        </h2>
        <Link href={nextHref} className={cn(secondaryActionClassName, "shrink-0")}>
          Next
        </Link>
      </nav>
      <div className="grid grid-cols-7 gap-px bg-outline">
        {WEEKDAYS.map((weekday) => (
          <div
            key={weekday.short}
            className="bg-neutral px-2 py-2 text-left text-xs leading-4 font-medium text-on-surface-variant"
          >
            <abbr title={weekday.long} className="no-underline">
              {weekday.short}
            </abbr>
          </div>
        ))}
        {weeks.flat().map((cell, index) =>
          cell ? (
            <CalendarDay key={cell.date} cell={cell} />
          ) : (
            <div key={`empty-${index}`} aria-hidden className="min-h-24 bg-surface" />
          ),
        )}
      </div>
    </section>
  );
}

function CalendarDay({ cell }: { cell: CalendarCell }) {
  const day = Number(cell.date.slice(8, 10));

  return (
    <div
      className={cn(
        "flex min-h-24 min-w-0 flex-col gap-1 p-2",
        cell.holidayName ? "bg-neutral" : "bg-surface",
      )}
    >
      <time dateTime={cell.date} className="text-sm leading-5 text-on-surface">
        {day}
      </time>
      {cell.holidayName ? (
        <p className="text-[11px] leading-4 break-words text-on-surface-variant">
          {cell.holidayName}
        </p>
      ) : null}
      {cell.entries.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {cell.entries.map((entry) => {
            const statusLabel = entry.status === "APPROVED" ? "Approved" : "Pending";

            return (
              <li key={entry.id} className="min-w-0">
                <Link
                  href={`/leaves/${encodeURIComponent(entry.id)}`}
                  title={`${statusLabel}: ${entry.employeeName}`}
                  className={cn(
                    nameLinkClassName,
                    entry.status === "APPROVED"
                      ? "border border-transparent bg-primary-container"
                      : "border border-primary bg-surface",
                  )}
                >
                  <span className="sr-only">{statusLabel}: </span>
                  {entry.employeeName}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
      {cell.overflow > 0 ? (
        <p className="text-sm leading-5 text-on-surface">+{cell.overflow}</p>
      ) : null}
    </div>
  );
}
