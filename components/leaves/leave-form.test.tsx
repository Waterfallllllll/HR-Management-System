import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createLeaveRequest = vi.hoisted(() => vi.fn());

vi.mock("@/lib/actions/leaves", () => ({
  createLeaveRequest,
}));

vi.mock("next/link", () => ({
  default: function Link({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
  }) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  },
}));

import { LeaveForm } from "@/components/leaves/leave-form";
import { hrError } from "@/lib/hr/errors";

const employees = [
  {
    id: "elena",
    name: "Elena Vasquez",
    startDate: "2022-04-04",
  },
];

const holidays = ["2026-12-25", "2026-12-26", "2027-01-01"];

function renderForm(values: {
  type: string;
  startDate: string;
  endDate: string;
}) {
  render(
    <LeaveForm
      today="2026-12-12"
      employees={employees}
      holidays={holidays}
      cancelHref="/leaves"
      defaultValues={{
        employeeId: "elena",
        comment: "",
        ...values,
      }}
    />,
  );
}

describe("LeaveForm", () => {
  beforeEach(() => {
    createLeaveRequest.mockReset();
  });

  it("shows the same 7 working days as the annual leave reference range", () => {
    renderForm({
      type: "ANNUAL",
      startDate: "2026-12-21",
      endDate: "2026-12-30",
    });

    expect(screen.getByRole("status").textContent).toContain("Working days: 7");
    expect(screen.getByText("Estimate")).toBeTruthy();
  });

  it("counts every calendar day for sick leave", () => {
    renderForm({
      type: "SICK",
      startDate: "2026-12-21",
      endDate: "2026-12-30",
    });

    expect(screen.getByRole("status").textContent).toContain("Calendar days: 10");
  });

  it("shows zero working days for a weekend range", () => {
    renderForm({
      type: "ANNUAL",
      startDate: "2026-12-05",
      endDate: "2026-12-06",
    });

    expect(screen.getByRole("status").textContent).toContain("Working days: 0");
  });

  it("shows the overlap message from the server and keeps it on the form", async () => {
    const user = userEvent.setup();
    createLeaveRequest.mockResolvedValue({
      ok: false,
      error: hrError.LEAVE_OVERLAP,
    });
    renderForm({
      type: "ANNUAL",
      startDate: "2026-12-22",
      endDate: "2026-12-23",
    });

    await user.click(screen.getByRole("button", { name: "Create request" }));

    expect(await screen.findByRole("alert")).toHaveProperty(
      "textContent",
      hrError.LEAVE_OVERLAP.message,
    );
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(createLeaveRequest).toHaveBeenCalledOnce();
  });
});
