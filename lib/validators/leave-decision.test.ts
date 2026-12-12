import { describe, expect, it } from "vitest";

import {
  leaveDecisionMessage,
  parseRejectLeave,
} from "@/lib/validators/leave-decision";

describe("parseRejectLeave", () => {
  it("accepts a trimmed reason of 3 to 300 characters", () => {
    expect(parseRejectLeave({ decisionNote: "  No coverage  " })).toEqual({
      ok: true,
      data: { decisionNote: "No coverage" },
    });
    expect(parseRejectLeave({ decisionNote: "a".repeat(300) })).toEqual({
      ok: true,
      data: { decisionNote: "a".repeat(300) },
    });
  });

  it("rejects a reason that is too short or too long", () => {
    expect(parseRejectLeave({ decisionNote: "  no " })).toEqual({
      ok: false,
      fieldErrors: { decisionNote: [leaveDecisionMessage.reasonShort] },
    });
    expect(parseRejectLeave({ decisionNote: "" })).toEqual({
      ok: false,
      fieldErrors: { decisionNote: [leaveDecisionMessage.reasonShort] },
    });
    expect(parseRejectLeave({ decisionNote: "a".repeat(301) })).toEqual({
      ok: false,
      fieldErrors: { decisionNote: [leaveDecisionMessage.reasonLong] },
    });
  });
});
