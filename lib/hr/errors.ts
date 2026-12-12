/** Английские сообщения раздела 14 ТЗ. Код остаётся машинным. */
export const hrError = {
  UNAUTHORIZED: {
    code: "UNAUTHORIZED",
    message: "Sign in to continue.",
  },
  INVALID_CREDENTIALS: {
    code: "INVALID_CREDENTIALS",
    message: "Incorrect email or password.",
  },
  VALIDATION_ERROR: {
    code: "VALIDATION_ERROR",
    message: "Check the form fields.",
  },
  NOT_FOUND: {
    code: "NOT_FOUND",
    message: "Record not found.",
  },
  EMAIL_TAKEN: {
    code: "EMAIL_TAKEN",
    message: "An employee with this email already exists.",
  },
  INVALID_STATUS: {
    code: "INVALID_STATUS",
    message: "This action is not available right now.",
  },
  TASK_REQUIRED: {
    code: "TASK_REQUIRED",
    message: "A required task cannot be skipped.",
  },
  ONBOARDING_INCOMPLETE: {
    code: "ONBOARDING_INCOMPLETE",
    message: "Finish the required onboarding tasks first.",
  },
  EMPLOYEE_NOT_ACTIVE: {
    code: "EMPLOYEE_NOT_ACTIVE",
    message: "A request can be created only for an active employee.",
  },
  INVALID_DATE_RANGE: {
    code: "INVALID_DATE_RANGE",
    message: "The end date is before the start date.",
  },
  LEAVE_CROSSES_YEAR: {
    code: "LEAVE_CROSSES_YEAR",
    message: "A request must start and end in the same calendar year.",
  },
  ZERO_LEAVE_DAYS: {
    code: "ZERO_LEAVE_DAYS",
    message: "No leave days remain in the selected range.",
  },
  LEAVE_OVERLAP: {
    code: "LEAVE_OVERLAP",
    message: "This employee already has leave on these dates.",
  },
  INSUFFICIENT_BALANCE: {
    code: "INSUFFICIENT_BALANCE",
    message: "Not enough annual leave days.",
  },
  ADJUSTMENT_INVALID: {
    code: "ADJUSTMENT_INVALID",
    message: "The balance would become negative after this adjustment.",
  },
  BALANCE_CORRUPT: {
    code: "BALANCE_CORRUPT",
    message: "The balance does not match the request. The operation stopped.",
  },
  OFFBOARDING_ALREADY_OPEN: {
    code: "OFFBOARDING_ALREADY_OPEN",
    message: "This employee already has an open offboarding.",
  },
  OFFBOARDING_INCOMPLETE: {
    code: "OFFBOARDING_INCOMPLETE",
    message: "Finish the required offboarding tasks first.",
  },
  INTERNAL: {
    code: "INTERNAL",
    message: "The operation could not be completed.",
  },
} as const;
