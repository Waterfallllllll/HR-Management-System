import type { ActionError } from "@/lib/actions/result";
import { hrError } from "@/lib/hr/errors";

type HrErrorBody = (typeof hrError)[keyof typeof hrError];

/** Бизнес-отказ сервиса. Action ловит и отдаёт `ok: false`. */
export class HrServiceError extends Error {
  readonly code: string;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(error: HrErrorBody, fieldErrors?: Record<string, string[]>) {
    super(error.message);
    this.name = "HrServiceError";
    this.code = error.code;
    this.fieldErrors = fieldErrors;
  }

  toActionError(): ActionError {
    return {
      code: this.code,
      message: this.message,
      ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {}),
    };
  }
}

export function isHrServiceError(error: unknown): error is HrServiceError {
  return error instanceof HrServiceError;
}
