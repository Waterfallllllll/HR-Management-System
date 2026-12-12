"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionResult } from "@/lib/actions/result";
import { requireCurrentUser } from "@/lib/auth/current-user";
import { todayIso } from "@/lib/hr/dates";
import { hrError } from "@/lib/hr/errors";
import {
  cancelOffboarding as cancelOffboardingRecord,
  completeOffboarding as completeOffboardingRecord,
  createOffboarding as createOffboardingRecord,
  listOffboardingEmployees,
  updateOffboardingTask as updateOffboardingTaskRecord,
} from "@/lib/hr/offboarding-service";
import { isHrServiceError } from "@/lib/hr/service-error";
import { parseOffboardingForm } from "@/lib/validators/offboarding";
import { parseUpdateOffboardingTask } from "@/lib/validators/offboarding-task";

function revalidateOffboarding(employeeId: string, offboardingId: string) {
  revalidatePath("/");
  revalidatePath("/offboarding");
  revalidatePath(`/offboarding/${offboardingId}`);
  revalidatePath("/employees");
  revalidatePath(`/employees/${employeeId}`);
  revalidatePath("/onboarding");
  revalidatePath("/leaves");
  revalidatePath("/leaves/calendar");
  revalidatePath("/audit");
}

function readOffboardingId(input: unknown): string {
  if (!input || typeof input !== "object" || !("offboardingId" in input)) {
    return "";
  }

  const value = input.offboardingId;
  return typeof value === "string" ? value.trim() : "";
}

export async function createOffboarding(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const today = todayIso();
  const employees = await listOffboardingEmployees(today);
  const parsed = parseOffboardingForm(input, {
    today,
    employees: employees.map((employee) => ({
      id: employee.id,
      startDate: employee.startDate,
    })),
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
    const created = await createOffboardingRecord({
      actorId: session.user.id,
      today,
      data: parsed.data,
    });
    revalidateOffboarding(created.employeeId, created.id);
    redirect(`/offboarding/${created.id}`);
  } catch (error) {
    if (isHrServiceError(error)) {
      return { ok: false, error: error.toActionError() };
    }
    throw error;
  }
}

export async function updateOffboardingTask(
  input: unknown,
): Promise<
  ActionResult<{
    id: string;
    offboardingId: string;
    employeeId: string;
  }>
> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const parsed = parseUpdateOffboardingTask(input);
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
    const task = await updateOffboardingTaskRecord({
      actorId: session.user.id,
      taskId: parsed.data.taskId,
      status: parsed.data.status,
    });
    revalidateOffboarding(task.employeeId, task.offboardingId);
    return {
      ok: true,
      data: {
        id: task.id,
        offboardingId: task.offboardingId,
        employeeId: task.employeeId,
      },
    };
  } catch (error) {
    if (isHrServiceError(error)) {
      return { ok: false, error: error.toActionError() };
    }
    throw error;
  }
}

export async function completeOffboarding(
  input: unknown,
): Promise<ActionResult<{ id: string; emailSent: boolean }>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const offboardingId = readOffboardingId(input);
  if (!offboardingId) {
    return { ok: false, error: hrError.NOT_FOUND };
  }

  try {
    const record = await completeOffboardingRecord({
      actorId: session.user.id,
      offboardingId,
    });
    revalidateOffboarding(record.employeeId, record.id);
    return {
      ok: true,
      data: { id: record.id, emailSent: record.emailSent },
    };
  } catch (error) {
    if (isHrServiceError(error)) {
      return { ok: false, error: error.toActionError() };
    }
    throw error;
  }
}

export async function cancelOffboarding(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const offboardingId = readOffboardingId(input);
  if (!offboardingId) {
    return { ok: false, error: hrError.NOT_FOUND };
  }

  try {
    const record = await cancelOffboardingRecord({
      actorId: session.user.id,
      offboardingId,
    });
    revalidateOffboarding(record.employeeId, record.id);
    return { ok: true, data: { id: record.id } };
  } catch (error) {
    if (isHrServiceError(error)) {
      return { ok: false, error: error.toActionError() };
    }
    throw error;
  }
}
