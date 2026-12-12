import { z } from "zod";

import { isIsoDate, startDateBounds } from "@/lib/hr/dates";

export const employeeFieldMessage = {
  firstNameRequired: "Enter a first name.",
  lastNameRequired: "Enter a last name.",
  nameTooLong: "Use 50 characters or fewer.",
  nameCharset: "Use letters, spaces, apostrophes, or hyphens.",
  emailRequired: "Enter an email.",
  emailInvalid: "Enter a valid email.",
  emailTooLong: "Use 120 characters or fewer.",
  phoneInvalid:
    "Use 7–20 characters: digits, spaces, +, -, and parentheses.",
  jobTitleShort: "Enter a job title of at least 2 characters.",
  jobTitleLong: "Use 80 characters or fewer.",
  department: "Select a department.",
  salaryRequired: "Enter a yearly salary greater than 0.",
  salaryDecimals: "Use at most 2 decimal places.",
  salaryMax: "Enter a salary of 10,000,000 or less.",
  startDateRequired: "Select a start date.",
  startDateRange: (min: string, max: string) =>
    `Choose a date from ${min} to ${max}.`,
} as const;

const PERSON_NAME = /^[\p{L} '\u2019-]+$/u;
const PHONE = /^[0-9 +\-()]+$/;
const SALARY_MAX = 10_000_000;

export type EmployeeFormInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  departmentId: string;
  salary: string;
  startDate: string;
};

export type EmployeeFormData = Omit<EmployeeFormInput, "phone"> & {
  phone: string | null;
};

export type EmployeeFormOptions = {
  today: string;
  departmentIds: readonly string[];
  lockStartDate?: boolean;
};

export const emptyEmployeeForm: EmployeeFormInput = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  jobTitle: "",
  departmentId: "",
  salary: "",
  startDate: "",
};

function personName(emptyMessage: string) {
  return z.string().trim().superRefine((value, ctx) => {
    if (value.length < 1) {
      ctx.addIssue({ code: "custom", message: emptyMessage });
      return;
    }

    if (value.length > 50) {
      ctx.addIssue({
        code: "custom",
        message: employeeFieldMessage.nameTooLong,
      });
      return;
    }

    if (!PERSON_NAME.test(value)) {
      ctx.addIssue({
        code: "custom",
        message: employeeFieldMessage.nameCharset,
      });
    }
  });
}

function salaryError(value: string): string | null {
  if (!/^\d+(\.\d+)?$/.test(value)) {
    return employeeFieldMessage.salaryRequired;
  }

  const fraction = value.split(".")[1] ?? "";
  if (fraction.length > 2) {
    return employeeFieldMessage.salaryDecimals;
  }

  const amount = Number(value);
  if (!(amount > 0)) {
    return employeeFieldMessage.salaryRequired;
  }

  if (amount > SALARY_MAX) {
    return employeeFieldMessage.salaryMax;
  }

  return null;
}

export function createEmployeeFormSchema(options: EmployeeFormOptions) {
  const bounds = startDateBounds(options.today);

  return z.object({
    firstName: personName(employeeFieldMessage.firstNameRequired),
    lastName: personName(employeeFieldMessage.lastNameRequired),
    email: z
      .string()
      .trim()
      .min(1, employeeFieldMessage.emailRequired)
      .max(120, employeeFieldMessage.emailTooLong)
      .pipe(z.email(employeeFieldMessage.emailInvalid)),
    phone: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" ||
          (value.length >= 7 && value.length <= 20 && PHONE.test(value)),
        employeeFieldMessage.phoneInvalid,
      ),
    jobTitle: z
      .string()
      .trim()
      .min(2, employeeFieldMessage.jobTitleShort)
      .max(80, employeeFieldMessage.jobTitleLong),
    departmentId: z
      .string()
      .trim()
      .min(1, employeeFieldMessage.department)
      .refine(
        (value) => options.departmentIds.includes(value),
        employeeFieldMessage.department,
      ),
    salary: z.string().trim().superRefine((value, ctx) => {
      const message = salaryError(value);
      if (message) {
        ctx.addIssue({ code: "custom", message });
      }
    }),
    startDate: z.string().trim().superRefine((value, ctx) => {
      if (!isIsoDate(value)) {
        ctx.addIssue({
          code: "custom",
          message: employeeFieldMessage.startDateRequired,
        });
        return;
      }

      if (options.lockStartDate) {
        return;
      }

      if (value < bounds.min || value > bounds.max) {
        ctx.addIssue({
          code: "custom",
          message: employeeFieldMessage.startDateRange(bounds.min, bounds.max),
        });
      }
    }),
  });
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

export function parseEmployeeForm(
  input: unknown,
  options: EmployeeFormOptions,
):
  | { ok: true; data: EmployeeFormData }
  | { ok: false; fieldErrors: Record<string, string[]> } {
  const parsed = createEmployeeFormSchema(options).safeParse(input);

  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  return {
    ok: true,
    data: {
      ...parsed.data,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone === "" ? null : parsed.data.phone,
    },
  };
}
