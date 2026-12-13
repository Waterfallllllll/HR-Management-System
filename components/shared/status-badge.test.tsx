import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusBadge } from "@/components/shared/status-badge";

describe("StatusBadge", () => {
  it("shows the status name in text for employees and leave", () => {
    render(
      <div>
        <StatusBadge status="ONBOARDING" />
        <StatusBadge status="ACTIVE" />
        <StatusBadge status="OFFBOARDING" />
        <StatusBadge status="TERMINATED" />
        <StatusBadge kind="leave" status="PENDING" />
        <StatusBadge kind="leave" status="APPROVED" />
        <StatusBadge kind="leave" status="REJECTED" />
      </div>,
    );

    expect(screen.getByText("Onboarding")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText("Offboarding")).toBeTruthy();
    expect(screen.getByText("Terminated")).toBeTruthy();
    expect(screen.getByText("Pending")).toBeTruthy();
    expect(screen.getByText("Approved")).toBeTruthy();
    expect(screen.getByText("Rejected")).toBeTruthy();
  });
});
