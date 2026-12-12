import { describe, expect, it } from "vitest";

import {
  OFFBOARDING_DIALOG,
  futureLeaveSummary,
  offboardingCommands,
  offboardingCommandsVisible,
  offboardingFinishState,
  offboardingListHref,
  offboardingListWindow,
  preselectedOffboardingEmployeeId,
  terminationDateBounds,
  type OffboardingTaskView,
} from "@/lib/hr/offboarding";

function task(
  patch: Partial<OffboardingTaskView> & Pick<OffboardingTaskView, "status">,
): OffboardingTaskView {
  return {
    id: "task_1",
    templateKey: "equipment-return",
    sortOrder: 1,
    title: "Collect company equipment",
    description: null,
    owner: "IT",
    required: true,
    dueDate: null,
    ...patch,
  };
}

describe("offboarding list href", () => {
  it("omits the first page and keeps a status filter", () => {
    expect(offboardingListHref({ page: 1 })).toBe("/offboarding");
    expect(offboardingListHref({ status: "IN_PROGRESS", page: 2 })).toBe(
      "/offboarding?status=IN_PROGRESS&page=2",
    );
  });
});

describe("offboarding list window", () => {
  it("fills the page with open cases before the rest", () => {
    expect(offboardingListWindow(12, 2, 10)).toEqual({
      inProgressSkip: 10,
      inProgressTake: 2,
      restSkip: 0,
      restTake: 8,
    });
    expect(offboardingListWindow(3, 2, 10)).toEqual({
      inProgressSkip: 3,
      inProgressTake: 0,
      restSkip: 7,
      restTake: 10,
    });
  });
});

describe("offboarding form helpers", () => {
  it("keeps only a selectable employee from the query", () => {
    expect(
      preselectedOffboardingEmployeeId(
        [{ id: "emp_oliver" }, { id: "emp_jonah" }],
        "emp_oliver",
      ),
    ).toBe("emp_oliver");
    expect(
      preselectedOffboardingEmployeeId([{ id: "emp_oliver" }], "emp_missing"),
    ).toBe("");
  });

  it("bounds the last day by employment start and one year from today", () => {
    expect(terminationDateBounds("2026-12-12", "2024-03-01")).toEqual({
      min: "2024-03-01",
      max: "2027-12-12",
    });
  });

  it("summarizes future approved leave for the checklist note", () => {
    expect(futureLeaveSummary([])).toBe(
      "0 approved leaves start today or later.",
    );
    expect(
      futureLeaveSummary([
        {
          id: "leave_1",
          type: "ANNUAL",
          startDate: "2027-01-04",
          endDate: "2027-01-08",
        },
      ]),
    ).toBe("1 approved leave starts today or later.");
  });
});

describe("offboarding card commands", () => {
  it("shows complete and cancel only while the case is in progress", () => {
    expect(offboardingCommands("IN_PROGRESS")).toEqual(["complete", "cancel"]);
    expect(offboardingCommands("COMPLETED")).toEqual([]);
    expect(offboardingCommands("CANCELLED")).toEqual([]);
    expect(offboardingCommandsVisible("IN_PROGRESS")).toBe(true);
    expect(offboardingCommandsVisible("COMPLETED")).toBe(false);
  });

  it("blocks complete until required tasks are done", () => {
    expect(
      offboardingFinishState("IN_PROGRESS", [
        task({ status: "DONE" }),
        task({
          id: "task_2",
          templateKey: "exit-interview",
          sortOrder: 6,
          title: "Hold an exit interview",
          required: false,
          status: "TODO",
        }),
      ]),
    ).toEqual({ kind: "ready" });

    expect(
      offboardingFinishState("IN_PROGRESS", [
        task({ status: "TODO" }),
        task({
          id: "task_2",
          templateKey: "handover",
          sortOrder: 2,
          title: "Hand over responsibilities",
          owner: "MANAGER",
          status: "IN_PROGRESS",
        }),
      ]),
    ).toEqual({
      kind: "blocked",
      remaining: [
        "Collect company equipment",
        "Hand over responsibilities",
      ],
    });

    expect(offboardingFinishState("COMPLETED", [task({ status: "DONE" })])).toEqual(
      { kind: "hidden" },
    );
  });

  it("uses the confirmation titles from the design", () => {
    expect(OFFBOARDING_DIALOG.startTitle).toBe("Start offboarding?");
    expect(OFFBOARDING_DIALOG.startConfirm).toBe("Start");
    expect(OFFBOARDING_DIALOG.completeTitle).toBe("Complete offboarding?");
    expect(OFFBOARDING_DIALOG.completeConfirm).toBe("Complete");
    expect(OFFBOARDING_DIALOG.cancelTitle).toBe(
      "Restore the employee's previous status?",
    );
    expect(OFFBOARDING_DIALOG.cancelConfirm).toBe("Cancel offboarding");
    expect(OFFBOARDING_DIALOG.completeDescription).toBe(
      "The system will mark the employee as terminated and will not revoke access in external services.",
    );
  });
});
