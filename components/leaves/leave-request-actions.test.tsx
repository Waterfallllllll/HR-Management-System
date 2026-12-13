import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const approveLeaveRequest = vi.hoisted(() => vi.fn());
const rejectLeaveRequest = vi.hoisted(() => vi.fn());
const cancelLeaveRequest = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/lib/actions/leaves", () => ({
  approveLeaveRequest,
  rejectLeaveRequest,
  cancelLeaveRequest,
}));

import { LeaveRequestActions } from "@/components/leaves/leave-request-actions";
import { leaveDecisionMessage } from "@/lib/validators/leave-decision";

function renderActions(
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED",
  employeeStatus: "ACTIVE" | "TERMINATED" = "ACTIVE",
) {
  return render(
    <LeaveRequestActions
      leaveRequestId="leave-1"
      status={status}
      type="ANNUAL"
      employeeStatus={employeeStatus}
    />,
  );
}

describe("LeaveRequestActions", () => {
  beforeEach(() => {
    approveLeaveRequest.mockReset();
    rejectLeaveRequest.mockReset();
    cancelLeaveRequest.mockReset();
  });

  it("offers approve and reject while the request is pending", () => {
    renderActions("PENDING");

    expect(screen.getByRole("button", { name: "Approve" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reject" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancel leave" })).toBeNull();
  });

  it("offers cancel leave for an approved request of an active employee", () => {
    renderActions("APPROVED");

    expect(screen.getByRole("button", { name: "Cancel leave" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reject" })).toBeNull();
  });

  it("shows no commands for a rejected request or a terminated employee", () => {
    const rejected = renderActions("REJECTED");
    expect(rejected.container.childElementCount).toBe(0);
    rejected.unmount();

    const terminated = renderActions("APPROVED", "TERMINATED");
    expect(terminated.container.childElementCount).toBe(0);
  });

  it("requires a reason before rejecting and does not call the action", async () => {
    const user = userEvent.setup();
    renderActions("PENDING");

    await user.click(screen.getByRole("button", { name: "Reject" }));
    const form = await screen.findByRole("form", { name: "Reject this request" });
    await user.click(within(form).getByRole("button", { name: "Reject" }));

    expect(await screen.findByText(leaveDecisionMessage.reasonShort)).toBeTruthy();
    expect(rejectLeaveRequest).not.toHaveBeenCalled();
  });
});
