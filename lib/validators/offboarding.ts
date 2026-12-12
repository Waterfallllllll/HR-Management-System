import { z } from "zod";

import type { OffboardingReason } from "@/lib/hr/employee-card";
import { isIsoDate, shiftIsoYears } from "@/lib/hr/dates";
import { isOffboardingReason } from "@/lib/hr/offboarding";

export const offboardingFieldMessage = {
  employee: "Select an employee.",
  terminationDate: "Select a last day.",
  terminationBeforeStart:
    "Choose a date on or after the employee's start date.",
  terminationTooFar: (max: string) => `Choose a date on or before ${max}.`,
  reason: "Select a reason.",
  commentRequired: "Enter a comment of at least 3 characters.",
  commentLong: "Use 500 characters or fewer.",
} as const;

export type OffboardingFormEmployee = {
  id: string;
  startDate: string;
};

export type OffboardingFormInput = {
  employeeId: string;
  terminationDate: string;
  reason: string;
  reasonNote: string;
};

export type OffboardingFormData = {
  employeeId: string;
  terminationDate: string;
  reason: OffboardingReason;
  reasonNote: string | null;
};

export type OffboardingFormOptions = {
  today: string;
  employees: readonly OffboardingFormEmployee[];
};

export const emptyOffboardingForm: OffboardingFormInput = {
  employeeId: "",
  terminationDate: "",
  reason: "",
  reasonNote: "",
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

export function createOffboardingFormSchema(options: OffboardingFormOptions) {
  const employees = new Map(
    options.employees.map((employee) => [employee.id, employee.startDate]),
  );
  const maxDate = shiftIsoYears(options.today, 1);

  return z
    .object({
      employeeId: z
        .string()
        .trim()
        .min(1, offboardingFieldMessage.employee)
        .refine((value) => employees.has(value), offboardingFieldMessage.employee),
      terminationDate: z
        .string()
        .trim()
        .refine(isIsoDate, offboardingFieldMessage.terminationDate),
      reason: z
        .string()
        .trim()
        .refine(isOffboardingReason, offboardingFieldMessage.reason),
      reasonNote: z
        .string()
        .trim()
        .max(500, offboardingFieldMessage.commentLong),
    })
    .superRefine((value, ctx) => {
      const employmentStart = employees.get(value.employeeId);
      if (employmentStart && value.terminationDate < employmentStart) {
        ctx.addIssue({
          code: "custom",
          path: ["terminationDate"],
          message: offboardingFieldMessage.terminationBeforeStart,
        });
        return;
      }

      if (value.terminationDate > maxDate) {
        ctx.addIssue({
          code: "custom",
          path: ["terminationDate"],
          message: offboardingFieldMessage.terminationTooFar(maxDate),
        });
        return;
      }

      if (value.reason === "OTHER" && value.reasonNote.length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["reasonNote"],
          message: offboardingFieldMessage.commentRequired,
        });
      }
    });
}

export function parseOffboardingForm(
  input: unknown,
  options: OffboardingFormOptions,
):
  | { ok: true; data: OffboardingFormData }
  | { ok: false; fieldErrors: Record<string, string[]> } {
  const parsed = createOffboardingFormSchema(options).safeParse(input);

  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  if (!isOffboardingReason(parsed.data.reason)) {
    return {
      ok: false,
      fieldErrors: { reason: [offboardingFieldMessage.reason] },
    };
  }

  const note = parsed.data.reasonNote;
  return {
    ok: true,
    data: {
      employeeId: parsed.data.employeeId,
      terminationDate: parsed.data.terminationDate,
      reason: parsed.data.reason,
      reasonNote: note === "" ? null : note,
    },
  };
}
