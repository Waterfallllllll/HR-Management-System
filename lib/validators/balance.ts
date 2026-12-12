import { z } from "zod";

import {
  annualAvailableDays,
  type LeaveBalanceYear,
} from "@/lib/hr/employee-card";

export const balanceFieldMessage = {
  year: "Select a year that already has a balance.",
  days: "Enter a whole number from -365 to 365, except 0.",
  commentShort: "Enter a comment of at least 3 characters.",
  commentLong: "Use 300 characters or fewer.",
  negative: "The balance would become negative after this adjustment.",
} as const;

const DAYS_MIN = -365;
const DAYS_MAX = 365;

export type BalanceAdjustmentInput = {
  year: string;
  days: string;
  comment: string;
};

export type BalanceAdjustmentData = {
  year: number;
  deltaDays: number;
  comment: string;
};

function fieldErrorsFrom(
  issues: { field: string; message: string }[],
): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of issues) {
    const messages = fieldErrors[issue.field] ?? [];
    if (!messages.includes(issue.message)) {
      messages.push(issue.message);
    }
    fieldErrors[issue.field] = messages;
  }

  return fieldErrors;
}

function parseDelta(value: string): number | null {
  const trimmed = value.trim();
  if (!/^[+-]?\d+$/.test(trimmed)) {
    return null;
  }

  const delta = Number(trimmed);
  if (!Number.isInteger(delta) || delta === 0) {
    return null;
  }

  if (delta < DAYS_MIN || delta > DAYS_MAX) {
    return null;
  }

  return delta;
}

export function parseBalanceAdjustment(
  input: BalanceAdjustmentInput,
  balances: readonly LeaveBalanceYear[],
):
  | { ok: true; data: BalanceAdjustmentData }
  | { ok: false; fieldErrors: Record<string, string[]> } {
  const issues: { field: string; message: string }[] = [];
  const year = Number(input.year.trim());
  const balance = balances.find((item) => item.year === year);

  if (!Number.isInteger(year) || !balance) {
    issues.push({ field: "year", message: balanceFieldMessage.year });
  }

  const delta = parseDelta(input.days);
  if (delta === null) {
    issues.push({ field: "days", message: balanceFieldMessage.days });
  } else if (balance && annualAvailableDays(balance) + delta < 0) {
    issues.push({ field: "days", message: balanceFieldMessage.negative });
  }

  const comment = input.comment.trim();
  if (comment.length < 3) {
    issues.push({ field: "comment", message: balanceFieldMessage.commentShort });
  } else if (comment.length > 300) {
    issues.push({ field: "comment", message: balanceFieldMessage.commentLong });
  }

  if (issues.length > 0 || delta === null || !balance) {
    return { ok: false, fieldErrors: fieldErrorsFrom(issues) };
  }

  return {
    ok: true,
    data: { year: balance.year, deltaDays: delta, comment },
  };
}

export function createBalanceAdjustmentSchema(
  balances: readonly LeaveBalanceYear[],
) {
  return z
    .object({
      year: z.string(),
      days: z.string(),
      comment: z.string(),
    })
    .superRefine((value, ctx) => {
      const parsed = parseBalanceAdjustment(value, balances);
      if (parsed.ok) {
        return;
      }

      for (const [field, messages] of Object.entries(parsed.fieldErrors)) {
        for (const message of messages) {
          ctx.addIssue({ code: "custom", path: [field], message });
        }
      }
    });
}
