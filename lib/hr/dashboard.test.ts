import { describe, expect, it } from "vitest";

import {
  DASHBOARD_COPY,
  buildDashboard,
  getDashboard,
  type DashboardActivity,
  type DashboardEmployee,
  type DashboardLeave,
  type DashboardOffboarding,
  type DashboardOnboarding,
  type DashboardSource,
} from "@/lib/hr/dashboard";
import { companyHolidayDates } from "@/lib/hr/policy";

const TODAY = "2026-12-12";

function source(
  partial: Partial<DashboardSource> = {},
): DashboardSource {
  return {
    employees: [],
    leaves: [],
    offboarding: [],
    onboarding: [],
    activity: [],
    holidays: companyHolidayDates(),
    ...partial,
  };
}

function employee(
  partial: Partial<DashboardEmployee> & Pick<DashboardEmployee, "id" | "status">,
): DashboardEmployee {
  return {
    firstName: "Jonah",
    lastName: "Hale",
    departmentName: "Engineering",
    startDate: "2024-06-15",
    ...partial,
  };
}

function leave(
  partial: Partial<DashboardLeave> & Pick<DashboardLeave, "id" | "status" | "startDate" | "endDate">,
): DashboardLeave {
  return {
    employeeName: "Jonah Hale",
    type: "ANNUAL",
    ...partial,
  };
}

describe("dashboard metrics", () => {
  it("counts every record, active people, onboarding, and pending requests", () => {
    const view = buildDashboard(
      source({
        employees: [
          employee({ id: "active_recent", status: "ACTIVE", startDate: "2026-12-01" }),
          employee({
            id: "victor",
            status: "TERMINATED",
            firstName: "Victor",
            lastName: "Lang",
            departmentName: "Sales",
          }),
          employee({
            id: "chloe",
            status: "ONBOARDING",
            firstName: "Chloe",
            lastName: "Dubois",
          }),
          employee({
            id: "felix",
            status: "OFFBOARDING",
            firstName: "Felix",
            lastName: "Moreau",
          }),
        ],
        leaves: [
          leave({
            id: "pending",
            status: "PENDING",
            startDate: "2026-12-28",
            endDate: "2026-12-30",
          }),
          leave({
            id: "approved",
            status: "APPROVED",
            startDate: "2026-12-21",
            endDate: "2026-12-30",
          }),
        ],
      }),
      TODAY,
    );

    expect(view.metrics.map((item) => [item.label, item.value, item.href])).toEqual([
      ["All employees", 4, "/employees"],
      ["Active", 1, "/employees?status=ACTIVE"],
      ["New", 1, "/onboarding"],
      ["Awaiting decision", 1, "/leaves?status=PENDING"],
    ]);
  });

  it("returns zeros and empty charts when nothing is stored", async () => {
    const view = await getDashboard(TODAY);

    expect(view.metrics.map((item) => item.value)).toEqual([0, 0, 0, 0]);
    expect(view.upcomingLeave).toEqual([]);
    expect(view.openProcesses).toEqual([]);
    expect(view.processesHref).toBeNull();
    expect(view.departmentChart).toBeNull();
    expect(view.leaveChart).toBeNull();
    expect(view.activity).toEqual([]);
    expect(DASHBOARD_COPY.chartEmpty).toBe("Not enough data");
    expect(DASHBOARD_COPY.upcomingEmpty).toBe(
      "No approved leave in the next month",
    );
  });
});

