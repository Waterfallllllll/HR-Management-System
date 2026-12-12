"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ActionResult } from "@/lib/actions/result";
import { requireCurrentUser } from "@/lib/auth/current-user";
import { hrError } from "@/lib/hr/errors";
import {
  approveLeaveRequest as approveLeaveRequestRecord,
  cancelLeaveRequest as cancelLeaveRequestRecord,
  createLeaveRequest as createLeaveRequestRecord,
  listActiveEmployees,
  listHolidayDates,
  rejectLeaveRequest as rejectLeaveRequestRecord,
} from "@/lib/hr/leave-service";
import { isHrServiceError } from "@/lib/hr/service-error";
import { parseRejectLeave } from "@/lib/validators/leave-decision";
import { parseLeaveForm } from "@/lib/validators/leave";

function revalidateLeave(employeeId: string, leaveRequestId: string) {
  revalidatePath("/");
  revalidatePath("/leaves");
  revalidatePath(`/leaves/${leaveRequestId}`);
  revalidatePath("/leaves/calendar");
  revalidatePath(`/employees/${employeeId}`);
  revalidatePath("/audit");
}

function readLeaveRequestId(input: unknown): string {
  if (!input || typeof input !== "object" || !("leaveRequestId" in input)) {
    return "";
  }

  const value = input.leaveRequestId;
  return typeof value === "string" ? value.trim() : "";
}

function actionError(error: unknown): ActionResult<never> | null {
  if (!isHrServiceError(error)) {
    return null;
  }

  return { ok: false, error: error.toActionError() };
}

export async function createLeaveRequest(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const [employees, holidays] = await Promise.all([
    listActiveEmployees(),
    listHolidayDates(),
  ]);
  const parsed = parseLeaveForm(input, { employees, holidays });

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
    const created = await createLeaveRequestRecord({
      actorId: session.user.id,
      data: parsed.data,
    });
    revalidateLeave(created.employeeId, created.id);
    redirect(`/leaves/${created.id}`);
  } catch (error) {
    const rejected = actionError(error);
    if (rejected) {
      return rejected;
    }
    throw error;
  }
}

export async function approveLeaveRequest(
  input: unknown,
): Promise<ActionResult<{ id: string; emailSent: boolean }>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const leaveRequestId = readLeaveRequestId(input);
  if (!leaveRequestId) {
    return { ok: false, error: hrError.NOT_FOUND };
  }

  try {
    const approved = await approveLeaveRequestRecord({
      actorId: session.user.id,
      leaveRequestId,
    });
    revalidateLeave(approved.employeeId, approved.id);
    return {
      ok: true,
      data: { id: approved.id, emailSent: approved.emailSent },
    };
  } catch (error) {
    const rejected = actionError(error);
    if (rejected) {
      return rejected;
    }
    throw error;
  }
}

export async function rejectLeaveRequest(
  input: unknown,
): Promise<ActionResult<{ id: string; emailSent: boolean }>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const leaveRequestId = readLeaveRequestId(input);
  if (!leaveRequestId) {
    return { ok: false, error: hrError.NOT_FOUND };
  }

  const note =
    input && typeof input === "object" && "decisionNote" in input
      ? input.decisionNote
      : "";
  const parsed = parseRejectLeave({ decisionNote: note });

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
    const rejected = await rejectLeaveRequestRecord({
      actorId: session.user.id,
      leaveRequestId,
      decisionNote: parsed.data.decisionNote,
    });
    revalidateLeave(rejected.employeeId, rejected.id);
    return {
      ok: true,
      data: { id: rejected.id, emailSent: rejected.emailSent },
    };
  } catch (error) {
    const failure = actionError(error);
    if (failure) {
      return failure;
    }
    throw error;
  }
}

export async function cancelLeaveRequest(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const session = await requireCurrentUser();
  if (!session.ok) {
    return session;
  }

  const leaveRequestId = readLeaveRequestId(input);
  if (!leaveRequestId) {
    return { ok: false, error: hrError.NOT_FOUND };
  }

  try {
    const cancelled = await cancelLeaveRequestRecord({
      actorId: session.user.id,
      leaveRequestId,
    });
    revalidateLeave(cancelled.employeeId, cancelled.id);
    return { ok: true, data: { id: cancelled.id } };
  } catch (error) {
    const rejected = actionError(error);
    if (rejected) {
      return rejected;
    }
    throw error;
  }
}
