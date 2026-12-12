import { describe, expect, it } from "vitest";

import {
  buildLeaveCalendar,
  formatYearMonth,
  getLeaveCalendar,
  leaveCalendarHref,
  shiftYearMonth,
  type CalendarCell,
  type CalendarLeave,
  type LeaveCalendarMonth,
} from "@/lib/hr/leave-calendar";

function cellOn(month: LeaveCalendarMonth, date: string): CalendarCell {
  const cell = month.weeks.flat().find((item) => item?.date === date);
  if (!cell) {
    throw new Error(`Missing ${date}`);
  }
  return cell;
}

const holidays = [
  { date: "2026-12-25", name: "Company winter day off" },
  { date: "2026-12-26", name: "Company winter day off" },
  { date: "2027-01-01", name: "Company New Year day off" },
];

describe("leave calendar month", () => {
  it("starts the grid on Monday and keeps the whole request range", () => {
    const month = buildLeaveCalendar(
      "2026-12",
      [
        {
          id: "leave_jonah",
          employeeName: "Jonah Smith",
          status: "APPROVED",
          type: "ANNUAL",
          startDate: "2026-12-21",
          endDate: "2026-12-30",
        },
        {
          id: "leave_elena",
          employeeName: "Elena Rossi",
          status: "PENDING",
          type: "ANNUAL",
          startDate: "2026-11-30",
          endDate: "2026-12-02",
        },
      ],
      holidays,
    );

    expect(month.label).toBe("December 2026");
    expect(month.weeks[0]).toHaveLength(7);
    expect(month.weeks[0][0]).toBeNull();
    expect(month.weeks[0][1]?.date).toBe("2026-12-01");
    expect(month.weeks.flat().filter((cell) => cell !== null)).toHaveLength(31);

    expect(cellOn(month, "2026-12-01").entries.map((entry) => entry.employeeName)).toEqual([
      "Elena Rossi",
    ]);
    expect(cellOn(month, "2026-12-20").entries).toEqual([]);
    expect(cellOn(month, "2026-12-21").entries[0]?.employeeName).toBe("Jonah Smith");
    expect(cellOn(month, "2026-12-25")).toMatchObject({
      holidayName: "Company winter day off",
      entries: [{ employeeName: "Jonah Smith", status: "APPROVED" }],
    });
    expect(cellOn(month, "2026-12-27").entries[0]?.employeeName).toBe("Jonah Smith");
    expect(cellOn(month, "2026-12-27").holidayName).toBeNull();
    expect(cellOn(month, "2026-12-30").entries).toHaveLength(1);
    expect(cellOn(month, "2026-12-31").entries).toEqual([]);
    expect(month.hasLeave).toBe(true);
  });

  it("shows two names and hides rejected or cancelled requests", () => {
    const leaves: CalendarLeave[] = [
      {
        id: "leave_noah",
        employeeName: "Noah Diaz",
        status: "APPROVED",
        type: "SICK",
        startDate: "2026-12-08",
        endDate: "2026-12-09",
      },
      {
        id: "leave_mia",
        employeeName: "Mia Chen",
        status: "PENDING",
        type: "UNPAID",
        startDate: "2026-12-08",
        endDate: "2026-12-08",
      },
      {
        id: "leave_ada",
        employeeName: "Ada Berg",
        status: "APPROVED",
        type: "ANNUAL",
        startDate: "2026-12-08",
        endDate: "2026-12-08",
      },
      {
        id: "leave_chloe",
        employeeName: "Chloe Marsh",
        status: "REJECTED",
        type: "ANNUAL",
        startDate: "2026-12-08",
        endDate: "2026-12-08",
      },
      {
        id: "leave_liam",
        employeeName: "Liam Ortiz",
        status: "CANCELLED",
        type: "OTHER",
        startDate: "2026-12-08",
        endDate: "2026-12-08",
      },
    ];
    const month = buildLeaveCalendar("2026-12", leaves, holidays);
    const day = cellOn(month, "2026-12-08");

    expect(day.entries).toEqual([
      { id: "leave_ada", employeeName: "Ada Berg", status: "APPROVED" },
      { id: "leave_mia", employeeName: "Mia Chen", status: "PENDING" },
    ]);
    expect(day.overflow).toBe(1);
    expect(cellOn(month, "2026-12-09").entries.map((entry) => entry.id)).toEqual([
      "leave_noah",
    ]);
  });

  it("steps across the year and keeps the current month free of query", () => {
    expect(shiftYearMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftYearMonth("2026-12", 1)).toBe("2027-01");
    expect(formatYearMonth("2026-12")).toBe("December 2026");
    expect(leaveCalendarHref("2026-12", "2026-12-12")).toBe("/leaves/calendar");
    expect(leaveCalendarHref("2027-01", "2026-12-12")).toBe(
      "/leaves/calendar?month=2027-01",
    );
  });

  it("reads company days off while requests are still empty", async () => {
    const december = await getLeaveCalendar("2026-12");
    const january = await getLeaveCalendar("2027-01");

    expect(december.hasLeave).toBe(false);
    expect(cellOn(december, "2026-12-25").holidayName).toBe("Company winter day off");
    expect(cellOn(december, "2026-12-26").holidayName).toBe("Company winter day off");
    expect(cellOn(december, "2026-12-25").entries).toEqual([]);
    expect(cellOn(january, "2027-01-01").holidayName).toBe("Company New Year day off");
  });
});