describe("upcoming leave", () => {
  it("keeps approved leave that starts today through the next 30 days", () => {
    const view = buildDashboard(
      source({
        leaves: [
          leave({
            id: "before",
            status: "APPROVED",
            startDate: "2026-12-11",
            endDate: "2026-12-11",
          }),
          leave({
            id: "today",
            status: "APPROVED",
            employeeName: "Noah Kim",
            type: "SICK",
            startDate: "2026-12-12",
            endDate: "2026-12-12",
          }),
          leave({
            id: "jonah",
            status: "APPROVED",
            startDate: "2026-12-21",
            endDate: "2026-12-30",
          }),
          leave({
            id: "pending",
            status: "PENDING",
            employeeName: "Elena Varga",
            startDate: "2026-12-28",
            endDate: "2026-12-30",
          }),
          leave({
            id: "edge",
            status: "APPROVED",
            employeeName: "Priya Nandakumar",
            startDate: "2027-01-11",
            endDate: "2027-01-11",
          }),
          leave({
            id: "later",
            status: "APPROVED",
            employeeName: "Oliver Grant",
            startDate: "2027-01-12",
            endDate: "2027-01-12",
          }),
        ],
      }),
      TODAY,
    );

    expect(view.upcomingLeave.map((item) => item.id)).toEqual([
      "today",
      "jonah",
      "edge",
    ]);
    expect(view.upcomingLeave[1]).toMatchObject({
      employeeName: "Jonah Hale",
      type: "ANNUAL",
      href: "/leaves/jonah",
    });
  });

  it("shows the five earliest approved requests", () => {
    const view = buildDashboard(
      source({
        leaves: ["12", "13", "14", "15", "16", "17"].map((day, index) =>
          leave({
            id: `day_${day}`,
            status: "APPROVED",
            employeeName: `Person ${index}`,
            startDate: `2026-12-${day}`,
            endDate: `2026-12-${day}`,
          }),
        ),
      }),
      TODAY,
    );

    expect(view.upcomingLeave.map((item) => item.startDate)).toEqual([
      "2026-12-12",
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
    ]);
  });
});

describe("open processes", () => {
  const offboarding = (
    partial: Partial<DashboardOffboarding> &
      Pick<DashboardOffboarding, "id" | "terminationDate">,
  ): DashboardOffboarding => ({
    employeeName: "Felix Moreau",
    status: "IN_PROGRESS",
    requiredDone: 2,
    requiredTotal: 5,
    ...partial,
  });

  const onboarding = (
    partial: Partial<DashboardOnboarding> &
      Pick<DashboardOnboarding, "id" | "startDate" | "lastName">,
  ): DashboardOnboarding => ({
    firstName: "Chloe",
    status: "ONBOARDING",
    requiredDone: 0,
    requiredTotal: 5,
    ...partial,
  });

  it("lists open offboarding before onboarding and links each card", () => {
    const view = buildDashboard(
      source({
        offboarding: [
          offboarding({
            id: "isla",
            employeeName: "Isla Bennett",
            terminationDate: "2026-12-19",
            requiredDone: 5,
            requiredTotal: 5,
          }),
          offboarding({
            id: "felix",
            terminationDate: "2026-12-31",
          }),
          offboarding({
            id: "victor",
            employeeName: "Victor Lang",
            status: "COMPLETED",
            terminationDate: "2026-11-15",
          }),
        ],
        onboarding: [
          onboarding({
            id: "nora",
            firstName: "Nora",
            lastName: "Petrov",
            startDate: "2027-01-11",
            requiredDone: 4,
          }),
          onboarding({
            id: "kenji",
            firstName: "Kenji",
            lastName: "Sato",
            startDate: "2026-12-28",
          }),
          onboarding({
            id: "chloe",
            lastName: "Dubois",
            startDate: "2026-12-15",
            requiredDone: 2,
          }),
          onboarding({
            id: "active",
            lastName: "Hale",
            status: "ACTIVE",
            startDate: "2024-06-15",
          }),
        ],
      }),
      TODAY,
    );

    expect(view.openProcesses.map((item) => [item.name, item.progressLabel, item.href])).toEqual([
      ["Isla Bennett", "5 of 5 required", "/offboarding/isla"],
      ["Felix Moreau", "2 of 5 required", "/offboarding/felix"],
      ["Chloe Dubois", "2 of 5 required", "/employees/chloe?tab=onboarding"],
      ["Kenji Sato", "0 of 5 required", "/employees/kenji?tab=onboarding"],
      ["Nora Petrov", "4 of 5 required", "/employees/nora?tab=onboarding"],
    ]);
    expect(view.processesHref).toBeNull();
  });

  it("stops at six rows and links to the list that still has hidden rows", () => {
    const many = buildDashboard(
      source({
        offboarding: Array.from({ length: 7 }, (_, index) =>
          offboarding({
            id: `off_${index}`,
            employeeName: `Person ${index}`,
            terminationDate: `2026-12-${String(20 + index).padStart(2, "0")}`,
          }),
        ),
      }),
      TODAY,
    );

    expect(many.openProcesses).toHaveLength(6);
    expect(many.processesHref).toBe("/offboarding");
    expect(DASHBOARD_COPY.processesMore).toBe("All processes");

    const onboardingOnly = buildDashboard(
      source({
        offboarding: [
          offboarding({ id: "felix", terminationDate: "2026-12-31" }),
        ],
        onboarding: Array.from({ length: 6 }, (_, index) =>
          onboarding({
            id: `on_${index}`,
            firstName: "Ada",
            lastName: `Name${index}`,
            startDate: `2026-12-${String(20 + index).padStart(2, "0")}`,
          }),
        ),
      }),
      TODAY,
    );

    expect(onboardingOnly.openProcesses).toHaveLength(6);
    expect(onboardingOnly.openProcesses[0]?.href).toBe("/offboarding/felix");
    expect(onboardingOnly.processesHref).toBe("/onboarding");
  });
});

