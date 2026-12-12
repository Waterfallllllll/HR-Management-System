import { z } from "zod";

export const leaveDecisionMessage = {
  reasonShort: "Enter a reason of at least 3 characters.",
  reasonLong: "Use 300 characters or fewer.",
} as const;

export const rejectLeaveSchema = z.object({
  decisionNote: z
    .string()
    .trim()
    .min(3, leaveDecisionMessage.reasonShort)
    .max(300, leaveDecisionMessage.reasonLong),
});

export type RejectLeaveData = {
  decisionNote: string;
};

function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field !== "string") {
      continue;
    }

    const messages = fieldErrors[field] ?? [];
    if (!messages.includes(issue.message)) {
      messages.push(issue.message);
    }
    fieldErrors[field] = messages;
  }

  return fieldErrors;
}

export function parseRejectLeave(
  input: unknown,
):
  | { ok: true; data: RejectLeaveData }
  | { ok: false; fieldErrors: Record<string, string[]> } {
  const parsed = rejectLeaveSchema.safeParse(input);

  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  return { ok: true, data: { decisionNote: parsed.data.decisionNote } };
}
