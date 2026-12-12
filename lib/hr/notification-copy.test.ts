import { describe, expect, it } from "vitest";

import {
  NOTIFICATION_SUBJECT,
  activationEmailBody,
  leaveApprovedEmailBody,
  leaveRejectedEmailBody,
  offboardingCompletedEmailBody,
} from "@/lib/hr/notification-copy";

describe("notification copy", () => {
  it("uses the subjects from the specification", () => {
    expect(NOTIFICATION_SUBJECT).toEqual({
      EMPLOYEE_ACTIVATED: "Доступ к оформлению в Northwind Labs завершён",
      LEAVE_APPROVED: "Отпуск одобрен",
      LEAVE_REJECTED: "Отпуск не одобрен",
      OFFBOARDING_COMPLETED: "Оформление увольнения завершено",
    });
  });

  it("writes three to five informational sentences and no account link", () => {
    const bodies = [
      activationEmailBody("2026-03-02"),
      leaveApprovedEmailBody("ANNUAL", "2026-12-21", "2026-12-30", 7),
      leaveRejectedEmailBody("SICK", "2026-12-01", "2026-12-02", "Overlap"),
      offboardingCompletedEmailBody("2026-11-30"),
    ];

    for (const body of bodies) {
      const sentences = body.split(". ").length;
      expect(sentences).toBeGreaterThanOrEqual(3);
      expect(sentences).toBeLessThanOrEqual(5);
      expect(body).toContain("This message is informational.");
      expect(body).not.toMatch(/https?:\/\//);
    }

    expect(offboardingCompletedEmailBody("2026-11-30")).toContain(
      "does not turn off accounts",
    );
    expect(leaveApprovedEmailBody("ANNUAL", "2026-12-21", "2026-12-30", 7)).toContain(
      "2026-12-21",
    );
  });
});