describe("dashboard charts", () => {
  it("counts only active employees and omits a terminated person", () => {
    const view = buildDashboard(
      source({
        employees: [
          employee({ id: "liam", status: "ACTIVE", departmentName: "Sales", firstName: "Liam", lastName: "Okonkwo" }),
          employee({ id: "victor", status: "TERMINATED", departmentName: "Sales", firstName: "Victor", lastName: "Lang" }),
          employee({ id: "nora", status: "ONBOARDING", departmentName: "Sales", firstName: "Nora", lastName: "Petrov" }),
          employee({ id: "elena", status: "ACTIVE", departmentName: "Engineering", firstName: "Elena", lastName: "Varga" }),
          employee({ id: "felix", status: "OFFBOARDING", departmentName: "Engineering", firstName: "Felix", lastName: "Moreau" }),
        ],
      }),
      TODAY,
    );

    expect(view.departmentChart).toEqual([
      { label: "Engineering", value: 1 },
      { label: "Sales", value: 1 },
    ]);
  });

  it("spreads approved counted days across the months of this year", () => {
    const view = buildDashboard(
      source({
        leaves: [
          leave({
            id: "jonah",
            status: "APPROVED",
            startDate: "2026-12-21",
            endDate: "2026-12-30",
          }),
          leave({
            id: "split",
            status: "APPROVED",
            employeeName: "Elena Varga",
            startDate: "2026-01-29",
            endDate: "2026-02-02",
          }),
          leave({
            id: "sick",
            status: "APPROVED",
            type: "SICK",
            employeeName: "Noah Kim",
            startDate: "2026-12-08",
            endDate: "2026-12-09",
          }),
          leave({
            id: "pending",
            status: "PENDING",
            startDate: "2026-03-02",
            endDate: "2026-03-06",
          }),
          leave({
            id: "next_year",
            status: "APPROVED",
            employeeName: "Priya Nandakumar",
            startDate: "2027-01-04",
            endDate: "2027-01-08",
          }),
          leave({
            id: "victor",
            status: "APPROVED",
            employeeName: "Victor Lang",
            startDate: "2026-09-07",
            endDate: "2026-09-11",
          }),
        ],
      }),
      TODAY,
    );

    expect(view.leaveChart).toHaveLength(12);
    expect(view.leaveChart?.map((item) => item.label)).toEqual([
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ]);
    expect(view.leaveChart?.[0]).toEqual({ label: "Jan", value: 2 });
    expect(view.leaveChart?.[1]).toEqual({ label: "Feb", value: 1 });
    expect(view.leaveChart?.[2]).toEqual({ label: "Mar", value: 0 });
    expect(view.leaveChart?.[8]).toEqual({ label: "Sep", value: 5 });
    expect(view.leaveChart?.[11]).toEqual({ label: "Dec", value: 9 });
  });
});

describe("recent activity", () => {
  it("keeps the eight newest rows and formats the time", () => {
    const entries: DashboardActivity[] = Array.from({ length: 9 }, (_, index) => ({
      id: `log_${index}`,
      createdAt: `2026-12-12T${String(index).padStart(2, "0")}:30:00.000Z`,
      summary: `Event ${index}`,
      entityType: index === 8 ? "LeaveRequest" : "Employee",
      entityId: index === 8 ? "leave_elena" : "employee_mark",
    }));

    const view = buildDashboard(source({ activity: entries }), TODAY);

    expect(view.activity).toHaveLength(8);
    expect(view.activity[0]).toEqual({
      id: "log_8",
      createdAt: "2026-12-12T08:30:00.000Z",
      timeLabel: "Dec 12, 8:30 AM",
      summary: "Event 8",
      href: "/leaves/leave_elena",
    });
    expect(view.activity[7]?.href).toBe("/employees/employee_mark");
    expect(view.activity.some((item) => item.id === "log_0")).toBe(false);
  });
});
