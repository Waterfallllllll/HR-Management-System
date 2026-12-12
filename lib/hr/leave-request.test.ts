import { describe, expect, it } from "vitest";

import {
  LEAVE_DIALOG,
  approveLeaveDescription,
  cancelLeaveDescription,
  formatDecisionTime,
  leaveCountExplanation,
  leaveRequestCommands,
  showsDecisionNote,
} from "@/lib/hr/leave-request";

describe("leave request commands", () => {
  it("offers approve and reject while the request is pending", () => {
    expect(leaveRequestCommands("PENDING", "ACTIVE")).toEqual([
      "approve",
      "reject",
    ]);
    expect(leaveRequestCommands("PENDING", "TERMINATED")).toEqual([
      "approve",
      "reject",
    ]);
  });

  it("offers cancel for approved leave unless the employee is terminated", () => {
    expect(leaveRequestCommands("APPROVED", "ACTIVE")).toEqual(["cancel"]);
    expect(leaveRequestCommands("APPROVED", "ONBOARDING")).toEqual(["cancel"]);
    expect(leaveRequestCommands("APPROVED", "OFFBOARDING")).toEqual(["cancel"]);
    expect(leaveRequestCommands("APPROVED", "TERMINATED")).toEqual([]);
  });

  it("leaves rejected and cancelled requests read only", () => {
    expect(leaveRequestCommands("REJECTED", "ACTIVE")).toEqual([]);
    expect(leaveRequestCommands("CANCELLED", "ACTIVE")).toEqual([]);
    expect(showsDecisionNote("REJECTED")).toBe(true);
    expect(showsDecisionNote("CANCELLED")).toBe(true);
    expect(showsDecisionNote("PENDING")).toBe(false);
    expect(showsDecisionNote("APPROVED")).toBe(false);
  });
});

describe("leave request copy", () => {
  it("uses the confirmation titles from the design", () => {
    expect(LEAVE_DIALOG.approveTitle).toBe("Approve this request?");
    expect(LEAVE_DIALOG.approveConfirm).toBe("Approve");
    expect(LEAVE_DIALOG.rejectTitle).toBe("Reject this request?");
    expect(LEAVE_DIALOG.rejectConfirm).toBe("Reject");
    expect(LEAVE_DIALOG.cancelTitle).toBe("Return the days to the balance?");
    expect(LEAVE_DIALOG.cancelConfirm).toBe("Cancel leave");
  });

  it("explains counted days by leave type", () => {
    expect(leaveCountExplanation("ANNUAL")).toBe(
      "Weekends and company days off are excluded. Holidays and weekends stay inside the range, but they are not counted.",
    );
    expect(leaveCountExplanation("UNPAID")).toBe(leaveCountExplanation("ANNUAL"));
    expect(leaveCountExplanation("OTHER")).toBe(leaveCountExplanation("ANNUAL"));
    expect(leaveCountExplanation("SICK")).toBe(
      "Every calendar day in the range is counted, including weekends and company days off.",
    );
  });

  it("states whether the annual balance changes", () => {
    expect(approveLeaveDescription("ANNUAL")).toBe(
      "Counted days will be taken from the annual balance.",
    );
    expect(approveLeaveDescription("SICK")).toBe(
      "The request status becomes Approved.",
    );
    expect(cancelLeaveDescription("ANNUAL")).toBe(
      "Counted days will be returned to the annual balance.",
    );
    expect(cancelLeaveDescription("UNPAID")).toBe(
      "The request status becomes Cancelled.",
    );
    expect(LEAVE_DIALOG.rejectDescription).toBe(
      "The annual balance will not change.",
    );
  });

  it("formats the decision time like the audit log", () => {
    expect(formatDecisionTime("2026-12-12T14:30:00.000Z")).toBe(
      "Dec 12, 2:30 PM",
    );
    expect(formatDecisionTime("2026-12-12T00:05:00.000Z")).toBe(
      "Dec 12, 12:05 AM",
    );
    expect(formatDecisionTime("2026-12-12T12:00:00.000Z")).toBe(
      "Dec 12, 12:00 PM",
    );
    expect(formatDecisionTime(null)).toBeNull();
    expect(formatDecisionTime("not-a-date")).toBeNull();
  });
});
