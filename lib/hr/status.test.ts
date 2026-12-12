import { describe, expect, it } from "vitest";

import {
  completeOnboardingGuard,
  onboardingTaskTransitionError,
} from "@/lib/hr/onboarding-transitions";
import {
  cancelOffboardingGuard,
  completeOffboardingGuard,
  offboardingTaskTransitionError,
} from "@/lib/hr/offboarding-transitions";

describe("onboarding task transitions", () => {
  it("rejects skipping a required task", () => {
    expect(onboardingTaskTransitionError("TODO", "SKIPPED", true)).toEqual({
      code: "TASK_REQUIRED",
      message: "A required task cannot be skipped.",
    });
  });

  it("allows skipping an optional open task", () => {
    expect(onboardingTaskTransitionError("TODO", "SKIPPED", false)).toBeNull();
    expect(
      onboardingTaskTransitionError("IN_PROGRESS", "SKIPPED", false),
    ).toBeNull();
  });

  it("allows the documented status moves", () => {
    expect(onboardingTaskTransitionError("TODO", "IN_PROGRESS", true)).toBeNull();
    expect(onboardingTaskTransitionError("TODO", "DONE", true)).toBeNull();
    expect(
      onboardingTaskTransitionError("IN_PROGRESS", "DONE", true),
    ).toBeNull();
    expect(
      onboardingTaskTransitionError("DONE", "IN_PROGRESS", true),
    ).toBeNull();
    expect(onboardingTaskTransitionError("SKIPPED", "TODO", false)).toBeNull();
  });

  it("rejects moves that are not in the menu", () => {
    expect(onboardingTaskTransitionError("DONE", "TODO", true)?.code).toBe(
      "INVALID_STATUS",
    );
    expect(onboardingTaskTransitionError("TODO", "TODO", true)?.code).toBe(
      "INVALID_STATUS",
    );
    expect(
      onboardingTaskTransitionError("IN_PROGRESS", "TODO", true)?.code,
    ).toBe("INVALID_STATUS");
  });
});

describe("complete onboarding", () => {
  it("rejects activation when a required task is not done", () => {
    expect(
      completeOnboardingGuard("ONBOARDING", [
        { required: true, status: "DONE" },
        { required: true, status: "IN_PROGRESS" },
        { required: false, status: "TODO" },
      ]),
    ).toEqual({
      code: "ONBOARDING_INCOMPLETE",
      message: "Finish the required onboarding tasks first.",
    });
  });

  it("allows activation when every required task is done", () => {
    expect(
      completeOnboardingGuard("ONBOARDING", [
        { required: true, status: "DONE" },
        { required: true, status: "DONE" },
        { required: false, status: "SKIPPED" },
      ]),
    ).toBeNull();
  });

  it("rejects activation outside onboarding", () => {
    expect(
      completeOnboardingGuard("ACTIVE", [{ required: true, status: "DONE" }])
        ?.code,
    ).toBe("INVALID_STATUS");
  });
});

describe("offboarding status", () => {
  it("rejects skipping a required offboarding task", () => {
    expect(offboardingTaskTransitionError("TODO", "SKIPPED", true)).toEqual({
      code: "TASK_REQUIRED",
      message: "A required task cannot be skipped.",
    });
  });

  it("rejects completion when a required task is not done", () => {
    expect(
      completeOffboardingGuard("IN_PROGRESS", [
        { required: true, status: "DONE" },
        { required: true, status: "TODO" },
        { required: false, status: "TODO" },
      ]),
    ).toEqual({
      code: "OFFBOARDING_INCOMPLETE",
      message: "Finish the required offboarding tasks first.",
    });
  });

  it("allows completion when every required task is done", () => {
    expect(
      completeOffboardingGuard("IN_PROGRESS", [
        { required: true, status: "DONE" },
        { required: false, status: "TODO" },
      ]),
    ).toBeNull();
  });

  it("rejects cancelling a completed offboarding", () => {
    expect(cancelOffboardingGuard("COMPLETED")).toEqual({
      code: "INVALID_STATUS",
      message: "This action is not available right now.",
    });
    expect(completeOffboardingGuard("COMPLETED", [])).toEqual({
      code: "INVALID_STATUS",
      message: "This action is not available right now.",
    });
  });
});
