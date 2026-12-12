import { describe, expect, it } from "vitest";

import {
  OFFBOARDING_TEMPLATE,
  ONBOARDING_TEMPLATE,
} from "@/lib/hr/templates";

describe("task templates", () => {
  it("copies the onboarding and offboarding keys from section 8", () => {
    expect(
      ONBOARDING_TEMPLATE.map((task) => [
        task.key,
        task.dueOffsetDays,
        task.required,
      ]),
    ).toEqual([
      ["contract", 0, true],
      ["workspace", 0, true],
      ["equipment", 1, true],
      ["access", 1, true],
      ["intro", 2, true],
      ["buddy", 5, false],
    ]);
    expect(
      ONBOARDING_TEMPLATE.find((task) => task.key === "access")?.description,
    ).toBe(
      "Mark this when access has been granted. The app does not create accounts.",
    );
    expect(
      OFFBOARDING_TEMPLATE.map((task) => [task.key, task.required]),
    ).toEqual([
      ["equipment-return", true],
      ["handover", true],
      ["revoke-access", true],
      ["documents", true],
      ["future-leave", true],
      ["exit-interview", false],
    ]);
    expect(
      OFFBOARDING_TEMPLATE.find((task) => task.key === "revoke-access")
        ?.description,
    ).toBe(
      "Mark this when access has been revoked. The app does not turn anything off.",
    );
  });
});
