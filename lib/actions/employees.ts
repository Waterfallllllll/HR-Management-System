"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionResult } from "@/lib/actions/result";
import { requireCurrentUser } from "@/lib/auth/current-user";
import { todayIso } from "@/lib/hr/dates";
import { canChangeStartDate, type LeaveBalanceSnapshot } from "@/lib/hr/employees";
import {
  adjustLeaveBalance as adjustLeaveBalanceRecord,
  createEmployee as createEmployeeRecord,
  getEmployee,
  listDepartments,
  updateEmployee as updateEmployeeRecord,
} from "@/lib/hr/employee-service";
import { getEmployeeCard } from "@/lib/hr/get-employee-card";
import { hrError } from "@/lib/hr/errors";
import type { OnboardingTaskResult } from "@/lib/hr/onboarding";
import {
  completeOnboarding as completeOnboardingRecord,
  updateOnboardingTask as updateOnboardingTaskRecord,
} from "@/lib/hr/onboarding-service";
import { isHrServiceError } from "@/lib/hr/service-error";
import { parseBalanceAdjustment } from "@/lib/validators/balance";
import { parseEmployeeForm } from "@/lib/validators/employee";
import { parseUpdateOnboardingTask } from "@/lib/validators/onboarding-task";

function revalidateEmployeePaths(employeeId: string) {
  revalidatePath("/");
  revalidatePath("/employees");
  revalidatePath(`/employees/${employeeId}`);
  revalidatePath("/onboarding");
  revalidatePath("/audit");
}

export async function createEmployee(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const departments = await listDepartments();
  const parsed = parseEmployeeForm(input, {
    today: todayIso(),
    departmentIds: departments.map((department) => department.id),
  });

  if (!parsed.ok) {
    return {
      ok: false,
      error: {
        ...hrError.VALIDATION_ERROR,
        fieldErrors: parsed.fieldErrors,
      },
    };
  }

  try {
    const created = await createEmployeeRecord({
      actorId: session.user.id,
      data: parsed.data,
    });
    revalidateEmployeePaths(created.id);
    redirect(`/employees/${created.id}`);
  } catch (error) {
    if (isHrServiceError(error)) {
      return { ok: false, error: error.toActionError() };
    }
    throw error;
  }
}

export async function updateEmployee(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  if (!input || typeof input !== "object" || !("id" in input)) {
    return { ok: false, error: hrError.VALIDATION_ERROR };
  }

  const employeeId = typeof input.id === "string" ? input.id.trim() : "";
  if (!employeeId) {
    return { ok: false, error: hrError.NOT_FOUND };
  }

  const employee = await getEmployee(employeeId);
  if (!employee) {
    return { ok: false, error: hrError.NOT_FOUND };
  }

  const departments = await listDepartments();
  const lockStartDate = !canChangeStartDate(employee.status);
  const parsed = parseEmployeeForm(input, {
    today: todayIso(),
    departmentIds: departments.map((department) => department.id),
    lockStartDate,
  });

  if (!parsed.ok) {
    return {
      ok: false,
      error: {
        ...hrError.VALIDATION_ERROR,
        fieldErrors: parsed.fieldErrors,
      },
    };
  }

  try {
    const updated = await updateEmployeeRecord({
      actorId: session.user.id,
      employeeId,
      data: {
        ...parsed.data,
        startDate: lockStartDate ? employee.startDate : parsed.data.startDate,
      },
      lockStartDate,
    });
    revalidateEmployeePaths(updated.id);
    redirect(`/employees/${updated.id}`);
  } catch (error) {
    if (isHrServiceError(error)) {
      return { ok: false, error: error.toActionError() };
    }
    throw error;
  }
}

export async function adjustLeaveBalance(
  input: unknown,
): Promise<ActionResult<LeaveBalanceSnapshot>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  if (!input || typeof input !== "object") {
    return { ok: false, error: hrError.VALIDATION_ERROR };
  }

  const record = input as Record<string, unknown>;
  const employeeId =
    typeof record.employeeId === "string" ? record.employeeId.trim() : "";
  if (!employeeId) {
    return { ok: false, error: hrError.NOT_FOUND };
  }

  const card = await getEmployeeCard(employeeId);
  if (!card) {
    return { ok: false, error: hrError.NOT_FOUND };
  }

  const parsed = parseBalanceAdjustment(
    {
      year:
        typeof record.year === "string"
          ? record.year
          : String(record.year ?? ""),
      days:
        typeof record.days === "string"
          ? record.days
          : String(record.days ?? ""),
      comment: typeof record.comment === "string" ? record.comment : "",
    },
    card.balances,
  );

  if (!parsed.ok) {
    return {
      ok: false,
      error: {
        ...hrError.VALIDATION_ERROR,
        fieldErrors: parsed.fieldErrors,
      },
    };
  }

  try {
    const balance = await adjustLeaveBalanceRecord({
      actorId: session.user.id,
      employeeId,
      year: parsed.data.year,
      deltaDays: parsed.data.deltaDays,
      comment: parsed.data.comment,
    });
    revalidateEmployeePaths(employeeId);
    return { ok: true, data: balance };
  } catch (error) {
    if (isHrServiceError(error)) {
      return { ok: false, error: error.toActionError() };
    }
    throw error;
  }
}

export async function updateOnboardingTask(
  input: unknown,
): Promise<ActionResult<OnboardingTaskResult>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const parsed = parseUpdateOnboardingTask(input);
  if (!parsed.ok) {
    return {
      ok: false,
      error: {
        ...hrError.VALIDATION_ERROR,
        fieldErrors: parsed.fieldErrors,
      },
    };
  }

  try {
    const task = await updateOnboardingTaskRecord({
      actorId: session.user.id,
      taskId: parsed.data.taskId,
      status: parsed.data.status,
    });
    revalidateEmployeePaths(task.employeeId);
    return { ok: true, data: task };
  } catch (error) {
    if (isHrServiceError(error)) {
      return { ok: false, error: error.toActionError() };
    }
    throw error;
  }
}

export async function completeOnboarding(
  input: unknown,
): Promise<ActionResult<{ id: string; status: "ACTIVE"; emailSent: boolean }>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const employeeId =
    input &&
    typeof input === "object" &&
    "employeeId" in input &&
    typeof input.employeeId === "string"
      ? input.employeeId.trim()
      : "";

  if (!employeeId) {
    return { ok: false, error: hrError.NOT_FOUND };
  }

  try {
    const employee = await completeOnboardingRecord({
      actorId: session.user.id,
      employeeId,
    });
    revalidateEmployeePaths(employee.id);
    return { ok: true, data: employee };
  } catch (error) {
    if (isHrServiceError(error)) {
      return { ok: false, error: error.toActionError() };
    }
    throw error;
  }
}
