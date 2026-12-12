import { describe, expect, it } from "vitest";

import {
  DEMO_AS_OF,
  DEMO_AUDIT,
  DEMO_BALANCES,
  DEMO_DEPARTMENTS,
  DEMO_LEAVES,
  DEMO_OFFBOARDING,
  DEMO_ONBOARDING,
  assertDemoDataset,
  buildHistoricalNotifications,
  countFutureApprovedLeave,
} from "@/lib/hr/demo-data";
import { NOTIFICATION_SUBJECT } from "@/lib/hr/notification-copy";
import {
  OFFBOARDING_TEMPLATE,
  ONBOARDING_TEMPLATE,
  futureLeaveTaskDescription,
} from "@/lib/hr/templates";

const ELENA = "elena.varga@northwind.example";
const CHLOE = "chloe.dubois@northwind.example";
const KENJI = "kenji.sato@northwind.example";
const NORA = "nora.petrov@northwind.example";
const FELIX = "felix.moreau@northwind.example";
const ISLA = "isla.bennett@northwind.example";
const VICTOR = "victor.lang@northwind.example";

function requiredDone(
  tasks: Readonly<Record<string, string>>,
  template: readonly { key: string; required: boolean }[],
): number {
  return template.filter(
    (task) => task.required && tasks[task.key] === "DONE",
  ).length;
}

describe("demo dataset", () => {
  it("matches section 15, including Elena's pending days staying out of used days", () => {
    expect(() => assertDemoDataset()).not.toThrow();

    expect(
      DEMO_BALANCES.find((balance) => balance.email === ELENA && balance.year === 2026)
        ?.usedDays,
    ).toBe(5);
    expect(
      DEMO_LEAVES.find(
        (leave) =>
          leave.email === ELENA &&
          leave.status === "PENDING" &&
          leave.startDate === "2026-12-28",
      )?.countedDays,
    ).toBe(3);
    expect(
      DEMO_BALANCES.some(
        (balance) => balance.email === NORA && balance.year === 2026,
      ),
    ).toBe(false);
    expect(
      DEMO_BALANCES.find((balance) => balance.email === NORA && balance.year === 2027)
        ?.usedDays,
    ).toBe(0);
    expect(
      DEMO_BALANCES.find(
        (balance) =>
          balance.email === "sofia.berg@northwind.example" && balance.year === 2027,
      )?.usedDays,
    ).toBe(0);
    expect(
      DEMO_BALANCES.find(
        (balance) =>
          balance.email === "oliver.grant@northwind.example" && balance.year === 2026,
      )?.usedDays,
    ).toBe(0);
  });

  it("uses the English department names from section 15", () => {
    expect(DEMO_DEPARTMENTS.map((department) => department.name)).toEqual([
      "Engineering",
      "Product",
      "Design",
      "Sales",
      "Finance",
      "People",
    ]);
  });

  it("keeps onboarding progress and future leave at the demo counts", () => {
    const chloe = DEMO_ONBOARDING.find((state) => state.email === CHLOE);
    const kenji = DEMO_ONBOARDING.find((state) => state.email === KENJI);
    const nora = DEMO_ONBOARDING.find((state) => state.email === NORA);
    const felix = DEMO_OFFBOARDING.find((record) => record.email === FELIX);
    const isla = DEMO_OFFBOARDING.find((record) => record.email === ISLA);

    expect(requiredDone(chloe?.tasks ?? {}, ONBOARDING_TEMPLATE)).toBe(2);
    expect(requiredDone(kenji?.tasks ?? {}, ONBOARDING_TEMPLATE)).toBe(0);
    expect(requiredDone(nora?.tasks ?? {}, ONBOARDING_TEMPLATE)).toBe(4);
    expect(nora?.tasks.intro).toBe("TODO");
    expect(nora?.tasks.buddy).toBe("SKIPPED");
    expect(requiredDone(felix?.tasks ?? {}, OFFBOARDING_TEMPLATE)).toBe(2);
    expect(requiredDone(isla?.tasks ?? {}, OFFBOARDING_TEMPLATE)).toBe(5);
    expect(countFutureApprovedLeave(FELIX, DEMO_AS_OF)).toBe(1);
    expect(countFutureApprovedLeave(ISLA, DEMO_AS_OF)).toBe(0);
    expect(futureLeaveTaskDescription(countFutureApprovedLeave(FELIX))).toContain(
      "Future approved requests: 1.",
    );
  });

  it("stores at least 12 past audit rows, including Victor's completion", () => {
    expect(DEMO_AUDIT.length).toBeGreaterThanOrEqual(12);
    expect(
      DEMO_AUDIT.every((entry) => entry.createdAt < `${DEMO_AS_OF}T00:00:00.000Z`),
    ).toBe(true);
    expect(
      DEMO_AUDIT.some(
        (entry) =>
          entry.action === "COMPLETE_OFFBOARDING" && entry.email === VICTOR,
      ),
    ).toBe(true);
  });

  it("writes historical mail as sent copy, without calling Resend", () => {
    const notifications = buildHistoricalNotifications();
    const completed = notifications.find(
      (notification) => notification.type === "OFFBOARDING_COMPLETED",
    );

    expect(notifications.length).toBeGreaterThan(0);
    expect(
      notifications.every(
        (notification) => !notification.body.includes("http") && notification.subject !== "",
      ),
    ).toBe(true);
    expect(completed?.subject).toBe(NOTIFICATION_SUBJECT.OFFBOARDING_COMPLETED);
    expect(completed?.body).toContain("does not turn off accounts");
    expect(completed?.email).toBe(VICTOR);
  });
});
