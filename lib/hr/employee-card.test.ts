import { describe, expect, it } from "vitest";

import {
  annualAvailableDays,
  canStartOffboarding,
  employeeHeaderActions,
  formatAnnualAvailability,
  isTaskOverdue,
  onboardingFinishState,
  parseEmployeeCardQuery,
  requiredProgressLabel,
  taskMenuCommands,
  type LeaveBalanceYear,
  type OnboardingTaskView,
} from "@/lib/hr/employee-card";

const balance: LeaveBalanceYear = {
  year: 2026,
  entitledDays: 20,
  adjustmentDays: 0,
  usedDays: 8,
};

function task(
  patch: Partial<OnboardingTaskView> & Pick<OnboardingTaskView, "status">,
): OnboardingTaskView {
  return {
    id: "task_1",
    sortOrder: 1,
    title: "Prepare the employment contract",
    description: null,
    owner: "HR",
    required: true,
    dueDate: "2026-12-01",
    ...patch,
  };
}

describe("employee card query", () => {
  it("keeps profile as the default and drops an explicit profile tab", () => {
    expect(parseEmployeeCardQuery("emp_1", {})).toEqual({
      tab: "profile",
      redirectHref: null,
    });
    expect(parseEmployeeCardQuery("emp_1", { tab: "profile" })).toEqual({
      tab: "profile",
      redirectHref: "/employees/emp_1",
    });
  });

  it("accepts a known tab and redirects an unknown one", () => {
    expect(parseEmployeeCardQuery("emp_1", { tab: "onboarding" })).toEqual({
      tab: "onboarding",
      redirectHref: null,
    });
    expect(parseEmployeeCardQuery("emp_1", { tab: "notes" })).toEqual({
      tab: "profile",
      redirectHref: "/employees/emp_1",
    });
  });
});

describe("employee header actions", () => {
  it("follows the status table from the design", () => {
    expect(
      employeeHeaderActions({ id: "emp_1", status: "ONBOARDING" }, null),
    ).toEqual([
      {
        label: "Edit",
        href: "/employees/emp_1/edit",
        tone: "secondary",
      },
      {
        label: "Onboarding tasks",
        href: "/employees/emp_1?tab=onboarding#onboarding",
        tone: "secondary",
      },
    ]);

    expect(
      employeeHeaderActions({ id: "emp_1", status: "ACTIVE" }, null),
    ).toEqual([
      {
        label: "Edit",
        href: "/employees/emp_1/edit",
        tone: "secondary",
      },
      {
        label: "New request",
        href: "/leaves/new?employeeId=emp_1",
        tone: "primary",
      },
      {
        label: "Start offboarding",
        href: "/offboarding/new?employeeId=emp_1",
        tone: "secondary",
      },
    ]);

    expect(
      employeeHeaderActions({ id: "emp_1", status: "OFFBOARDING" }, "case_1"),
    ).toEqual([
      {
        label: "Go to offboarding",
        href: "/offboarding/case_1",
        tone: "secondary",
      },
    ]);

    expect(
      employeeHeaderActions({ id: "emp_1", status: "TERMINATED" }, "case_1"),
    ).toEqual([]);
  });
});

describe("annual availability", () => {
  it("formats available days from entitlement, adjustment, and used days", () => {
    expect(annualAvailableDays(balance)).toBe(12);
    expect(formatAnnualAvailability(balance)).toBe("12 of 20 available");
    expect(
      formatAnnualAvailability({ ...balance, adjustmentDays: 2, usedDays: 5 }),
    ).toBe("17 of 22 available");
  });
});

describe("onboarding finish state", () => {
  const tasks = [
    task({ status: "DONE", title: "Prepare the employment contract", sortOrder: 1 }),
    task({
      id: "task_2",
      status: "TODO",
      title: "Run the intro briefing",
      sortOrder: 5,
      required: true,
    }),
    task({
      id: "task_3",
      status: "TODO",
      title: "Assign a buddy",
      sortOrder: 6,
      required: false,
    }),
  ];

  it("lists the remaining required tasks while onboarding is open", () => {
    expect(onboardingFinishState("ONBOARDING", tasks)).toEqual({
      kind: "blocked",
      remaining: ["Run the intro briefing"],
    });
    expect(requiredProgressLabel(1, 5)).toBe("1 of 5 required");
  });

  it("is ready only when every required task is done", () => {
    expect(
      onboardingFinishState("ONBOARDING", [
        task({ status: "DONE" }),
        task({ id: "task_2", status: "SKIPPED", required: false, sortOrder: 6 }),
      ]),
    ).toEqual({ kind: "ready" });
  });

  it("hides the finish action after onboarding", () => {
    expect(onboardingFinishState("ACTIVE", tasks)).toEqual({ kind: "hidden" });
    expect(onboardingFinishState("OFFBOARDING", tasks)).toEqual({
      kind: "hidden",
    });
  });
});

describe("task commands", () => {
  it("offers the transitions that the status allows", () => {
    expect(taskMenuCommands(task({ status: "TODO" }), true)).toEqual([
      "start",
      "done",
    ]);
    expect(
      taskMenuCommands(task({ status: "TODO", required: false }), true),
    ).toEqual(["start", "done", "skip"]);
    expect(taskMenuCommands(task({ status: "DONE", required: false }), true)).toEqual([
      "start",
    ]);
    expect(taskMenuCommands(task({ status: "IN_PROGRESS" }), true)).toEqual([
      "done",
    ]);
    expect(
      taskMenuCommands(task({ status: "SKIPPED", required: false }), true),
    ).toEqual(["reopen"]);
  });

  it("hides commands once the employee leaves onboarding", () => {
    expect(taskMenuCommands(task({ status: "TODO" }), false)).toEqual([]);
  });

  it("marks a past due date as overdue unless the task is done or skipped", () => {
    expect(
      isTaskOverdue(task({ status: "TODO", dueDate: "2026-12-11" }), "2026-12-12"),
    ).toBe(true);
    expect(
      isTaskOverdue(task({ status: "TODO", dueDate: "2026-12-12" }), "2026-12-12"),
    ).toBe(false);
    expect(
      isTaskOverdue(task({ status: "DONE", dueDate: "2026-12-01" }), "2026-12-12"),
    ).toBe(false);
    expect(
      isTaskOverdue(
        task({ status: "SKIPPED", dueDate: "2026-12-01" }),
        "2026-12-12",
      ),
    ).toBe(false);
  });
});

describe("start offboarding", () => {
  it("is available for active and onboarding people without an open case", () => {
    expect(canStartOffboarding("ACTIVE", null)).toBe(true);
    expect(canStartOffboarding("ONBOARDING", "CANCELLED")).toBe(true);
    expect(canStartOffboarding("ACTIVE", "IN_PROGRESS")).toBe(false);
    expect(canStartOffboarding("OFFBOARDING", null)).toBe(false);
    expect(canStartOffboarding("TERMINATED", "COMPLETED")).toBe(false);
  });
});
