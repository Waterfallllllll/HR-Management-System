import { describe, expect, it } from "vitest";

import type { LeaveBalanceYear } from "@/lib/hr/employee-card";
import {
  balanceFieldMessage,
  parseBalanceAdjustment,
} from "@/lib/validators/balance";

const balances: LeaveBalanceYear[] = [
  { year: 2026, entitledDays: 20, adjustmentDays: 0, usedDays: 8 },
  { year: 2027, entitledDays: 20, adjustmentDays: 0, usedDays: 0 },
];

const valid = {
  year: "2026",
  days: "-2",
  comment: "Corrected a duplicate booking",
};

describe("parseBalanceAdjustment", () => {
  it("accepts a signed non-zero integer for an open year", () => {
    expect(parseBalanceAdjustment(valid, balances)).toEqual({
      ok: true,
      data: {
        year: 2026,
        deltaDays: -2,
        comment: "Corrected a duplicate booking",
      },
    });
    expect(
      parseBalanceAdjustment({ ...valid, days: "+3" }, balances),
    ).toMatchObject({ ok: true, data: { deltaDays: 3 } });
  });

  it("rejects zero, a value outside the range, a short comment, and a closed year", () => {
    expect(parseBalanceAdjustment({ ...valid, days: "0" }, balances)).toMatchObject({
      fieldErrors: { days: [balanceFieldMessage.days] },
    });
    expect(parseBalanceAdjustment({ ...valid, days: "366" }, balances)).toMatchObject({
      fieldErrors: { days: [balanceFieldMessage.days] },
    });
    expect(parseBalanceAdjustment({ ...valid, days: "-366" }, balances)).toMatchObject({
      fieldErrors: { days: [balanceFieldMessage.days] },
    });
    expect(parseBalanceAdjustment({ ...valid, comment: "ok" }, balances)).toMatchObject({
      fieldErrors: { comment: [balanceFieldMessage.commentShort] },
    });
    expect(
      parseBalanceAdjustment({ ...valid, year: "2025" }, balances),
    ).toMatchObject({
      fieldErrors: { year: [balanceFieldMessage.year] },
    });
  });

  it("rejects an adjustment that would make the balance negative", () => {
    expect(
      parseBalanceAdjustment({ ...valid, days: "-13" }, balances),
    ).toMatchObject({
      fieldErrors: { days: [balanceFieldMessage.negative] },
    });
  });
});
