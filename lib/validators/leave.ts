import { z } from "zod";

import { LEAVE_TYPES, type LeaveType } from "@/lib/hr/employee-card";
import { isIsoDate } from "@/lib/hr/dates";
import { countLeaveDays } from "@/lib/hr/leave-days";

export const leaveFieldMessage = {
  employee: "Select an employee.",
  type: "Select a leave type.",
  startDate: "Select a start date.",
  endDate: "Select an end date.",
  endBeforeStart: "The end date is before the start date.",
  crossesYear: "A request must start and end in the same calendar year.",
  beforeEmployment: "Choose a date on or after the employee's start date.",
  zeroDays: "No leave days remain in the selected range.",
  commentRequired: "Enter a comment of at least 3 characters.",
  commentLong: "Use 500 characters or fewer.",
} as const;

const LEAVE_TYPE_SET: ReadonlySet<string> = new Set(LEAVE_TYPES);

export type LeaveFormEmployee = {
  id: string;
  startDate: string;
};

export type LeaveFormInput = {
  employeeId: string;
  type: string;
  startDate: string;
  endDate: string;
  comment: string;
};

export type LeaveFormData = {
  employeeId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  comment: string;
};

export type LeaveFormOptions = {
  employees: readonly LeaveFormEmployee[];
  holidays: readonly string[];
};

export const emptyLeaveForm: LeaveFormInput = {
  employeeId: "",
  type: "",
  startDate: "",
  endDate: "",
  comment: "",
};

function isLeaveType(value: string): value is LeaveType {
  return LEAVE_TYPE_SET.has(value);
}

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

export function createLeaveFormSchema(options: LeaveFormOptions) {
  const employees = new Map(
    options.employees.map((employee) => [employee.id, employee.startDate]),
  );

  return z
    .object({
      employeeId: z
        .string()
        .trim()
        .min(1, leaveFieldMessage.employee)
        .refine((value) => employees.has(value), leaveFieldMessage.employee),
      type: z.string().trim().refine(isLeaveType, leaveFieldMessage.type),
      startDate: z
        .string()
        .trim()
        .refine(isIsoDate, leaveFieldMessage.startDate),
      endDate: z.string().trim().refine(isIsoDate, leaveFieldMessage.endDate),
      comment: z
        .string()
        .trim()
        .max(500, leaveFieldMessage.commentLong),
    })
    .superRefine((value, ctx) => {
      if (value.endDate < value.startDate) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: leaveFieldMessage.endBeforeStart,
        });
        return;
      }

      if (value.startDate.slice(0, 4) !== value.endDate.slice(0, 4)) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: leaveFieldMessage.crossesYear,
        });
        return;
      }

      const employmentStart = employees.get(value.employeeId);
      if (employmentStart && value.startDate < employmentStart) {
        ctx.addIssue({
          code: "custom",
          path: ["startDate"],
          message: leaveFieldMessage.beforeEmployment,
        });
        return;
      }

      if (
        isLeaveType(value.type) &&
        countLeaveDays(
          value.startDate,
          value.endDate,
          value.type,
          options.holidays,
        ) < 1
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: leaveFieldMessage.zeroDays,
        });
        return;
      }

      if (value.type === "OTHER" && value.comment.length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["comment"],
          message: leaveFieldMessage.commentRequired,
        });
      }
    });
}

export function parseLeaveForm(
  input: unknown,
  options: LeaveFormOptions,
):
  | { ok: true; data: LeaveFormData }
  | { ok: false; fieldErrors: Record<string, string[]> } {
  const parsed = createLeaveFormSchema(options).safeParse(input);

  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  if (!isLeaveType(parsed.data.type)) {
    return {
      ok: false,
      fieldErrors: { type: [leaveFieldMessage.type] },
    };
  }

  return {
    ok: true,
    data: {
      employeeId: parsed.data.employeeId,
      type: parsed.data.type,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      comment: parsed.data.comment,
    },
  };
}
